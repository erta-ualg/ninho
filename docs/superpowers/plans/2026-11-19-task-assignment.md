# Task Assignment (Members Mirror) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tasks become assignable to team members, with the assignee picked from a team-readable `members` collection that mirrors the safe fields of `users`.

**Architecture:** New `src/lib/members.ts` (read/upsert/delete/sync against `members/{username}`) + one new rules block. The two existing `users` write sites mirror to `members`; an admin-only "Sync members" button on the roster page upserts/prunes the whole mirror. Tasks gain an optional `assignee` username field; the task modal gets an Assignee select and rows show an avatar badge.

**Tech Stack:** React 19 + TypeScript, Firebase v12 (Firestore), Tailwind + daisyUI, Vite.

**Spec:** `docs/superpowers/specs/2026-11-19-task-assignment-design.md`

## Global Constraints

- No test framework (standing constraint): verification is `npm run build` (runs `tsc -b && vite build`) and `npm run lint` (oxlint), both exit 0.
- `members` docs contain ONLY `username`, `department`, `photoURL` — never `email`.
- `firestore.rules` gains exactly one new match block for `members`; the existing `users` block is untouched.
- `src/lib/tasks.ts` update rules stay as-is: `updateTask` must keep using `updateDoc`; `createdBy`/`createdAt`/completed fields remain untouched.
- Work happens straight on `dev`; nothing pushed to remote.

## Review Focus

- A `members` doc must never contain an email, even transiently — the mirror writes exactly three fields. (Pinned: Task 1 implementation; Task 3 manual check 6 inspects Firestore.)
- A username change must migrate the member doc AND re-point tasks assigned to the old username; if either write fails the users doc is already updated and the badge degrades to text (no data loss). (Pinned: Task 2 implementation; manual check 5.)
- `syncMembers` must upsert every roster user and prune members absent from the roster, in one batch. (Pinned: Task 2 manual check 4.)
- The assignee select must always include the task's current assignee, even when that member's department no longer maps to the page. (Pinned: Task 3 implementation.)
- The modal never opens a members query for non-`canManage` users — members load once in the card, and read access is `isTeamMember` (rules), so no new failure path for viewers. (Pinned: Task 3 manual check 3.)

---

### Task 1: `src/lib/members.ts` + rules block

**Files:**

- Create: `src/lib/members.ts`
- Modify: `firestore.rules` (new match block after `repos`, ~line 216)

**Interfaces:**

- Produces (used by Tasks 2–3):

```ts
export interface Member {
  username: string;
  department: string; // Department key, e.g. "dynamics"
  photoURL: string;
}

/** Read the whole mirror, sorted by username. Team-readable. */
export async function getMembers(): Promise<Member[]>;

/** Upsert one member doc, keyed by username. Writes exactly the three
 *  safe fields. */
export async function upsertMember(member: Member): Promise<void>;

/** Delete a member doc by username (username-change migration). */
export async function deleteMember(username: string): Promise<void>;

/** Upsert every roster user as a member and prune members absent from
 *  the roster, in a single Firestore batch. */
export async function syncMembers(
  users: Array<{ username: string; department: string; photoURL: string }>,
): Promise<void>;
```

- [ ] **Step 1: Implement `src/lib/members.ts`**

Pattern follows `src/lib/users.ts`. `getMembers` = `getDocs(collection(db, "members"))`, map with defensive field parsing (`typeof === "string"` fallbacks `""`), sort by username. `upsertMember` = `setDoc(doc(db, "members", member.username), { username, department, photoURL })` (plain set — the mirror is authoritative). `deleteMember` = `deleteDoc`. `syncMembers` = `writeBatch`: `set` one doc per user (skip users with empty username), then `delete` for every existing member doc whose username is not in the incoming set (read existing first via `getDocs`), commit once. Add `writeBatch` import.

- [ ] **Step 2: Add the rules block to `firestore.rules`**

After the `repos` block:

```
    // ---------------------------------------------------------------
    // MEMBERS (safe roster mirror for assignment pickers — no emails;
    // readable by every team member, writable by admin departments)
    // ---------------------------------------------------------------
    match /members/{username} {
      allow read: if isTeamMember();
      allow write: if isSignedIn() && isAdminDept(userDepartment());
    }
```

- [ ] **Step 3: Verify build, lint, and rules compile**

Run: `npm run build && npm run lint`
Expected: both exit 0. Rules validation via a dry-run deploy:
`firebase deploy --only firestore:rules --dry-run --project meganinho-fc826` → "rules file compiled successfully".

- [ ] **Step 4: Commit**

```bash
git add src/lib/members.ts firestore.rules docs/superpowers/specs/2026-11-19-task-assignment-design.md docs/superpowers/plans/2026-11-19-task-assignment.md
git commit -m "feat: members mirror collection with admin-sync"
```

### Task 2: Mirror hooks + roster sync button

**Files:**

- Modify: `src/lib/accessRequests.ts:103-114` (`approveAccessRequest`)
- Modify: `src/lib/auth.ts:137-148` (`updateUsername`)
- Modify: `src/pages/team/UsersRosterPage.tsx`

