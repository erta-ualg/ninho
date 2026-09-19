# Users Roster Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a read-only "Team → Users" page listing every `users` collection member with a List view and a department-grouped view; email shown only to `software`/`teamleader` users.

**Architecture:** A new `src/lib/users.ts` exposes `getUsers()` (Firestore `list` on `users`, already permitted by rules for any signed-in member), returning a defensively-coerced `RosterUser[]` sorted by username. A new `src/pages/team/UsersRosterPage.tsx` holds a `list | grouped` toggle rendered as DaisyUI `tabs tabs-box`; the grouped view buckets users by stored department via a constant order and `departmentDisplay()`. The page is registered in `App.tsx` (route + breadcrumbs + render) and linked from a new "Team" section in `Sidebar.tsx`.

**Tech Stack:** React 19, TypeScript, Tailwind v4 + DaisyUI v5, Firebase Firestore (read-only), oxlint. No test runner — verification is `npm run build` + `npm run lint` + dev-server check.

## Global Constraints

- No test runner in this project — verify with `npm run build` and `npm run lint`; sanity-check UI in the dev server.
- New files: no semicolons, single quotes, 2-space indent. Edits to `src/App.tsx` and `src/components/Sidebar.tsx` keep their existing semicolon style.
- No comments unless the *why* is non-obvious.
- Async Firestore results are typed interfaces; page components own loading/error state locally (cancelled-flag pattern).
- TS strict options apply: `noUnusedLocals`, `noUnusedParameters`, `verbatimModuleSyntax`, `erasableSyntaxOnly` in the built config — no unused imports/params, type-only imports via `import type`.
- oxlint errors fail the build gate; style-level warnings exit 0 (reviewer's job, not the hook's).
- Route keys are plain strings in `App.tsx::isValidPage`; breadcrumbs come from `pageToCrumbs`; the page renders via a single `{page === "..." && <Component />}` line in `<main>`.
- The stashed working-tree change to `todo.md` is NOT part of this feature and must never be staged.

---

### Task 1: `src/lib/users.ts` — roster data layer

**Files:**
- Create: `src/lib/users.ts`

**Interfaces:**
- Consumes: Firebase `db` from `src/lib/firebase`, Firestore `collection`/`getDocs`.
- Produces: `export interface RosterUser { docId: string; email: string; username: string; department: string; photoURL: string }` and `export async function getUsers(): Promise<RosterUser[]>`.

- [ ] **Step 1: Create the data-layer file**

`src/lib/users.ts`:

```ts
import { collection, getDocs } from 'firebase/firestore'
import { db } from './firebase'

export interface RosterUser {
  docId: string
  email: string
  username: string
  department: string
  photoURL: string
}

function mapDoc(d: {
  id: string
  data: () => Record<string, unknown>
}): RosterUser {
  const data = d.data() as Record<string, unknown>
  return {
    docId: d.id,
    email: typeof data.email === 'string' ? data.email : '',
    username: typeof data.username === 'string' ? data.username : '',
    department: typeof data.department === 'string' ? data.department : '',
    photoURL: typeof data.photoURL === 'string' ? data.photoURL : '',
  }
}

export async function getUsers(): Promise<RosterUser[]> {
  const snap = await getDocs(collection(db, 'users'))
  return snap.docs.map(mapDoc).sort((a, b) => a.username.localeCompare(b.username))
}
```

Note: `UserProfile` (from `auth.ts`) is NOT used here — it carries `uid` (only known from the signed-in user) and lacks `photoURL`. `RosterUser` is the stored shape.

- [ ] **Step 2: Verify build + lint**

Run: `npm run build`
Expected: succeeds (TypeScript compiles; note the file compiles standalone because `tsc -b` covers all of `src`).

Run: `npm run lint`
Expected: passes (oxlint, errors-only).

- [ ] **Step 3: Commit**

```bash
git add src/lib/users.ts
git commit -m "feat: add users roster data layer"
```

---

### Task 2: `src/pages/team/UsersRosterPage.tsx` — page component

**Files:**
- Create: `src/pages/team/UsersRosterPage.tsx`

**Interfaces:**
- Consumes: `getUsers`, `RosterUser` from `../lib/users` (Task 1); `useAuth` from `../lib/authContext`; `safePhotoUrl` from `../lib/accessRequests`; `DEPARTMENT_DISPLAY`, `departmentDisplay` from `../lib/departments`.
- Produces: `export default function UsersRosterPage()` — the full page (header, toggle, both views). No explicit return type (matches existing pages; React 19 has no global `JSX` namespace).

- [ ] **Step 1: Create the page component**

`src/pages/team/UsersRosterPage.tsx`:

