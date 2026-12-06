# Private & Public Events Design

Date: 2026-09-17
Status: approved
Scope: `src/lib/events.ts`, `src/pages/marketing/EventsPage.tsx`,
`src/pages/departments/MarketingPage.tsx`, `firestore.rules`

## Problem

Events currently have no privacy concept — every team member can read every
event via `getEvents()`, and the Firestore rule allows any team member to read
any event doc. The team needs **private events** (visible only to management,
team leaders, and the creator) and **public events** (visible to everyone). This
must be enforced at the database level, not just hidden in the UI. Visibility
will eventually become selectable down to specific people/departments, so the
data model should leave room for that.

## Decisions

- **Enforce in Firestore rules** (real privacy): a non-viewer's query for a
  private event is denied by the rules, not merely filtered in the UI.
- **Viewer set for private events**: `management`, `teamleader`, `software`
  (all-access), plus the **creator** of that event. Everyone else sees only
  public events.
- **Any event editor** (Marketing + all-access via `deptEditsMarketing`) can
  create private events.
- **`audience` array field** (recommended approach): each event stores
  `audience: string[]`. Public events: `['public']`. Private events:
  `['management', 'teamleader', 'software', <creator username>]`.
- **Existing events**: no backfill. Docs without `audience` are treated as
  public by the read rule, but will not match the filtered query until edited
  once (the user's explicit "backfill on edit" choice).
- **Rules re-publish**: `firestore.rules` changes must be re-published in the
  Firebase Console once (manual step, outside the code change).

## Data model (`src/lib/events.ts`)

Add `audience: string[]` to `TeamEvent` and `EventInput`.

- `TeamEvent.audience` — parsed from Firestore, defaulting to `['public']` when
  missing or empty.
- `EventInput.audience` — the array written to Firestore.
- New exported helper `eventAudience(visibility: EventVisibility, createdBy: string): string[]`:
  - `'public'` → `['public']`
  - `'private'` → `['management', 'teamleader', 'software', createdBy]`
- New exported const `EVENT_VISIBILITIES = ['public', 'private']`.

`getEvents` changes from a no-arg fetch to a viewer-scoped fetch:

```ts
export type EventViewer = {
  department: string;
  username: string;
};

export async function getEvents(viewer: EventViewer): Promise<TeamEvent[]> {
  const audience = ["public", viewer.department, viewer.username];
  const snap = await getDocs(
    query(
      collection(db, COLLECTION),
      where("audience", "array-contains-any", audience),
    ),
  );
  return snap.docs
    .map(mapDoc)
    .sort((a, b) => (a.date || "").localeCompare(b.date || ""));
}
```

For all-access users (`software`/`teamleader`), `viewer.department` is already
one of the private-audience values, so the single query covers them without an
extra branch.

`addEvent`/`updateEvent` already spread `EventInput`, so `audience` persists
automatically. `EventInput` gains `audience: string[]`.

## Firestore rules (`firestore.rules`)

Add a helper and change the events read rule:

```js
// Whether the caller may read an event: public events for all team members;
// private events only for management, all-access (software/teamleader), or the creator.
function canReadEvent(data) {
  return (
    isTeamMember() &&
    (data.audience == null ||
      data.audience.hasAny(["public"]) ||
      data.audience.hasAny([userDepartment(), callerUsername()]))
  );
}
```

Replace the events rule's `allow read: if isTeamMember();` with:

```js
match /events/{id} {
  allow read: if canReadEvent(resource.data);
  allow write: if isSignedIn() && deptEditsMarketing(userDepartment());
}
```

Rationale for the single query + rule pair: a private event's audience contains
`management`/`teamleader`/`software`/creator-username; each allowed viewer's
`userDepartment()` or `callerUsername()` is present in that array, so
`hasAny([userDepartment(), callerUsername()])` matches exactly the intended
viewers, and the `array-contains-any` query returns the same set. No composite
index is needed for a single `array-contains-any` filter.

## EventsPage (`src/pages/marketing/EventsPage.tsx`)

- Add a **Visibility** field to the shared `fields` config: a `select` with
  options `EVENT_VISIBILITIES` (labels "Public" / "Private"), default `public`.
- `empty` gains `visibility: 'public'`.
- `formatCell` handles the visibility column by mapping `audience` →
  `'Public'` / `'Private'` (e.g. `r.audience.includes('public') ? 'Public' : 'Private'`).
- `columns` gains `{ key: 'visibility', label: 'Visibility' }` (formatted via
  `formatCell`, since `TeamEvent` has no `visibility` field).
- `onSave` builds `EventInput`:
  - For a new event: `audience = eventAudience(values.visibility, username)`.
  - For an edit: preserve the original creator. Determine `createdBy` from the
    existing `row.audience` (the element that is not one of
    `management`/`teamleader`/`software`/`public` is the creator username), or
    add `createdBy: string` to `TeamEvent` and `EventInput` so it is carried
    through edits.
- Pass viewer context to `getEvents`: `{ department, username }` from `useAuth`.

### Note: creator tracking

The private audience includes the creator's username. To rebuild it on edit, the
event needs the creator's username on the doc. **Add `createdBy: string` to
`TeamEvent`, `EventInput`, `mapDoc`, and the write functions.** `addEvent`
accepts `createdBy` in `EventInput`; `updateEvent` preserves it via the spread.
`mapDoc` defaults it to `''`.

## MarketingPage dashboard (`src/pages/departments/MarketingPage.tsx`)

- `getEvents()` now requires a viewer. Pass the same `{ department, username }`
  from `useAuth` so the "upcoming events" count and totals respect privacy.

## Verification

- `npm run build` and `npm run lint` both exit 0 (no test runner).
- Manual with two accounts:
  - As Marketing: create a private event → visible to yourself; a second,
    non-management account does not see it.
  - As Management / Software / Team Leader: the private event is visible.
  - Public events are visible to everyone.
- Confirm the events rule is re-published and a non-viewer's direct
  `getEvents()` with the unfiltered query is denied.

## Out of scope

- Per-person / per-department picker (future work — the `audience` array is
  the extension point).
- Backfilling existing event docs.
- Editing visibility of already-saved events beyond the normal edit flow.
