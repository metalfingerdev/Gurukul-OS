import { v } from "convex/values";
import { internal } from "../_generated/api";
import { internalMutation } from "../_generated/server";

const BATCH = 20;

/** Deletes one person's records in one institute, a batch at a time until none are left. */
export const eraseRecords = internalMutation({
  args: { instituteId: v.id("institutes"), userId: v.string() },
  handler: async (ctx, args) => {
    const { instituteId, userId } = args;
    let more = false;
    const take = <T>(rows: T[]) => {
      if (rows.length === BATCH) more = true;
      return rows;
    };

    for (const d of take(await ctx.db.query("doubts").withIndex("by_student", (q) => q.eq("instituteId", instituteId).eq("studentUserId", userId)).take(BATCH))) {
      for (const r of await ctx.db.query("doubtReplies").withIndex("by_doubt", (q) => q.eq("doubtId", d._id)).take(100)) await ctx.db.delete("doubtReplies", r._id);
      for (const s of await ctx.db.query("doubtSupporters").withIndex("by_doubt", (q) => q.eq("doubtId", d._id)).take(500)) await ctx.db.delete("doubtSupporters", s._id);
      if (d.imageId) await ctx.storage.delete(d.imageId);
      await ctx.db.delete("doubts", d._id);
    }
    for (const s of take(await ctx.db.query("doubtSupporters").withIndex("by_student", (q) => q.eq("instituteId", instituteId).eq("studentUserId", userId)).take(BATCH))) {
      const doubt = await ctx.db.get("doubts", s.doubtId);
      if (doubt) await ctx.db.patch("doubts", doubt._id, { supporterCount: Math.max(1, doubt.supporterCount - 1) });
      await ctx.db.delete("doubtSupporters", s._id);
    }
    for (const s of take(await ctx.db.query("homeworkSubmissions").withIndex("by_student", (q) => q.eq("instituteId", instituteId).eq("studentUserId", userId)).take(BATCH))) {
      if (s.imageId) await ctx.storage.delete(s.imageId);
      await ctx.db.delete("homeworkSubmissions", s._id);
    }
    for (const a of take(await ctx.db.query("attempts").withIndex("by_student", (q) => q.eq("instituteId", instituteId).eq("studentUserId", userId)).take(BATCH))) {
      for (const x of await ctx.db.query("attemptAnswers").withIndex("by_attempt", (q) => q.eq("attemptId", a._id)).take(300)) await ctx.db.delete("attemptAnswers", x._id);
      await ctx.db.delete("attempts", a._id);
    }
    for (const c of take(await ctx.db.query("streamComments").withIndex("by_author", (q) => q.eq("instituteId", instituteId).eq("authorId", userId)).take(BATCH))) await ctx.db.delete("streamComments", c._id);
    for (const p of take(await ctx.db.query("streamPosts").withIndex("by_author", (q) => q.eq("instituteId", instituteId).eq("authorId", userId)).take(BATCH))) {
      for (const c of await ctx.db.query("streamComments").withIndex("by_post", (q) => q.eq("postId", p._id)).take(500)) await ctx.db.delete("streamComments", c._id);
      await ctx.db.delete("streamPosts", p._id);
    }
    for (const s of take(await ctx.db.query("assignmentSubmissions").withIndex("by_student", (q) => q.eq("instituteId", instituteId).eq("studentUserId", userId)).take(BATCH))) await ctx.db.delete("assignmentSubmissions", s._id);
    // A conversation is deleted for both people: what is left would only be one side of it
    for (const m of take(await ctx.db.query("threadMembers").withIndex("by_user", (q) => q.eq("instituteId", instituteId).eq("userId", userId)).take(BATCH))) {
      for (const x of await ctx.db.query("messages").withIndex("by_thread", (q) => q.eq("threadId", m.threadId)).take(500)) await ctx.db.delete("messages", x._id);
      for (const x of await ctx.db.query("threadMembers").withIndex("by_thread", (q) => q.eq("threadId", m.threadId)).take(4)) await ctx.db.delete("threadMembers", x._id);
      await ctx.db.delete("threads", m.threadId);
    }
    for (const r of take(await ctx.db.query("messageReports").withIndex("by_reporter", (q) => q.eq("instituteId", instituteId).eq("reporterId", userId)).take(BATCH))) await ctx.db.delete("messageReports", r._id);
    for (const n of take(await ctx.db.query("notifications").withIndex("by_user", (q) => q.eq("instituteId", instituteId).eq("userId", userId)).take(BATCH))) await ctx.db.delete("notifications", n._id);
    for (const f of take(await ctx.db.query("officeFiles").withIndex("by_institute_owner", (q) => q.eq("instituteId", instituteId).eq("ownerId", userId)).take(BATCH))) await ctx.db.delete("officeFiles", f._id);
    for (const r of take(await ctx.db.query("attendance").withIndex("by_student", (q) => q.eq("instituteId", instituteId).eq("studentUserId", userId)).take(BATCH))) await ctx.db.delete("attendance", r._id);
    for (const r of take(await ctx.db.query("enrollments").withIndex("by_institute_student", (q) => q.eq("instituteId", instituteId).eq("studentUserId", userId)).take(BATCH))) await ctx.db.delete("enrollments", r._id);
    for (const r of take(await ctx.db.query("reportLinks").withIndex("by_student", (q) => q.eq("instituteId", instituteId).eq("studentUserId", userId)).take(BATCH))) await ctx.db.delete("reportLinks", r._id);
    for (const r of take(await ctx.db.query("guardianRequests").withIndex("by_student", (q) => q.eq("instituteId", instituteId).eq("studentUserId", userId)).take(BATCH))) await ctx.db.delete("guardianRequests", r._id);
    for (const r of take(await ctx.db.query("guardianships").withIndex("by_institute_student", (q) => q.eq("instituteId", instituteId).eq("studentUserId", userId)).take(BATCH))) await ctx.db.delete("guardianships", r._id);
    for (const r of take(await ctx.db.query("guardianships").withIndex("by_institute_parent", (q) => q.eq("instituteId", instituteId).eq("parentUserId", userId)).take(BATCH))) await ctx.db.delete("guardianships", r._id);
    for (const r of take(await ctx.db.query("batchStaff").withIndex("by_institute_user", (q) => q.eq("instituteId", instituteId).eq("userId", userId)).take(BATCH))) await ctx.db.delete("batchStaff", r._id);
    for (const r of take(await ctx.db.query("memberships").withIndex("by_institute_user", (q) => q.eq("instituteId", instituteId).eq("userId", userId)).take(BATCH))) await ctx.db.delete("memberships", r._id);

    if (more) await ctx.scheduler.runAfter(0, internal.privacy.internal.eraseRecords, args);
  },
});
