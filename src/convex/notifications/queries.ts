import { v } from "convex/values";
import { query } from "../_generated/server";
import { requireMember } from "../model/access";

export const list = query({
  args: { instituteId: v.id("institutes") },
  handler: async (ctx, { instituteId }) => {
    const { userId } = await requireMember(ctx, instituteId, "institute.read");
    const rows = await ctx.db.query("notifications").withIndex("by_user", (q) => q.eq("instituteId", instituteId).eq("userId", userId)).order("desc").take(50);
    return {
      unread: rows.filter((n) => !n.read).length,
      items: rows.map((n) => ({ _id: n._id, title: n.title, link: n.link, read: n.read, at: n._creationTime })),
    };
  },
});
