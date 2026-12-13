# 0022. Live classes are links, not video

- Status: accepted
- Date: 2026-12-13
- Deciders: owner / claude

## Context
The roadmap said GurukulOS does not build live classes. The owner wants a live class feature like Meet inside the platform.

## Decision
- No video infrastructure, recording or storage. An online session's existing `location` holds the meeting link from any provider (Meet, Zoom, Jitsi).
- The link must start with `https://`; it is checked on save, and the pages show it as a link only if it passes. Before this, the session page rendered whatever text was saved as a link, so a `javascript:` address would have run.
- The class page shows a "Live now" or "Next class" banner with a **Join class** button from 10 minutes before the start (`schedule.queries.live`, time passed in by the page).
- An embedded self-hosted Jitsi, if ever wanted, is a separate decision with a privacy review for minors (ADR-0011).

## Consequences
- Existing online sessions with a non-https link stop showing Join until the teacher fixes the link.
- Attendance still has its own screen; it is not taken automatically from the call.
