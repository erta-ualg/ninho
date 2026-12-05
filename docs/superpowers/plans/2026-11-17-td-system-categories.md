# TD-Managed System Categories Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let Technical Directors and up add, edit, and remove system completion categories inline on the report pages, backed by the `systems` collection.

**Architecture:** New CRUD functions in `src/lib/systems.ts` (create with unique slug, update label/dates, delete doc only). A `SystemListManager` card with a `SystemFormModal` (cloning the `RepoFormModal` pattern) renders above `SystemCompletionCard` on `SoftwarePage` and `DepartmentPage`, gated by `isAdmin()`. Pages hold the systems list and refetch after mutations. The Gantt import script is deleted.

**Tech Stack:** React 19 + TypeScript, Firebase v12 (Firestore), Tailwind + daisyUI, Vite.

**Spec:** `docs/superpowers/specs/2026-11-17-td-system-categories-design.md`

## Global Constraints

- No test framework exists in this repo; do not add one. Each task's verification is `npm run build` (runs `tsc -b && vite build`) and `npm run lint` (oxlint), both expected to pass clean.
- Follow existing file patterns: daisyUI classes (`card bg-base-100 border border-base-300 rounded-box`, `btn btn-ghost btn-xs`, `modal modal-open` via `createPortal`), `window.confirm` for deletes (see `removeRepo` in SoftwarePage).
- The `code` slug is immutable after creation; edits touch only `label`, `startDate`, `endDate`.
- `startDate`/`endDate` are optional (`""` allowed) `YYYY-MM-DD` strings, matching `SystemDefinition` in `src/lib/systems.ts:15-17`.
- Dates rule (mirrors `SystemCompletionCard.tsx:145-147`): if both dates are set, `endDate >= startDate` is required.
- Do not touch `firestore.rules`, `system_status`, or the wiki submodule.

## Review Focus

- Removing a system that has filed reports → confirm dialog must say reports stay in Firestore but become invisible; removal must not error on refetch. (Pinned: Task 4 manual check 3.)
- Adding a label whose slug already exists → must NOT overwrite the existing doc; collision appends `-2`, `-3`, … (Pinned: Task 1 verification — the uniqueness loop is in `createSystem`.)
- `endDate < startDate` in the form → save button disabled, mirroring the report editor's rule. (Pinned: Task 2 manual check.)
- A TD visiting another department's page → manage card visible and functional there, because the gate is `isAdmin(myDepartment)`, not page ownership. (Pinned: Task 4 manual check 4.)
- A system created with no dates → renders on the page's report list with `plannedStart: undefined` and does not break `TimelinePage` (which gates on `system.startDate && system.endDate`). (Pinned: Task 4 manual check 5.)

---

### Task 1: CRUD in `src/lib/systems.ts`

**Files:**

- Modify: `src/lib/systems.ts`
- Modify: `src/lib/systems.ts:1-48` doc comment (no longer "seeded by the script"; in-app maintained by Technical Directors)

**Interfaces:**

- Consumes: existing imports from `firebase/firestore` (`collection`, `doc`, `getDocs`, `query`, `where` — extend with `deleteDoc`, `getDoc`, `setDoc`, `serverTimestamp` as needed).
- Produces (used by Tasks 2–4):

```ts
/** Slug from a label: lowercase, diacritics folded, non-alphanumerics → dashes. */
export function slugifyLabel(label: string): string;

/** Create a system in `department` (page key, e.g. "deps-dynamics") at `order`.
 *  The code is a unique slug of the label; returns the generated code. */
export async function createSystem(input: {
  department: string;
  label: string;
  startDate: string;
  endDate: string;
  order: number;
}): Promise<string>;

/** Update display fields of an existing system; `code` is immutable. */
export async function updateSystem(input: {
  code: string;
  label: string;
  startDate: string;
  endDate: string;
}): Promise<void>;

/** Delete the systems doc. Filed system_status reports are intentionally
 *  left orphaned (per spec). */
export async function deleteSystem(code: string): Promise<void>;
```

- [ ] **Step 1: Implement `slugifyLabel` and the three functions in `src/lib/systems.ts`**

