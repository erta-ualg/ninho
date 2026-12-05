# Private & Public Events Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add public/private visibility to team events, enforced in Firestore rules, with private events readable only by management, all-access (software/teamleader), and the event's creator.

**Architecture:** Each event stores an `audience: string[]` (public = `['public']`, private = `['management','teamleader','software',<creator>]`). A viewer-scoped `getEvents(viewer)` queries `where('audience','array-contains-any',[dept,username,'public'])`; the Firestore rule `canReadEvent` denies reads of private events to non-viewers. The form gets a Visibility select; a new `createdBy` field tracks the creator for audience rebuilds on edit.

**Tech Stack:** React 19, TypeScript 6 (strict), Firebase 12 (`query`, `where`), oxlint. No test runner.

## Global Constraints

- No test runner. Verify with `npm run build` and `npm run lint` (both exit 0). Pre-existing warnings (`gantt-view.tsx` exhaustive-deps, Rollup chunk size, `gantt-recurrence.tsx` only-export-components) are acceptable.
- **Firestore rules change** — `firestore.rules` must be re-published in the Firebase Console after this plan (manual step, outside the repo).
- Commit directly on the `dev` branch.
- `todo.md` is the user's WIP file — never stage or commit it.
- File style: `events.ts`, `EventsPage.tsx`, `MarketingPage.tsx` use no semicolons + single quotes; `firestore.rules` uses the file's existing style. Do not reformat unrelated lines.
- No code comments unless the _why_ is non-obvious (keep existing `toFiniteNumber`-style doc comments where present).

---

### Task 1: Extend the events data layer with `audience`, `createdBy`, and viewer-scoped reads

**Files:**

- Modify: `src/lib/events.ts`

**Interfaces:**

- Consumes: existing `db`, `COLLECTION`, `mapDoc`, `toFiniteNumber` from this file.
- Produces:
  - `TeamEvent.audience: string[]`, `TeamEvent.createdBy: string`.
  - `EventInput.audience: string[]`, `EventInput.createdBy: string`.
  - `EventViewer = { department: string; username: string }`.
  - `EVENT_VISIBILITIES = ['public', 'private']`.
  - `eventAudience(visibility, createdBy): string[]`.
  - `getEvents(viewer: EventViewer): Promise<TeamEvent[]>` — signature change.

- [ ] **Step 1: Update imports**

Change the import at the top of `src/lib/events.ts`:

```ts
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  where,
} from "firebase/firestore";
```

- [ ] **Step 2: Extend the `TeamEvent` interface and add constants**

Add `audience` and `createdBy` to `TeamEvent`:

```ts
export interface TeamEvent {
  id: string;
  name: string;
  date: string;
  time: string;
  location: string;
  type: string;
  expectedAttendees: number;
  status: EventStatus;
  notes: string;
  audience: string[];
  createdBy: string;
  createdAt: Date;
}
```

After the `EVENT_TYPES` const, add:

```ts
export const EVENT_VISIBILITIES = ["public", "private"];

export type EventVisibility = (typeof EVENT_VISIBILITIES)[number];

export type EventViewer = {
  department: string;
  username: string;
};

export function eventAudience(
  visibility: EventVisibility,
  createdBy: string,
): string[] {
  return visibility === "private"
    ? ["management", "teamleader", "software", createdBy]
    : ["public"];
}
```

- [ ] **Step 3: Map `audience` and `createdBy` in `mapDoc`**

Add these fields to the returned object in `mapDoc`:

```ts
    audience: Array.isArray(data.audience)
      ? (data.audience as unknown[]).filter((v): v is string => typeof v === 'string')
      : ['public'],
    createdBy: typeof data.createdBy === 'string' ? data.createdBy : '',
```

- [ ] **Step 4: Change `getEvents` to a viewer-scoped query**

Replace the current `getEvents`:

```ts
export async function getEvents(viewer: EventViewer): Promise<TeamEvent[]> {
  const snap = await getDocs(
    query(
      collection(db, COLLECTION),
      where("audience", "array-contains-any", [
        "public",
        viewer.department,
        viewer.username,
      ]),
    ),
  );
  return snap.docs
    .map(mapDoc)
    .sort((a, b) => (a.date || "").localeCompare(b.date || ""));
}
```

