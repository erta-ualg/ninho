# Users Roster Page — Design

A page listing every team member from the `users` collection with two views: a
flat list and a per-department grouped view. Read-only; follows the existing
hash-routing, per-page data loading, and DaisyUI table/card styling conventions.

## Decisions (from brainstorming)

- Page is visible to **all team members** (matches `firestore.rules`: `users`
  `list` is allowed for `isTeamMember()`).
- Grouped view uses the **7 stored departments** as groups, `teamleader` shown
  as its own group labelled "Team Leader".
- Each row shows **avatar, username, department label**. **Email is shown only
  to `software`/`teamleader` users**; other users see username + department only.
- View switching is a **single route + local toggle** (tabs), not two routes.
- Sort order: list sorted alphabetically by username; grouped view uses a fixed
  department order (same as sidebar) with usernames alphabetical within each
  group.
- Nav: new collapsible **Team** group in the sidebar containing one item "Users".

## Route

- New route key: `users-roster`.
- Three touch points in `src/App.tsx`:
  1. Add `"users-roster"` to the `isValidPage()` array.
  2. Add a `pageToCrumbs()` case: `Home / Team / Users`.
  3. Render `{page === "users-roster" && <UsersRosterPage />}` in `<main>`.

## Data layer

New file `src/lib/users.ts`:

- `RosterUser` interface: `{ docId, email, username, department, photoURL }` — the
  stored shape of a `users` doc. (`UserProfile` from `auth.ts` is NOT used here:
  it requires `uid`, which is only known for the signed-in user, and lacks
  `photoURL`.)
- `getUsers(): Promise<RosterUser[]>` — `getDocs(collection(db, "users"))`,
  map each doc with defensive primitive coercion (pattern: `mapDoc` in
  `src/lib/sponsors.ts`), sorted alphabetically by username.

No Firestore rule changes needed — `users` list is already allowed for any team
member.

## Page component

New file `src/pages/team/UsersRosterPage.tsx`:

- Loads via `useEffect` with the cancelled-flag pattern (like
  `SponsorsRosterPage`); local `loading` / `error` / `users` state.
- `useState<"list" | "grouped">` view toggle rendered as `tabs tabs-box`
  (Pattern: `PartsPage.tsx`).
- **List view:** single `table table-zebra` in a `card`. Columns: avatar +
  username, department label. The email column is rendered **only** when the
  signed-in user's department is `software` or `teamleader`. Sorted
  alphabetically by username.
- **Grouped view:** one `card` per department in fixed order — Dynamics,
  Chassis / Aero, PowT / Elec, Software, Team Leader, Marketing, Management.
  Each card: department label + count badge, then member rows (avatar +
  username, email gated as in list view). Usernames alphabetical within each
  group. Members with an unrecognized or missing department fall into a
  trailing "Other" section.
- Uses `departmentDisplay()` from `src/lib/departments.ts` for labels, and
  `safePhotoUrl()` (from `src/lib/accessRequests.ts`) for avatars.
- Department order is a local constant array `["dynamics","cha6aero",
  "powtelec","software","teamleader","marketing","management"]`; groups with no
  members are hidden. "Other" (if present) renders last.

## Nav

In `src/components/Sidebar.tsx`, add a collapsible **Team** group (details +
`open={page.startsWith("team") || page === "users-roster"}` pattern, like the
Departments group) containing one item "Users" → `users-roster`.

## States

- Loading: spinner card (existing pattern).
- Error: `alert alert-error` with a message and a retry button.
- Empty: friendly empty state ("No team members found").
- Render `UsersRosterPage` regardless of membership; permission to see the
  email column is derived from the signed-in profile (available via
  `useProfile`/existing auth hook used by other pages).

## Not included

- No search box, no created date, no edit/delete/sort-by-contact actions.
- No pagination (team is small).