# 0019. The class stream

- Status: accepted
- Date: 2026-12-13
- Deciders: owner / claude

## Context
A class needs one place for posts, materials, announcements and discussion, like Google Classroom's stream, without a second system beside announcements.

## Decision
- Two tables: `streamPosts` (kind post or material, markdown body, up to 5 http(s) links, up to 5 of the author's Office files) and `streamComments`. Both carry `instituteId` and `batchId`; reads go through `by_batch`.
- Existing announcements are not migrated: `stream.queries.list` merges the batch's announcements in as read-only "Announcement" items.
- Who can do what, all through `requireBatch`: anyone who can read the batch reads; teachers (owner, admin, assigned educator) post, pin, delete anything and post materials; students comment, and post only when the teacher turns on `studentsCanPost`; parents read only. Authors delete their own posts and comments. Archived classes are read-only.
- Attaching an Office file makes it shared (read only) with the institute, so readers can open it.
- The class page is tabbed: Stream, Classwork, People, Schedule, Settings (a new `Tabs` in `src/lib/ui`).

## Consequences
- No notifications yet (Phase D). No threaded replies or reactions.
- Stream reads are bounded (100 posts, 500 comments newest first per class).
