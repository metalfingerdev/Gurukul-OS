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

describe("class stream", () => {
  it("lets a teacher post, a student comment, and keeps students from posting until allowed", async () => {
    const w = await setupClass();
    const postId = await w.inA.educator.mutation(api.stream.mutations.post, { batchId: w.batchId, kind: "post", bodyMd: "Read chapter 2" });
    await w.inA.student.mutation(api.stream.mutations.comment, { postId, bodyMd: "Done" });

    await expect(w.inA.student.mutation(api.stream.mutations.post, { batchId: w.batchId, kind: "post", bodyMd: "hi" })).rejects.toThrow("Not allowed");
    await w.inA.educator.mutation(api.stream.mutations.setStudentsCanPost, { batchId: w.batchId, allowed: true });
    await w.inA.student.mutation(api.stream.mutations.post, { batchId: w.batchId, kind: "post", bodyMd: "Question" });
    await expect(w.inA.student.mutation(api.stream.mutations.post, { batchId: w.batchId, kind: "material", bodyMd: "x" })).rejects.toThrow("Not allowed");

    const seen = await w.inA.student.query(api.stream.queries.list, { batchId: w.batchId });
    expect(seen.items).toHaveLength(2);
    expect(seen.items.find((i) => i.bodyMd === "Read chapter 2")?.comments).toHaveLength(1);
    expect(seen.canModerate).toBe(false);
  });

  it("refuses non-http links and Office files that are not the author's", async () => {
    const w = await setupClass();
    await expect(
      w.inA.educator.mutation(api.stream.mutations.post, { batchId: w.batchId, kind: "post", bodyMd: "x", links: [{ label: "bad", url: "javascript:alert(1)" }] }),
    ).rejects.toThrow("http");
    const theirs = await w.inA.owner.mutation(api.office.files.create, { instituteId: w.a, kind: "doc", title: "Private" });
    await expect(
      w.inA.educator.mutation(api.stream.mutations.post, { batchId: w.batchId, kind: "post", bodyMd: "x", officeFileIds: [theirs] }),
    ).rejects.toThrow("Not found");
  });

  it("is invisible to other institutes, to parents without a child in it, and to unenrolled students", async () => {
    const w = await setupClass();
    await w.inA.educator.mutation(api.stream.mutations.post, { batchId: w.batchId, kind: "post", bodyMd: "secret" });
    await expect(w.ownerB.query(api.stream.queries.list, { batchId: w.batchId })).rejects.toThrow();
    await expect(w.outsider.query(api.stream.queries.list, { batchId: w.batchId })).rejects.toThrow();
    await expect(w.inA.parent.query(api.stream.queries.list, { batchId: w.batchId })).rejects.toThrow("Not allowed");
    await expect(w.ownerB.mutation(api.stream.mutations.post, { batchId: w.batchId, kind: "post", bodyMd: "x" })).rejects.toThrow();
  });
});