- [ ] **Step 5: Add `audience` and `createdBy` to `EventInput`**

```ts
export type EventInput = {
  name: string;
  date: string;
  time: string;
  location: string;
  type: string;
  expectedAttendees: number;
  status: EventStatus;
  notes: string;
  audience: string[];
  createdBy: string;
};
```

`addEvent` and `updateEvent` spread `EventInput`, so no further change needed there.

- [ ] **Step 6: Verify build and lint**

Run: `npm run build`
Expected: exit 0 (the two existing callers will fail type-check until Tasks 2-3; **if `tsc` fails here, that is expected** — proceed to Task 2; the build must be green only after Task 3).

Run: `npm run lint`
Expected: exit 0.

- [ ] **Step 7: Commit**

```bash
git add src/lib/events.ts
git commit -m "feat: add event audience and createdBy fields"
```

### Task 2: Add the Visibility field to EventsPage

**Files:**

- Modify: `src/pages/marketing/EventsPage.tsx`

**Interfaces:**

- Consumes: `EVENT_VISIBILITIES`, `eventAudience`, `EventInput`, `getEvents(viewer)`, `TeamEvent` from `../../lib/events` (Task 1).
- Produces: EventsPage renders a Visibility column and form field; save builds the audience; edit preserves the creator.

- [ ] **Step 1: Import the new symbols**

Change the events import block in `src/pages/marketing/EventsPage.tsx`:

```tsx
import {
  addEvent,
  deleteEvent,
  EVENT_STATUSES,
  EVENT_TYPES,
  EVENT_VISIBILITIES,
  eventAudience,
  getEvents,
  updateEvent,
  type EventInput,
  type EventViewer,
  type TeamEvent,
} from "../../lib/events";
```

- [ ] **Step 2: Add the Visibility field to `fields` and `empty`**

Add to the `fields` array (after the `status` field):

```tsx
  { key: "visibility", label: "Visibility", type: "select", options: EVENT_VISIBILITIES },
```

Add to `empty`:

```tsx
  visibility: "public",
```

- [ ] **Step 3: Add a viewer and use it in the fetch**

Inside the component, after the `editable` const, add:

```tsx
const viewer: EventViewer =
  auth.state === "authorized"
    ? { department: auth.profile.department, username: auth.profile.username }
    : { department: "", username: "" };
```

Change `reload` to pass the viewer:

```tsx
const reload = () =>
  getEvents(viewer)
    .then(setRows)
    .finally(() => setLoading(false));
```

- [ ] **Step 4: Add the Visibility column and format it**

Add to `columns` (after `status`):

```tsx
        { key: "visibility", label: "Visibility" },
```

Extend `formatCell` to map audience → label and show `createdBy` nowhere else:

```tsx
      formatCell={(r, key) =>
        key === "expectedAttendees"
          ? r.expectedAttendees
          : key === "visibility"
            ? r.audience.includes("public")
              ? "Public"
              : "Private"
            : String((r as unknown as Record<string, unknown>)[key] || "—")
      }
```

- [ ] **Step 5: Build the audience on save**

Change `onSave` to compute `audience` and `createdBy`:

```tsx
      onSave={async (v, row) => {
        const values = v as unknown as Record<string, unknown>;
        const visibility = values.visibility === "private" ? "private" : "public";
        const creator = row
          ? (row as TeamEvent).createdBy
          : auth.state === "authorized"
            ? auth.profile.username
            : "";
        const input: EventInput = {
          name: String(values.name ?? ""),
          date: String(values.date ?? ""),
          time: String(values.time ?? ""),
          location: String(values.location ?? ""),
          type: String(values.type ?? ""),
          expectedAttendees: Number(values.expectedAttendees ?? 0),
          status: (values.status as EventInput["status"]) ?? "planned",
          notes: String(values.notes ?? ""),
          audience: eventAudience(visibility, creator),
          createdBy: creator,
        };
        if (row) await updateEvent(row.id, input);
        else await addEvent(input);
        await reload();
      }}
```

- [ ] **Step 6: Verify build and lint**

Run: `npm run build`
Expected: exit 0 (still fails if Task 3 not done — MarketingPage is the other caller).

Run: `npm run lint`
Expected: exit 0.

- [ ] **Step 7: Commit**

