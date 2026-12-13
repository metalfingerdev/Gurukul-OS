import { v } from "convex/values";
import { query } from "../_generated/server";
import { requireMember } from "../model/access";
import { profileFor } from "../model/compliance";
import { labelsOf } from "../model/labels";

/** The institute and the caller's roles in it. */
export const get = query({
  args: { instituteId: v.id("institutes") },
  handler: async (ctx, { instituteId }) => {
    const { institute, roles } = await requireMember(ctx, instituteId, "institute.read");
    return {
      ...institute,
      kind: institute.kind ?? ("coaching" as const),
      labels: labelsOf(institute),
      myRoles: roles,
      compliance: profileFor(institute.country),
    };
  },
});
