import { ConvexError } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { requireBatch } from "./batches";
import type { MemberRole } from "./validators";

type Ctx = QueryCtx | MutationCtx;

/** True for owner/admin and the educators assigned to the batch. */
export const canModerate = async (ctx: Ctx, batchId: Id<"batches">) => {
  try {
    await requireBatch(ctx, batchId, "teach");
    return true;
  } catch {
    return false;
  }
};

/** Teachers always; students only when the batch allows it; parents never. */
export const canStartPost = async (ctx: Ctx, batch: Doc<"batches">, roles: MemberRole[]) => {
  if (batch.archived) return false;
  if (await canModerate(ctx, batch._id)) return true;
  return roles.includes("student") && (batch.studentsCanPost ?? false);
};

/** Links must be http(s); nothing else (no javascript: or data: URLs) is stored. */
export const checkUrl = (value: string) => {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    throw new ConvexError("A link is not a valid web address");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new ConvexError("Links must start with http or https");
  return url.toString().slice(0, 500);
};
