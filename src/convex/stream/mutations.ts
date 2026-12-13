import { ConvexError, v } from "convex/values";
import { mutation } from "../_generated/server";
import { text } from "../model/access";
import { requireBatch } from "../model/batches";
import { canModerate, canStartPost, checkUrl } from "../model/stream";

/** A post in the class stream, optionally with links and Office files (which become shared). */
export const post = mutation({
  args: {
    batchId: v.id("batches"),
    kind: v.union(v.literal("post"), v.literal("material")),
    bodyMd: v.string(),
    links: v.optional(v.array(v.object({ label: v.string(), url: v.string() }))),
    officeFileIds: v.optional(v.array(v.id("officeFiles"))),
  },
  handler: async (ctx, { batchId, kind, bodyMd, links = [], officeFileIds = [] }) => {
    const { batch, userId, roles } = await requireBatch(ctx, batchId, "read");
    if (!(await canStartPost(ctx, batch, roles))) throw new ConvexError("Not allowed");
    if (kind === "material" && !(await canModerate(ctx, batchId))) throw new ConvexError("Not allowed");
    if (links.length > 5 || officeFileIds.length > 5) throw new ConvexError("At most 5 links and 5 files");
    const files = [...new Set(officeFileIds)];
    for (const id of files) {
      const f = await ctx.db.get("officeFiles", id);
      if (!f || f.instituteId !== batch.instituteId || f.ownerId !== userId) throw new ConvexError("Not found");
      if (!f.shared) await ctx.db.patch("officeFiles", id, { shared: true });
    }
    return ctx.db.insert("streamPosts", {
      instituteId: batch.instituteId,
      batchId,
      authorId: userId,
      kind,
      bodyMd: text(bodyMd, "Message", 5000),
      links: links.map((l) => ({ label: text(l.label || l.url, "Link name", 100), url: checkUrl(l.url) })),
      officeFileIds: files,
      pinned: false,
    });
  },
});

/** Students and staff can comment; parents can only read. */
export const comment = mutation({
  args: { postId: v.id("streamPosts"), bodyMd: v.string() },
  handler: async (ctx, { postId, bodyMd }) => {
    const post = await ctx.db.get("streamPosts", postId);
    if (!post) throw new ConvexError("Not found");
    const { batch, userId, roles } = await requireBatch(ctx, post.batchId, "read");
    if (batch.archived) throw new ConvexError("This class is archived");
    if (!roles.some((r) => r !== "parent")) throw new ConvexError("Not allowed");
    return ctx.db.insert("streamComments", {
      instituteId: batch.instituteId,
      batchId: post.batchId,
      postId,
      authorId: userId,
      bodyMd: text(bodyMd, "Comment", 2000),
    });
  },
});

export const pin = mutation({
  args: { postId: v.id("streamPosts"), pinned: v.boolean() },
  handler: async (ctx, { postId, pinned }) => {
    const post = await ctx.db.get("streamPosts", postId);
    if (!post) throw new ConvexError("Not found");
    await requireBatch(ctx, post.batchId, "teach");
    await ctx.db.patch("streamPosts", postId, { pinned });
  },
});

/** The author or a teacher of the class removes a post (and its comments). */
export const removePost = mutation({
  args: { postId: v.id("streamPosts") },
  handler: async (ctx, { postId }) => {
    const post = await ctx.db.get("streamPosts", postId);
    if (!post) throw new ConvexError("Not found");
    const { userId } = await requireBatch(ctx, post.batchId, "read");
    if (post.authorId !== userId && !(await canModerate(ctx, post.batchId))) throw new ConvexError("Not allowed");
    for (const c of await ctx.db.query("streamComments").withIndex("by_post", (q) => q.eq("postId", postId)).take(1000)) {
      await ctx.db.delete("streamComments", c._id);
    }
    await ctx.db.delete("streamPosts", postId);
  },
});

export const removeComment = mutation({
  args: { commentId: v.id("streamComments") },
  handler: async (ctx, { commentId }) => {
    const c = await ctx.db.get("streamComments", commentId);
    if (!c) throw new ConvexError("Not found");
    const { userId } = await requireBatch(ctx, c.batchId, "read");
    if (c.authorId !== userId && !(await canModerate(ctx, c.batchId))) throw new ConvexError("Not allowed");
    await ctx.db.delete("streamComments", commentId);
  },
});

/** Teachers decide whether students may start posts. */
export const setStudentsCanPost = mutation({
  args: { batchId: v.id("batches"), allowed: v.boolean() },
  handler: async (ctx, { batchId, allowed }) => {
    await requireBatch(ctx, batchId, "teach");
    await ctx.db.patch("batches", batchId, { studentsCanPost: allowed });
  },
});
