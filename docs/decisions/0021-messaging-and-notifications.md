# 0021. Messaging and notifications

- Status: accepted
- Date: 2026-12-13
- Deciders: owner / claude

## Context
Classroom-style products need messages and alerts, but GurukulOS is used by minors (ADR-0011), so private messaging needs a hard safety rule.

## Decision
- Only one-to-one conversations (`threads`, `threadMembers`, `messages`). Class-wide talk is the stream (ADR-0019); there are no group chats.
- **The rule:** a conversation needs a staff member (owner, admin, educator, assistant) at one end. Students never message other students or parents privately; parents never message students or other parents. It is checked on start and on every send, so removing someone's staff role stops the conversation. Both people must be active members of the institute.
- Reading is limited to the two participants; owners and admins do not read private threads. Any participant can report a message with a reason, and owners and admins see reports (`messages.queries.reports`). No edit or delete yet.
- Notifications (`notifications`) are in-app only: a new message, a new assignment, returned work. The institute menu shows the unread count. Email and push are not built; email stays gated on the `communications` consent and the Resend key (Q-6, T-115).
- Messages are personal data: erasure and export must cover them (follow-up in the privacy tasks).

## Consequences
- Moderation depends on reports. If the owner wants proactive review, that needs a separate decision.
- The lawyer review (Q-8) should cover messaging with minors before real students use it.