```tsx
import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../lib/authContext'
import { getUsers, type RosterUser } from '../../lib/users'
import { safePhotoUrl } from '../../lib/accessRequests'
import { DEPARTMENT_DISPLAY, departmentDisplay } from '../../lib/departments'

const DEPT_ORDER = [
  'dynamics',
  'cha6aero',
  'powtelec',
  'software',
  'teamleader',
  'marketing',
  'management',
]

type View = 'list' | 'grouped'

interface MemberRowProps {
  user: RosterUser
  showEmail: boolean
}

function MemberAvatar({ user }: { user: RosterUser }) {
  const photo = safePhotoUrl(user.photoURL)
  if (photo) {
    return (
      <img
        src={photo}
        alt=""
        referrerPolicy="no-referrer"
        loading="lazy"
        className="size-9 rounded-full object-cover"
      />
    )
  }
  return (
    <div className="grid size-9 place-items-center rounded-full bg-primary/15 font-medium">
      {(user.username || user.email).slice(0, 1).toUpperCase()}
    </div>
  )
}

function MemberRow({ user, showEmail }: MemberRowProps) {
  return (
    <div className="flex items-center gap-3">
      <MemberAvatar user={user} />
      <span className="font-medium">{user.username || user.email || 'Unknown'}</span>
      {showEmail && (
        <span className="ml-auto font-mono text-sm text-base-content/60">
          {user.email || '—'}
        </span>
      )}
    </div>
  )
}

export default function UsersRosterPage() {
  const auth = useAuth()
  const [users, setUsers] = useState<RosterUser[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [view, setView] = useState<View>('list')

  const showEmail =
    auth.state === 'authorized' &&
    (auth.profile.department === 'software' ||
      auth.profile.department === 'teamleader')

  useEffect(() => {
    let cancelled = false
    getUsers()
      .then((list) => {
        if (cancelled) return
        setUsers(list)
        setLoading(false)
      })
      .catch(() => {
        if (cancelled) return
        setError('Could not load the team roster.')
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const groups = useMemo(() => {
    const byDept = new Map<string, RosterUser[]>()
    for (const user of users) {
      const bucket = DEPARTMENT_DISPLAY[user.department]
        ? user.department
        : '__other__'
      const list = byDept.get(bucket)
      if (list) list.push(user)
      else byDept.set(bucket, [user])
    }
    const result: { key: string; label: string; members: RosterUser[] }[] = []
    for (const dept of DEPT_ORDER) {
      const members = byDept.get(dept)
      if (members && members.length > 0) {
        result.push({ key: dept, label: departmentDisplay(dept), members })
      }
    }
    const others = byDept.get('__other__')
    if (others && others.length > 0) {
      result.push({ key: '__other__', label: 'Other', members: others })
    }
    return result
  }, [users])

  return (
    <div className="max-w-full space-y-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="flex items-center gap-3">
          <div className="hazard-stripes h-6 w-10 shrink-0" aria-hidden />
          <h1 className="text-3xl font-semibold">Team roster</h1>
        </div>
      </div>

      <div role="tablist" className="tabs tabs-box">
        <button
          role="tab"
          className={'tab ' + (view === 'list' ? 'tab-active' : '')}
          onClick={() => setView('list')}
        >
          List
        </button>
        <button
          role="tab"
          className={'tab ' + (view === 'grouped' ? 'tab-active' : '')}
          onClick={() => setView('grouped')}
        >
          Grouped
        </button>
      </div>

      {error ? (
        <div role="alert" className="alert alert-error">
          <span>{error}</span>
          <button className="btn btn-sm btn-outline" onClick={() => location.reload()}>
            Retry
          </button>
        </div>
      ) : view === 'list' ? (
        <div className="card bg-base-100 border border-base-300 rounded-box overflow-hidden">
          <div className="card-body">
            <div className="mt-3 overflow-x-auto">
              <table className="table table-zebra table-sm">
                <thead>
                  <tr>
                    <th>Member</th>
                    <th>Department</th>
                    {showEmail && <th>Email</th>}
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td
                        colSpan={showEmail ? 3 : 2}
                        className="text-center text-base-content/50"
                      >
                        Loading…
                      </td>
                    </tr>
                  ) : users.length === 0 ? (
                    <tr>
                      <td
                        colSpan={showEmail ? 3 : 2}
                        className="text-center text-base-content/50"
                      >
                        No team members found.
                      </td>
                    </tr>
                  ) : (
                    users.map((user) => (
                      <tr key={user.docId}>
                        <td>
                          <MemberRow user={user} showEmail={false} />
                        </td>
                        <td>{departmentDisplay(user.department)}</td>
                        {showEmail && (
                          <td className="font-mono text-sm">
                            {user.email || '—'}
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {loading ? (
            <div className="card bg-base-100 border border-base-300 rounded-box">
              <div className="card-body text-center text-base-content/50">
                Loading…
              </div>
            </div>
          ) : groups.length === 0 ? (
            <div className="card bg-base-100 border border-base-300 rounded-box">
              <div className="card-body text-center text-base-content/50">
                No team members found.
              </div>
            </div>
          ) : (
            groups.map((group) => (
              <div
                key={group.key}
                className="card bg-base-100 border border-base-300 rounded-box"
              >
                <div className="card-body">
                  <div className="flex items-center gap-2">
                    <h2 className="card-title text-lg">{group.label}</h2>
                    <span className="badge badge-sm badge-ghost">
                      {group.members.length}
                    </span>
                  </div>
                  <div className="mt-2 space-y-3">
                    {group.members.map((user) => (
                      <MemberRow key={user.docId} user={user} showEmail={showEmail} />
                    ))}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 2: Verify build + lint**

Run: `npm run build`
Expected: succeeds.

Run: `npm run lint`
Expected: passes.

- [ ] **Step 3: Commit**

```bash
git add src/pages/team/UsersRosterPage.tsx
git commit -m "feat: add team roster page with list and grouped views"
```

---

### Task 3: Register the route in `App.tsx`

**Files:**
- Modify: `src/App.tsx` (imports ~line 30; `isValidPage` list; `pageToCrumbs` switch; `<main>` render list)

**Interfaces:**
- Consumes: `UsersRosterPage` from `./pages/team/UsersRosterPage` (Task 2).
- Produces: route string `users-roster` navigable via `Sidebar` and directly via hash `#/users-roster`.

