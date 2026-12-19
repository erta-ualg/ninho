# Issue #19 F3–F6 design — shared contracts, routing, rules

**Date:** 2026-12-19
**Issue:** #19 (reopened after F1/F2 landed in #28)
**Branch:** `feat/issue-19-f3-f6` (from `dev`)

## Scope

Finish the foundation work that other workstreams (#20–#22) depend on:

- **F3** shared `calendar_events` and `competitions` models and helpers.
- **F4** typed `HomeSummary` contract and Home rendering.
- **F5** `feedback` contract with `FB-###` numbering from `counters/feedback` and task links.
- **F6** route/breadcrumb/dispatch registration in `App.tsx`, `firestore.rules`, docs, and seed data.

Out of scope: feature pages owned by #20–#22, Google Calendar, Firebase Storage, new dependencies, routing/state libraries, test frameworks, and `Sidebar.tsx` / `App.css` edits.

## Decisions

- **Leadership flags** (`teamleader`, `departmentleader`, `technicaldirector`) remain admin-editable only. `department` stays the primary department; multiple DLs per department / `leadOf` is deferred.
- TDs keep admin access; all TL/DL/TD leaders can write calendar events and competitions. Non-leaders are denied by rules.
- Calendar visibility is encoded in the `audience` array (`public`, department key, username, `leadership`) and queried with `array-contains-any`. `buildEventAudience` defaults an empty audience to `["public"]`.
- `calendar_events` and `deadlines` are the same collection; `kind` distinguishes them. `competitions` stores deadline metadata.
- Home computes `HomeSummary` client-side from the same tasks/events read as the build snapshot (`Promise.all`, one tasks query, one events query). Polls, requests, and request/sponsorship counts are empty/zero placeholders until #20–#22 land.
- Feedback uses global `FB-###` display ids allocated by a transaction on `counters/feedback`. If the counter document is missing the transaction starts at `FB-001`. No counter means no fallback auto-id path is needed because the transaction creates the counter.
- Feedback enums: `type` = `suggestion | bug | question | other`, `priority` = `high | medium | low`, `status` = `open | in_progress | resolved | wont_do`.
- Feedback rules (provisional for #21): team read; author-attributed create with `status == open` and `taskId == ""`; update by leader or author with attribution/display id/createdAt immutable; delete by leader only. `counters/feedback` is team read/write, no delete.
- `tasks.feedbackId` stores the display id so task cards render `[FB-###]` without an extra read. Link/unlink helpers update both documents; deleting a task never deletes feedback.
- New static routes render `src/pages/shared/PlaceholderPage.tsx` until #20–#22 supply their pages: `calendar`, `deadlines`, `notes`, `polls`, `members`, `penalty-points`, `feedback`, `requests`, `storage`.
- `Sidebar.tsx` is untouched; #22 owns navigation entries.
- Composite Firestore indexes are not required by the new queries (single-field array membership uses automatic indexes); `firebase.json` keeps rules-only config.

## Data contracts

- **`calendar_events/{auto-id}`**: `kind`, `title`, `description`, `startDate`, `startTime`, `endDate`, `endTime`, `allDay`, `category`, `audience[]`, `assignees[]`, `departments[]`, `createdBy`, `source`, `sourceId`, `competitionId`, `createdAt`, `updatedAt`.
- **`competitions/{auto-id}`**: `name`, `season`, `startDate`, `endDate`, `location`, `status` (`planned | confirmed | done`), `createdBy`, `createdAt`.
- **`feedback/{auto-id}`**: `displayId` (`FB-###`), `title`, `description`, `type`, `priority`, `status`, `author`, `department`, `taskId`, `createdAt`, `updatedAt`.
- **`counters/feedback`**: `{ count: number }`.

## Rules

- `calendar_events`: read if team member and audience matches (`public`, own department, own username, or `leadership` for leaders); create/update/delete leader-only with caller-attributed immutable `createdBy` and validated shape.
- `competitions`: team read; leader-only create/update/delete with immutable `createdBy`/`createdAt` and validated shape.
- `feedback`: team read; create enforces caller attribution, own department, `open`, empty `taskId`, valid enums/shape; update requires leader or author with immutable attribution/display id/createdAt; delete leader-only.
- `counters`: team read and write only for `feedback` counter with `{ count }` positive integer; no delete.

## Verification

- `npm run build`, `npm run lint`, `npm run format:check`.
- Firestore emulator start confirms `firestore.rules` compiles.
- Human manual checks (with emulator + two Google accounts / role edits): calendar audience visibility, leader vs non-leader writes, competition writes, feedback numbering + link/unlink + task deletion survival, task card `[FB-###]`, Home overview, deep links/back-forward for new routes.
- `firestore.rules` must be deployed manually in the Firebase console after review.
