import { v } from "convex/values";
import { query } from "../_generated/server";
import { requireBatch } from "../model/batches";
import { namesOf } from "../model/people";
import { rosterOf } from "../assignments/queries";

/**
 * The gradebook for a class: one row per student with each graded assignment, the assignment
 * total as a percentage, and attendance. Teachers and assistants only.
 */
export const forBatch = query({
  args: { batchId: v.id("batches"), now: v.number() },
  handler: async (ctx, { batchId, now }) => {
    const { batch } = await requireBatch(ctx, batchId, "assist");
    const assignments = (await ctx.db.query("assignments").withIndex("by_batch", (q) => q.eq("batchId", batchId)).take(200))
      .filter((a) => a.status === "assigned" && a.points > 0)
      .sort((x, y) => x._creationTime - y._creationTime);
    const subs = await ctx.db.query("assignmentSubmissions").withIndex("by_student_batch", (q) => q.eq("batchId", batchId)).take(10000);
    const sessions = await ctx.db.query("sessions").withIndex("by_batch_start", (q) => q.eq("batchId", batchId)).take(500);
    const held = new Set(sessions.filter((s) => !s.cancelled && s.startsAt <= now).map((s) => s._id));
    const roster = await rosterOf(ctx, batchId);
    const names = await namesOf(ctx, roster);
    const rows = [];
    for (const id of roster) {
      const mine = subs.filter((s) => s.studentUserId === id);
      const cells = assignments.map((a) => {
        const s = mine.find((m) => m.assignmentId === a._id);
        return { assignmentId: a._id, grade: s?.status === "returned" ? (s.grade ?? null) : null, state: s ? s.status : "missing" };
      });
      const graded = cells.flatMap((c, i) => (c.grade === null ? [] : [{ g: c.grade, p: assignments[i].points }]));
      const total = graded.reduce((n, x) => n + x.p, 0);
      const att = (await ctx.db.query("attendance").withIndex("by_student", (q) => q.eq("instituteId", batch.instituteId).eq("studentUserId", id)).take(1000))
        .filter((r) => r.batchId === batchId && held.has(r.sessionId));
      rows.push({
        studentUserId: id,
        name: names.get(id)!,
        cells,
        percent: total ? Math.round((graded.reduce((n, x) => n + x.g, 0) / total) * 100) : null,
        attendance: att.length ? Math.round((att.filter((r) => r.status === "present" || r.status === "late" || r.status === "excused").length / att.length) * 100) : null,
      });
    }
    return {
      assignments: assignments.map((a) => ({ _id: a._id, title: a.title, points: a.points })),
      rows: rows.sort((x, y) => x.name.localeCompare(y.name)),
    };
  },
});
