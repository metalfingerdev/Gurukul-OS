import { v } from "convex/values";
import { ConvexError } from "convex/values";
import { query } from "../_generated/server";
import { requireMember } from "../model/access";
import { isStaffUser } from "../model/messaging";
import { namesOf } from "../model/people";

const STAFF = ["owner", "admin", "educator", "assistant"] as const;
const ALL = [...STAFF, "student", "parent"] as const;

/** People the caller may start a conversation with: everyone for staff, only staff for the rest. */
export const recipients = query({
  args: { instituteId: v.id("institutes") },
  handler: async (ctx, { instituteId }) => {
    const { userId } = await requireMember(ctx, instituteId, "messages.use");
    const roles = (await isStaffUser(ctx, instituteId, userId)) ? ALL : STAFF;
    const rows = [];
    for (const role of roles) {
      const found = await ctx.db.query("memberships").withIndex("by_institute_role", (q) => q.eq("instituteId", instituteId).eq("role", role)).take(300);
      rows.push(...found.filter((m) => m.status === "active" && m.userId !== userId));
    }
    const names = await namesOf(ctx, rows.map((m) => m.userId));
    const seen = new Set<string>();
    return rows
      .filter((m) => !seen.has(m.userId) && seen.add(m.userId))
      .map((m) => ({ userId: m.userId, name: names.get(m.userId)!, role: m.role }))
      .sort((a, b) => a.name.localeCompare(b.name));
  },
});

/** The caller's conversations, newest first, with an unread flag. */
export const list = query({
  args: { instituteId: v.id("institutes") },
  handler: async (ctx, { instituteId }) => {
    const { userId } = await requireMember(ctx, instituteId, "messages.use");
    const mine = await ctx.db.query("threadMembers").withIndex("by_user", (q) => q.eq("instituteId", instituteId).eq("userId", userId)).take(200);
    const out = [];
    for (const m of mine) {
      const thread = await ctx.db.get("threads", m.threadId);
      if (!thread) continue;
      const others = await ctx.db.query("threadMembers").withIndex("by_thread", (q) => q.eq("threadId", m.threadId)).take(4);
      const last = await ctx.db.query("messages").withIndex("by_thread", (q) => q.eq("threadId", m.threadId)).order("desc").first();
      out.push({ threadId: thread._id, otherId: others.find((o) => o.userId !== userId)?.userId ?? "", lastAt: thread.lastMessageAt, preview: last?.bodyMd.slice(0, 80) ?? "", unread: thread.lastMessageAt > m.lastReadAt && last?.authorId !== userId });
    }
    const names = await namesOf(ctx, out.map((o) => o.otherId));
    return out.map((o) => ({ ...o, name: names.get(o.otherId) ?? "Unknown" })).sort((a, b) => b.lastAt - a.lastAt);
  },
});

export const get = query({
  args: { instituteId: v.id("institutes"), threadId: v.id("threads") },
  handler: async (ctx, { instituteId, threadId }) => {
    const { userId } = await requireMember(ctx, instituteId, "messages.use");
    const thread = await ctx.db.get("threads", threadId);
    const members = thread && thread.instituteId === instituteId ? await ctx.db.query("threadMembers").withIndex("by_thread", (q) => q.eq("threadId", threadId)).take(4) : [];
    if (!members.some((m) => m.userId === userId)) throw new ConvexError("Not found");
    const rows = (await ctx.db.query("messages").withIndex("by_thread", (q) => q.eq("threadId", threadId)).order("desc").take(200)).reverse();
    const otherId = members.find((m) => m.userId !== userId)!.userId;
    const names = await namesOf(ctx, [otherId, userId]);
    return {
      other: names.get(otherId)!,
      messages: rows.map((m) => ({ _id: m._id, mine: m.authorId === userId, bodyMd: m.bodyMd, at: m._creationTime })),
    };
  },
});

/** Reported messages, for owners and admins. */
export const reports = query({
  args: { instituteId: v.id("institutes") },
  handler: async (ctx, { instituteId }) => {
    await requireMember(ctx, instituteId, "members.manage");
    const rows = await ctx.db.query("messageReports").withIndex("by_institute", (q) => q.eq("instituteId", instituteId)).order("desc").take(50);
    const out = [];
    for (const r of rows) {
      const m = await ctx.db.get("messages", r.messageId);
      out.push({ _id: r._id, reason: r.reason, at: r._creationTime, bodyMd: m?.bodyMd ?? "(deleted)", author: m?.authorId ?? "", reporter: r.reporterId });
    }
    const names = await namesOf(ctx, out.flatMap((o) => [o.author, o.reporter]).filter(Boolean));
    return out.map((o) => ({ ...o, author: names.get(o.author) ?? "Unknown", reporter: names.get(o.reporter) ?? "Unknown" }));
  },
});