`slugifyLabel`: `label.toLowerCase().normalize("NFKD")`, strip combining marks (`/[\u0300-\u036f]/g`), replace runs of non-`[a-z0-9]` with `-`, trim leading/trailing dashes.

`createSystem`: candidate = `slugifyLabel(label) || "system"`; while `getDoc(doc(db, "systems", candidate))` exists, try `candidate + "-" + n` for n = 2, 3, …; then `setDoc(doc(db, "systems", code), { department, label: label.trim(), startDate, endDate, order }, { merge: false })` and return the code. (Slug collision MUST never overwrite: the existence check is the guard.)

`updateSystem`: `setDoc(doc(db, "systems", input.code), { label: label.trim(), startDate, endDate }, { merge: true })`.

`deleteSystem`: `deleteDoc(doc(db, "systems", code))`.

Update the file's top doc comment: the list is maintained in-app by Technical Directors and up (see the spec), not seeded by a script.

- [ ] **Step 2: Verify build and lint pass**

Run: `npm run build && npm run lint`
Expected: both exit 0, no type errors.

- [ ] **Step 3: Commit**

```bash
git add src/lib/systems.ts
git commit -m "feat: add systems CRUD for TD category management"
```

### Task 2: `SystemFormModal` component

**Files:**

- Create: `src/components/SystemFormModal.tsx`

**Interfaces:**

- Consumes: `createSystem`/`updateSystem` (Task 1), `SystemDefinition` (`src/lib/systems.ts:9-20`).
- Produces (used by Task 3):

```tsx
type Props = {
  department: string;              // page key the list belongs to, e.g. "deps-dynamics"
  system: SystemDefinition | null; // null = create new
  nextOrder: number;               // used only when creating
  onClose: () => void;
  onSaved: () => void;
};
export default function SystemFormModal(props: Props): // portal modal, void
```

- [ ] **Step 1: Write `src/components/SystemFormModal.tsx`**

Clone the `RepoFormModal.tsx` structure exactly (createPortal, `modal modal-open`, `modal-box text-base-content`, form state + `saving` + `error`, save disabled logic, `modal-action` Cancel/Save buttons). Fields:

- Label (`input input-bordered input-sm w-full`) — required, trimmed.
- Planned start (`type="date"`, optional).
- Planned end (`type="date"`, optional).

When `system` is non-null, prefill from `system.label/system.startDate/system.endDate`. Save calls `updateSystem({ code: system.code, … })` or `createSystem({ department, label, startDate, endDate, order: nextOrder })`, then `onSaved()`. Save button disabled unless label is non-empty and (`!(start && end)` or `end >= start`).

