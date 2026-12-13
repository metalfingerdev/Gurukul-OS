import { v } from "convex/values";
import { query } from "../_generated/server";
import { authComponent } from "../auth";
import { requireMember, requireUser } from "../model/access";
import { namesOf } from "../model/people";

export const mine = query({
  args: {},
  handler: async (ctx) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) return [];
    return ctx.db
      .query("dataRequests")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .order("desc")
      .take(50);
  },
});

/** Requests sent to the institute, open ones first, with how long each has waited (owner). */
export const forInstitute = query({
  args: { instituteId: v.id("institutes") },
  handler: async (ctx, { instituteId }) => {
    await requireMember(ctx, instituteId, "dataRequests.manage");
    const rows = [];
    for (const status of ["open", "in_progress", "done", "rejected"] as const) {
      rows.push(
        ...(await ctx.db
          .query("dataRequests")
          .withIndex("by_institute_status", (q) => q.eq("instituteId", instituteId).eq("status", status))
          .order("desc")
          .take(100)),
      );
    }
    const names = await namesOf(ctx, rows.map((r) => r.userId));
    return rows.map((r) => ({ ...r, requesterName: names.get(r.userId)! }));
  },
});

/** Everything GurukulOS holds that is linked to the caller, as one JSON document (F-13). */
export const exportMine = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const id = user._id;
    const memberships = await ctx.db.query("memberships").withIndex("by_user", (q) => q.eq("userId", id)).take(200);
    const institutes = [...new Set(memberships.map((m) => m.instituteId))];
    const perInstitute = [];
    for (const instituteId of institutes) {
      const enrollments = await ctx.db.query("enrollments").withIndex("by_institute_student", (q) => q.eq("instituteId", instituteId).eq("studentUserId", id)).take(100);
      const attendance = await ctx.db.query("attendance").withIndex("by_student", (q) => q.eq("instituteId", instituteId).eq("studentUserId", id)).take(5000);
      const invoices = await ctx.db.query("invoices").withIndex("by_student", (q) => q.eq("instituteId", instituteId).eq("studentUserId", id)).take(500);
      const guardianOf = await ctx.db.query("guardianships").withIndex("by_institute_parent", (q) => q.eq("instituteId", instituteId).eq("parentUserId", id)).take(20);
      const guardians = await ctx.db.query("guardianships").withIndex("by_institute_student", (q) => q.eq("instituteId", instituteId).eq("studentUserId", id)).take(20);
      const streamPosts = await ctx.db.query("streamPosts").withIndex("by_author", (q) => q.eq("instituteId", instituteId).eq("authorId", id)).take(500);
      const streamComments = await ctx.db.query("streamComments").withIndex("by_author", (q) => q.eq("instituteId", instituteId).eq("authorId", id)).take(1000);
      const assignmentSubmissions = await ctx.db.query("assignmentSubmissions").withIndex("by_student", (q) => q.eq("instituteId", instituteId).eq("studentUserId", id)).take(1000);
      const messages = await ctx.db.query("messages").withIndex("by_author", (q) => q.eq("instituteId", instituteId).eq("authorId", id)).take(2000);
      const officeFiles = await ctx.db.query("officeFiles").withIndex("by_institute_owner", (q) => q.eq("instituteId", instituteId).eq("ownerId", id)).take(500);
      perInstitute.push({ instituteId, enrollments, attendance, invoices, guardianOf, guardians, streamPosts, streamComments, assignmentSubmissions, messages, officeFiles });
    }
    return {
      exportedFor: { name: user.name, email: user.email, phoneNumber: user.phoneNumber ?? null },
      profile: await ctx.db.query("profiles").withIndex("by_userId", (q) => q.eq("userId", id)).unique(),
      memberships,
      consents: await ctx.db.query("consents").withIndex("by_user", (q) => q.eq("subjectUserId", id)).take(500),
      dataRequests: await ctx.db.query("dataRequests").withIndex("by_user", (q) => q.eq("userId", id)).take(100),
      institutes: perInstitute,
    };
  },
});
