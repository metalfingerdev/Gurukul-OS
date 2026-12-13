import { v } from "convex/values";
import { query } from "../_generated/server";
import type { Doc } from "../_generated/dataModel";
import { getInInstitute, requireMember } from "../model/access";
import { readableBatchIds, requireBatch } from "../model/batches";
import { namesOf } from "../model/people";

/** Weekly classes of a batch. */
export const weekly = query({
  args: { batchId: v.id("batches") },
  handler: async (ctx, { batchId }) => {
    await requireBatch(ctx, batchId, "read");
    return ctx.db
      .query("schedules")
      .withIndex("by_batch", (q) => q.eq("batchId", batchId))
      .take(50);
  },
});

/**
 * Sessions between two times in the batches the caller can see (F-08). The page passes the range,
 * since queries can't read the clock.
 */
export const sessions = query({
  args: { instituteId: v.id("institutes"), from: v.number(), to: v.number(), batchId: v.optional(v.id("batches")) },
  handler: async (ctx, { instituteId, from, to, batchId }) => {
    const { userId, roles } = await requireMember(ctx, instituteId, "institute.read");
    const readable = await readableBatchIds(ctx, instituteId, userId, roles);
    let rows: Doc<"sessions">[] = [];
    if (batchId) {
      await requireBatch(ctx, batchId, "read");
      rows = await ctx.db
        .query("sessions")
        .withIndex("by_batch_start", (q) => q.eq("batchId", batchId).gte("startsAt", from).lt("startsAt", to))
        .take(300);
    } else if (readable === "all") {
      rows = await ctx.db
        .query("sessions")
        .withIndex("by_institute_start", (q) => q.eq("instituteId", instituteId).gte("startsAt", from).lt("startsAt", to))
        .take(500);
    } else {
      for (const id of readable) {
        rows.push(
          ...(await ctx.db
            .query("sessions")
            .withIndex("by_batch_start", (q) => q.eq("batchId", id).gte("startsAt", from).lt("startsAt", to))
            .take(100)),
        );
      }
      rows.sort((a, b) => a.startsAt - b.startsAt);
    }
    const batchNames = new Map<string, string>();
    for (const id of new Set(rows.map((r) => r.batchId))) {
      batchNames.set(id, (await ctx.db.get("batches", id))?.name ?? "");
    }
    const educators = await namesOf(ctx, rows.flatMap((r) => (r.educatorUserId ? [r.educatorUserId] : [])));
    return rows.map((r) => ({
      ...r,
      batchName: batchNames.get(r.batchId)!,
      educatorName: r.educatorUserId ? educators.get(r.educatorUserId) : undefined,
    }));
  },
});

/** One session, with whether the caller can mark attendance or edit it. */
export const session = query({
  args: { instituteId: v.id("institutes"), sessionId: v.id("sessions") },
  handler: async (ctx, { instituteId, sessionId }) => {
    const s = await getInInstitute(ctx, "sessions", sessionId, instituteId);
    const { batch } = await requireBatch(ctx, s.batchId, "read");
    let canAssist = true;
    let canTeach = true;
    await requireBatch(ctx, s.batchId, "assist").catch(() => (canAssist = false));
    await requireBatch(ctx, s.batchId, "teach").catch(() => (canTeach = false));
    return { ...s, batchName: batch.name, canAssist, canTeach };
  },
});

/**
 * The class to show a Join button for: an online session that starts within 10 minutes or is under
 * way, otherwise the next session. `now` is passed in (rounded to the minute) so the query stays
 * deterministic.
 */
export const live = query({
  args: { batchId: v.id("batches"), now: v.number() },
  handler: async (ctx, { batchId, now }) => {
    await requireBatch(ctx, batchId, "read");
    const upcoming = await ctx.db
      .query("sessions")
      .withIndex("by_batch_start", (q) => q.eq("batchId", batchId).gte("startsAt", now - 12 * 60 * 60 * 1000))
      .take(40);
    const open = upcoming.filter((s) => !s.cancelled && now < s.startsAt + s.durationMin * 60000);
    const s = open[0];
    if (!s) return null;
    const joinable = s.mode === "online" && s.location.startsWith("https://") && now >= s.startsAt - 10 * 60000;
    return {
      sessionId: s._id,
      subject: s.subject,
      startsAt: s.startsAt,
      durationMin: s.durationMin,
      mode: s.mode,
      underway: now >= s.startsAt,
      join: joinable ? s.location : null,
    };
  },
});
