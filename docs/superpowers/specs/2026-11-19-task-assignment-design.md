# Task Assignment via Members Mirror — Design

Date: 2026-11-19
Status: Approved (conversation with Bruno)

## Intent

Tasks gain an assignee, selectable from the team roster in the task modal,
without exposing the roster's emails to non-admin members. A lightweight
`members` collection mirrors only the safe roster fields.

## Decisions made

- **`members/{username}` collection:** exactly three fields — `username`,
  `department`, `photoURL`. No email. Rules: read = any team member
  (`isTeamMember`), write = TDs and up (`isAdminDept`). Keyed by username so
  task references (`assignee` = username) stay simple.
- **Mirror at every `users` write** — there are exactly two in the codebase:
  - `approveAccessRequest` (`accessRequests.ts:91-115`) also upserts the
    member doc (username, department, photoURL).
  - `updateUsername` (`auth.ts:137-148`) migrates the member doc (write new
    username's doc, delete the old) **and re-points tasks assigned to the old
    username** (executor's call — better than the previously discussed
    degrade-to-text fallback, and cheap: one indexed query + batch update;
    tasks updates are team-writable and only enforce `createdBy`
    immutability).
- **Self-healing sync button on the Users roster page** (admin-only): upserts
  a member doc for every roster user and prunes stale members. Doubles as
  the one-time backfill for existing users; no script.
- **Task model:** optional `assignee: string` ("" = unassigned).
  `addTask`/`updateTask` gain an assignee parameter; no rules changes (task
  updates only enforce `createdBy` immutability).
- **Modal:** an Assignee select listing the host page's members — all
  departments mapping to the page key via `DEPARTMENT_TO_PAGE` (so the
  Software page offers software/teamleader/TDs) — plus "Unassigned", plus
  the current assignee even when they're no longer in the list.
- **Row display:** small avatar + username badge; degrades to plain text
  when the member lookup misses.
- **Non-goals:** no "my tasks" filtering; no TodoPage badge (read-only
  consumer, later); no roster-page UI changes beyond the sync button; no
  email exposure anywhere in members.

## Constraints

- Standing: no test framework (verification = `npm run build` + `npm run lint`,
  plus signed-in human checks); work straight on `dev`; nothing pushed
  without the user's say-so.
- `users` reads keep their current admin-only rules — the split exists so
  non-admins never need to read `users`.

## Approaches considered

1. **Split `members` mirror** (chosen) — safe projection, team-readable,
   no rules exposure change for `users`.
2. Open `users` list to all members — rejected: leaks emails to everyone.
3. Free-text assignee — rejected: typo-prone, no avatar, no validation.
