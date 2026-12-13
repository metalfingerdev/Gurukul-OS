# 0020. Assignments and the gradebook

- Status: accepted
- Date: 2026-12-13
- Deciders: owner / claude

## Context
Classroom-style work (instructions, points, a due date, turn in, return with a grade) does not fit `homework`, which is built from question-bank items with auto-marking and hints.

## Decision
- New tables `assignments` and `assignmentSubmissions`; `homework` is left alone. Both kinds of work stay: homework for practice questions, assignments for everything else.
- An assignment is a draft or assigned. Assigning posts a line to the class stream. Points 0 means ungraded. A student turns in text and an optional http(s) link, and can change it until the teacher returns it; the teacher can reopen it. Late work is flagged, or refused when the assignment says so.
- Access goes through `requireBatch`: teachers (owner, admin, assigned educator) create, grade and see everyone; assistants read the gradebook; students see assigned work and only their own submission; parents see assigned work only.
- The gradebook (`grades.queries.forBatch`) shows each graded assignment, the assignment total as a percentage (only returned, graded work counts) and attendance over sessions already held. It takes `now` as an argument so the query is deterministic. CSV download is built in the browser.
- A student To-do page lists assigned work across their classes.

## Consequences
- Test scores and homework marks are not in the gradebook yet; they remain on their own pages. File uploads for submissions are not built (a link is).
- No notifications when work is assigned or returned (Phase D).
