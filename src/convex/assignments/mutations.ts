import { ConvexError, v } from "convex/values";
import { mutation } from "../_generated/server";
import { text } from "../model/access";
import { enrollmentsOf, requireBatch } from "../model/batches";
import { notify } from "../model/messaging";
import { checkUrl } from "../model/stream";
import { rosterOf } from "./queries";

const fields = {
  title: v.string(),
  instructionsMd: v.string(),
  points: v.number(),
  dueAt: v.optional(v.number()),
  allowLate: v.boolean(),
};

const clean = (a: { title: string; instructionsMd: string; points: number; dueAt?: number; allowLate: boolean }) => {
  if (!Number.isFinite(a.points) || a.points < 0 || a.points > 1000) throw new ConvexError("Points must be between 0 and 1000");
  return {
    title: text(a.title, "Title", 200),
    instructionsMd: a.instructionsMd.trim().slice(0, 10000),
    points: a.points,
    dueAt: a.dueAt,
    allowLate: a.allowLate,
  };
};

/** Teachers create an assignment, as a draft or assigned straight away (which also posts to the stream). */
export const create = mutation({
  args: { batchId: v.id("batches"), publish: v.boolean(), ...fields },
  handler: async (ctx, { batchId, publish, ...args }) => {
    const { batch, userId } = await requireBatch(ctx, batchId, "teach");
    if (batch.archived) throw new ConvexError("This class is archived");
    const id = await ctx.db.insert("assignments", {
      instituteId: batch.instituteId,
      batchId,
      ...clean(args),
      status: publish ? "assigned" : "draft",
      createdBy: userId,
    });
    if (publish) await announce(ctx, batch.instituteId, batchId, userId, args.title);
    return id;
  },
});

const announce = async (
  ctx: import("../_generated/server").MutationCtx,
  instituteId: import("../_generated/dataModel").Id<"institutes">,
  batchId: import("../_generated/dataModel").Id<"batches">,
  authorId: string,
  title: string,
) => {
  await ctx.db.insert("streamPosts", {
    instituteId,
    batchId,
    authorId,
    kind: "post",
    bodyMd: `New assignment: ${title.trim().slice(0, 200)}. Open Classwork to turn it in.`,
    links: [],
    officeFileIds: [],
    pinned: false,
  });
  for (const studentId of await rosterOf(ctx, batchId)) {
    await notify(ctx, {
      instituteId,
      userId: studentId,
      title: `New assignment: ${title.trim().slice(0, 150)}`,
      link: `/i/${instituteId}/batches/${batchId}?tab=classwork`,
    });
  }
};

export const update = mutation({
  args: { assignmentId: v.id("assignments"), ...fields },
  handler: async (ctx, { assignmentId, ...args }) => {
    const a = await ctx.db.get("assignments", assignmentId);
    if (!a) throw new ConvexError("Not found");
    await requireBatch(ctx, a.batchId, "teach");
    await ctx.db.patch("assignments", assignmentId, clean(args));
  },
});

export const publish = mutation({
  args: { assignmentId: v.id("assignments") },
  handler: async (ctx, { assignmentId }) => {
    const a = await ctx.db.get("assignments", assignmentId);
    if (!a) throw new ConvexError("Not found");
    const { batch, userId } = await requireBatch(ctx, a.batchId, "teach");
    if (a.status === "assigned") return;
    await ctx.db.patch("assignments", assignmentId, { status: "assigned" });
    await announce(ctx, batch.instituteId, a.batchId, userId, a.title);
  },
});

export const remove = mutation({
  args: { assignmentId: v.id("assignments") },
  handler: async (ctx, { assignmentId }) => {
    const a = await ctx.db.get("assignments", assignmentId);
    if (!a) throw new ConvexError("Not found");
    await requireBatch(ctx, a.batchId, "teach");
    for (const s of await ctx.db.query("assignmentSubmissions").withIndex("by_assignment", (q) => q.eq("assignmentId", assignmentId)).take(1000)) {
      await ctx.db.delete("assignmentSubmissions", s._id);
    }
    await ctx.db.delete("assignments", assignmentId);
  },
});

