import { ConvexError, v } from "convex/values";
import { mutation, query } from "../_generated/server";
import { getInInstitute, requireMember } from "../model/access";

const kind = v.union(v.literal("doc"), v.literal("sheet"), v.literal("slides"), v.literal("note"), v.literal("calendar"));
const MAX_CONTENT = 400_000;

const starter = {
  doc: "<p></p>",
  note: "",
  sheet: JSON.stringify({ cells: {} }),
  slides: JSON.stringify({ slides: [{ title: "Title", body: "" }] }),
  calendar: JSON.stringify({ events: [] }),
} as const;

/** The caller's own files and what others have shared, newest first. No content. */
export const list = query({
  args: { instituteId: v.id("institutes") },
  handler: async (ctx, { instituteId }) => {
    const { userId } = await requireMember(ctx, instituteId, "office.use");
    const own = await ctx.db
      .query("officeFiles")
      .withIndex("by_institute_owner", (q) => q.eq("instituteId", instituteId).eq("ownerId", userId))
      .order("desc")
      .take(200);
    const shared = (
      await ctx.db
        .query("officeFiles")
        .withIndex("by_institute_shared", (q) => q.eq("instituteId", instituteId).eq("shared", true))
        .order("desc")
        .take(100)
    ).filter((f) => f.ownerId !== userId);
    const row = (f: (typeof own)[number]) => ({
      _id: f._id,
      kind: f.kind,
      title: f.title,
      shared: f.shared,
      updatedAt: f.updatedAt,
    });
    return { own: own.map(row), shared: shared.map(row) };
  },
});

export const get = query({
  args: { instituteId: v.id("institutes"), fileId: v.id("officeFiles") },
  handler: async (ctx, { instituteId, fileId }) => {
    const { userId } = await requireMember(ctx, instituteId, "office.use");
    const f = await getInInstitute(ctx, "officeFiles", fileId, instituteId);
    const mine = f.ownerId === userId;
    if (!mine && !f.shared) throw new ConvexError("Not found");
    return { _id: f._id, kind: f.kind, title: f.title, content: f.content, shared: f.shared, mine, updatedAt: f.updatedAt };
  },
});

export const create = mutation({
  args: { instituteId: v.id("institutes"), kind, title: v.string() },
  handler: async (ctx, { instituteId, kind, title }) => {
    const { userId } = await requireMember(ctx, instituteId, "office.use");
    return ctx.db.insert("officeFiles", {
      instituteId,
      ownerId: userId,
      kind,
      title: title.trim().slice(0, 120) || "Untitled",
      content: starter[kind],
      shared: false,
      updatedAt: Date.now(),
    });
  },
});

/** Autosave. Only the owner can change a file. */
export const save = mutation({
  args: {
    instituteId: v.id("institutes"),
    fileId: v.id("officeFiles"),
    title: v.optional(v.string()),
    content: v.optional(v.string()),
  },
  handler: async (ctx, { instituteId, fileId, title, content }) => {
    const { userId } = await requireMember(ctx, instituteId, "office.use");
    const f = await getInInstitute(ctx, "officeFiles", fileId, instituteId);
    if (f.ownerId !== userId) throw new ConvexError("Not found");
    if (content !== undefined && content.length > MAX_CONTENT) throw new ConvexError("This file is too large");
    await ctx.db.patch("officeFiles", fileId, {
      ...(title !== undefined ? { title: title.trim().slice(0, 120) || "Untitled" } : {}),
      ...(content !== undefined ? { content } : {}),
      updatedAt: Date.now(),
    });
  },
});

export const setShared = mutation({
  args: { instituteId: v.id("institutes"), fileId: v.id("officeFiles"), shared: v.boolean() },
  handler: async (ctx, { instituteId, fileId, shared }) => {
    const { userId } = await requireMember(ctx, instituteId, "office.use");
    const f = await getInInstitute(ctx, "officeFiles", fileId, instituteId);
    if (f.ownerId !== userId) throw new ConvexError("Not found");
    await ctx.db.patch("officeFiles", fileId, { shared });
  },
});

export const remove = mutation({
  args: { instituteId: v.id("institutes"), fileId: v.id("officeFiles") },
  handler: async (ctx, { instituteId, fileId }) => {
    const { userId } = await requireMember(ctx, instituteId, "office.use");
    const f = await getInInstitute(ctx, "officeFiles", fileId, instituteId);
    if (f.ownerId !== userId) throw new ConvexError("Not found");
    await ctx.db.delete("officeFiles", fileId);
  },
});
