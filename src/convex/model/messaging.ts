// Who may message whom (ADR-0021). Minors are protected by one rule: a message needs a staff
// member (owner, admin, educator, assistant) on at least one end, so students never message each
// other or parents privately.
import { ConvexError } from "convex/values";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { activeRoles } from "./access";

type Ctx = QueryCtx | MutationCtx;
const STAFF = ["owner", "admin", "educator", "assistant"];

export const isStaffUser = async (ctx: Ctx, instituteId: Id<"institutes">, userId: string) =>
  (await activeRoles(ctx, instituteId, userId)).some((r) => STAFF.includes(r));

/** Throws "Not found" for a stranger and "Not allowed" when the pair may not talk. */
export const requireCanMessage = async (ctx: Ctx, instituteId: Id<"institutes">, from: string, to: string) => {
  if (from === to) throw new ConvexError("Not allowed");
  const toRoles = await activeRoles(ctx, instituteId, to);
  if (toRoles.length === 0) throw new ConvexError("Not found");
  if (!(await isStaffUser(ctx, instituteId, from)) && !toRoles.some((r) => STAFF.includes(r))) {
    throw new ConvexError("Not allowed");
  }
};

export const pairKey = (a: string, b: string) => [a, b].sort().join("|");

/** Adds an in-app notification for a person. */
export const notify = (ctx: MutationCtx, n: { instituteId: Id<"institutes">; userId: string; title: string; link: string }) =>
  ctx.db.insert("notifications", { ...n, title: n.title.slice(0, 200), read: false });
