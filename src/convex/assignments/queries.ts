import { v } from "convex/values";
import { query } from "../_generated/server";
import type { Id } from "../_generated/dataModel";
import { ConvexError } from "convex/values";
import { requireMember } from "../model/access";
import { enrollmentsOf, requireBatch } from "../model/batches";
import { namesOf } from "../model/people";
import { canModerate } from "../model/stream";

/** Active students of a batch. */
export const rosterOf = async (ctx: import("../_generated/server").QueryCtx, batchId: Id<"batches">) =>
  (await ctx.db.query("enrollments").withIndex("by_batch", (q) => q.eq("batchId", batchId).eq("status", "active")).take(500)).map((e) => e.studentUserId);

/**
 * A batch's assignments. Teachers see drafts and counts; students see assigned work with their own
 * status; parents see assigned work only.
 */
export const list = query({
  args: { batchId: v.id("batches") },
  handler: async (ctx, { batchId }) => {
    const { userId, roles } = await requireBatch(ctx, batchId, "read");
    const teacher = await canModerate(ctx, batchId);
    const rows = (await ctx.db.query("assignments").withIndex("by_batch", (q) => q.eq("batchId", batchId)).order("desc").take(200)).filter(
      (a) => teacher || a.status === "assigned",
    );
    const subs = await ctx.db
      .query("assignmentSubmissions")
      .withIndex("by_student_batch", (q) => (teacher ? q.eq("batchId", batchId) : q.eq("batchId", batchId).eq("studentUserId", userId)))
      .take(5000);
    const roster = teacher ? (await rosterOf(ctx, batchId)).length : 0;
    const asStudent = roles.includes("student");
    return {
      teacher,
      items: rows.map((a) => {
        const mine = subs.find((s) => s.assignmentId === a._id && s.studentUserId === userId);
        const all = subs.filter((s) => s.assignmentId === a._id);
        return {
          _id: a._id,
          title: a.title,
          points: a.points,
          dueAt: a.dueAt,
          status: a.status,
          turnedIn: teacher ? all.length : undefined,
          returned: teacher ? all.filter((s) => s.status === "returned").length : undefined,
          roster: teacher ? roster : undefined,
          mine: asStudent && !teacher ? (mine ? { status: mine.status, grade: mine.grade, isLate: mine.isLate } : null) : undefined,
        };
      }),
    };
  },
});

/** One assignment. Teachers get every student's row; a student gets their own submission. */
export const get = query({
  args: { assignmentId: v.id("assignments") },
  handler: async (ctx, { assignmentId }) => {
    const a = await ctx.db.get("assignments", assignmentId);
    if (!a) throw new ConvexError("Not found");
    const { userId, roles } = await requireBatch(ctx, a.batchId, "read");
    const teacher = await canModerate(ctx, a.batchId);
    if (!teacher && a.status !== "assigned") throw new ConvexError("Not found");
    const base = {
      _id: a._id,
      batchId: a.batchId,
      title: a.title,
      instructionsMd: a.instructionsMd,
      points: a.points,
      dueAt: a.dueAt,
      allowLate: a.allowLate,
      status: a.status,
      teacher,
    };
    if (teacher) {
      const subs = await ctx.db.query("assignmentSubmissions").withIndex("by_assignment", (q) => q.eq("assignmentId", assignmentId)).take(1000);
      const roster = await rosterOf(ctx, a.batchId);
      const names = await namesOf(ctx, roster);
      return {
        ...base,
        students: roster
          .map((id) => ({ studentUserId: id, name: names.get(id)!, submission: subs.find((s) => s.studentUserId === id) ?? null }))
          .sort((x, y) => x.name.localeCompare(y.name)),
        mine: null,
      };
    }
    const mine = roles.includes("student")
      ? await ctx.db.query("assignmentSubmissions").withIndex("by_assignment", (q) => q.eq("assignmentId", assignmentId).eq("studentUserId", userId)).first()
      : null;
    return { ...base, students: [], mine };
  },
});

/** A student's to-do across all their classes: assigned work with their own status. */
export const todo = query({
  args: { instituteId: v.id("institutes") },
  handler: async (ctx, { instituteId }) => {
    const { userId } = await requireMember(ctx, instituteId, "office.use");
    const enrolled = (await enrollmentsOf(ctx, instituteId, userId)).filter((e) => e.status === "active");
    const items = [];
    for (const e of enrolled) {
      const batch = await ctx.db.get("batches", e.batchId);
      if (!batch || batch.archived) continue;
      const rows = (await ctx.db.query("assignments").withIndex("by_batch", (q) => q.eq("batchId", e.batchId)).order("desc").take(100)).filter((a) => a.status === "assigned");
      const mine = await ctx.db.query("assignmentSubmissions").withIndex("by_student_batch", (q) => q.eq("batchId", e.batchId).eq("studentUserId", userId)).take(500);
      for (const a of rows) {
        const s = mine.find((m) => m.assignmentId === a._id);
        items.push({
          _id: a._id,
          batchId: e.batchId,
          className: batch.name,
          title: a.title,
          points: a.points,
          dueAt: a.dueAt,
          state: s ? s.status : ("assigned" as const),
          grade: s?.status === "returned" ? s.grade : undefined,
        });
      }
    }
    return items;
  },
});
