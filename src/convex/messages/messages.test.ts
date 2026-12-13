import { describe, expect, it } from "vitest";
import { api } from "../_generated/api";
import { world } from "../harness.testutils";

describe("messages", () => {
  it("lets staff and students talk, but never student to student or student to parent", async () => {
    const w = await world();
    const student2 = await w.signIn("student2");
    await w.addMember(w.a, student2.userId, "student");
    const send = (from: typeof w.inA.student, to: string) =>
      from.mutation(api.messages.mutations.start, { instituteId: w.a, toUserId: to, bodyMd: "hello" });

    const t = await send(w.inA.student, w.inA.educator.userId);
    await w.inA.educator.mutation(api.messages.mutations.send, { instituteId: w.a, threadId: t, bodyMd: "reply" });
    await send(w.inA.parent, w.inA.educator.userId);
    await send(w.inA.educator, w.inA.parent.userId);

    await expect(send(w.inA.student, student2.userId)).rejects.toThrow("Not allowed");
    await expect(send(w.inA.student, w.inA.parent.userId)).rejects.toThrow("Not allowed");
    await expect(send(w.inA.parent, student2.userId)).rejects.toThrow("Not allowed");

    const names = (await w.inA.student.query(api.messages.queries.recipients, { instituteId: w.a })).map((p) => p.role);
    expect(names.every((r) => ["owner", "admin", "educator", "assistant"].includes(r))).toBe(true);
  });

  it("keeps a conversation private, flags unread and notifies", async () => {
    const w = await world();
    const t = await w.inA.student.mutation(api.messages.mutations.start, { instituteId: w.a, toUserId: w.inA.educator.userId, bodyMd: "doubt" });
    const mine = await w.inA.educator.query(api.messages.queries.list, { instituteId: w.a });
    expect(mine[0].unread).toBe(true);
    const note = await w.inA.educator.query(api.notifications.queries.list, { instituteId: w.a });
    expect(note.unread).toBe(1);

    await expect(w.inA.parent.query(api.messages.queries.get, { instituteId: w.a, threadId: t })).rejects.toThrow("Not found");
    await expect(w.inA.owner.query(api.messages.queries.get, { instituteId: w.a, threadId: t })).rejects.toThrow("Not found");
    await expect(w.ownerB.query(api.messages.queries.get, { instituteId: w.a, threadId: t })).rejects.toThrow();
    await expect(w.ownerB.mutation(api.messages.mutations.start, { instituteId: w.a, toUserId: w.inA.educator.userId, bodyMd: "x" })).rejects.toThrow();
    await expect(w.inA.educator.mutation(api.messages.mutations.start, { instituteId: w.a, toUserId: w.ownerB.userId, bodyMd: "x" })).rejects.toThrow("Not found");

    await w.inA.educator.mutation(api.messages.mutations.markRead, { instituteId: w.a, threadId: t });
    expect((await w.inA.educator.query(api.messages.queries.list, { instituteId: w.a }))[0].unread).toBe(false);
  });

  it("lets a participant report a message and only managers read reports", async () => {
    const w = await world();
    const t = await w.inA.educator.mutation(api.messages.mutations.start, { instituteId: w.a, toUserId: w.inA.student.userId, bodyMd: "hi" });
    const msg = (await w.inA.student.query(api.messages.queries.get, { instituteId: w.a, threadId: t })).messages[0];
    await w.inA.student.mutation(api.messages.mutations.report, { instituteId: w.a, messageId: msg._id, reason: "rude" });
    expect(await w.inA.owner.query(api.messages.queries.reports, { instituteId: w.a })).toHaveLength(1);
    await expect(w.inA.student.query(api.messages.queries.reports, { instituteId: w.a })).rejects.toThrow("Not allowed");
    await expect(w.inA.parent.mutation(api.messages.mutations.report, { instituteId: w.a, messageId: msg._id, reason: "x" })).rejects.toThrow("Not found");
  });
});