```bash
git add src/pages/marketing/EventsPage.tsx
git commit -m "feat: add visibility select and audience mapping to events page"
```

### Task 3: Pass viewer context from the MarketingPage dashboard

**Files:**

- Modify: `src/pages/departments/MarketingPage.tsx`

**Interfaces:**

- Consumes: `getEvents(viewer)`, `EventViewer` from `../../lib/events` (Task 1); existing `department`/`username` from `useAuth`.
- Produces: the dashboard's `getEvents()` call becomes viewer-scoped.

- [ ] **Step 1: Import `EventViewer`**

Change the events import in `src/pages/departments/MarketingPage.tsx`:

```tsx
import { getEvents, type EventViewer, type TeamEvent } from "../../lib/events";
```

- [ ] **Step 2: Build the viewer and pass it**

Inside the `useEffect`, replace the bare `getEvents()` call. Before `Promise.all`, define the viewer from the existing `department`/`username` consts:

```tsx
const viewer: EventViewer =
  department !== null
    ? { department, username }
    : { department: "", username: "" };
```

Then in `Promise.all`:

```tsx
      getEvents(viewer),
```

- [ ] **Step 3: Verify build and lint**

Run: `npm run build`
Expected: exit 0 (both callers now pass the viewer).

Run: `npm run lint`
Expected: exit 0.

- [ ] **Step 4: Commit**

```bash
git add src/pages/departments/MarketingPage.tsx
git commit -m "feat: scope marketing dashboard events fetch by viewer"
```

### Task 4: Enforce event visibility in Firestore rules

**Files:**

- Modify: `firestore.rules`

**Interfaces:**

- Consumes: existing helpers `isTeamMember`, `userDepartment`, `callerUsername`, `deptEditsMarketing`.
- Produces: `canReadEvent(data)` helper; events read rule now gates on it.

- [ ] **Step 1: Add the `canReadEvent` helper**

After the `deptEditsMarketing` function (ends at line 91), add:

```js
// Whether the caller may read an event: public events for all team members;
// private events only for management, all-access (software/teamleader), or
// the creator (whose username is in the audience).
function canReadEvent(data) {
  return (
    isTeamMember() &&
    (data.audience == null ||
      data.audience.hasAny(["public"]) ||
      data.audience.hasAny([userDepartment(), callerUsername()]))
  );
}
```

- [ ] **Step 2: Gate the events read rule**

In the `match /events/{id}` block (currently `allow read: if isTeamMember();` at line 228), change to:

```js
    match /events/{id} {
      allow read: if canReadEvent(resource.data);
      allow write: if isSignedIn() && deptEditsMarketing(userDepartment());
    }
```

- [ ] **Step 3: Verify the rules syntax locally (dry check)**

Run:
`firebase --version`
Expected: exits 0 if the Firebase CLI is installed; if it errors, skip this step (syntax is simple and reviewed by hand).

If the CLI is available, run:
`firebase emulators:exec --only firestore "echo ok"`
Expected: no rules parse errors printed. (May require emulator setup; if it fails on setup, note it and proceed.)

- [ ] **Step 4: Commit**

```bash
git add firestore.rules
git commit -m "feat: restrict private event reads to management, all-access, and creator"
```

## Full-branch verification

1. `npm run build` → exit 0.
2. `npm run lint` → exit 0.
3. Re-publish `firestore.rules` in the Firebase Console (manual).
4. Manual two-account check: Marketing creates a private event → visible to self + management/software/teamleader, hidden from other departments; public events visible to all.

## Self-Review

- **Spec coverage:** audience + createdBy data model → Task 1; Visibility form field + audience mapping → Task 2; MarketingPage viewer pass-through → Task 3; rules `canReadEvent` + gated read → Task 4. Out-of-scope (per-person picker, backfill) untouched.
- **Placeholder scan:** no TBD/TODO. Task 1 Step 6's note about the intermediate build failure is a real expectation, not a placeholder.
- **Type consistency:** `EventViewer = { department: string; username: string }` identical across Tasks 1-3; `getEvents(viewer)` signature consistent across all callers; `eventAudience(visibility, createdBy)` matches Task 2 usage; route/audience values (`management`, `teamleader`, `software`, `public`) match between the data builder and the rules.
