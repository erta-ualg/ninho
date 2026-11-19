# Task Add/Edit via Modal — Design

Date: 2026-11-19
Status: Approved (plan-mode conversation with Bruno; add-modal decision confirmed)

## Intent

Replace the TasksCard's inline add row and inline edit row with a single
modal, following the repo's established `RepoFormModal`/`SystemFormModal`
pattern. Inline row editing proved cluttered and incompatible with some
setups; the card becomes simpler.

## Decisions made

- **One modal, two modes** — `TaskFormModal` with `task: DepartmentTask | null`
  (null = create), exactly the `RepoFormModal` pattern: portal,
  `modal modal-open`, form state + saving/error inside the modal,
  save-disabled rule, Cancel/Save in `modal-action`.
- **Create mode:** title + start/end dates, defaults today → tomorrow
  (mirroring the removed inline row), calls `addTask(department, title,
  username, startDate, endDate)`.
- **Edit mode:** same fields prefilled from the task, calls
  `updateTask(task.id, …)` — concurrency (`updateDoc`), attribution
  immutability, and validation guarantees carry over unchanged from
  2026-11-18.
- **Validation:** title non-empty (trimmed), both dates set, end ≥ start —
  identical for both modes; Enter-to-save kept.
- **Errors:** displayed inside the modal (not-found race mapped to "This
  task was deleted by someone else."). The card's error line is removed —
  it existed only for the inline editor.
- **Card header** gains an "Add task" button (`canManage` only) next to the
  open-count badge; pencil opens the modal in edit mode.
- **Gate:** unchanged — add/edit only when `canManage`, same as before.

## Non-goals

- No changes to `updateTask`/`addTask` in `src/lib/tasks.ts`.
- No changes to delete/complete behavior, `canManage` wiring, or the rules.
- No changes to TodoPage (read-only consumer).

## Constraints

- Standing constraints carried over: no test framework (verification =
  `npm run build` + `npm run lint`, plus a signed-in human check); work
  straight on `dev`; nothing pushed to remote without the user's say-so.
- After a successful save the modal closes and the card reloads; the edit
  must close *before* refetching so a slow reload can't read as a failed
  save (lesson recorded in the 2026-11-18 ledger).
