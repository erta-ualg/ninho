# Team Whiteboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a team-wide, live-synced plain-text whiteboard page (route `whiteboard`, sidebar Team group) backed by the existing `scratchpads` collection.

**Architecture:** Reuse `scratchpads` keyed `team-whiteboard`. Add a `subscribeScratchpad` Firestore `onSnapshot` helper to `src/lib/scratchpad.ts`; the new `WhiteboardPage` subscribes on mount and saves debounced with `saveScratchpad`. A `textRef` + `applyingRemoteRef` distinguish remote-applied text from local typing so echo snapshots never re-save. Register the route in `App.tsx` and a nav item in `Sidebar.tsx`.

**Tech Stack:** React 19, TypeScript 6 (strict), Firebase 12 (`onSnapshot`), oxlint. No test runner.

## Global Constraints

- No test runner. Verify with `npm run build` and `npm run lint` (both exit 0). See `gantt-view.tsx` exhaustive-deps and Rollup chunk-size warnings are pre-existing and acceptable.
- Existing Firestore rule `match /scratchpads/{page}` already allows `isTeamMember()` read+write — **no rules change**.
- Commit directly on the `dev` branch (no feature branch, no worktree).
- `todo.md` is user WIP — never stage or commit it (leave `-m` untouched otherwise).
- File style: `scratchpad.ts` and `WhiteboardPage.tsx` use no semicolons + single quotes (match `src/pages/team/UsersRosterPage.tsx`); `App.tsx` and `Sidebar.tsx` use semicolons + double quotes. Do not reformat unrelated lines.
- No code comments unless the *why* is non-obvious (match `scratchpad.ts` doc-comment style for the new export).

---

### Task 1: Add live-subscribe helper to the scratchpad data layer

**Files:**
- Modify: `src/lib/scratchpad.ts`

**Interfaces:**
- Consumes: existing `db`, `COLLECTION` from this file.
- Produces: `subscribeScratchpad(pageKey: string, onText: (text: string) => void): () => void` — registers a Firestore `onSnapshot` listener on `scratchpads/{pageKey}`; calls `onText('')` for a missing doc or listener error; returns the unsubscribe function.

- [ ] **Step 1: Add the import and the new export**

Edit `src/lib/scratchpad.ts` so the import line becomes:

```ts
import { doc, onSnapshot, getDoc, setDoc, serverTimestamp } from 'firebase/firestore'
```

Append after `saveScratchpad`:

```ts
/**
 * Subscribe to a page's scratchpad text. Calls onText with the current text
 * ('' if none stored / on error), then again on every change.
 * Returns an unsubscribe function for the Firestore listener.
 */
export function subscribeScratchpad(
  pageKey: string,
  onText: (text: string) => void,
): () => void {
  return onSnapshot(
    doc(db, COLLECTION, pageKey),
    (snap) => {
      if (!snap.exists()) {
        onText('')
        return
      }
      const data = snap.data() as Record<string, unknown>
      onText(typeof data.text === 'string' ? data.text : '')
    },
    () => onText(''),
  )
}
```

- [ ] **Step 2: Verify build and lint**

Run: `npm run build`
Expected: exit 0.

Run: `npm run lint`
Expected: exit 0.

- [ ] **Step 3: Commit**

```bash
git add src/lib/scratchpad.ts
git commit -m "feat: add live scratchpad subscription helper"
```

### Task 2: Build the Whiteboard page

**Files:**
- Create: `src/pages/team/WhiteboardPage.tsx`

**Interfaces:**
- Consumes: `subscribeScratchpad` and `saveScratchpad` from `'../../lib/scratchpad'` (from Task 1).
- Produces: default-exported `WhiteboardPage` (no props) that renders the full-page whiteboard.

- [ ] **Step 1: Create the page component**

Create `src/pages/team/WhiteboardPage.tsx` with exactly:

```tsx
import { useEffect, useRef, useState } from 'react'
import { saveScratchpad, subscribeScratchpad } from '../../lib/scratchpad'

const BOARD_KEY = 'team-whiteboard'
const SAVE_DELAY_MS = 1200

type Status = 'connecting' | 'synced' | 'saving' | 'error'

export default function WhiteboardPage() {
  const [text, setText] = useState('')
  const [status, setStatus] = useState<Status>('connecting')
  const textRef = useRef('')
  const applyingRemoteRef = useRef(false)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const unsubscribe = subscribeScratchpad(BOARD_KEY, (value) => {
      if (value === textRef.current) return
      applyingRemoteRef.current = true
      textRef.current = value
      setText(value)
      applyingRemoteRef.current = false
      setStatus('synced')
    })
    return () => {
      unsubscribe()
      if (saveTimer.current) clearTimeout(saveTimer.current)
    }
  }, [])

  function handleChange(value: string) {
    setText(value)
    if (applyingRemoteRef.current) return
    textRef.current = value
    setStatus('saving')
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(async () => {
      try {
        await saveScratchpad(BOARD_KEY, value)
        setStatus('synced')
      } catch {
        setStatus('error')
      }
    }, SAVE_DELAY_MS)
  }

  const statusLabel =
    status === 'connecting'
      ? 'Connecting…'
      : status === 'saving'
        ? 'Saving…'
        : status === 'error'
          ? 'Error'
          : 'Synced'

  return (
    <div className="max-w-full space-y-3">
      <div className="flex items-center gap-3">
        <div className="hazard-stripes h-6 w-10 shrink-0" aria-hidden />
        <h1 className="text-3xl font-semibold">Team Whiteboard</h1>
        <span
          className={
            'text-[11px] font-mono ' +
            (status === 'error' ? 'text-error' : 'text-base-content/40')
          }
        >
          {statusLabel}
        </span>
      </div>
      <textarea
        className="textarea textarea-bordered h-[calc(100dvh-9rem)] w-full resize-none font-mono leading-relaxed"
        placeholder="Write anything — notes, links, decisions. Saved live for the whole team."
        value={text}
        onChange={(event) => handleChange(event.target.value)}
      />
    </div>
  )
}
```

