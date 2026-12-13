# 0016. The notebook and the marker

- Status: accepted
- Date: 2026-12-13
- Deciders: owner / claude
- Supersedes: ADR-0015 (palette only)

## Context
The owner asked for a new look across the whole site. ADR-0015 (board green) was built on named tokens, so a new look is a change of values.

## Decision
- **Paper:** warm cream layers (`background`, `midground`, `foreground`) instead of cool grey-green, so white-ish sheets read as notebook pages.
- **Ink:** primary is deep indigo; text and borders lean indigo. Secondary stays marigold, for the one thing to notice. Info is a teal-blue so it stays distinct from primary.
- **Board:** `board`, `board-raised`, `chalk` keep their names and roles (app bar, institute menu, landing hero, sign-in panel, test bar) but are now deep indigo with a warm white. No page needed editing.
- **Mark and overlays:** `static/icon.svg` and the modal backdrops recoloured to indigo.
- Kept from ADR-0015: Anek Latin headings, system body font, the register in `src/app.css` and the `data-designed` contract, 1px borders, light only.

## Consequences
- One file of values (`src/themes/palette.css`) carries the identity; rebranding again is the same change.
- Contrast was set by eye, not measured; check text on marigold and on `board-raised` before deploying.