- [ ] **Step 1: Add the import**

In `src/App.tsx`, after the existing page imports (around line 30–32), add:

```tsx
import UsersRosterPage from "./pages/team/UsersRosterPage";
```

- [ ] **Step 2: Register the route key**

In `isValidPage()` (line 34), add `"users-roster",` after `"access-requests",`:

```tsx
    "access-requests",
    "users-roster",
  ].includes(page);
```

- [ ] **Step 3: Add breadcrumbs**

In `pageToCrumbs()`, add a case (place it after the `"access-requests"` case, before the switch closes):

```tsx
    case "users-roster":
      return [
        { label: "Home", navigate: "home" },
        { label: "Team" },
        { label: "Users" },
      ];
```

- [ ] **Step 4: Render the page**

In `<main>`, after the `access-requests` render line (line 348), add:

```tsx
              {page === "users-roster" && <UsersRosterPage />}
```

- [ ] **Step 5: Verify build + lint**

Run: `npm run build`
Expected: succeeds.

Run: `npm run lint`
Expected: passes.

- [ ] **Step 6: Commit**

```bash
git add src/App.tsx
git commit -m "feat: register team roster route"
```

---

### Task 4: Add the "Team" nav group and icon to `Sidebar.tsx`

**Files:**
- Modify: `src/components/Sidebar.tsx` (nav list after the Departments section ≈ lines 153–156; icon definitions ≈ line 551+)

**Interfaces:**
- Consumes: `page` and `onNavigate` props already passed to `<Sidebar>`.
- Produces: a collapsible "Team" group (open when `page === "users-roster"`) containing a "Users" item that navigates to `users-roster`.

- [ ] **Step 1: Add the Team nav group**

In `src/components/Sidebar.tsx`, after the Departments `</details></li>` block (the one ending around line 154) and before the `commits` `<li>` (line 156), insert:

```tsx
          <li className="rounded-box">
            <details open={page === "users-roster"}>
              <summary className="transition-all duration-200">
                <UsersIcon /> Team
              </summary>
              <ul>
                <li
                  className={
                    "rounded-box " +
                    (page === "users-roster" ? "menu-active" : "")
                  }
                >
                  <button
                    className="transition-all duration-200"
                    onClick={() => onNavigate("users-roster")}
                  >
                    Users
                  </button>
                </li>
              </ul>
            </details>
          </li>
```

- [ ] **Step 2: Add the UsersIcon component**

At the end of the icon definitions (after `HandshakeIcon`, before the component closes, ~line 740), add:

```tsx
function UsersIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      strokeLinejoin="round"
      strokeLinecap="round"
      strokeWidth="2"
      fill="none"
      stroke="currentColor"
      className="size-4"
    >
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  )
}
```

- [ ] **Step 3: Verify build + lint**

Run: `npm run build`
Expected: succeeds.

Run: `npm run lint`
Expected: passes.

- [ ] **Step 4: Dev-server sanity check**

Run: `npm run dev`, open http://localhost:5173, and confirm:
- The sidebar shows a collapsed **Team** group with a **Users** item.
- Clicking it shows `Home / Team / Users` breadcrumbs and the roster page.
- The toggle switches between a zebra list (alpha by username) and grouped cards in fixed department order with count badges.
- Email is hidden for your account if it's not `software`/`teamleader`; visible if it is.
- A stub/demo (`__other__`) user falls into an "Other" card; groups with no members are hidden.

- [ ] **Step 5: Commit**

```bash
git add src/components/Sidebar.tsx
git commit -m "feat: add Team nav section with users roster link"
```