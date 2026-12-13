import { ConvexError, v } from "convex/values";
import { mutation } from "../_generated/server";
import type { Doc } from "../_generated/dataModel";
import { getInInstitute, text } from "../model/access";
import { requireBatch } from "../model/batches";
import { isIsoDate } from "../model/compliance";
import { generateSessions } from "../model/schedule";
import { isTime, zonedToUtc } from "../model/time";
import { sessionMode } from "../model/validators";

const slot = {
  durationMin: v.number(),
  subject: v.string(),
  educatorUserId: v.optional(v.string()),
  mode: sessionMode,
  location: v.string(),
};

const checkSlot = (args: { startTime: string; durationMin: number; subject: string; location: string; mode: "offline" | "online" }) => {
  if (!isTime(args.startTime)) throw new ConvexError("Time must be HH:MM");
  if (!Number.isInteger(args.durationMin) || args.durationMin < 10 || args.durationMin > 600) {
    throw new ConvexError("Duration must be 10 to 600 minutes");
  }
  const location = text(args.location, "Room or link", 300, 0);
  // An online class's "location" is opened as a link, so only https addresses are stored
  if (args.mode === "online" && location && !/^https:\/\//i.test(location)) {
    throw new ConvexError("The meeting link must start with https://");
  }
  return { subject: text(args.subject, "Subject", 50), location };
};

/** A weekly class (F-08). Sessions for the next 12 weeks are created at once. */
export const addWeekly = mutation({
  args: { batchId: v.id("batches"), weekday: v.number(), startTime: v.string(), ...slot },
  handler: async (ctx, args) => {
    const { batch, institute } = await requireBatch(ctx, args.batchId, "teach");
    if (!Number.isInteger(args.weekday) || args.weekday < 0 || args.weekday > 6) {
      throw new ConvexError("Pick a day of the week");
    }
    const checked = checkSlot(args);
    const schedule: Omit<Doc<"schedules">, "_id" | "_creationTime"> = {
      instituteId: batch.instituteId,
      batchId: batch._id,
      weekday: args.weekday,
      startTime: args.startTime,
      durationMin: args.durationMin,
      educatorUserId: args.educatorUserId,
      mode: args.mode,
      ...checked,
    };
    const scheduleId = await ctx.db.insert("schedules", schedule);

    await generateSessions(ctx, (await ctx.db.get("schedules", scheduleId))!, institute.timezone, 0, Date.now());
    return scheduleId;
  },
});

/** Removes a weekly class and its future sessions. Past sessions and their attendance stay. */
export const removeWeekly = mutation({
  args: { instituteId: v.id("institutes"), scheduleId: v.id("schedules") },
  handler: async (ctx, { instituteId, scheduleId }) => {
    const schedule = await getInInstitute(ctx, "schedules", scheduleId, instituteId);
    await requireBatch(ctx, schedule.batchId, "teach");
    const future = await ctx.db
      .query("sessions")
      .withIndex("by_schedule_start", (q) => q.eq("scheduleId", scheduleId).gt("startsAt", Date.now()))
      .take(200);
    for (const s of future) await ctx.db.delete("sessions", s._id);
    await ctx.db.delete("schedules", scheduleId);
  },
});

/** A one-off class on a date. */
export const addSession = mutation({
  args: { batchId: v.id("batches"), date: v.string(), startTime: v.string(), ...slot },
  handler: async (ctx, args) => {
    const { batch, institute } = await requireBatch(ctx, args.batchId, "teach");
    if (!isIsoDate(args.date)) throw new ConvexError("Pick a date");
    const checked = checkSlot(args);
    return ctx.db.insert("sessions", {
      instituteId: batch.instituteId,
      batchId: batch._id,
      startsAt: zonedToUtc(args.date, args.startTime, institute.timezone),
      durationMin: args.durationMin,
      subject: checked.subject,
      educatorUserId: args.educatorUserId,
      mode: args.mode,
      location: checked.location,
      cancelled: false,
    });
  },
});

export const setCancelled = mutation({
  args: { instituteId: v.id("institutes"), sessionId: v.id("sessions"), cancelled: v.boolean() },
  handler: async (ctx, { instituteId, sessionId, cancelled }) => {
    const session = await getInInstitute(ctx, "sessions", sessionId, instituteId);
    await requireBatch(ctx, session.batchId, "teach");
    await ctx.db.patch("sessions", sessionId, { cancelled });
  },
});