/** A student turns work in. They can change it until the teacher returns it. */
export const submit = mutation({
  args: { assignmentId: v.id("assignments"), answerMd: v.string(), link: v.optional(v.string()) },
  handler: async (ctx, { assignmentId, answerMd, link }) => {
    const a = await ctx.db.get("assignments", assignmentId);
    if (!a || a.status !== "assigned") throw new ConvexError("Not found");
    const { batch, userId, roles } = await requireBatch(ctx, a.batchId, "read");
    if (!roles.includes("student")) throw new ConvexError("Only students turn work in");
    const enrolled = (await enrollmentsOf(ctx, batch.instituteId, userId)).some((e) => e.batchId === batch._id && e.status === "active");
    if (!enrolled || batch.archived) throw new ConvexError("Not allowed");
    const now = Date.now();
    const isLate = a.dueAt !== undefined && now > a.dueAt;
    if (isLate && !a.allowLate) throw new ConvexError("The due date has passed");
    const body = answerMd.trim().slice(0, 10000);
    const url = link?.trim() ? checkUrl(link) : undefined;
    if (!body && !url) throw new ConvexError("Add an answer or a link");
    const existing = await ctx.db
      .query("assignmentSubmissions")
      .withIndex("by_assignment", (q) => q.eq("assignmentId", assignmentId).eq("studentUserId", userId))
      .first();
    if (existing) {
      if (existing.status === "returned") throw new ConvexError("This work was already returned");
      await ctx.db.patch("assignmentSubmissions", existing._id, { answerMd: body, link: url, submittedAt: now, isLate });
      return existing._id;
    }
    return ctx.db.insert("assignmentSubmissions", {
      instituteId: batch.instituteId,
      batchId: batch._id,
      assignmentId,
      studentUserId: userId,
      answerMd: body,
      link: url,
      submittedAt: now,
      isLate,
      status: "turned_in",
    });
  },
});

/** Teachers return work with a grade (up to the assignment's points) and feedback. */
export const grade = mutation({
  args: { submissionId: v.id("assignmentSubmissions"), grade: v.optional(v.number()), feedbackMd: v.optional(v.string()) },
  handler: async (ctx, { submissionId, grade, feedbackMd }) => {
    const s = await ctx.db.get("assignmentSubmissions", submissionId);
    if (!s) throw new ConvexError("Not found");
    const a = await ctx.db.get("assignments", s.assignmentId);
    if (!a) throw new ConvexError("Not found");
    const { userId } = await requireBatch(ctx, s.batchId, "teach");
    if (grade !== undefined && (!Number.isFinite(grade) || grade < 0 || grade > a.points)) {
      throw new ConvexError(`The grade must be between 0 and ${a.points}`);
    }
    await ctx.db.patch("assignmentSubmissions", submissionId, {
      grade,
      feedbackMd: feedbackMd?.trim().slice(0, 5000) || undefined,
      status: "returned",
      returnedAt: Date.now(),
      gradedBy: userId,
    });
    await notify(ctx, {
      instituteId: s.instituteId,
      userId: s.studentUserId,
      title: `Returned: ${a.title.slice(0, 150)}`,
      link: `/i/${s.instituteId}/batches/${s.batchId}/assignments/${a._id}`,
    });
  },
});

/** Hands returned work back to the student to fix and turn in again. */
export const reopen = mutation({
  args: { submissionId: v.id("assignmentSubmissions") },
  handler: async (ctx, { submissionId }) => {
    const s = await ctx.db.get("assignmentSubmissions", submissionId);
    if (!s) throw new ConvexError("Not found");
    await requireBatch(ctx, s.batchId, "teach");
    await ctx.db.patch("assignmentSubmissions", submissionId, { status: "turned_in", returnedAt: undefined });
  },
});
