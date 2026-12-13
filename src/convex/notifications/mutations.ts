import { v } from "convex/values";
import { mutation } from "../_generated/server";
import { requireMember } from "../model/access";

export const markAllRead = mutation({
  args: { instituteId: v.id("institutes") },
  handler: async (ctx, { instituteId }) => {
    const { userId } = await requireMember(ctx, instituteId, "institute.read");
    const rows = await ctx.db.query("notifications").withIndex("by_user", (q) => q.eq("instituteId", instituteId).eq("userId", userId)).order("desc").take(50);
    for (const n of rows) if (!n.read) await ctx.db.patch("notifications", n._id, { read: true });
  },
});
