import { ConvexError, v } from "convex/values";
import { mutation, type MutationCtx } from "../_generated/server";
import { activeRoles, getInInstitute, requireMember, text } from "../model/access";
import { audit } from "../model/audit";
import { requireBatch } from "../model/batches";
import { isIsoDate } from "../model/compliance";
import { newCode } from "../model/tokens";

const details = {
  name: v.string(),
  exam: v.optional(v.string()),
  subjects: v.array(v.string()),
  startDate: v.optional(v.string()),
  endDate: v.optional(v.string()),
  capacity: v.optional(v.number()),
};

const clean = (args: {
  name: string;
  exam?: string;
  subjects: string[];
  startDate?: string;
  endDate?: string;
  capacity?: number;
}) => {
  for (const d of [args.startDate, args.endDate]) {
    if (d && !isIsoDate(d)) throw new ConvexError("Dates must be real dates");
  }
  if (args.startDate && args.endDate && args.endDate < args.startDate) {
    throw new ConvexError("The end date is before the start date");
  }
  if (args.capacity !== undefined && (!Number.isInteger(args.capacity) || args.capacity < 1)) {
    throw new ConvexError("Capacity must be a whole number above 0");
  }
  const subjects = [...new Set(args.subjects.map((s) => s.trim()).filter(Boolean))];
  if (subjects.length > 20) throw new ConvexError("Too many subjects");
  return {
    name: text(args.name, "Name", 100),
    exam: args.exam?.trim() ? text(args.exam, "Exam", 50) : undefined,
    subjects: subjects.map((s) => text(s, "Subject", 50)),
    startDate: args.startDate || undefined,
    endDate: args.endDate || undefined,
    capacity: args.capacity,
  };
};

const uniqueCode = async (ctx: MutationCtx) => {
  for (let i = 0; i < 5; i++) {
    const code = newCode();
    const taken = await ctx.db
      .query("batches")
      .withIndex("by_inviteCode", (q) => q.eq("inviteCode", code))
      .first();
    if (!taken) return code;
  }
  throw new ConvexError("Couldn't make a code. Try again.");
};

export const create = mutation({
  args: { instituteId: v.id("institutes"), ...details },
  handler: async (ctx, { instituteId, ...args }) => {
    const { userId } = await requireMember(ctx, instituteId, "batches.create");
    const batchId = await ctx.db.insert("batches", {
      instituteId,
      ...clean(args),
      inviteCode: await uniqueCode(ctx),
      archived: false,
    });
    await audit(ctx, { instituteId, actorUserId: userId, action: "batch.create", entityType: "batch", entityId: batchId });
    return batchId;
  },
});

/** Owner, admin, or an educator assigned to the batch. Archived batches are read-only. */
export const update = mutation({
  args: { batchId: v.id("batches"), ...details },
  handler: async (ctx, { batchId, ...args }) => {
    const { batch } = await requireBatch(ctx, batchId, "teach");
    if (batch.archived) throw new ConvexError("This batch is archived");
    await ctx.db.patch("batches", batchId, clean(args));
  },
});

export const setArchived = mutation({
  args: { batchId: v.id("batches"), archived: v.boolean() },
  handler: async (ctx, { batchId, archived }) => {
    const { batch, userId } = await requireBatch(ctx, batchId, "manage");
    await ctx.db.patch("batches", batchId, { archived });
    await audit(ctx, {
      instituteId: batch.instituteId,
      actorUserId: userId,
      action: archived ? "batch.archive" : "batch.unarchive",
      entityType: "batch",
      entityId: batchId,
    });
  },
});

/** A new join code; the old one stops working at once. */
export const rotateCode = mutation({
  args: { batchId: v.id("batches") },
  handler: async (ctx, { batchId }) => {
    await requireBatch(ctx, batchId, "manage");
    await ctx.db.patch("batches", batchId, { inviteCode: await uniqueCode(ctx) });
  },
});

/** Assigns an educator or assistant of the institute to the batch, optionally for one subject. */
export const assignStaff = mutation({
  args: { batchId: v.id("batches"), userId: v.string(), subject: v.optional(v.string()) },
  handler: async (ctx, { batchId, userId, subject }) => {
    const { batch } = await requireBatch(ctx, batchId, "manage");
    const roles = await activeRoles(ctx, batch.instituteId, userId);
    if (!roles.includes("educator") && !roles.includes("assistant")) {
      throw new ConvexError("Only educators and assistants can be assigned");
    }
    const existing = await ctx.db
      .query("batchStaff")
      .withIndex("by_batch", (q) => q.eq("batchId", batchId))
      .take(100);
    const s = subject?.trim() || undefined;
    if (existing.some((e) => e.userId === userId && e.subject === s)) return;
    await ctx.db.insert("batchStaff", { instituteId: batch.instituteId, batchId, userId, subject: s });
  },
});

export const unassignStaff = mutation({
  args: { instituteId: v.id("institutes"), batchStaffId: v.id("batchStaff") },
  handler: async (ctx, { instituteId, batchStaffId }) => {
    await requireMember(ctx, instituteId, "batches.manage");
    await getInInstitute(ctx, "batchStaff", batchStaffId, instituteId);
    await ctx.db.delete("batchStaff", batchStaffId);
  },
});

/** Removes a student from a batch (they keep their history). */
export const removeStudent = mutation({
  args: { instituteId: v.id("institutes"), enrollmentId: v.id("enrollments") },
  handler: async (ctx, { instituteId, enrollmentId }) => {
    const { userId } = await requireMember(ctx, instituteId, "batches.manage");
    await getInInstitute(ctx, "enrollments", enrollmentId, instituteId);
    await ctx.db.patch("enrollments", enrollmentId, { status: "left" });
    await audit(ctx, { instituteId, actorUserId: userId, action: "enrollment.remove", entityType: "enrollment", entityId: enrollmentId });
  },
});
