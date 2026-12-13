# 0018. General institutes: a kind and a class label

- Status: accepted
- Date: 2026-12-13
- Deciders: owner / claude

## Context
GurukulOS was built for one JEE coaching institute. The owner wants it to fit any school or organization, like Google Classroom plus institute management. Institutes stay the top level (ADR-0013); there is no parent "organization" layer.

## Decision
- `institutes` gains an optional `kind` (coaching, school, college, organization; missing means coaching) and optional `classLabel` / `classLabelPlural`. Defaults per kind live in `src/convex/model/labels.ts` (`labelsOf`), and `institutes.queries.get` returns the resolved `labels`. Pages use `useLabels()` instead of hard-coding "Batch".
- A batch's `exam` is optional. The Syllabus (JEE topic tree) link shows only for coaching institutes.
- The internal names (`batches`, `batchId`) do not change: only what people read does.
- Staff can be moved between admin, educator and assistant (`members.mutations.changeRole`); only an owner can make or remove an admin.

## Consequences
- Existing institutes keep working unchanged.
- Some words still say "batch" or "student" in less-used pages; they move to `useLabels()` as those pages are touched. Roles keep their fixed names.
