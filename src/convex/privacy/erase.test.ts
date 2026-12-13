import { expect, test, vi } from "vitest";
import { api } from "../_generated/api";
import { world } from "../harness.testutils";

test("erasure removes the student's records, keeps the audit row, and is closed to other institutes", async () => {
  vi.useFakeTimers();
  const { t, a, b, inA, ownerB } = await world();
  const student = inA.student;
  const batchId = await t.run((ctx) =>
    ctx.db.insert("batches", { instituteId: a, name: "B", exam: "JEE", subjects: [], inviteCode: "x", archived: false }),
  );
  await t.run((ctx) => ctx.db.insert("enrollments", { instituteId: a, batchId, studentUserId: student.userId, status: "active" }));
  await student.mutation(api.messages.mutations.start, { instituteId: a, toUserId: inA.educator.userId, bodyMd: "private" });
  await student.mutation(api.office.files.create, { instituteId: a, kind: "note", title: "mine" });
  const requestId = await student.mutation(api.privacy.mutations.createRequest, { instituteId: a, type: "erasure", details: "please" });

  await expect(ownerB.mutation(api.privacy.mutations.erase, { instituteId: b, requestId })).rejects.toThrow("Not found");
  await expect(ownerB.mutation(api.privacy.mutations.erase, { instituteId: a, requestId })).rejects.toThrow("Not found");

  await inA.owner.mutation(api.privacy.mutations.erase, { instituteId: a, requestId });
  await t.finishAllScheduledFunctions(vi.runAllTimers);

  const left = await t.run(async (ctx) => ({
    enrollments: await ctx.db.query("enrollments").take(5),
    memberships: (await ctx.db.query("memberships").take(20)).filter((m) => m.userId === student.userId),
    messages: await ctx.db.query("messages").take(5),
    threads: await ctx.db.query("threads").take(5),
    files: await ctx.db.query("officeFiles").take(5),
    audit: (await ctx.db.query("auditLog").take(20)).map((r) => r.action),
  }));
  expect(left.enrollments).toEqual([]);
  expect(left.memberships).toEqual([]);
  expect([left.messages, left.threads, left.files]).toEqual([[], [], []]);
  expect(left.audit).toContain("dataRequest.erase");
  vi.useRealTimers();
});
