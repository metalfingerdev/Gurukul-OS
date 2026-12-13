# HANDOFF: note to the next session

_Overwrite this file at the end of every session. Keep the headings._

## Session

- Date: 2026-12-13
- Agent: claude (Claude Code)
- Branch: `feat/general-institutes` (stacked on `feat/office-suite` on `feat/notebook-and-marker` on `feat/edit-batch-and-question`). None merged; staging not redeployed.

## What I did

- Edit screens for batches and draft questions; new palette (ADR-0016); Office suite (ADR-0017, `src/convex/office`, `src/lib/office`, route `i/[instituteId]/office`).
- Classroom plan Phase A (ADR-0018): institute `kind` and class labels (`src/convex/model/labels.ts`, `useLabels()`), optional batch exam, staff role change (`members.mutations.changeRole`).
- The approved plan for Phases B to G is in the owner's plan file; the tasks are T-035 to T-039 in `context/TASKS.md`.

## Where I stopped

Phase A is done except CSV import (T-114), offline consent (T-116) and the institute logo. `api.d.ts` was edited by hand for `office/files`; the next real `npx convex dev` will regenerate it. The new `officeFiles` table and institute fields are not yet pushed to any deployment.

## Exact next step

1. Owner reviews and merges the stacked branches in order.
2. Phase B (T-035): `streamPosts` and `streamComments`, a tabbed class page (Stream, Classwork, People, Grades, Schedule).

## Commands to verify

```sh
pnpm check && npx tsc -p src/convex --noEmit && pnpm test && pnpm build
```

## Gotchas

- The repo is public; never commit `.env.local`. No AI trailers in commits.
- Pages use `useLabels()` for "Batch"; many pages still say "batch" or "student".
- Messaging with minors needs the lawyer review (Q-8) before real students use it.
