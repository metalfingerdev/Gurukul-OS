import { ConvexError, v } from "convex/values";
import { mutation } from "../_generated/server";
import { activeRoles, getInInstitute, requireMember } from "../model/access";
import { audit } from "../model/audit";
import { staffRole } from "../model/validators";

/**
 * Removes one role from a member (F-03). Admins can't remove owners, and the last owner can't be
 * removed. Access stops at the member's next call.
 */
export const revoke = mutation({
  args: { instituteId: v.id("institutes"), membershipId: v.id("memberships") },
  handler: async (ctx, { instituteId, membershipId }) => {
    const { userId, roles } = await requireMember(ctx, instituteId, "members.manage");
    const target = await getInInstitute(ctx, "memberships", membershipId, instituteId);
    if (target.status !== "active") return;
    if (target.role === "owner") {
      if (!roles.includes("owner")) throw new ConvexError("Only an owner can remove an owner");
      const owners = await ctx.db
        .query("memberships")
        .withIndex("by_institute_role", (q) => q.eq("instituteId", instituteId).eq("role", "owner"))
        .take(20);
      if (owners.filter((o) => o.status === "active").length <= 1) {
        throw new ConvexError("The last owner can't be removed");
      }
    }
    await ctx.db.patch("memberships", membershipId, { status: "revoked" });
    if (target.role === "educator" || target.role === "assistant") {
      const stillStaff = (await activeRoles(ctx, instituteId, target.userId)).some(
        (r) => r === "educator" || r === "assistant",
      );
      if (!stillStaff) {
        const assignments = await ctx.db
          .query("batchStaff")
          .withIndex("by_institute_user", (q) => q.eq("instituteId", instituteId).eq("userId", target.userId))
          .take(200);
        for (const a of assignments) await ctx.db.delete("batchStaff", a._id);
      }
    }
    await audit(ctx, {
      instituteId,
      actorUserId: userId,
      action: "member.revoke",
      entityType: "membership",
      entityId: membershipId,
      metadata: { role: target.role },
    });
  },
});

/**
 * Moves a staff member between admin, educator and assistant (F-03). Owners, students and parents
 * keep their role. Only an owner can make or unmake an admin, so an admin can't grow the admin team.
 */
export const changeRole = mutation({
  args: { instituteId: v.id("institutes"), membershipId: v.id("memberships"), role: staffRole },
  handler: async (ctx, { instituteId, membershipId, role }) => {
    const { userId, roles } = await requireMember(ctx, instituteId, "members.manage");
    const target = await getInInstitute(ctx, "memberships", membershipId, instituteId);
    if (target.status !== "active") throw new ConvexError("Not found");
    if (target.role !== "admin" && target.role !== "educator" && target.role !== "assistant") {
      throw new ConvexError("Only staff roles can be changed here");
    }
    if (target.role === role) return;
    if ((role === "admin" || target.role === "admin") && !roles.includes("owner")) {
      throw new ConvexError("Only an owner can make or remove an admin");
    }
    const existing = await activeRoles(ctx, instituteId, target.userId);
    if (existing.includes(role)) throw new ConvexError("They already have that role");
    await ctx.db.patch("memberships", membershipId, { role });
    if (role === "admin") {
      const assignments = await ctx.db
        .query("batchStaff")
        .withIndex("by_institute_user", (q) => q.eq("instituteId", instituteId).eq("userId", target.userId))
        .take(200);
      for (const a of assignments) await ctx.db.delete("batchStaff", a._id);
    }
    await audit(ctx, {
      instituteId,
      actorUserId: userId,
      action: "member.role",
      entityType: "membership",
      entityId: membershipId,
      metadata: { from: target.role, to: role },
    });
  },
});
