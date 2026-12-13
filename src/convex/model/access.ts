// The access guard (AGENTS.md rule 5, docs/architecture/security.md, ADR-0013). Every public
// function that touches institute data calls requireMember first. None of these take a user id:
// the caller is always derived from the session.
import { ConvexError } from "convex/values";
import { authComponent } from "../auth";
import type { Doc, Id, TableNames } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import type { MemberRole } from "./validators";
import { isMinor, isoDay, profileFor } from "./compliance";

type Ctx = QueryCtx | MutationCtx;

/**
 * Which roles may use a capability. "assigned" scoping (an educator only on their batches, a
 * parent only for their child) is checked by the function on top of this.
 */
export const POLICY = {
  "institute.read": ["owner", "admin", "educator", "assistant", "student", "parent"],
  "institute.settings": ["owner"],
  "members.manage": ["owner", "admin"],
  "audit.read": ["owner"],
  "dataRequests.manage": ["owner"],
  "batches.create": ["owner", "admin"],
  "batches.manage": ["owner", "admin"],
  "batches.teach": ["owner", "admin", "educator", "assistant"],
  "fees.manage": ["owner", "admin"],
  "payments.record": ["owner", "admin", "assistant"],
  "consents.view": ["owner", "admin"],
  "questions.manage": ["owner", "admin", "educator"],
  "messages.use": ["owner", "admin", "educator", "assistant", "student", "parent"],
  "office.use": ["owner", "admin", "educator", "assistant", "student"],
} as const satisfies Record<string, readonly MemberRole[]>;

export type Capability = keyof typeof POLICY;

export const allows = (roles: readonly MemberRole[], capability: Capability) =>
  roles.some((role) => (POLICY[capability] as readonly MemberRole[]).includes(role));

export const isStaff = (roles: readonly MemberRole[]) => allows(roles, "batches.teach");
export const isManager = (roles: readonly MemberRole[]) => allows(roles, "batches.manage");

export const requireUser = async (ctx: Ctx) => {
  const user = await authComponent.safeGetAuthUser(ctx);
  if (!user) throw new ConvexError("Not authenticated");
  return user;
};

export const activeRoles = async (
  ctx: Ctx,
  instituteId: Id<"institutes">,
  userId: string,
): Promise<MemberRole[]> => {
  const rows = await ctx.db
    .query("memberships")
    .withIndex("by_institute_user", (q) => q.eq("instituteId", instituteId).eq("userId", userId))
    .take(10);
  return rows.filter((m) => m.status === "active").map((m) => m.role);
};

/**
 * The caller, their active roles in the institute, and the institute. Throws "Not found" when the
 * caller isn't a member (so another institute's existence doesn't leak) and "Not allowed" when
 * they are a member without a role that has the capability.
 */
export const requireMember = async (
  ctx: Ctx,
  instituteId: Id<"institutes">,
  capability: Capability,
) => {
  const user = await requireUser(ctx);
  const institute = await ctx.db.get("institutes", instituteId);
  const roles = institute ? await activeRoles(ctx, instituteId, user._id) : [];
  if (!institute || roles.length === 0) throw new ConvexError("Not found");
  if (!allows(roles, capability)) throw new ConvexError("Not allowed");
  return { user, userId: user._id, roles, institute };
};

type TenantTable = {
  [T in TableNames]: Doc<T> extends { instituteId: Id<"institutes"> } ? T : never;
}[TableNames];

/** A document that must belong to the institute; anything else reads as "Not found". */
export const getInInstitute = async <T extends TenantTable>(
  ctx: Ctx,
  table: T,
  id: Id<T>,
  instituteId: Id<"institutes">,
): Promise<Doc<T>> => {
  const doc = await ctx.db.get(table, id);
  if (!doc || (doc as unknown as { instituteId: Id<"institutes"> }).instituteId !== instituteId) {
    throw new ConvexError("Not found");
  }
  return doc;
};

/** A trimmed string of an allowed length, or a field error. */
export const text = (value: string, field: string, max: number, min = 1) => {
  const trimmed = value.trim();
  if (trimmed.length < min || trimmed.length > max) {
    throw new ConvexError(`${field} must be ${min} to ${max} characters`);
  }
  return trimmed;
};

/** The caller's profile, which must exist and belong to an adult under the given country's rules. */
export const requireAdult = async (ctx: MutationCtx, userId: string, country: string) => {
  const profile = await ctx.db
    .query("profiles")
    .withIndex("by_userId", (q) => q.eq("userId", userId))
    .unique();
  if (!profile) throw new ConvexError("Complete your profile first");
  if (isMinor(profile.dateOfBirth, isoDay(Date.now()), profileFor(country))) {
    throw new ConvexError("Only adults can do this");
  }
  return profile;
};

