# TASKS: backlog

Status values: `ready`, `in_progress (agent, date)`, `blocked: Q-n`, `review` (PR open), `done (date)`, `dropped (reason)`.
Rules: take the first `ready` task whose dependencies are `done`. Never reuse an ID. Add new tasks at the end of the right phase with the next free number. Feature IDs (F-xx) refer to `docs/product/features.md`. The phase plan is in `docs/implementation/roadmap.md`.

Phases 0 to 3 are detailed. Expand later phases into smaller tasks when you reach them.

---

## Phase 0: Foundations

The stack changed to the owner's SvelteKit + Convex + Better Auth template on 2026-12-02 (ADR-0012). T-001 to T-010 were planned for the old stack and are dropped; T-011 onward replace them.

| ID | Task | Depends | Status |
| --- | --- | --- | --- |
| T-001 | Scaffold the monorepo | none | dropped (ADR-0012: one SvelteKit app from the owner's template; see T-011) |
| T-002 | CI on GitHub Actions | T-001 | dropped (the template's CI; see T-012) |
| T-003 | Typed env loading | T-001 | dropped (Convex env vars + the template's `src/env.ts`) |
| T-004 | DB package and base schema | T-001, T-003 | dropped (see T-014) |
| T-005 | API skeleton | T-001, T-003 | dropped (Convex functions; no API server) |
| T-006 | Authentication | T-004, T-005 | dropped (the template's Better Auth; see T-013) |
| T-007 | Tenancy and roles | T-006 | dropped (see T-015) |
| T-008 | Web shell | T-001 | dropped (see T-016) |
| T-009 | Deploy pipeline | T-002, T-006, T-008 | dropped (see T-017) |
| T-010 | Nightly encrypted backups | T-009 | dropped (see T-018) |
| T-011 | Bring in the owner's template, rename it GurukulOS, re-plan the docs for the new stack | none | done (2026-12-02) |
| T-012 | CI green on GitHub for the first PR | T-011 | done (2026-12-02; PR #1 merged) |
| T-013 | Connect a Convex dev deployment; sign in end to end | T-011 | done (2026-12-08; dev deployment `handsome-tapir-683`, phone sign-in checked with the console channel; email sign-up waits on Q-6) |
| T-014 | Base schema: `institutes`, `memberships`, `profiles`, `auditLog`; the audit helper | T-013 | done (2026-12-02; built before T-013 with the stopgap `api.d.ts` script, see HANDOFF) |
| T-015 | Tenancy and roles: the access guard and role policy | T-014 | done (2026-12-02, ADR-0013) |
| T-016 | App shell: home, navigation, institute switcher, profile completion | T-014 | done (2026-12-02; i18n → T-021, KaTeX → T-201, PWA and CSP → T-020) |
| T-017 | Staging deploy on Vercel + Convex | T-012, T-013 | done (2026-12-08; https://gurukul-os.vercel.app; a completed sign-in there is still to be confirmed by the owner) |
| T-018 | Nightly encrypted Convex exports, with a restore drill | T-017 | blocked: Q-16 |
| T-019 | Work through `MIGRATION_TASKS.md` (SvelteKit 3 review items inherited from the template), then delete it | T-011 | done (2026-12-08; the flagged patterns were already gone, file deleted) |
| T-020 | PWA (manifest, icons, service worker) and a Content Security Policy (`kit.csp`), tested on staging | T-017 | partly done (2026-12-08): manifest and icon. Service worker and CSP still to do, test on staging |
| T-021 | i18n: `src/lib/i18n/` (en, hi falling back to en) and move page strings into it, after the design pass (owner, 2026-12-08) | T-016 | ready (owner postponed it, 2026-12-08) |
| T-022 | Backend tests owed for Phase 1 functions: one table-driven cross-tenant test per module, plus rules (attendance 48-hour edit, payment idempotency and over-payment, consent gate on batches, invite and guardian token expiry) | T-112 | ready (owner said routes first, 2026-12-02) |
| T-024 | Phase 2 tests: `grade()` table tests including JEE Advanced partial marking, preset numbers, attempt deadline and idempotent submit, student never sees the key before close | T-204 | ready (owner said routes first) |
| T-023 | First real `npx convex dev`: confirm `_generated/api.d.ts` matches the stopgap script's output, push the schema, sign in end to end | T-013 | done (2026-12-08; real codegen matched the stopgap output) |

| T-025 | Visual design 1: the calmer look (ADR-0014, superseded by ADR-0015) | T-016 | done (2026-12-08, PR #3) |
| T-026 | Visual design 2: app shell, role-based navigation and shared page patterns | T-025 | done (2026-12-09, PR #6) |
| T-027 | Visual design: teacher's daily loop (overview, attendance, brief, inbox, homework check) | T-026 | done (2026-12-09, PR #6) |
| T-028 | Visual design: joining and consent pages | T-026 | done (2026-12-09, PR #6) |
| T-029 | Visual design: student work (tests, homework, doubts, progress) | T-026 | done (2026-12-09, PR #6) |
| T-030 | Visual design: parent report, fees, printable receipt | T-026 | done (2026-12-09, PR #6) |
| T-031 | Visual design: landing, home and remaining admin pages | T-026 | done (2026-12-09, PR #6) |
| T-032 | New palette: the notebook and the marker (ADR-0016) | T-031 | done (2026-12-13, branch `feat/notebook-and-marker`) |
| T-033 | Office suite: doc, sheet, slides, note, calendar (ADR-0017) | T-032 | done (2026-12-13, branch `feat/office-suite`) |
| T-034 | Classroom plan A: institute kind and class labels, optional exam, staff role change (ADR-0018) | T-033 | done except CSV import (T-114), offline consent (T-116), institute logo (2026-12-13, branch `feat/general-institutes`) |
| T-035 | Classroom plan B: class stream and comments (ADR-0019) | T-034 | done (2026-12-13, branch `feat/class-stream`) |
| T-036 | Classroom plan C: assignments and gradebook (ADR-0020) | T-035 | done (2026-12-13, branch `feat/assignments-gradebook`); tests and homework columns, file uploads still to do |
| T-037 | Classroom plan D: messaging and notifications (ADR-0021; needs Q-8 lawyer review before real students) | T-035 | done (2026-12-13, branch `feat/messaging`); email/push, export and erasure of messages still to do |
| T-038 | Classroom plan E: live class meeting links on sessions (ADR-0022) | T-034 | done (2026-12-13, branch `feat/live-class`) |
| T-039 | Classroom plan F: class cards and to-do on the overview, phone bottom bar, Avatar, EmptyState, Skeleton, Tabs | T-035 | done (2026-12-13, branch `feat/classroom-ui`); not looked at in a browser yet |
| T-040 | Classroom plan G: export and erasure cover stream, assignments, messages, notifications and Office files | T-037 | done (2026-12-13, branch `feat/privacy-coverage`); Hindi strings for the new pages stay under T-021 |

**T-011 Template in (done).**
- Copied from `sveltekit-convex-auth-template` without its git history, `.vercel` link, `.env` files or the shop-specific `store-app` skill. Template docs are in `docs/dev/`.
- Renamed with the template's `customize.py`: package `gurukul-os`, `brandName: 'GurukulOS'`, OTP SMS text, DLT sender id example `GURUKU`.
- Sign-in flags left at the template defaults: `password`, `phoneOTP`, `sendEmails`. `organizations` and `admin` are off.
- Docs re-planned: ADR-0012, AGENTS.md, architecture, implementation, setup, prompts, subagents.

**T-012 CI.** The template's `.github/workflows/ci.yml` runs `pnpm check`, the Convex type-check, `pnpm test` and `pnpm build` on every PR and push to `main`.
- AC: the first PR shows a green check. Then the owner protects `main` and requires the **CI** check (owner checklist Step 8).

**T-013 Convex dev deployment and sign-in.**
- The owner runs `npx convex dev --once --configure new --project gurukul-os` (it needs a login prompt) and sets the dev env vars from `docs/setup/local-development.md`.
- AC:
  - `.env.local` exists (never committed) and `npx convex dev` runs clean.
  - Phone sign-in works with the console channel (code read from `npx convex logs`).
  - Email + password sign-up sends a verification email (to the Resend account's own address until a domain is verified).
  - `npx convex dev` regenerates `src/convex/_generated/` without changes other than new deployment-specific files; commit any change.
- Docs: `docs/setup/local-development.md`, `docs/dev/02-getting-started.md`.

**T-014 Base schema.**
- Tables (Convex style, see `docs/architecture/data-model.md`):
  - `institutes`: name, slug, country, timezone, currency, defaultLocale, examFocus, settings
  - `memberships`: instituteId, userId (Better Auth user id), role (`owner`, `admin`, `educator`, `assistant`, `student`, `parent`), status (`active`, `invited`, `revoked`). Indexes `by_institute_user`, `by_user`.
  - `profiles`: userId (unique index), dateOfBirth (`YYYY-MM-DD`), preferredLocale
  - `auditLog`: instituteId (optional), actorUserId, action, entityType, entityId, metadata. Index `by_institute`.
- `src/convex/model/audit.ts`: the only function that inserts audit rows. No function updates or deletes them.
- A dev-only seed (internal mutation) that creates a demo institute; idempotent.
- AC: `npx convex dev` accepts the schema; the seed runs twice without duplicates.

**T-015 Tenancy and roles.**
- `src/convex/model/access.ts`: `requireMember(ctx, instituteId, roles)` derives the user (`authComponent`), loads the active membership, checks the role policy from `docs/architecture/security.md`, and throws a "not found" `ConvexError` for non-members.
- The role policy is one typed table with unit tests that enumerate it.
- A `convex-test` seed helper that creates institutes A and B with every role, and documents how tests act as a Better Auth user (record it in `docs/implementation/testing.md`).
- **Decision to record in an ADR:** institutes as GurukulOS's own `institutes` + `memberships` tables (recommended) or as Better Auth organizations. Reasons against organizations: the template's `onCreate` trigger gives every new user, students and minors included, a "Personal Organization", which clashes with "a minor can't create an institute"; organization invitations are email-only, while many users sign in by phone; and six roles with batch scoping and guardian links don't map cleanly onto organization roles.
- AC: cross-tenant tests for every public function exist and pass; another institute's data reads as "not found".

**T-016 App shell.**
- Home page for signed-out visitors (what GurukulOS is, sign in) and signed-in users (their institutes, or "create an institute").
- Phone-first layout and navigation built from `src/lib/ui`; institute switcher; routes under `src/routes/i/[instituteId]/`.
- Profile completion (F-01): full name, date of birth (required), preferred language. Minor status computed from DOB, never stored.
- `src/lib/i18n/` with `en` and `hi` (Hindi falls back to English); no hard-coded strings in new components.
- A KaTeX `Math` component (`trust: false`, `maxExpand` limit).
- PWA: web manifest and icons (placeholders, Q-12) in `static/`, `src/service-worker.ts` for asset caching.
- Content Security Policy through `kit.csp` (`docs/architecture/security.md`).
- No third-party analytics.
- AC: works at 360px width; installable as a PWA on Android; a minor's profile shows as a minor.

**T-017 Staging deploy.** Follow `docs/dev/08-environments-and-deployment.md` ("One-time setup (staging)") and `docs/implementation/deployment.md`. The owner creates the Vercel project and deploy key; the agent gives exact settings. AC: sign-in works on the staging URL and the Staging badge shows.

**T-018 Backups.** A nightly job exports production with `npx convex export`, encrypts with `age` (public key only), stores it where Q-16 decides, and keeps 30 days. Include a restore drill into a dev deployment, documented in `docs/implementation/deployment.md`.

**T-019 SvelteKit 3 migration items.** `MIGRATION_TASKS.md` lists files the template's SvelteKit 3 migration flagged (`invalidateAll` → `refreshAll`, `goto` destinations, `json()` → `Response.json()`, external redirects). Review each, make the smallest change, run the checks, then delete the file. If the owner fixes these in the template first, copy the fixes instead.

## Phase 1: Run an institute (F-02 to F-12)

| ID | Task | Depends | Status |
| --- | --- | --- | --- |
| T-101 | Institute onboarding and settings (F-02) | T-015, T-016 | done (2026-12-02) |
| T-102 | Member invites (educator, admin, assistant) by link, shared on WhatsApp or sent by email (F-03) | T-101 | done (2026-12-02; links only, email → T-115) |
| T-103 | Batches CRUD and educator assignment (F-04) | T-101 | done (2026-12-02) |
| T-104 | Student enrolment: batch invite code or link, CSV import, minor detection (F-05) | T-103 | done (2026-12-02; CSV import cut → T-114) |
| T-105 | Notices and consent: compliance profiles in `src/convex/model/compliance/` (default + IN, ADR-0011), versioned notices, per-purpose consent, guardian consent flow, withdraw (F-06) | T-104 | ready |
| T-106 | Syllabus topic tree, seeded with JEE Main and Advanced; institute can extend (F-07) | T-014 | done (2026-12-02; subject → chapter seed in `model/syllabus.ts`, check against the current NTA syllabus; run `npx convex run topics/mutations:seedJee` once per deployment) |
| T-107 | Timetable and sessions (F-08) | T-103 | done (2026-12-02; sessions generated 12 weeks ahead, extending them → T-117) |
| T-108 | Attendance, mobile-first; student and parent view (F-09) | T-107 | done (2026-12-02; offline retry → T-504) |
| T-109 | Content library: Convex storage uploads with type and size checks, PDFs, links, unlisted video links; decide how sensitive files are served (ADR-0012) (F-10) | T-103 | done (2026-12-02; batch files use `getUrl` behind the batch check; the HTTP-action decision applies to doubt photos and consent evidence, T-301 and T-116) |
| T-110 | Announcements, email via the Resend component, "share on WhatsApp" link (F-11) | T-103 | done for posting and WhatsApp share (2026-12-02); email → T-115 |
| T-111 | Fees: plans, invoices, manual and UPI payment recording, receipts, dues list (F-12) | T-104 | done (2026-12-02; UPI deep link, no QR image yet) |
| T-112 | Data rights: export my data, erasure workflow, grievance form, audit log viewer (F-13) | T-105 | done except automatic erasure (2026-12-02) → T-113 |
| T-113 | Erasure: anonymise a person's records when the owner approves (keep fees and audit for their legal period), with the profile's pre-erasure notice | T-112 | done (2026-12-08) by deleting learning records; fee, consent and audit rows kept. Retention periods and pre-erasure notice wait on Q-8 |
| T-114 | CSV import of students with per-row errors (F-05; roadmap "cut if late") | T-104 | ready |
| T-115 | Email through the Resend component: staff invites, guardian links, announcements (only with `communications` consent); never to `@phone.invalid` | T-110 | blocked: Q-6 |
| T-116 | Offline consent: an admin records a signed admission form with an uploaded scan, served through an HTTP action that checks access (F-06) | T-105 | ready |
| T-117 | A cron that keeps weekly schedules generating sessions 12 weeks ahead | T-107 | done (2026-12-02) |

Acceptance criteria for each live in `docs/product/features.md` under the F-number.

## Phase 2: Assessments (F-20 to F-25)

| ID | Task | Depends | Status |
| --- | --- | --- | --- |
| T-201 | Question bank with Markdown + LaTeX editor, image upload, tagging, 5 question types (F-20) | T-106 | done except question images (2026-12-08: KaTeX, preview, topic tagging) |
| T-202 | Test builder: sections, marking presets (JEE Main, JEE Advanced, custom), windows (F-21) | T-201 | done (2026-12-02; option shuffling and per-question custom marks in the UI not built) |
| T-203 | Test-taking UI: timer, palette, mark for review, autosave, resume (F-22) | T-202 | done (2026-12-02; server deadline, scheduled auto-submit; autosave retries on a flaky connection still to do) |
| T-204 | Auto-grading and results: rank, topic accuracy, time per question (F-23) | T-203 | done except topic accuracy and time per question (2026-12-08: answer-key correction re-marks attempts) |
| T-205 | Educator analytics per batch (F-24) | T-204 | partly done (2026-12-08): right, wrong and skipped per question |
| T-206 | Question import from CSV or Markdown (F-25) | T-201 | done (2026-12-08; pasted CSV; Markdown import not built) |

## Phase 3: Teacher tools, rules first (F-30 to F-39)

Design: `docs/architecture/ai-system.md`, ADR-0010. No student-facing AI. Layer 1 (rules, indexed queries, Convex search) is the default.

| ID | Task | Depends | Status |
| --- | --- | --- | --- |
| T-301 | Doubt posting against a target, "what I tried", "Me too", photo with EXIF strip (F-30) | T-201, T-109 | done except photos (2026-12-02) → T-312 |
| T-302 | Doubt inbox: grouping, priority score, group actions, "Got it" / "Still confused" loop (F-31) | T-301 | done (2026-12-02; voice notes and "link a resource" not built; weights are defaults, not settings yet) |
| T-303 | Convex search indexes on doubts and replies; duplicate-doubt suggestion (F-30, F-35) | T-301 | done (2026-12-02) |
| T-304 | Answer bank: store replies by target, suggest on new doubts with match reasons (F-35) | T-302, T-303 | done (2026-12-02) |
| T-305 | Homework: assignment, due dates, hint ladders, submissions (F-33) | T-201 | done except photo submissions (2026-12-02) → T-312 |
| T-306 | Homework checking: auto-grade objective answers, column-view queue, labels saved (F-34) | T-305 | done (2026-12-02; keyboard shortcuts not yet) |
| T-307 | Student signals: topic mastery, question difficulty, at-risk rules with reasons, spaced-repetition revision list (F-36) | T-204, T-306 | mostly done (2026-12-02): at-risk, quiet strugglers, recency-weighted topic mastery, weak topics as the revision list. Not yet: Leitner scheduling of revision practice, per-question difficulty |
| T-308 | Next-class brief (F-32) | T-302, T-307 | done (2026-12-02; per batch, not per session; topic accuracy trend needs T-106) |
| T-309 | Template-based parent reports and expiring share links (F-37) | T-108, T-204, T-306 | done (2026-12-02; weekly email → T-115) |
| T-312 | Photos in doubts and homework: upload with type and size checks, EXIF stripped, served through an access-checked HTTP action | T-301 | done (2026-12-02) with one change: photo URLs come from queries that checked access (not an HTTP action). Revisit with T-116 if the lawyer wants expiring links (Q-8) |
| T-313 | Phase 3 tests: priority score and grouping fixtures, hint ladder order, doubt daily limit, at-risk rules | T-308 | ready |
| T-310 | Optional Layer 2: port classlyai grader and reranker as ONNX on CPU, behind a setting; ADR on where it runs (Convex Node action or a small service) (F-38) | T-306 | ready (copy artifacts from `AIZEN-Hado/classlyai` `ml/`; check that repo's AGENTS.md before touching models) |
| T-311 | Optional Layer 3: provider adapter, scrubber, cap, educator-only drafting, off by default (F-39) | T-201 | ready (live calls need Q-5) |

## Phase 4: Measure, then decide (expand later)

| ID | Task | Status |
| --- | --- | --- |
| T-401 | Metrics: doubt resolution time, "Still confused" rate, answer-bank reuse rate, suggestion accept rate, signal precision (did flagged students actually struggle?) | partly done (2026-12-02): time to first reply, still-confused, answer-bank reuse, hint use. Signal precision needs real data |
| T-402 | Tune rule thresholds and weights from real data; record changes in an ADR | ready |
| T-403 | De-identified label export (educator grading decisions with `ai_improvement` consent) to private storage | ready |
| T-404 | Retrain the classlyai grader on real labels (Runpod; check balance first); frozen held-out set | ready (needs at least several hundred labels) |
| T-405 | Model registry, shadow mode, manual promotion (ADR-0006) | ready |
| T-406 | OCR for handwritten homework photos (open-source, CPU), only if checking load proves it's needed | ready |
| T-407 | Outcomes reporting (aggregated, publishable) | ready |

## Phase 5: Scale and launch, to be expanded later

| ID | Task | Status |
| --- | --- | --- |
| T-501 | Self-serve institute signup; GurukulOS subscription billing (after pricing is decided: Q-9) | blocked: Q-9 |
| T-502 | Online fee collection through each institute's own Razorpay account and webhooks | blocked: Q-7 |
| T-503 | Complete Hindi translation | ready |
| T-504 | Offline-friendly PWA (cached content, queued attendance) | ready |
| T-505 | Security review, load test, India DPDP readiness review (before 2027-05-13) | ready |
| T-507 | Regional modules for each new country before onboarding there (doc + profile + tests + lawyer review) | ready when needed |
| T-506 | Public pages: privacy policy, terms, AI disclosure, compliance statement (needs lawyer: Q-8) | blocked: Q-8 |
