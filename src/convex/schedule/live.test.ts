import { describe, expect, it } from "vitest";
import { api } from "../_generated/api";
import { world } from "../harness.testutils";

describe("live class links", () => {
  it("stores only https meeting links and shows Join only from 10 minutes before", async () => {
    const w = await world();
    const batchId = await w.t.run((ctx) =>
      ctx.db.insert("batches", { instituteId: w.a, name: "9A", subjects: [], inviteCode: "ABCDEFGH", archived: false }),
    );
    await w.t.run((ctx) => ctx.db.insert("enrollments", { instituteId: w.a, batchId, studentUserId: w.inA.student.userId, status: "active" }));
    const add = (location: string, date = "2030-01-07") =>
      w.inA.owner.mutation(api.schedule.mutations.addSession, { batchId, date, startTime: "10:00", durationMin: 60, subject: "Physics", mode: "online", location });
    await expect(add("javascript:alert(1)")).rejects.toThrow("https://");
    await expect(add("http://plain.example")).rejects.toThrow("https://");
    await add("https://meet.example/abc");

    const start = new Date("2030-01-07T10:00:00+05:30").getTime();
    const early = await w.inA.student.query(api.schedule.queries.live, { batchId, now: start - 30 * 60000 });
    expect(early?.join).toBeNull();
    const soon = await w.inA.student.query(api.schedule.queries.live, { batchId, now: start - 5 * 60000 });
    expect(soon?.join).toBe("https://meet.example/abc");
    expect(await w.inA.student.query(api.schedule.queries.live, { batchId, now: start + 2 * 60 * 60000 })).toBeNull();
    await expect(w.ownerB.query(api.schedule.queries.live, { batchId, now: start })).rejects.toThrow();
  });
});
