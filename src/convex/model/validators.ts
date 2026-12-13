// Shared validators for GurukulOS tables and function args. Reuse these instead of re-declaring
// literal unions, so the schema and the functions can't drift apart.
import { v, type Infer } from "convex/values";

export const memberRole = v.union(
  v.literal("owner"),
  v.literal("admin"),
  v.literal("educator"),
  v.literal("assistant"),
  v.literal("student"),
  v.literal("parent"),
);
export type MemberRole = Infer<typeof memberRole>;

/** Roles a staff invite can give. Ownership isn't handed out by invite. */
export const staffRole = v.union(
  v.literal("admin"),
  v.literal("educator"),
  v.literal("assistant"),
);
export type StaffRole = Infer<typeof staffRole>;

export const membershipStatus = v.union(v.literal("active"), v.literal("revoked"));

export const examFocus = v.union(
  v.literal("jee"),
  v.literal("neet"),
  v.literal("boards"),
  v.literal("other"),
);

export const instituteKind = v.union(
  v.literal("coaching"),
  v.literal("school"),
  v.literal("college"),
  v.literal("organization"),
);

export const locale = v.union(v.literal("en"), v.literal("hi"));
export type Locale = Infer<typeof locale>;

export const auditMetadata = v.record(
  v.string(),
  v.union(v.string(), v.number(), v.boolean(), v.null()),
);

export const consentPurpose = v.union(
  v.literal("service"),
  v.literal("ai_improvement"),
  v.literal("communications"),
);
export type ConsentPurpose = Infer<typeof consentPurpose>;

export const enrollmentStatus = v.union(
  v.literal("pending_consent"),
  v.literal("active"),
  v.literal("left"),
);

export const sessionMode = v.union(v.literal("offline"), v.literal("online"));

export const attendanceStatus = v.union(
  v.literal("present"),
  v.literal("absent"),
  v.literal("late"),
  v.literal("excused"),
);

export const contentKind = v.union(
  v.literal("file"),
  v.literal("link"),
  v.literal("video_link"),
  v.literal("note"),
);

export const paymentMethod = v.union(
  v.literal("cash"),
  v.literal("upi"),
  v.literal("bank"),
  v.literal("other"),
);

export const invoiceStatus = v.union(
  v.literal("due"),
  v.literal("partial"),
  v.literal("paid"),
  v.literal("waived"),
);

export const dataRequestType = v.union(
  v.literal("access"),
  v.literal("correction"),
  v.literal("erasure"),
  v.literal("grievance"),
  v.literal("nomination"),
);

export const dataRequestStatus = v.union(
  v.literal("open"),
  v.literal("in_progress"),
  v.literal("done"),
  v.literal("rejected"),
);

export const questionType = v.union(
  v.literal("mcq_single"),
  v.literal("mcq_multi"),
  v.literal("integer"),
  v.literal("numeric"),
  v.literal("short_answer"),
);
export type QuestionType = Infer<typeof questionType>;

export const questionStatus = v.union(v.literal("draft"), v.literal("approved"));

export const markingPreset = v.union(
  v.literal("jee_main"),
  v.literal("jee_advanced"),
  v.literal("custom"),
);

export const testStatus = v.union(v.literal("draft"), v.literal("published"), v.literal("closed"));

export const questionOption = v.object({ id: v.string(), text: v.string() });

/** The key to a question. Which fields are used depends on the type. */
export const answerKey = v.object({
  optionIds: v.optional(v.array(v.string())), // mcq_single (one) and mcq_multi (one or more)
  value: v.optional(v.number()), // integer and numeric
  tolerance: v.optional(v.number()), // numeric
  rubric: v.optional(v.string()), // short_answer: what a correct answer says
});

/** What a student gave for one question. */
export const response = v.object({
  optionIds: v.optional(v.array(v.string())),
  value: v.optional(v.number()),
  text: v.optional(v.string()),
});

export const marks = v.object({
  correct: v.number(),
  wrong: v.number(), // zero or negative
  partial: v.boolean(), // JEE Advanced partial marking for multi-correct
});

export const doubtTargetType = v.union(
  v.literal("homework_item"),
  v.literal("test_question"),
  v.literal("session"),
  v.literal("topic"),
);
export type DoubtTargetType = Infer<typeof doubtTargetType>;

export const doubtStatus = v.union(
  v.literal("open"),
  v.literal("in_class"),
  v.literal("meet_in_person"),
  v.literal("answered"),
  v.literal("resolved"),
  v.literal("reopened"),
);
export type DoubtStatus = Infer<typeof doubtStatus>;
