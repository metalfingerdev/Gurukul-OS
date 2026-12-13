import { v } from "convex/values";
import { query } from "../_generated/server";
import type { Id } from "../_generated/dataModel";
import { requireBatch } from "../model/batches";
import { namesOf } from "../model/people";
import { canModerate, canStartPost } from "../model/stream";

/**
 * The class stream: posts (pinned first) with their comments, plus the batch's announcements.
 * Anyone who can read the batch can read it.
 */
export const list = query({
  args: { batchId: v.id("batches") },
  handler: async (ctx, { batchId }) => {
    const { batch, userId, roles } = await requireBatch(ctx, batchId, "read");
    const moderator = await canModerate(ctx, batchId);
    const posts = await ctx.db
      .query("streamPosts")
      .withIndex("by_batch", (q) => q.eq("batchId", batchId))
      .order("desc")
      .take(100);
    const comments = await ctx.db
      .query("streamComments")
      .withIndex("by_batch", (q) => q.eq("batchId", batchId))
      .order("desc")
      .take(500);
    const announcements = (
      await ctx.db
        .query("announcements")
        .withIndex("by_institute", (q) => q.eq("instituteId", batch.instituteId))
        .order("desc")
        .take(200)
    )
      .filter((a) => a.batchIds.includes(batchId))
      .slice(0, 30);

    const fileIds = [...new Set(posts.flatMap((p) => p.officeFileIds))];
    const files = new Map<Id<"officeFiles">, { title: string; kind: string }>();
    for (const id of fileIds) {
      const f = await ctx.db.get("officeFiles", id);
      if (f && f.instituteId === batch.instituteId && f.shared) files.set(id, { title: f.title, kind: f.kind });
    }
    const names = await namesOf(ctx, [
      ...posts.map((p) => p.authorId),
      ...comments.map((c) => c.authorId),
      ...announcements.map((a) => a.createdBy),
    ]);

    const byPost = new Map<Id<"streamPosts">, typeof comments>();
    for (const c of comments) byPost.set(c.postId, [...(byPost.get(c.postId) ?? []), c]);

    const items = [
      ...posts.map((p) => ({
        id: p._id as string,
        type: p.kind,
        at: p._creationTime,
        by: names.get(p.authorId)!,
        mine: p.authorId === userId,
        title: undefined as string | undefined,
        bodyMd: p.bodyMd,
        pinned: p.pinned,
        links: p.links,
        files: p.officeFileIds.flatMap((id) => (files.has(id) ? [{ id, ...files.get(id)! }] : [])),
        comments: (byPost.get(p._id) ?? [])
          .slice()
          .reverse()
          .map((c) => ({ id: c._id, by: names.get(c.authorId)!, mine: c.authorId === userId, at: c._creationTime, bodyMd: c.bodyMd })),
      })),
      ...announcements.map((a) => ({
        id: a._id as string,
        type: "announcement" as const,
        at: a._creationTime,
        by: names.get(a.createdBy)!,
        mine: false,
        title: a.title as string | undefined,
        bodyMd: a.bodyMd,
        pinned: false,
        links: [] as { label: string; url: string }[],
        files: [] as { id: Id<"officeFiles">; title: string; kind: string }[],
        comments: [] as { id: string; by: string; mine: boolean; at: number; bodyMd: string }[],
      })),
    ].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.at - a.at);

    return {
      items,
      canPost: await canStartPost(ctx, batch, roles),
      canComment: roles.some((r) => r !== "parent"),
      canModerate: moderator,
      studentsCanPost: batch.studentsCanPost ?? false,
    };
  },
});
