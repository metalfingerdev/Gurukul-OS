import { ConvexError, v } from "convex/values";
import { mutation } from "../_generated/server";
import { requireAdult, requireMember, requireUser, text } from "../model/access";
import { audit } from "../model/audit";
import { examFocus, instituteKind, locale } from "../model/validators";

const checkTimezone = (timezone: string) => {
  try {
    new Intl.DateTimeFormat("en", { timeZone: timezone });
  } catch {
    throw new ConvexError("Unknown timezone");
  }
  return timezone;
};

const checkLabel = (value: string | undefined, field: string) => {
  const label = value?.trim();
  return label ? text(label, field, 30) : undefined;
};

const checkCode = (value: string, field: string, length: number) => {
  const code = value.trim().toUpperCase();
  if (!new RegExp(`^[A-Z]{${length}}$`).test(code)) throw new ConvexError(`${field} is not valid`);
  return code;
};

/** An adult creates an institute and becomes its owner (F-02). */
export const create = mutation({
  args: {
    name: v.string(),
    country: v.string(),
    timezone: v.string(),
    currency: v.string(),
    defaultLocale: locale,
    examFocus,
    kind: v.optional(instituteKind),
    classLabel: v.optional(v.string()),
    classLabelPlural: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const country = checkCode(args.country, "Country", 2);
    await requireAdult(ctx, user._id, country);

    const instituteId = await ctx.db.insert("institutes", {
      name: text(args.name, "Name", 100, 2),
      country,
      timezone: checkTimezone(args.timezone),
      currency: checkCode(args.currency, "Currency", 3),
      defaultLocale: args.defaultLocale,
      examFocus: args.examFocus,
      kind: args.kind,
      classLabel: checkLabel(args.classLabel, "Class name"),
      classLabelPlural: checkLabel(args.classLabelPlural, "Class name (plural)"),
    });
    await ctx.db.insert("memberships", {
      instituteId,
      userId: user._id,
      role: "owner",
      status: "active",
    });
    await audit(ctx, {
      instituteId,
      actorUserId: user._id,
      action: "institute.create",
      entityType: "institute",
      entityId: instituteId,
    });
    return instituteId;
  },
});

/**
 * Owner-only settings. The country is fixed after creation because it selects the compliance
 * profile that existing consents were collected under.
 */
export const updateSettings = mutation({
  args: {
    instituteId: v.id("institutes"),
    name: v.string(),
    timezone: v.string(),
    currency: v.string(),
    defaultLocale: locale,
    examFocus,
    kind: v.optional(instituteKind),
    classLabel: v.optional(v.string()),
    classLabelPlural: v.optional(v.string()),
    upiId: v.optional(v.string()),
  },
  handler: async (ctx, { instituteId, ...args }) => {
    const { userId } = await requireMember(ctx, instituteId, "institute.settings");
    const upiId = args.upiId?.trim() || undefined;
    if (upiId && !/^[\w.-]{2,256}@[a-zA-Z]{2,64}$/.test(upiId)) {
      throw new ConvexError("UPI ID is not valid");
    }
    await ctx.db.patch("institutes", instituteId, {
      name: text(args.name, "Name", 100, 2),
      timezone: checkTimezone(args.timezone),
      currency: checkCode(args.currency, "Currency", 3),
      defaultLocale: args.defaultLocale,
      examFocus: args.examFocus,
      kind: args.kind,
      classLabel: checkLabel(args.classLabel, "Class name"),
      classLabelPlural: checkLabel(args.classLabelPlural, "Class name (plural)"),
      upiId,
    });
    await audit(ctx, {
      instituteId,
      actorUserId: userId,
      action: "institute.settings",
      entityType: "institute",
      entityId: instituteId,
    });
  },
});
