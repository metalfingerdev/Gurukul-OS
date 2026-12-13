# 0017. A built-in office suite

- Status: accepted
- Date: 2026-12-13
- Deciders: owner / claude

## Context
The owner asked for a full office suite with "native" versions of typical apps. ADR-0008 keeps GurukulOS a PWA, so "native" means built into the web app, not installed apps.

## Decision
Five small apps share one table, `officeFiles` (kind: doc, sheet, slides, note, calendar; text or JSON content), and one module, `src/convex/office/files.ts`. The UI is `src/routes/i/[instituteId]/office` with one editor component per kind in `src/lib/office/`.
- Files are private to their owner; the owner can share one read-only with the institute. Staff and students may use the suite (`office.use`); parents may not.
- Autosave sends the whole content after 700 ms of quiet; last write wins. No live co-editing yet.
- Documents are HTML cleaned to a tag allow-list with no attributes on load, because shared files are read by others. Spreadsheet formulas use our own evaluator (`src/lib/office/formula.ts`), never `eval`.
- Content is capped at 400,000 characters per file.

## Consequences
- Not Word/Excel compatible: no import or export yet, no charts, no images.
- Live co-editing would need operational transforms or a CRDT component; deliberately not built.
