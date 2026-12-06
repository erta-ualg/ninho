# Task Add/Edit Modal Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the TasksCard's inline add row and inline edit row with one modal (create + edit modes), following the repo's `RepoFormModal` pattern.

**Architecture:** New `TaskFormModal.tsx` owning form state, validation, saving, and error display; calls `addTask` (create) or `updateTask` (edit). `TasksCard.tsx` drops both inline rows and its error state, gains an "Add task" header button, and its pencil opens the modal in edit mode.

**Tech Stack:** React 19 + TypeScript, Firebase v12 (Firestore), Tailwind + daisyUI, Vite.

**Spec:** `docs/superpowers/specs/2026-11-19-task-modal-design.md`

## Global Constraints

- No test framework (standing constraint): verification is `npm run build` (runs `tsc -b && vite build`) and `npm run lint` (oxlint), both exit 0.
- `src/lib/tasks.ts` is NOT modified — `addTask`/`updateTask` signatures are consumed as-is.
- Modal must be a `createPortal` with `modal modal-open` / `modal-box text-base-content` / `modal-action`, cloning `RepoFormModal.tsx`.
- Save must close the modal BEFORE the card's `reload()` (a slow refetch must not read as a failed save — 2026-11-18 ledger lesson).
- Work happens straight on `dev`; nothing pushed to remote.

## Review Focus

- Create writes `createdBy` = the signed-in username and `completed: false`; edit never writes `createdBy`/`createdAt`/completed state. (Pinned: Task 1 implementation + Task 2 manual check 3.)
- Deleting a task while its edit modal is open, then saving → friendly "This task was deleted by someone else." inside the modal, no junk doc (updateDoc guard). (Pinned: Task 1 implementation carries `friendlyEditError`.)
- Empty title or end < start → Save disabled in BOTH modes. (Pinned: Task 2 manual check 2.)
- Modal never opens for non-`canManage` users (no add button, no pencil). (Pinned: Task 2 manual check 4.)
- Successful save closes the modal, then reloads; cancel never writes. (Pinned: Task 2 manual check 1/5.)

---

### Task 1: `TaskFormModal` component

**Files:**

- Create: `src/components/TaskFormModal.tsx`

**Interfaces:**

- Consumes: `addTask`, `updateTask`, `DepartmentTask` from `src/lib/tasks.ts`.
- Produces (used by Task 2):

```tsx
type Props = {
  department: string;            // page key, e.g. "deps-dynamics"
  username: string;              // signed-in user; becomes createdBy on create
  task: DepartmentTask | null;   // null = create new task
  onClose: () => void;
  onSaved: () => void;
};
export default function TaskFormModal(props: Props): // portal modal, void
```

- [ ] **Step 1: Write `src/components/TaskFormModal.tsx`**

Clone `RepoFormModal.tsx` exactly (portal, `modal modal-open`, `modal-box text-base-content`, form state + `saving` + `error`, save-disabled logic, `modal-action` Cancel/Save). Fields: Title (`input input-bordered input-sm w-full`, Enter saves) and Planned start/end (`type="date"`). Create-mode defaults: title `""`, start = today, end = tomorrow (`new Date(Date.now() + 86_400_000).toISOString().slice(0, 10)`); edit-mode prefill from `task`. Save disabled unless title trimmed non-empty, both dates set, end ≥ start, not saving. Save calls `addTask(department, title, username, startDate, endDate)` (create) or `updateTask(task.id, title, startDate, endDate)` (edit), then `onSaved()`. Error mapping: not-found → `"This task was deleted by someone else."`, else `Save failed: <message>` (carry `friendlyEditError` from `TasksCard.tsx:69-78` into this file). Heading: "New task" / `Edit task — <title>`.

- [ ] **Step 2: Verify build and lint pass**

Run: `npm run build && npm run lint`
Expected: both exit 0.

- [ ] **Step 3: Commit**

```bash
git add src/components/TaskFormModal.tsx docs/superpowers/specs/2026-11-19-task-modal-design.md docs/superpowers/plans/2026-11-19-task-modal.md
git commit -m "feat: add task form modal for create and edit"
```

### Task 2: Rewire `TasksCard` to the modal

**Files:**

- Modify: `src/components/TasksCard.tsx`

**Interfaces:**

- Consumes: `TaskFormModal` (Task 1), existing `addTask`-era props (`department`, `username`, `canManage`), `reload()`.

- [ ] **Step 1: Replace both inline rows and the card error state with modal wiring**

Remove: the inline add row (`draft`/`startDate`/`endDate` states, `handleAdd`, the add-form JSX), the inline edit row (the `task.id === editingId` branch), `editingId`/`editDraft`/`editInvalid`/`startEdit`/`cancelEdit`/`handleEditSave`, and the card-level `error` state + error alert line. Keep: `tasks`/`loading`/`busy`, `handleToggle`, `handleDelete`, `reload()`.

Add: `const [adding, setAdding] = useState(false);` and `const [editingTask, setEditingTask] = useState<DepartmentTask | null>(null);`. Header row gains an "Add task" `btn btn-primary btn-sm` (visible when `canManage`) next to the open badge. Pencil button opens edit mode: `setEditingTask(task)`. Render at the card's end:

```tsx
{
  (adding || editingTask) && (
    <TaskFormModal
      department={department}
      username={username}
      task={editingTask}
      onClose={() => {
        setAdding(false);
        setEditingTask(null);
      }}
      onSaved={() => {
        setAdding(false);
        setEditingTask(null);
        void reload();
      }}
    />
  );
}
```

- [ ] **Step 2: Verify build and lint pass**

Run: `npm run build && npm run lint`
Expected: both exit 0.

- [ ] **Step 3: Commit**

```bash
git add src/components/TasksCard.tsx
git commit -m "feat: task add/edit via modal in TasksCard"
```

- [ ] **Step 4: Manual verification (signed-in human; app is behind Google auth)**

1. "Add task" opens the modal with today→tomorrow prefilled; saving adds the task with correct creator/dates.
2. Clear the title or set end < start → Save disabled, in both add and edit modes.
3. Edit a task → modal prefilled; after save the row shows new title/dates while creator, added date, and done date are unchanged; checkbox/completed state unaffected.
4. A non-`canManage` viewer sees no "Add task" button and no pencil.
5. Cancel closes the modal with no write; a successful save closes the modal before the list refreshes.
6. _(Optional, two sessions)_ Save an edit on a task another admin just deleted → "This task was deleted by someone else." inside the modal; no junk doc in Firestore.
