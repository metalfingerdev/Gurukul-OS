# STATE: current truth

_Last updated: 2026-12-09 by claude (visual identity, ADR-0015, PR #6)_

## Phase

**Phases 0 to 3 are built. Staging is live at https://gurukul-os.vercel.app** (deployed 2026-12-08).

## What exists

- The template's app, restyled (ADR-0015): sign-in (phone OTP, email + password with Resend verification), account pages, the operator admin dashboard (flag off), Better Auth inside Convex, phone OTP delivery (textbee / WhatsApp / Fast2SMS / console), rate limits, the UI kit and palette.
- CI workflow (`.github/workflows/ci.yml`), Vercel config (`vercel.json`, region `bom1`), Playwright setup (`tests/e2e/`).
- The template's docs in `docs/dev/`, and the Convex agent skills in `.agents/skills/` and `.claude/skills/`.
- Planning docs updated for the new stack: ADR-0012 (supersedes 0001, 0002, 0003, 0009), AGENTS.md, architecture, implementation, setup, prompts, subagents (`backend-engineer`, `web-engineer`, `qa-reviewer`).
- `MIGRATION_TASKS.md`: SvelteKit 3 review items inherited from the template (T-019).

## Classroom platform (2026-12-13, branches not merged or deployed)

Built on branches stacked in this order: `feat/edit-batch-and-question` → `feat/notebook-and-marker` (ADR-0016 palette) → `feat/office-suite` (ADR-0017) → `feat/general-institutes` (ADR-0018 kind and class labels) → `feat/class-stream` (ADR-0019) → `feat/assignments-gradebook` (ADR-0020) → `feat/messaging` (ADR-0021) → `feat/live-class` (ADR-0022) → `feat/classroom-ui` → `feat/privacy-coverage`. Each is on GitHub; merge in that order. The new tables (`officeFiles`, `streamPosts`, `streamComments`, `assignments`, `assignmentSubmissions`, threads, messages, reports, notifications) are not pushed to any Convex deployment yet, and `_generated/api.d.ts` was edited by hand. Not looked at in a browser. Checked by `pnpm check`, Convex type-check, `pnpm test` and `pnpm build`.

## Visual design

Done (ADR-0015, PR #6, supersedes ADR-0014): "the blackboard and the register". Board-green app bar, institute menu, landing hero, sign-in panel and test bar; white sheets on chalk-paper grey elsewhere; marigold for the one thing to notice; Anek Latin headings (self-hosted, 45 KB), system font for body text; new brand mark. Plain HTML inside `main` is styled by `src/app.css` (`@scope (main) to ([data-designed])`), so every page has the look. T-026 to T-031 are done. Not yet deployed to staging.

## What works

Checked on 2026-12-08:
- `npx convex dev --once` pushes schema and functions to dev (`handsome-tapir-683`, team `guccigang`); JEE syllabus seeded.
- One-off run on dev: phone sign-in (console OTP), profile, institute, batch, minor join, parent consent, timetable, attendance, content, announcement, fee and payment, question, test attempt, homework, doubt and reply, parent report link, data export.
- Pages opened at 360px in Chromium as owner and student without console errors or sideways scrolling.
- `pnpm check`, Convex type-check, `pnpm test` (41 tests), `pnpm build`.

Not checked: email sign-up (no Resend key), real SMS, Playwright specs, photo upload in a browser, the CSV import and key-correction forms in a browser.

Checked on 2026-12-09 (PR #6): `pnpm check`, Convex type-check, `pnpm test` (41), `pnpm build`; the redesigned pages in Chrome at 390 px and 1366 px, the signed-in ones with mocked data (no backend was reachable). Not checked: the redesign against the staging backend, printing a receipt.

Not built: i18n/Hindi, service worker, CSP, student CSV import (T-114), offline consent upload (T-116), question images, topic accuracy and time per question, email sending (T-115), optional models (T-310, T-311), backups (T-018), Phases 4 and 5. Backend tests are thin (T-022, T-024, T-313).

## Environments

| Environment | Site | Backend | Status |
| --- | --- | --- | --- |
| Local | localhost:5173 (`pnpm dev`) | `handsome-tapir-683` (team `guccigang`) | working |
| Staging | Vercel `<project>.vercel.app` from `main` | `reminiscent-rooster-651` | live at https://gurukul-os.vercel.app, manual deploys |
| Production | Vercel on the owner's domain | a separate Convex project | later |

## Accounts and keys (owner)

See `docs/setup/owner-checklist.md`. Status of each item lives in `context/OPEN_QUESTIONS.md`. Q-1, Q-3 and Q-4 are dropped; Q-13 to Q-17 are new. None are confirmed done.

## Sign-in configuration

`src/convex/auth.constants.ts`: `providers: { password: true, phoneOTP: true }`, `sendEmails: true`, `brandName: 'GurukulOS'`. `organizations` and `admin` are off. OTP SMS sender id example: `GURUKU`.

## Key decisions already made

See `docs/decisions/`. In short:
- **ADR-0012:** the owner's SvelteKit + Convex + Better Auth template, hosted on Vercel (Mumbai) + Convex. One app, not a monorepo. Convex functions replace the API server; the scheduler and crons replace pg-boss; Convex storage replaces R2; Convex search indexes replace `pg_trgm`.
- **Teacher-first, rules-first (ADR-0010):** no student-facing AI. Reused classlyai models (Layer 2) and an LLM (Layer 3) are optional and off by default. If an LLM is ever used, never Gemini (ADR-0004).
- **Universal privacy core plus regional modules (ADR-0011):** India DPDP is the first module. The minor age and other rules come from a per-country compliance profile.
- No automatic retraining (ADR-0006). GurukulOS never holds institute fees (ADR-0007). PWA, not native apps (ADR-0008).

## Versions

From `package.json` / installed: pnpm 12.9.0, Node 24 (CI), SvelteKit 3.1.1, Svelte 5.57.3, Convex 1.49.0, Better Auth 1.6.16, `@convex-dev/better-auth` 0.12.5, Tailwind CSS 4.3, Bits UI 2.20, Vite 8.3.5, TypeScript 6.0.3, Vitest 5.1, Playwright 1.64.1.

## Related repos

- `sveltekit-convex-auth-template` (the owner's template). Improvements meant for every app go there first. GurukulOS was copied from its local working copy on 2026-12-02.
- `AIZEN-Hado/classlyai` is the previous attempt (React/Express/Postgres). It is reference only; don't copy its code wholesale. Useful lesson: its short-answer grader was trained on two rubric points with synthetic labels, so it is only safe as "add credit" with a high threshold (0.90). The same rule applies here.
