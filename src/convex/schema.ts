import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import {
  attendanceStatus,
  doubtStatus,
  doubtTargetType,
  auditMetadata,
  consentPurpose,
  contentKind,
  dataRequestStatus,
  dataRequestType,
  enrollmentStatus,
  examFocus,
  instituteKind,
  invoiceStatus,
  locale,
  memberRole,
  membershipStatus,
  answerKey,
  markingPreset,
  marks,
  paymentMethod,
  questionOption,
  questionStatus,
  questionType,
  response,
  testStatus,
  sessionMode,
  staffRole,
} from "./model/validators";

export const otpChannelId = v.union(
  v.literal("textbee"),
  v.literal("whatsapp"),
  v.literal("fast2sms"),
  v.literal("console"),
);

export const otpDeliveryStatus = v.union(
  v.literal("sent"), // the provider accepted it (not proof of delivery)
  v.literal("failed"),
  v.literal("rate_limited"),
);

const schema = defineSchema({
  // See convex/otp/deliveries.ts (template)
  otpDeliveries: defineTable({
    phoneNumber: v.string(), // E.164
    channel: v.optional(otpChannelId), // unset when rate limited before any channel was tried
    status: otpDeliveryStatus,
    providerMessageId: v.optional(v.string()),
    error: v.optional(v.string()),
  }).index("by_phoneNumber", ["phoneNumber"]),

  // ---------- Identity and tenancy (docs/architecture/data-model.md, ADR-0013) ----------

  /** What GurukulOS needs about a person that Better Auth doesn't store. */
  profiles: defineTable({
    userId: v.string(), // Better Auth user _id
    dateOfBirth: v.string(), // YYYY-MM-DD; minor status is computed from it, never stored
    preferredLocale: locale,
  }).index("by_userId", ["userId"]),

  institutes: defineTable({
    name: v.string(),
    country: v.string(), // ISO 3166-1 alpha-2; selects the compliance profile (ADR-0011)
    timezone: v.string(), // IANA
    currency: v.string(), // ISO 4217
    defaultLocale: locale,
    examFocus,
    /** Missing on older rows: read as coaching (ADR-0018) */
    kind: v.optional(instituteKind),
    classLabel: v.optional(v.string()),
    classLabelPlural: v.optional(v.string()),
    upiId: v.optional(v.string()),
  }),

  /** One row per role a person has in an institute. */
  memberships: defineTable({
    instituteId: v.id("institutes"),
    userId: v.string(),
    role: memberRole,
    status: membershipStatus,
  })
    .index("by_institute_user", ["instituteId", "userId"])
    .index("by_institute_role", ["instituteId", "role"])
    .index("by_user", ["userId"]),

  /** Insert-only: written by model/audit.ts and nothing else. */
  auditLog: defineTable({
    instituteId: v.optional(v.id("institutes")),
    actorUserId: v.string(),
    action: v.string(), // e.g. "payment.create"
    entityType: v.string(),
    entityId: v.string(),
    metadata: v.optional(auditMetadata), // no secrets, minimal personal data
  }).index("by_institute", ["instituteId"]),

  /** Staff invite links. The token is shown once; only its SHA-256 hash is stored. */
  invites: defineTable({
    instituteId: v.id("institutes"),
    role: staffRole,
    label: v.string(), // who it is for, as the inviter wrote it
    tokenHash: v.string(),
    expiresAt: v.number(),
    createdBy: v.string(),
    acceptedBy: v.optional(v.string()),
    revoked: v.boolean(),
  })
    .index("by_tokenHash", ["tokenHash"])
    .index("by_institute", ["instituteId"]),

  // ---------- Teaching ----------

  batches: defineTable({
    instituteId: v.id("institutes"),
    name: v.string(),
    exam: v.optional(v.string()),
    subjects: v.array(v.string()),
    startDate: v.optional(v.string()), // YYYY-MM-DD
    endDate: v.optional(v.string()),
    capacity: v.optional(v.number()),
    /** Students may start posts in the stream (they can always comment); teachers decide */
    studentsCanPost: v.optional(v.boolean()),
    inviteCode: v.string(),
    archived: v.boolean(),
  })
    .index("by_institute", ["instituteId", "archived"])
    .index("by_inviteCode", ["inviteCode"]),

  /** Educators and assistants assigned to a batch. */
  batchStaff: defineTable({
    instituteId: v.id("institutes"),
    batchId: v.id("batches"),
    userId: v.string(),
    subject: v.optional(v.string()),
  })
    .index("by_batch", ["batchId"])
    .index("by_institute_user", ["instituteId", "userId"]),

  enrollments: defineTable({
    instituteId: v.id("institutes"),
    batchId: v.id("batches"),
    studentUserId: v.string(),
    status: enrollmentStatus,
  })
    .index("by_batch", ["batchId", "status"])
    .index("by_institute_student", ["instituteId", "studentUserId"]),

  topics: defineTable({
    instituteId: v.optional(v.id("institutes")), // absent = global seed, read-only
    exam: v.string(),
    subject: v.string(),
    parentId: v.optional(v.id("topics")),
    name: v.string(),
    sort: v.number(),
  }).index("by_exam_subject", ["instituteId", "exam", "subject"]),

  /** A weekly slot. Sessions are generated from it; edits apply to future sessions only. */
  schedules: defineTable({
    instituteId: v.id("institutes"),
    batchId: v.id("batches"),
    weekday: v.number(), // 0 = Sunday, in the institute's timezone
    startTime: v.string(), // HH:MM, in the institute's timezone
    durationMin: v.number(),
    subject: v.string(),
    educatorUserId: v.optional(v.string()),
    mode: sessionMode,
    location: v.string(), // room, or meeting link when online
  }).index("by_batch", ["batchId"]),

  sessions: defineTable({
    instituteId: v.id("institutes"),
    batchId: v.id("batches"),
    scheduleId: v.optional(v.id("schedules")),
    startsAt: v.number(),
    durationMin: v.number(),
    subject: v.string(),
    topicId: v.optional(v.id("topics")),
    educatorUserId: v.optional(v.string()),
    mode: sessionMode,
    location: v.string(),
    cancelled: v.boolean(),
  })
    .index("by_batch_start", ["batchId", "startsAt"])
    .index("by_institute_start", ["instituteId", "startsAt"])
    .index("by_schedule_start", ["scheduleId", "startsAt"]),

  attendance: defineTable({
    instituteId: v.id("institutes"),
    sessionId: v.id("sessions"),
    batchId: v.id("batches"),
    studentUserId: v.string(),
    status: attendanceStatus,
    markedBy: v.string(),
    markedAt: v.number(),
  })
    .index("by_session", ["sessionId", "studentUserId"])
    .index("by_student", ["instituteId", "studentUserId"]),

  contentItems: defineTable({
    instituteId: v.id("institutes"),
    batchId: v.id("batches"),
    topicId: v.optional(v.id("topics")),
    kind: contentKind,
    title: v.string(),
    fileId: v.optional(v.id("_storage")),
    url: v.optional(v.string()),
    bodyMd: v.optional(v.string()),
    createdBy: v.string(),
  }).index("by_batch", ["batchId"]),

  announcements: defineTable({
    instituteId: v.id("institutes"),
    batchIds: v.array(v.id("batches")),
    title: v.string(),
    bodyMd: v.string(),
    createdBy: v.string(),
  }).index("by_institute", ["instituteId"]),

  // ---------- Messages and notifications (ADR-0021) ----------

  /** A one-to-one conversation. `pairKey` is the two user ids sorted, so a pair has one thread. */
  threads: defineTable({
    instituteId: v.id("institutes"),
    pairKey: v.string(),
    lastMessageAt: v.number(),
  }).index("by_pair", ["instituteId", "pairKey"]),

  threadMembers: defineTable({
    instituteId: v.id("institutes"),
    threadId: v.id("threads"),
    userId: v.string(),
    lastReadAt: v.number(),
  })
    .index("by_user", ["instituteId", "userId"])
    .index("by_thread", ["threadId"]),

  messages: defineTable({
    instituteId: v.id("institutes"),
    threadId: v.id("threads"),
    authorId: v.string(),
    bodyMd: v.string(),
  })
    .index("by_thread", ["threadId"])
    .index("by_author", ["instituteId", "authorId"]),

  messageReports: defineTable({
    instituteId: v.id("institutes"),
    messageId: v.id("messages"),
    reporterId: v.string(),
    reason: v.string(),
  })
    .index("by_institute", ["instituteId"])
    .index("by_reporter", ["instituteId", "reporterId"]),

  notifications: defineTable({
    instituteId: v.id("institutes"),
    userId: v.string(),
    title: v.string(),
    link: v.string(),
    read: v.boolean(),
  }).index("by_user", ["instituteId", "userId"]),

  // ---------- Assignments and grades (ADR-0020) ----------

  assignments: defineTable({
    instituteId: v.id("institutes"),
    batchId: v.id("batches"),
    title: v.string(),
    instructionsMd: v.string(),
    /** Out of how many; 0 means ungraded (a task to turn in) */
    points: v.number(),
    dueAt: v.optional(v.number()),
    allowLate: v.boolean(),
    status: v.union(v.literal("draft"), v.literal("assigned")),
    createdBy: v.string(),
  }).index("by_batch", ["batchId"]),

  assignmentSubmissions: defineTable({
    instituteId: v.id("institutes"),
    batchId: v.id("batches"),
    assignmentId: v.id("assignments"),
    studentUserId: v.string(),
    answerMd: v.string(),
    link: v.optional(v.string()),
    submittedAt: v.number(),
    isLate: v.boolean(),
    status: v.union(v.literal("turned_in"), v.literal("returned")),
    grade: v.optional(v.number()),
    feedbackMd: v.optional(v.string()),
    returnedAt: v.optional(v.number()),
    gradedBy: v.optional(v.string()),
  })
    .index("by_assignment", ["assignmentId", "studentUserId"])
    .index("by_student_batch", ["batchId", "studentUserId"])
    .index("by_student", ["instituteId", "studentUserId"]),

  // ---------- Class stream (ADR-0019) ----------

  streamPosts: defineTable({
    instituteId: v.id("institutes"),
    batchId: v.id("batches"),
    authorId: v.string(),
    kind: v.union(v.literal("post"), v.literal("material")),
    bodyMd: v.string(),
    links: v.array(v.object({ label: v.string(), url: v.string() })),
    officeFileIds: v.array(v.id("officeFiles")),
    pinned: v.boolean(),
  })
    .index("by_batch", ["batchId"])
    .index("by_author", ["instituteId", "authorId"]),

  streamComments: defineTable({
    instituteId: v.id("institutes"),
    batchId: v.id("batches"),
    postId: v.id("streamPosts"),
    authorId: v.string(),
    bodyMd: v.string(),
  })
    .index("by_batch", ["batchId"])
    .index("by_post", ["postId"])
    .index("by_author", ["instituteId", "authorId"]),

  // ---------- Office suite: documents, sheets, slides, notes, calendar (ADR-0017) ----------

  /** One file of any kind. `content` is text (doc HTML, note text) or JSON (sheet, slides, calendar). */
  officeFiles: defineTable({
    instituteId: v.id("institutes"),
    ownerId: v.string(),
    kind: v.union(v.literal("doc"), v.literal("sheet"), v.literal("slides"), v.literal("note"), v.literal("calendar")),
    title: v.string(),
    content: v.string(),
    /** Readable (not editable) by every member who can use the suite */
    shared: v.boolean(),
    updatedAt: v.number(),
  })
    .index("by_institute_owner", ["instituteId", "ownerId"])
    .index("by_institute_shared", ["instituteId", "shared"]),

  // ---------- Consent and guardians (F-06, ADR-0011) ----------

  /** One row per decision. A later row for the same subject and purpose replaces it. */
  consents: defineTable({
    instituteId: v.id("institutes"),
    subjectUserId: v.string(),
    grantedByUserId: v.string(),
    purpose: consentPurpose,
    noticeVersion: v.string(),
    method: v.union(
      v.literal("self"),
      v.literal("parent_online"),
      v.literal("parent_offline_form"),
    ),
    granted: v.boolean(),
    withdrawnAt: v.optional(v.number()),
  })
    .index("by_subject", ["instituteId", "subjectUserId", "purpose"])
    .index("by_institute", ["instituteId"])
    .index("by_user", ["subjectUserId"]),

  /** A link a minor shares with a parent. The token is stored hashed. */
  guardianRequests: defineTable({
    instituteId: v.id("institutes"),
    studentUserId: v.string(),
    tokenHash: v.string(),
    expiresAt: v.number(),
    acceptedBy: v.optional(v.string()),
  })
    .index("by_tokenHash", ["tokenHash"])
    .index("by_student", ["instituteId", "studentUserId"]),

  guardianships: defineTable({
    instituteId: v.id("institutes"),
    parentUserId: v.string(),
    studentUserId: v.string(),
    relationship: v.string(),
    method: v.union(v.literal("link_adult_account"), v.literal("offline_form")),
  })
    .index("by_parent", ["parentUserId"])
    .index("by_institute_parent", ["instituteId", "parentUserId"])
    .index("by_institute_student", ["instituteId", "studentUserId"]),

  // ---------- Fees (F-12, ADR-0007: GurukulOS never receives the money) ----------

  feePlans: defineTable({
    instituteId: v.id("institutes"),
    batchId: v.id("batches"),
    name: v.string(),
    currency: v.string(),
    instalments: v.array(v.object({ dueDate: v.string(), amountMinor: v.number() })),
  }).index("by_batch", ["batchId"]),

  invoices: defineTable({
    instituteId: v.id("institutes"),
    feePlanId: v.id("feePlans"),
    batchId: v.id("batches"),
    studentUserId: v.string(),
    instalmentNo: v.number(),
    amountMinor: v.number(),
    paidMinor: v.number(),
    currency: v.string(),
    dueDate: v.string(),
    status: invoiceStatus,
  })
    .index("by_institute_status", ["instituteId", "status", "dueDate"])
    .index("by_student", ["instituteId", "studentUserId"])
    .index("by_plan_student", ["feePlanId", "studentUserId"]),

  payments: defineTable({
    instituteId: v.id("institutes"),
    invoiceId: v.id("invoices"),
    studentUserId: v.string(),
    amountMinor: v.number(),
    currency: v.string(),
    method: paymentMethod,
    reference: v.optional(v.string()),
    recordedBy: v.string(),
    receiptNo: v.number(),
    clientRequestId: v.string(),
  })
    .index("by_invoice", ["invoiceId"])
    .index("by_request", ["instituteId", "clientRequestId"]),

  /** Per-institute counters, e.g. receipt numbers. */
  counters: defineTable({
    instituteId: v.id("institutes"),
    name: v.string(),
    value: v.number(),
  }).index("by_name", ["instituteId", "name"]),

  // ---------- Data rights (F-13) ----------

  dataRequests: defineTable({
    instituteId: v.optional(v.id("institutes")),
    userId: v.string(),
    type: dataRequestType,
    details: v.string(),
    status: dataRequestStatus,
    resolutionNote: v.optional(v.string()),
    resolvedAt: v.optional(v.number()),
  })
    .index("by_user", ["userId"])
    .index("by_institute_status", ["instituteId", "status"]),

  // ---------- Assessments (F-20 to F-23) ----------

  questions: defineTable({
    instituteId: v.id("institutes"),
    type: questionType,
    stemMd: v.string(),
    options: v.optional(v.array(questionOption)),
    answer: answerKey,
    solutionMd: v.optional(v.string()),
    difficulty: v.number(), // 1 to 5
    topicId: v.optional(v.id("topics")),
    status: questionStatus,
    stemHash: v.string(), // near-duplicate warning
    createdBy: v.string(),
  })
    .index("by_institute_status", ["instituteId", "status"])
    .index("by_stemHash", ["instituteId", "stemHash"]),

  tests: defineTable({
    instituteId: v.id("institutes"),
    title: v.string(),
    durationMin: v.number(),
    opensAt: v.number(),
    closesAt: v.number(),
    batchIds: v.array(v.id("batches")),
    preset: markingPreset, // stored, so editing a preset later never changes past results
    status: testStatus,
    createdBy: v.string(),
  }).index("by_institute", ["instituteId", "status"]),

  testQuestions: defineTable({
    instituteId: v.id("institutes"),
    testId: v.id("tests"),
    questionId: v.id("questions"),
    section: v.string(),
    position: v.number(),
    marks,
    // Frozen at publish: editing the question afterwards doesn't change the test
    snapshot: v.optional(
      v.object({
        type: questionType,
        stemMd: v.string(),
        options: v.optional(v.array(questionOption)),
        answer: answerKey,
        solutionMd: v.optional(v.string()),
        topicId: v.optional(v.id("topics")),
      }),
    ),
  })
    .index("by_test", ["testId", "position"])
    .index("by_question", ["questionId"]),

  attempts: defineTable({
    instituteId: v.id("institutes"),
    testId: v.id("tests"),
    studentUserId: v.string(),
    startedAt: v.number(),
    deadlineAt: v.number(), // the server's clock decides, not the browser's
    submittedAt: v.optional(v.number()),
    score: v.optional(v.number()),
  })
    .index("by_test", ["testId", "studentUserId"])
    .index("by_student", ["instituteId", "studentUserId"]),

  attemptAnswers: defineTable({
    instituteId: v.id("institutes"),
    attemptId: v.id("attempts"),
    testQuestionId: v.id("testQuestions"),
    response,
    marks: v.optional(v.number()),
    isCorrect: v.optional(v.boolean()),
    graded: v.boolean(), // false for short answers waiting on an educator
  }).index("by_attempt", ["attemptId", "testQuestionId"]),

  // ---------- Teacher tools, rules first (F-30 to F-37, ADR-0010) ----------

  /** A student's doubt about something specific. "Me too" adds a supporter, not a new doubt. */
  doubts: defineTable({
    instituteId: v.id("institutes"),
    batchId: v.id("batches"),
    studentUserId: v.string(),
    targetType: doubtTargetType,
    targetId: v.string(),
    targetLabel: v.string(), // what the student picked, for the inbox
    bodyMd: v.string(),
    whatTriedMd: v.string(),
    imageId: v.optional(v.id("_storage")), // a photo of the working, EXIF stripped
    status: doubtStatus,
    supporterCount: v.number(), // the asker plus everyone who said "Me too"
    stillConfused: v.boolean(),
  })
    .index("by_batch_status", ["batchId", "status"])
    .index("by_target", ["batchId", "targetType", "targetId"])
    .index("by_student", ["instituteId", "studentUserId"])
    .searchIndex("search_body", { searchField: "bodyMd", filterFields: ["batchId"] }),

  doubtSupporters: defineTable({
    instituteId: v.id("institutes"),
    doubtId: v.id("doubts"),
    studentUserId: v.string(),
  })
    .index("by_doubt", ["doubtId", "studentUserId"])
    .index("by_student", ["instituteId", "studentUserId"]),

  doubtReplies: defineTable({
    instituteId: v.id("institutes"),
    doubtId: v.id("doubts"),
    authorUserId: v.string(),
    bodyMd: v.string(),
    answerBankId: v.optional(v.id("answerBank")),
  }).index("by_doubt", ["doubtId"]),

  /** Every educator reply, kept per target so the next doubt on it can reuse it (F-35). */
  answerBank: defineTable({
    instituteId: v.id("institutes"),
    targetType: doubtTargetType,
    targetId: v.string(),
    targetLabel: v.string(),
    bodyMd: v.string(),
    authorUserId: v.string(),
    timesReused: v.number(),
  })
    .index("by_target", ["instituteId", "targetType", "targetId"])
    .searchIndex("search_body", { searchField: "bodyMd", filterFields: ["instituteId"] }),

  /** Things to cover in the batch's next class (F-31, F-32). */
  classPlanItems: defineTable({
    instituteId: v.id("institutes"),
    batchId: v.id("batches"),
    note: v.string(),
    doubtTargetType: v.optional(doubtTargetType),
    doubtTargetId: v.optional(v.string()),
    done: v.boolean(),
  }).index("by_batch", ["batchId", "done"]),

  homework: defineTable({
    instituteId: v.id("institutes"),
    title: v.string(),
    dueAt: v.number(),
    batchIds: v.array(v.id("batches")),
    createdBy: v.string(),
  }).index("by_institute", ["instituteId", "dueAt"]),

  homeworkItems: defineTable({
    instituteId: v.id("institutes"),
    homeworkId: v.id("homework"),
    position: v.number(),
    // A copy of the question, so editing the bank later doesn't change set homework
    question: v.object({
      type: questionType,
      stemMd: v.string(),
      options: v.optional(v.array(questionOption)),
      answer: answerKey,
      solutionMd: v.optional(v.string()),
      topicId: v.optional(v.id("topics")),
    }),
    hints: v.array(v.string()), // the hint ladder: unlocked in order, only after an attempt is saved
  }).index("by_homework", ["homeworkId", "position"]),

  homeworkSubmissions: defineTable({
    instituteId: v.id("institutes"),
    homeworkId: v.id("homework"),
    homeworkItemId: v.id("homeworkItems"),
    studentUserId: v.string(),
    response,
    imageId: v.optional(v.id("_storage")),
    submittedAt: v.number(),
    isLate: v.boolean(),
    hintsUsed: v.number(),
    autoCorrect: v.optional(v.boolean()), // objective types, graded by code
    educatorMark: v.optional(v.number()), // 0 to 1
    educatorComment: v.optional(v.string()),
    checkedBy: v.optional(v.string()),
  })
    .index("by_item", ["homeworkItemId", "studentUserId"])
    .index("by_student", ["instituteId", "studentUserId"]),

  /** Read-only weekly report links for parents (F-37). Token stored hashed, 14-day expiry. */
  reportLinks: defineTable({
    instituteId: v.id("institutes"),
    studentUserId: v.string(),
    tokenHash: v.string(),
    expiresAt: v.number(),
    note: v.optional(v.string()), // the educator's optional note
    createdBy: v.string(),
  })
    .index("by_tokenHash", ["tokenHash"])
    .index("by_student", ["instituteId", "studentUserId"]),
});

export default schema;