**Interfaces:**

- Consumes: `upsertMember`, `deleteMember`, `syncMembers` (Task 1), `getDocs`/`query`/`where` on `tasks` in `auth.ts`.
- Produces: nothing new (side-effect mirroring on existing flows).

- [ ] **Step 1: Mirror in `approveAccessRequest`**

After the existing `users` `setDoc` (line 103-113), add `await upsertMember({ username: username.trim(), department, photoURL: request.photoURL })` before the request is deleted.

- [ ] **Step 2: Mirror + task re-point in `updateUsername`**

Read the users doc first (`getDoc(doc(db, "users", docId))`) to capture the old username, department, and photoURL. After the existing username `setDoc` (line 147), if the new username differs from the old: `upsertMember({ username: newUsername.trim(), department, photoURL })`, `deleteMember(oldUsername)` (skip if the old member doc doesn't exist — wrap in a catch or check), and re-point tasks: query `tasks` where `assignee == oldUsername` and batch-update each to `assignee = newUsername`.

- [ ] **Step 3: Add the "Sync members" button to `UsersRosterPage`**

Visible only when `isAdmin(auth.profile.department)` (the roster page is also viewable by Management, who must not see it). In the header row next to the view tabs: a `btn btn-outline btn-sm` "Sync members" that calls `syncMembers(users)` (the already-loaded roster state) with a `syncing` busy state, then shows a transient success line ("Members mirror updated.") or error in the header area.

- [ ] **Step 4: Verify build, lint, and rules compile**

Run: `npm run build && npm run lint` — both exit 0.

- [ ] **Step 5: Commit**

```bash
git add src/lib/accessRequests.ts src/lib/auth.ts src/pages/team/UsersRosterPage.tsx
git commit -m "feat: mirror users writes into members, roster sync button"
```

### Task 3: Assignee on tasks

**Files:**

- Modify: `src/lib/tasks.ts`
- Modify: `src/components/TaskFormModal.tsx`
- Modify: `src/components/TasksCard.tsx`

**Interfaces:**

- Consumes: `getMembers`/`Member` (Task 1), `DEPARTMENT_TO_PAGE` (`src/lib/auth.ts`).
- Produces: `updateTask(id, title, startDate, endDate, assignee)`, `addTask(department, title, createdBy, startDate, endDate, assignee)`, `TaskFormModal` props gain `members: Member[]`.

- [ ] **Step 1: Extend `src/lib/tasks.ts`**

`DepartmentTask` gains `assignee: string` (parse with `""` fallback in `mapDoc`). `addTask` gains a trailing `assignee: string` parameter written to the doc; `updateTask` gains a trailing `assignee: string` parameter included in its `updateDoc` payload. Both callers trim.

- [ ] **Step 2: Add the Assignee select to `TaskFormModal`**

Props gain `members: Member[]`. Below the date fields: a labeled `<select>` (daisyUI `select select-bordered select-sm w-full`) with "Unassigned" (`value=""`) plus one option per member in `members`, labeled by username; always include the task's current `assignee` as an option when it isn't already listed. Save passes `assignee` through to `addTask`/`updateTask`.

- [ ] **Step 3: Load members and show the badge in `TasksCard`**

Card loads `getMembers()` once alongside tasks and filters to the host page: `members.filter((m) => DEPARTMENT_TO_PAGE[m.department] === department)` (needs `DEPARTMENT_TO_PAGE` from `../../lib/auth`). Pass the filtered list to `TaskFormModal`. In each display row, when `task.assignee` is set: find the member by username and render right-aligned before the action buttons — a 24px round avatar (`img` via the `safePhotoUrl` pattern from `src/lib/accessRequests.ts:30`-style validation, or an initial-letter circle like the roster's `MemberAvatar`) plus the username in `text-[11px]`; degrade to plain username text when no member matches.

- [ ] **Step 4: Verify build and lint pass**

Run: `npm run build && npm run lint`
Expected: both exit 0.

- [ ] **Step 5: Commit**

```bash
git add src/lib/tasks.ts src/components/TaskFormModal.tsx src/components/TasksCard.tsx
git commit -m "feat: task assignee with member picker and row badge"
```

- [ ] **Step 6: Manual verification (signed-in human; app is behind Google auth)**

1. As an admin, open the Users roster page → "Sync members" → Firestore `members` now has one doc per roster user with only username/department/photoURL.
2. Open a department page's task modal → Assignee select lists that page's members + "Unassigned"; pick one, save → row badge shows avatar + username.
3. A non-admin member managing their own department's tasks can also open the select and assign (members read works for them).
4. Edit an existing (pre-assignment) task → shows "Unassigned"; saving without choosing leaves it unassigned.
5. _(Two sessions)_ Change a user's username (admin) → members doc migrates; tasks assigned to the old username now show the new one.
6. Inspect Firestore: no `members` doc contains an email field; the assignee select for a department page never lists a member from an unrelated department.
