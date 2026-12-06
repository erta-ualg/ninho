# TODO Page (All Tasks Aggregate) Design

Date: 2026-09-17
Status: approved
Scope: `src/lib/tasks.ts`, `src/pages/tasks/TodoPage.tsx` (new),
`src/App.tsx`, `src/components/Sidebar.tsx`

## Problem

Department task lists are scattered across the six department pages. The team
wants one page ("TODO") that shows every department's outstanding work in one
place so anyone can see at a glance what is left to do team-wide. It is a
**view-only** page — completing/deleting tasks stays on the department pages.

## Decisions

- **View-only.** No checkboxes, no delete, no add on this page.
- **Open tasks only.** Completed tasks are filtered out **in the Firestore
  query** (server-side), not in the client. This avoids pulling closed work from
  the wire and matches the user's explicit refinement to minimize client-side
  done/completed filtering.
- **Group by department**, using the stored route key (`deps-dynamics`, …) and
  the existing `DEPARTMENT_LABELS` map for display.
- **Groups ordered "busiest first"**: departments sorted by their number of open
  tasks, descending. Groups with zero open tasks (unreachable once the query
  filters) never render — and the page shows an empty state when filters return
  nothing.
- **Within each group, newest first** (`createdAt` desc), matching TasksCard.
- **Route `todo`, page title "TODO", top-level sidebar item** directly under
  Home.

## Architecture

1. **Data** — `src/lib/tasks.ts` gains `getOpenTasks()`: a Firestore query on
   `tasks` filtered by `where("completed", "==", false)`, returned newest first.
   `getAllTasks` / `getTasks` stay untouched (TimelinePage and TasksCard keep
   using them).
2. **Page** — `src/pages/tasks/TodoPage.tsx`: load via `getOpenTasks()`, group
   - order client-side (grouping and label mapping are UI concerns), render
     read-only lists.
3. **Wiring** — route `todo` in `src/App.tsx` + top-level Sidebar nav item.

## Data layer changes (`src/lib/tasks.ts`)

Add `where` to the existing Firestore imports, then:

```ts
/** Fetch every open (incomplete) task across all departments, newest first. */
export async function getOpenTasks(): Promise<DepartmentTask[]> {
  const snap = await getDocs(
    query(collection(db, COLLECTION), where("completed", "==", false)),
  );
  return snap.docs
    .map(mapDoc)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}
```

No Firestore rules change: the `tasks` read rule is already `isTeamMember()` for
any doc, and a single equality `where` clause requires no composite index.

## Page (`src/pages/tasks/TodoPage.tsx`)

- Reuses the load pattern of other pages: `useEffect` with a `cancelled`
  guard, `loading` state, error → empty-ish fallback.
- `getOpenTasks()` result → group into `Map<department, DepartmentTask[]>`.
- Order groups by open-count desc; tie-break by `DEPARTMENT_LABELS` label.
  Order tasks within a group by `createdAt` desc.
- Render: a header row ("TODO" + hazard stripes, matching page headers), then a
  card per department. Each card:
  - `<h2>` with `DEPARTMENT_LABELS[dept] ?? dept` and an "N open" badge.
  - A list of task rows: title, plus the small meta line from TasksCard
    (`{createdBy} · {startDate} → {endDate} · added …`). **No checkbox, no
    delete button.**
- Empty state: "No open tasks anywhere." with loading shown as placesholders.

## Routing (`src/App.tsx`)

- Import `TodoPage`.
- Add `"todo"` to `isValidPage`.
- `pageToCrumbs`: `todo` → `Home / TODO`.
- Render `{page === "todo" && <TodoPage />}`.

## Sidebar (`src/components/Sidebar.tsx`)

- Add a top-level `<li>` labeled "TODO" directly after the Home item, with a
  `TodoIcon` matching the existing icon style, active on `page === "todo"`.

## Verification

- `npm run build` and `npm run lint` both exit 0 (no test runner).
- Manual: open the TODO page in the dev server; department groups render, each
  showing only open tasks ordered busiest-first; #/todo hash is valid.
- With two browser sessions: completing a task on a department page removes it
  from the TODO page on reload (query re-run on mount).

## Out of scope

- Adding / completing / deleting tasks from this page.
- Filtering or searching beyond the open-only query.
- Any Firestore rules change or composite index.
