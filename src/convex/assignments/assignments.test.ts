import { describe, expect, it } from "vitest";
import { api } from "../_generated/api";
import { world } from "../harness.testutils";

const setupClass = async () => {
  const w = await world();
  const batchId = await w.t.run((ctx) =>
    ctx.db.insert("batches", { instituteId: w.a, name: "Class 9A", subjects: [], inviteCode: "ABCDEFGH", archived: false }),
  );
  await w.t.run(async (ctx) => {
    await ctx.db.insert("enrollments", { instituteId: w.a, batchId, studentUserId: w.inA.student.userId, status: "active" });
    await ctx.db.insert("batchStaff", { instituteId: w.a, batchId, userId: w.inA.educator.userId });
  });
  return { ...w, batchId };
};
const NEW = { title: "Essay", instructionsMd: "Write", points: 20, allowLate: false };

describe("assignments", () => {
  it("runs the full cycle: assign, turn in, return with a grade, gradebook", async () => {
    const w = await setupClass();
    const id = await w.inA.educator.mutation(api.assignments.mutations.create, { batchId: w.batchId, publish: true, ...NEW });
    const seen = await w.inA.student.query(api.assignments.queries.list, { batchId: w.batchId });
    expect(seen.items[0].mine).toBeNull();

    const subId = await w.inA.student.mutation(api.assignments.mutations.submit, { assignmentId: id, answerMd: "My essay" });
    await expect(w.inA.student.mutation(api.assignments.mutations.grade, { submissionId: subId, grade: 10 })).rejects.toThrow("Not allowed");
    await expect(w.inA.educator.mutation(api.assignments.mutations.grade, { submissionId: subId, grade: 99 })).rejects.toThrow("between 0 and 20");
    await w.inA.educator.mutation(api.assignments.mutations.grade, { submissionId: subId, grade: 15, feedbackMd: "Good" });
    await expect(w.inA.student.mutation(api.assignments.mutations.submit, { assignmentId: id, answerMd: "edit" })).rejects.toThrow("already returned");

    const book = await w.inA.educator.query(api.grades.queries.forBatch, { batchId: w.batchId, now: Date.now() });
    expect(book.rows[0].percent).toBe(75);
    await expect(w.inA.student.query(api.grades.queries.forBatch, { batchId: w.batchId, now: Date.now() })).rejects.toThrow("Not allowed");
  });

  it("hides drafts from students and blocks late work when not allowed", async () => {
    const w = await setupClass();
    const draft = await w.inA.educator.mutation(api.assignments.mutations.create, { batchId: w.batchId, publish: false, ...NEW });
    expect((await w.inA.student.query(api.assignments.queries.list, { batchId: w.batchId })).items).toHaveLength(0);
    await expect(w.inA.student.query(api.assignments.queries.get, { assignmentId: draft })).rejects.toThrow("Not found");
    const late = await w.inA.educator.mutation(api.assignments.mutations.create, { batchId: w.batchId, publish: true, ...NEW, dueAt: Date.now() - 1000 });
    await expect(w.inA.student.mutation(api.assignments.mutations.submit, { assignmentId: late, answerMd: "x" })).rejects.toThrow("due date");
  });

  it("is not visible or writable from another institute", async () => {
    const w = await setupClass();
    const id = await w.inA.educator.mutation(api.assignments.mutations.create, { batchId: w.batchId, publish: true, ...NEW });
    await expect(w.ownerB.query(api.assignments.queries.get, { assignmentId: id })).rejects.toThrow();
    await expect(w.ownerB.mutation(api.assignments.mutations.remove, { assignmentId: id })).rejects.toThrow();
    await expect(w.ownerB.query(api.grades.queries.forBatch, { batchId: w.batchId, now: 0 })).rejects.toThrow();
  });
});
