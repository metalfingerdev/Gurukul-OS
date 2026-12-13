# 0015. A visual identity of its own: the blackboard and the register

- Status: superseded by ADR-0016 (palette)
- Date: 2026-12-09
- Deciders: owner / claude

## Context
ADR-0014 gave the app one calm style, but kept the template's placeholder colours and the system font, so GurukulOS still looked like the starter template. Most GurukulOS pages were plain HTML with no styling (T-026 to T-031). The owner asked for a bold new identity across every page, with a new palette, a webfont and a brand, while the app still has to work all day on a cheap Android phone over slow 4G.

## Decision
The identity comes from the front of an Indian coaching classroom.

- **The blackboard is the one bold surface.** A deep board green (`board`, with `chalk` text) is used for the app bar, the institute navigation, the landing hero, the sign-in panel and the test-taking bar. Everything else stays quiet: white sheets on a cool chalk-paper grey.
- **Palette** (`src/themes/palette.css`, layer names and order unchanged): primary is board green for actions; secondary is marigold, kept for the one thing on a screen to notice (the current page, the main call to action, "waiting for consent"); danger is correction-pen red; info is ballpoint blue. New tokens: `board`, `board-raised`, `chalk`, `chalk-muted`, `--font-display`. Light only.
- **Type.** Headings use Anek Latin, a variable face from Ek Type, an Indian foundry whose family also covers Devanagari for when Hindi arrives (T-021). It is self-hosted through `@fontsource-variable/anek-latin`, weight axis only (45 KB for Latin), with `font-display: swap`. Body text stays on the system font, so reading never waits for a download. Figures in tables and lists are tabular.
- **The register.** Plain page content (headings, lists, tables, forms, buttons, alerts) inside `main` gets the house look from `src/app.css` (`@layer components`, `@scope (main) to ([data-designed])`): lists are ruled sheets, tables are registers, a form's submit button is the main action, radio options are tap chips (attendance), `role="alert"` and `role="status"` paragraphs are coloured messages. A page or component with its own design puts `data-designed` on its root and the register leaves it alone.
- **Brand mark.** A slate with a register tick and a dot of marigold chalk (`static/icon.svg`, `src/lib/gurukul/Brand.svelte`), replacing the Svelte logo favicon.
- **Navigation** inside an institute is grouped by job (Classes, Teaching or Learning, Money, Institute) and filtered by role: a column on desktop, a sideways-scrolling strip on a phone.
- Kept from ADR-0014: 1px borders, no hard shadows (floating layers use `shadow-float`), the `edge` utility names.

## Consequences
- Every page has the identity, including pages written later as plain HTML, without per-page CSS.
- `@scope` needs Chrome 118, Safari 17.4 or Firefox 128. On an older browser the register styles are skipped and plain pages show unstyled but still work.
- Template files are edited further (`app.css`, `palette.css`, the UI kit, the sign-in frame); re-pulling them with jsrepo would undo this, so compare before accepting an update.
- One more front-end dependency (the font package, MIT/OFL, no runtime cost).

## Alternatives considered
- Keep ADR-0014's calm style and only polish it: the owner chose a new identity.
- A width-axis version of the font for condensed display headings: more expressive, but 104 KB instead of 45 KB for Latin.
- A webfont for body text too: rejected for speed on slow connections; the system font reads well and covers Indian scripts.