Below the date fields, a hint line shown when both dates are empty: `<p className="text-xs text-base-content/60">Without dates, this system won't appear on the Timeline until it is reported.</p>` (per the spec's add-warning).

- [ ] **Step 2: Verify build and lint pass**

Run: `npm run build && npm run lint`
Expected: both exit 0.

- [ ] **Step 3: Commit**

```bash
git add src/components/SystemFormModal.tsx
git commit -m "feat: add system category form modal"
```

### Task 3: `SystemListManager` component

**Files:**

- Create: `src/components/SystemListManager.tsx`

**Interfaces:**

- Consumes: `SystemFormModal` (Task 2), `deleteSystem` (Task 1), `SystemDefinition`.
- Produces (used by Task 4):

```tsx
type Props = {
  department: string;             // page key, e.g. "deps-dynamics"
  systems: SystemDefinition[];
  onChanged: () => void;          // page refetches its systems list
};
export default function SystemListManager(props: Props): // card, void
```

- [ ] **Step 1: Write `src/components/SystemListManager.tsx`**

A card in page style (`card bg-base-100 border border-base-300 rounded-box` → `card-body`):

- Header row: `h2.card-title text-lg` "System categories", a `badge badge-ghost badge-sm` with `systems.length`, and an "Add system" `btn btn-primary btn-sm`.
- One row per system (`flex flex-wrap items-center justify-between gap-3 rounded-box border border-base-300 bg-base-200/40 p-3`, cloning the repo row in `SoftwarePage.tsx:413-457`): label (font-medium), the code in `font-mono text-xs text-base-content/50`, the planned window as `startDate → endDate` (or "No dates set"), and Edit (`btn btn-ghost btn-xs`) + Remove (`btn btn-ghost btn-xs text-error`) buttons.
- Remove: `window.confirm("Remove \"" + label + "\"? Its filed reports stay in Firestore but become invisible.")`; on confirm `await deleteSystem(code)` then `onChanged()`; catch errors into an `alert alert-error` line (the `removeRepo` pattern).
- Add/Edit open `SystemFormModal` (`system = null` + `nextOrder = max(order) + 1` for add, the row's definition for edit); `onSaved` closes the modal and calls `onChanged()`.

- [ ] **Step 2: Verify build and lint pass**

Run: `npm run build && npm run lint`
Expected: both exit 0.

- [ ] **Step 3: Commit**

```bash
git add src/components/SystemListManager.tsx
git commit -m "feat: add system category manager card"
```

### Task 4: Page wiring + script deletion

**Files:**

- Modify: `src/pages/departments/SoftwarePage.tsx`
- Modify: `src/pages/departments/DepartmentPage.tsx`
- Delete: `scripts/import-systems.mjs`

**Interfaces:**

- Consumes: `SystemListManager` (Task 3), `isAdmin` (`src/lib/auth.ts:160`), `getSystems` (existing).

- [ ] **Step 1: Wire the manager into `SoftwarePage.tsx`**

- Import `isAdmin` from `../../lib/auth` and `SystemListManager`.
- After `canEdit` (line 36-37), add `const canManageSystems = auth.state === "authorized" && isAdmin(auth.profile.department);`.
- Add a refetch helper near `reloadRepos` (line 211):

```ts
async function reloadSystems() {
  try {
    setSystems(await getSystems(PAGE_KEY));
  } catch (err) {
    setReportError(err instanceof Error ? err.message : String(err));
  }
}
```

- In the reports branch (the `: (` at line 301), render above `<SystemCompletionCard>`:

```tsx
{
  canManageSystems && (
    <SystemListManager
      department={PAGE_KEY}
      systems={systems}
      onChanged={() => void reloadSystems()}
    />
  );
}
```

- [ ] **Step 2: Wire the manager into `DepartmentPage.tsx`**

- Import `SystemListManager` (`isAdmin` is already imported at line 5).
- After the `canManageTasks` block (line 46-49), add `const canManageSystems = myDepartment !== null && isAdmin(myDepartment);`.
- Inside the `!error ? (<>` branch (line 290), render the same `<SystemListManager>` above `<SystemCompletionCard>` (line 292), with `department={pageKey}` and `systems={systemDefs}`.
- Add the same `reloadSystems` helper reloading `getSystems(pageKey)` into `setSystemDefs`, and call it via `onChanged`.

- [ ] **Step 3: Delete the import script and update stale references in code**

```bash
git rm scripts/import-systems.mjs
```

Then `grep -r "import-systems" src/` — expected: no matches left (Task 1 already rewrote the `systems.ts` doc comment). The wiki submodule (`meganinho.wiki/Code-Reference-Core.md:151`, `Data-Model.md:80`) still references it — leave it; the wiki is updated in its own workflow per the spec.

- [ ] **Step 4: Verify build and lint pass**

Run: `npm run build && npm run lint`
Expected: both exit 0.

- [ ] **Step 5: Commit**

```bash
git add src/pages/departments/SoftwarePage.tsx src/pages/departments/DepartmentPage.tsx
git commit -m "feat: TD-managed system categories on report pages, drop Gantt import script"
```

- [ ] **Step 6: Manual verification (signed-in human; app is behind Google auth)**

Start `npm run dev` and check, as a Technical Director (or Software/Team Leader) account:

1. Software page shows the "System categories" card above the report list; a non-TD account sees nothing.
2. Add "Test category" → appears at the end of the report list and in Firestore `systems`; add the same label again → second doc `test-category-2` created, first doc untouched.
3. Remove a category that has a filed report → confirm dialog mentions reports staying; card disappears; no error in the alert.
4. Visit the Dynamics department page as a TD → manager card is present and works there.
5. Add a category with no dates → renders in the report list; the Timeline page still loads without errors.
6. Edit a category's label/dates → changes persist after reload; report filing still works against that category.
