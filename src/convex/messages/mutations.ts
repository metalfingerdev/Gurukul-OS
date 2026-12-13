import { ConvexError, v } from "convex/values";
import { mutation, type MutationCtx } from "../_generated/server";
import type { Id } from "../_generated/dataModel";
import { getInInstitute, requireMember, text } from "../model/access";
import { notify, pairKey, requireCanMessage } from "../model/messaging";
import { namesOf } from "../model/people";

const deliver = async (
  ctx: MutationCtx,
  instituteId: Id<"institutes">,
  threadId: Id<"threads">,
  from: string,
  to: string,
  bodyMd: string,
) => {
  const now = Date.now();
  await ctx.db.insert("messages", { instituteId, threadId, authorId: from, bodyMd: text(bodyMd, "Message", 3000) });
  await ctx.db.patch("threads", threadId, { lastMessageAt: now });
  const mine = await ctx.db.query("threadMembers").withIndex("by_thread", (q) => q.eq("threadId", threadId)).take(4);
  for (const m of mine) if (m.userId === from) await ctx.db.patch("threadMembers", m._id, { lastReadAt: now });
  const name = (await namesOf(ctx, [from])).get(from)!;
  await notify(ctx, { instituteId, userId: to, title: `New message from ${name}`, link: `/i/${instituteId}/messages/${threadId}` });
};

/** Starts a conversation (or continues the existing one) with someone the caller may message. */
export const start = mutation({
  args: { instituteId: v.id("institutes"), toUserId: v.string(), bodyMd: v.string() },
  handler: async (ctx, { instituteId, toUserId, bodyMd }) => {
    const { userId } = await requireMember(ctx, instituteId, "messages.use");
    await requireCanMessage(ctx, instituteId, userId, toUserId);
    const key = pairKey(userId, toUserId);
    let thread = await ctx.db.query("threads").withIndex("by_pair", (q) => q.eq("instituteId", instituteId).eq("pairKey", key)).first();
    if (!thread) {
      const id = await ctx.db.insert("threads", { instituteId, pairKey: key, lastMessageAt: Date.now() });
      for (const u of [userId, toUserId]) await ctx.db.insert("threadMembers", { instituteId, threadId: id, userId: u, lastReadAt: u === userId ? Date.now() : 0 });
      thread = (await ctx.db.get("threads", id))!;
    }
    await deliver(ctx, instituteId, thread._id, userId, toUserId, bodyMd);
    return thread._id;
  },
});

const participant = async (ctx: MutationCtx, instituteId: Id<"institutes">, threadId: Id<"threads">, userId: string) => {
  const thread = await getInInstitute(ctx, "threads", threadId, instituteId);
  const members = await ctx.db.query("threadMembers").withIndex("by_thread", (q) => q.eq("threadId", threadId)).take(4);
  if (!members.some((m) => m.userId === userId)) throw new ConvexError("Not found");
  return { thread, members };
};

export const send = mutation({
  args: { instituteId: v.id("institutes"), threadId: v.id("threads"), bodyMd: v.string() },
  handler: async (ctx, { instituteId, threadId, bodyMd }) => {
    const { userId } = await requireMember(ctx, instituteId, "messages.use");
    const { members } = await participant(ctx, instituteId, threadId, userId);
    const other = members.find((m) => m.userId !== userId)!.userId;
    await requireCanMessage(ctx, instituteId, userId, other);
    await deliver(ctx, instituteId, threadId, userId, other, bodyMd);
  },
});

export const markRead = mutation({
  args: { instituteId: v.id("institutes"), threadId: v.id("threads") },
  handler: async (ctx, { instituteId, threadId }) => {
    const { userId } = await requireMember(ctx, instituteId, "messages.use");
    const { members } = await participant(ctx, instituteId, threadId, userId);
    const me = members.find((m) => m.userId === userId)!;
    await ctx.db.patch("threadMembers", me._id, { lastReadAt: Date.now() });
  },
});

/** Anyone in a conversation can report a message; owners and admins review reports. */
export const report = mutation({
  args: { instituteId: v.id("institutes"), messageId: v.id("messages"), reason: v.string() },
  handler: async (ctx, { instituteId, messageId, reason }) => {
    const { userId } = await requireMember(ctx, instituteId, "messages.use");
    const m = await getInInstitute(ctx, "messages", messageId, instituteId);
    await participant(ctx, instituteId, m.threadId, userId);
    await ctx.db.insert("messageReports", { instituteId, messageId, reporterId: userId, reason: text(reason, "Reason", 500) });
  },
});
