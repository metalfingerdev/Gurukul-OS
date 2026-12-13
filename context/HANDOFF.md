# HANDOFF: note to the next session

_Overwrite this file at the end of every session. Keep the headings._

## Session

- Date: 2026-12-13
- Agent: claude (Claude Code)
- Branch: `feat/privacy-coverage`, the tip of ten stacked branches (see `context/STATE.md`). None merged; staging not redeployed.

## What I did

- New palette (ADR-0016), Office suite (ADR-0017), general institutes with class labels and staff role changes (ADR-0018), class stream with a tabbed class page (ADR-0019), assignments, gradebook and student to-do (ADR-0020), one-to-one messaging with a minors safety rule plus in-app notifications (ADR-0021), validated https live-class links and a Join banner (ADR-0022), class cards, to-do panel and a phone quick bar, and export/erasure coverage for all the new data.
- Fixed a real hole: the session page rendered any saved text as a link; online links must now be `https://`.
- New tests: stream, assignments, messages, live links, and an extended erasure test.

## Where I stopped

All planned phases A to G are built, but none of it has been opened in a browser, and none of the new schema is on a Convex deployment.

## Exact next step

1. Run `npx convex dev --once` against the dev deployment (regenerates `_generated/api.d.ts`; check its diff), then `pnpm dev` and walk: create a class, post, assign, turn in, grade, message, join a live link, at 360px and 1366px.
2. Fix what the walk shows, then merge the branches in order (PR each; CI must be green).
3. Still open: CSV student import (T-114), offline consent (T-116), institute logo, Hindi strings (T-021), email/push notifications (T-115), tests and homework columns in the gradebook, file uploads for assignments, lawyer review of messaging with minors (Q-8).

## Commands to verify

```sh
pnpm check && npx tsc -p src/convex --noEmit && pnpm test && pnpm build
```

## Gotchas

- The repo is public; never commit `.env.local`. No AI trailers in commits.
- `officeFiles`, stream, assignment and message tables are new: production must not be deployed (`--prod`) without the owner asking.
- Many older pages still say "batch" or "student" instead of using `useLabels()`.
- Admins cannot read private messages, only reports.
