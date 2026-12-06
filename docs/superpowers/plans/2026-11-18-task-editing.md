# Editable Department Tasks Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let users who can manage a page's tasks edit a task's title and dates inline in the TasksCard, without deleting and recreating it.

**Architecture:** One new `updateTask` function in `src/lib/tasks.ts` using `updateDoc` (fails loudly on a concurrently deleted task; never touches `createdBy`/`createdAt`/completed state). Inline edit mode in `src/components/TasksCard.tsx`: a pencil button swaps the row into title + date inputs with Save/Cancel, gated by the existing `canManage` prop.

**Tech Stack:** React 19 + TypeScript, Firebase v12 (Firestore), Tailwind + daisyUI, Vite.

**Spec:** `docs/superpowers/specs/2026-11-18-task-editing-design.md`

## Global Constraints

- No test framework (standing user-approved constraint): verification is `npm run build` (runs `tsc -b && vite build`) and `npm run lint` (oxlint), both exit 0.
- `updateTask` must use `updateDoc` from `firebase/firestore`, NOT `setDoc` with merge — a merge write would silently resurrect a concurrently deleted task as a partial doc.
- Edits must never write `createdBy`, `createdAt`, `completed`, or `completedAt` — the rules require `request.resource.data.createdBy == resource.data.createdBy` on updates (firestore.rules `match /tasks` update).
- Work happens straight on `dev`; nothing pushed to remote.

## Review Focus

- Editing a task must preserve `createdBy`, `createdAt`, completed state and the "added … / done …" line in the row metadata (`TasksCard.tsx:167-175`). (Pinned: Task 2 manual check 2.)
- Saving an edit on a task deleted by someone else mid-edit → loud failure surfaced in the card's error line, no partial doc created in Firestore. (Pinned: Task 1 verification — `updateDoc` not-found behavior is the guard.)
- Empty title or `endDate < startDate` → Save button disabled, mirroring the add form's disabled rule (`TasksCard.tsx:122-128`). (Pinned: Task 2 manual check 3.)
- Edit affordance hidden entirely for users without `canManage` (the card's existing gate; no new gate). (Pinned: Task 2 manual check 4.)
- Cancelling an edit returns the row to display state with no writes. (Pinned: Task 2 manual check 5.)

---

### Task 1: `updateTask` in `src/lib/tasks.ts`

**Files:**

- Modify: `src/lib/tasks.ts`
- Commit also: `docs/superpowers/specs/2026-11-18-task-editing-design.md` and this plan file (fold the docs commit into this task's commit).

**Interfaces:**

- Consumes: existing imports in `src/lib/tasks.ts` (add `updateDoc` to the `firebase/firestore` import; `doc` already imported).
- Produces (used by Task 2):

```ts
/** Edit a task's title and dates. Uses updateDoc so a concurrently
 *  deleted task fails loudly instead of being resurrected as a partial
 *  doc. Never touches createdBy/createdAt/completed fields. */
export async function updateTask(
  id: string,
  title: string,
  startDate: string,
  endDate: string,
): Promise<void>;
```

- [ ] **Step 1: Implement `updateTask` in `src/lib/tasks.ts`**

Body: `await updateDoc(doc(db, COLLECTION, id), { title: title.trim(), startDate, endDate });`. Add `updateDoc` to the existing `firebase/firestore` import list. Place it next to `deleteTask` (line ~117).

- [ ] **Step 2: Verify build and lint pass**

Run: `npm run build && npm run lint`
Expected: both exit 0.

- [ ] **Step 3: Commit**

```bash
git add src/lib/tasks.ts docs/superpowers/specs/2026-11-18-task-editing-design.md docs/superpowers/plans/2026-11-18-task-editing.md
git commit -m "feat: add updateTask for editable department tasks"
```

### Task 2: Inline row editing in `TasksCard.tsx`

**Files:**

- Modify: `src/components/TasksCard.tsx`

**Interfaces:**

- Consumes: `updateTask` (Task 1), `DepartmentTask`, existing `canManage`/`busy`/`reload()` in the card.

- [ ] **Step 1: Add inline edit state and handlers**

New state: `editingId: string | null` and `editDraft: { title: string; startDate: string; endDate: string }`. Handlers:

- `startEdit(task)`: only when `canManage && !busy` — set `editingId = task.id`, prefill `editDraft` from `task.title/task.startDate/task.endDate`.
- `cancelEdit()`: clear `editingId` (no writes).
- `handleEditSave()`: disabled unless `editDraft.title.trim() !== ""`, both dates set, `endDate >= startDate`, `!busy`; calls `updateTask(editingId, …)` then `await reload()` and clears `editingId`. Wrap in try/catch setting a new `error: string | null` state (the card currently has none); render `error` as `<div className="alert alert-error py-2 text-sm"><span>{error}</span></div>` above the list, cleared on any next successful mutation.

- [ ] **Step 2: Swap the row into edit mode when `task.id === editingId`**

When the row is in edit mode (and only when `canManage`), render instead of the display row: a text input (title, Enter key saves), two `type="date"` inputs (aria-labels "Task start date"/"Task end date"), and Save (`btn btn-primary btn-sm`, disabled per `handleEditSave`'s rule) + Cancel (`btn btn-ghost btn-sm`) buttons. Keep the completed checkbox visible and functional in edit mode (it toggles via the existing `handleToggle`).

- [ ] **Step 3: Add the pencil Edit button to display rows**

Next to the existing delete button (`TasksCard.tsx:177-199`), when `canManage`: a `btn btn-ghost btn-xs text-base-content/50` button with a pencil SVG (same inline-SVG pattern as the delete icon) and `title="Edit task"`, calling `startEdit(task)`.

- [ ] **Step 4: Verify build and lint pass**

Run: `npm run build && npm run lint`
Expected: both exit 0.

- [ ] **Step 5: Commit**

```bash
git add src/components/TasksCard.tsx
git commit -m "feat: inline editing for department tasks"
```

- [ ] **Step 6: Manual verification (signed-in human; app is behind Google auth)**

1. Edit a task's title and dates → Save → row shows new values; still open/completed as before.
2. Row metadata still shows the original `createdBy`, added date, and done date.
3. Clear the title or set end < start → Save disabled.
4. A non-`canManage` viewer sees no Edit button.
5. Cancel mid-edit → row returns to display, no write fired.
6. (Optional, needs two sessions) Edit a task another admin deletes first → error line appears in the card, no junk doc in Firestore.
