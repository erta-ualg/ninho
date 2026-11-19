# Editable Department Tasks — Design

Date: 2026-11-18
Status: Approved (conversation with Bruno)

## Intent

Fix typos and date mistakes on department tasks without deleting and
recreating, which loses the added-on date and forces re-entry.

## Decisions made

- **Permission:** same gate as add/delete — `canManage` (own department's
  page, or admin/Technical Director on any page). Not creator-only. Confirmed
  with the user; the rules already allow team-wide task writes.
- **UI:** inline row editing in `TasksCard` — a pencil button (shown when
  `canManage`, next to the existing delete button) swaps the row into title +
  start/end date inputs with Save/Cancel. Chosen over a modal because the use
  case is quick typo fixes; the systems manager's modal pattern is heavier
  than needed here.
- **Validation:** Save disabled unless title is non-empty and end ≥ start —
  same rule as adding.
- **Attribution:** edits never touch `createdBy`, `createdAt`, or completed
  state (the rules require `createdBy` to be unchanged on task updates).
- **Concurrent-delete safety:** `updateTask` uses `updateDoc`, which fails
  loudly on a missing doc, rather than `setDoc`-merge — the same
  resurrection trap the reviewer caught in the systems work (2026-11-17).
- **Completed tasks are editable** — a typo in a done task still needs fixing;
  the checkbox stays separate from the edit row.

## Non-goals

- No editing of attribution, added date, or completed state via the edit row.
- No changes to `TodoPage` (read-only listing; picks up edited titles).
- No Firestore rules changes (`tasks` updates already allowed, attribution
  immutability already enforced server-side).

## Constraints

- Standing constraint (user-approved, carried from 2026-11-17): no test
  framework; per-task verification is `npm run build` (tsc + vite) and
  `npm run lint` (oxlint), plus a signed-in human check.
- Work happens straight on `dev`; nothing is pushed to remote without
  the user's say-so.

## Approaches considered

1. **Inline row editing** (chosen) — one click to fix a typo, matches the
   card's compact row style.
2. Modal form (RepoFormModal pattern) — rejected: heavier than the use case
   warrants; reserved for multi-field forms like repos and systems.
