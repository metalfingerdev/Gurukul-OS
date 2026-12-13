# LOG: one entry per session (append only, newest at bottom)

Format:

```
## YYYY-MM-DD · agent · branch
- Did: …
- Tasks: T-xxx → status
- Next: …
```

---

## 2026-12-01 · claude · main
- Did: Wrote the planning docs, ADRs 0001 to 0009, the owner checklist, the agent prompts and the context system. Researched DPDP Rules timelines, AI provider terms for minors, and model pricing.
- Tasks: none started (planning).
- Next: T-001 scaffold monorepo.

## 2026-12-01 · claude · main
- Did: At the owner's request, removed AI co-author trailers from the history (force-pushed main once, while it held only the initial commit). Added the "no AI attribution" rule to AGENTS.md and conventions.
- Tasks: none.
- Next: T-001 scaffold monorepo. If you cloned before this rewrite, run `git fetch && git reset --hard origin/main`.

## 2026-12-01 · claude · main
- Did: Redesigned README.md (badges, feature grid, AI flow and architecture diagrams, moat, roadmap, docs index). Content unchanged in substance.
- Tasks: none.
- Next: T-001 scaffold monorepo.

## 2026-12-01 · claude · main
- Did: Owner direction update. ADR-0010: teacher-first, rules-first, no student AI; LLM optional and off. ADR-0011: universal privacy core plus India module. Rewrote ai-system.md, features Phase 3, TASKS Phases 3–4, data model (doubts, homework, signals), API, flows, README, vision, roadmap, tech stack, env, owner checklist. Added privacy-core.md.
- Tasks: none started.
- Next: T-001.

## 2026-12-01 · claude · main
- Did: Added the owner's "simplicity first" rule (AGENTS.md rule 12, conventions.md).
- Tasks: none.
- Next: T-001.

## 2026-12-01 · claude · main
- Did: Added the Claude Code agent team (.claude/agents: db-engineer, api-engineer, web-engineer on Sonnet high; qa-reviewer on Haiku xhigh) and docs/prompts/claude-team.md for the Opus-high lead.
- Tasks: none.
- Next: T-001.

## 2026-12-02 · claude · feat/sveltekit-convex-stack
- Did: Owner switched the stack to their SvelteKit + Convex + Better Auth template (ADR-0012, supersedes 0001/0002/0003/0009). Copied the template in and renamed it GurukulOS; template docs in docs/dev/. Rewrote AGENTS.md, architecture, implementation, setup, prompts and subagents for the new stack. Checks pass locally (Convex tsc, pnpm check, 31 tests, build).
- Tasks: T-001–T-010 → dropped; T-011 → done; T-012 → review; T-013 → blocked: Q-13; T-014–T-019 added.
- Next: owner runs the first `npx convex dev` (Q-13) and pushes the branch for CI; then T-013, T-014, T-015.

## 2026-12-02 · claude · feat/sveltekit-convex-stack
- Did: Owner asked to build the app without keys or signup, UI blank, routes first. Built Phase 1 backend and pages and most of Phase 2 (ADR-0013 for institute tables). api.d.ts is script-generated until the first `npx convex dev`.
- Tasks: T-014, T-015, T-016, T-101 to T-112 (partly), T-202, T-203 done; T-201, T-204 partial; T-022, T-024 (tests) and T-113 to T-117, T-020, T-021 added.
- Next: owner runs `npx convex dev` (Q-13); then T-023 and the tests; then Phase 3.

## 2026-12-02 · claude · feat/sveltekit-convex-stack
- Did: Phase 3 rules-first teacher tools: doubts with Me too, grouped inbox with priority reasons, answer bank, homework with hint ladders and column-view checking, next-class brief with at-risk reasons. Plain pages.
- Tasks: T-301 to T-308 done or partly done; T-312 (photos), T-313 (tests) added.
- Next: owner runs `npx convex dev` (Q-13), then T-023, the test tasks, T-106 syllabus seed, T-309 parent reports.

## 2026-12-02 · claude · feat/sveltekit-convex-stack
- Did: Remaining buildable work: syllabus seed and topics, topic mastery, parent reports with public links, photos, timetable cron, owner metrics. Opened PR #1 on AIZEN-Hado/Gurukul-OS.
- Tasks: T-106, T-309, T-312, T-117 done; T-307, T-401 mostly done.
- Next: Q-13 Convex deployment, T-023, the test tasks (T-022, T-024, T-313). Phase 4 retraining and most of Phase 5 wait on data and owner decisions.

## 2026-12-08 · claude

First run on a real Convex deployment (project `gurukul-os`, team `guccigang`): schema and functions deployed unchanged, main flows passed. Added KaTeX, key correction, per-question results, CSV question import, erasure, web manifest, narrow-screen fix. Vercel waits on the owner's login (Q-18).

PR #2 merged. The production deploy was denied by the permission check; Convex production is untouched (Q-19).

Planned the visual design with the owner and built T-025, the calm style (ADR-0014). PR open, awaiting approval of the look.

Owner approved: merged PR #3 and deployed staging to https://gurukul-os.vercel.app (Convex production `reminiscent-rooster-651`).

Owner set up textbee on staging; a 401 was traced to the API key and fixed. Console codes are off.

Airtel was blocking the textbee OTP text; reworded it as in dukaan.

New users could not find the date of birth field (the link looked like plain text). They are now sent to the form; classless links and buttons are styled.

Owner asked for a bold new identity on every page. Built ADR-0015 ("the blackboard and the register", supersedes ADR-0014): new palette, Anek Latin headings, brand mark, grouped role-based institute menu, plain-HTML house styles, and a redesign of all GurukulOS pages including test taking, attendance, receipt and parent report. PR #6.

2026-12-13: Owner asked for a platform like Google Classroom for any school or organization. Built the notebook-and-marker palette (ADR-0016), the Office suite (ADR-0017) and Phase A of the classroom plan: institute kind and class labels, optional exam, staff role changes (ADR-0018). Branches `feat/notebook-and-marker`, `feat/office-suite`, `feat/general-institutes` (stacked), not merged or deployed.

2026-12-13: Built the rest of the classroom plan: stream, assignments and gradebook, messaging and notifications, live-class links, class cards and phone bar, and privacy coverage (ADR-0019 to ADR-0022). Ten stacked branches pushed, not merged, not deployed, not tried in a browser.