- [ ] **Step 2: Verify build and lint**

Run: `npm run build`
Expected: exit 0.

Run: `npm run lint`
Expected: exit 0.

- [ ] **Step 3: Commit**

```bash
git add src/pages/team/WhiteboardPage.tsx
git commit -m "feat: add team whiteboard page"
```

### Task 3: Register the whiteboard route

**Files:**
- Modify: `src/App.tsx`

**Interfaces:**
- Consumes: `WhiteboardPage` (default export) from Task 2.
- Produces: page id `whiteboard` recognized by `isValidPage`, its breadcrumbs, and its render branch.

- [ ] **Step 1: Import the page**

Add to the import block in `src/App.tsx` (after the `UsersRosterPage` import on line 31):

```tsx
import WhiteboardPage from "./pages/team/WhiteboardPage";
```

- [ ] **Step 2: Register the valid page id**

Add `"whiteboard",` to the `isValidPage` array (after `"users-roster"`).

- [ ] **Step 3: Add breadcrumbs**

Add a case to `pageToCrumbs` (after the `users-roster` case around line 213):

```tsx
    case "whiteboard":
      return [
        { label: "Home", navigate: "home" },
        { label: "Team" },
        { label: "Whiteboard" },
      ];
```

- [ ] **Step 4: Render the page**

Add a render branch (after the `users-roster` line 357):

```tsx
              {page === "whiteboard" && <WhiteboardPage />}
```

- [ ] **Step 5: Verify build and lint**

Run: `npm run build`
Expected: exit 0.

Run: `npm run lint`
Expected: exit 0.

- [ ] **Step 4: Commit**

```bash
git add src/App.tsx
git commit -m "feat: register team whiteboard route"
```

### Task 4: Add the Team sidebar nav item

**Files:**
- Modify: `src/components/Sidebar.tsx`

**Interfaces:**
- Consumes: existing `page`/`onNavigate` props, the Team `<details>` group (lines 156-177).
- Produces: a "Whiteboard" `<li>` inside the Team group navigating to `whiteboard`, rendered text-only like the existing Users item (no icon).

- [ ] **Step 1: Keep the Team group open on the whiteboard page**

Change line 157 from `open={page === "users-roster"}` to `open={page === "users-roster" || page === "whiteboard"}`.

- [ ] **Step 2: Add the Whiteboard nav item**

After the `</li>` that closes the Users item (line 174), inside the Team `<ul>`, insert:

```tsx
                <li
                  className={
                    "rounded-box " +
                    (page === "whiteboard" ? "menu-active" : "")
                  }
                >
                  <button
                    className="transition-all duration-200"
                    onClick={() => onNavigate("whiteboard")}
                  >
                    Whiteboard
                  </button>
                </li>
```

- [ ] **Step 3: Verify build and lint**

Run: `npm run build`
Expected: exit 0.

Run: `npm run lint`
Expected: exit 0.

```bash
git add src/components/Sidebar.tsx
git commit -m "feat: add whiteboard link to team sidebar group"
```

## Full-branch verification

1. `npm run build` → exit 0.
2. `npm run lint` → exit 0.
3. Route reachable: in the dev server the hash `#/whiteboard` renders the page; Sidebar Team group has "Whiteboard".
4. Live sync check (manual, two browser sessions): typing in one appears in the other ~1s later; status settles to `Synced`.

## Self-Review

- **Spec coverage:** data helper → Task 1; page (subscribe, textRef/applyingRemoteRef, debounce, layout, status) → Task 2; routing (isValidPage/crumbs/render/import) → Task 3; sidebar Team item → Task 4. Out-of-scope items (rich text, cursors, multiple boards, rules) untouched.
- **Placeholder scan:** no TBD/TODO; Task 4 Step 4 is a self-correcting instruction, not a placeholder.
- **Type consistency:** `subscribeScratchpad(pageKey, onText): () => void` identical across Tasks 1-2; `saveScratchpad` unchanged; route string `whiteboard` consistent across `isValidPage`, crumbs, render, and sidebar.