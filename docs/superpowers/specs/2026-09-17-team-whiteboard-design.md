# Team Whiteboard Design

Date: 2026-09-17
Status: approved
Scope: `src/lib/scratchpad.ts`, `src/pages/team/WhiteboardPage.tsx` (new),
`src/App.tsx`, `src/components/Sidebar.tsx`

## Problem

The team wants one shared, free-form space — "a huge public scratchpad, a giant
team-synced text area" — where anyone can drop notes, links, decisions, or
anything else, without the structure of tasks, parts, or department scratchpads.
Each department currently has a small per-page scratchpad; there is no
team-wide board.

## Decisions

- **Single global board.** One document holds the whole text. No multiple
  boards, no tabs.
- **Live real-time sync.** The page subscribes to the document with Firestore
  `onSnapshot`, so edits made by others appear within about a second.
- **Plain text, monospace, one large textarea.** No rich text, no formatting.
- **Minimal chrome.** Page title plus a sync status label; the textarea fills
  the rest of the viewport.
- **Team group in the sidebar**, alongside Users.
- **Reuse the existing `scratchpads` collection**, keyed `team-whiteboard`. The
  current Firestore rule already allows any team member to read and write any
  `scratchpads/{page}` doc, so **no rules change** is needed.
- **Last-write-wins.** Two people saving at once means the later save wins. A
  remote edit received while the local user is typing is applied immediately
  (the user explicitly chose plain live sync over a "don't interrupt" mode).

## Architecture

Three layers, matching existing patterns:

1. **Data** — `src/lib/scratchpad.ts` gains a `subscribeScratchpad` helper
   beside the existing `getScratchpad` / `saveScratchpad`.
2. **Page** — `src/pages/team/WhiteboardPage.tsx` owns the textarea, the local
   text state, the debounced save, and the live subscription.
3. **Wiring** — `src/App.tsx` registers the route; `src/components/Sidebar.tsx`
   adds the nav item.

## Data layer changes (`src/lib/scratchpad.ts`)

Add:

```ts
import {
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";

export function subscribeScratchpad(
  pageKey: string,
  onText: (text: string) => void,
): () => void {
  return onSnapshot(
    doc(db, COLLECTION, pageKey),
    (snap) => {
      if (!snap.exists()) {
        onText("");
        return;
      }
      const data = snap.data() as Record<string, unknown>;
      onText(typeof data.text === "string" ? data.text : "");
    },
    () => onText(""),
  );
}
```

`getScratchpad` and `saveScratchpad` are unchanged.

## Page (`src/pages/team/WhiteboardPage.tsx`)

**State and refs**

- `text: string` — what the textarea shows.
- `status: 'connecting' | 'synced' | 'saving' | 'error'`.
- `textRef` — mirrors the latest local text for echo comparison.
- `applyingRemoteRef` — set true while applying a snapshot value, so the
  `onChange`/save path is not triggered by remote-applied text.
- `saveTimer` — debounce handle.

**Load and subscribe**

- On mount, call `subscribeScratchpad(BOARD_KEY, handler)`.
- The handler sets status `synced` on first delivery. If the incoming text
  differs from `textRef.current`, it sets `applyingRemoteRef.current = true`,
  updates `text` and `textRef`, then clears the flag — so applying a remote
  value never schedules a save.

**Editing**

- `onChange`: update `text`, `textRef`, set status `saving`, reset the debounce
  timer. After `SAVE_DELAY_MS` (1200, matching the department scratchpads),
  call `saveScratchpad(BOARD_KEY, value)`. On success set `synced`; on failure
  set `error`.

**Cleanup**

- Unsubscribe the snapshot and clear the debounce timer on unmount.

**Layout**

- Title "Team Whiteboard".
- Status label: `Connecting…` / `Saving…` / `Synced` / `Error`.
- `<textarea className="textarea ... h-[calc(100dvh-9rem)] w-full resize-none font-mono">`.

`BOARD_KEY = 'team-whiteboard'`.

## Routing (`src/App.tsx`)

- Import `WhiteboardPage`.
- Add `"whiteboard"` to `isValidPage`.
- `pageToCrumbs`: `whiteboard` → `Home / Team / Whiteboard`.
- Render `{page === "whiteboard" && <WhiteboardPage />}`.

## Sidebar (`src/components/Sidebar.tsx`)

- Add a "Whiteboard" item to the existing Team group, with an inline icon
  following the file's existing icon convention.

## Verification

- `npm run build` and `npm run lint` both exit 0 (no test runner).
- Manual: open the page in two browser sessions; typing in one appears in the
  other within about a second; status shows `Synced` after edits settle.

## Out of scope

- Rich text, markdown, or images.
- Per-user cursors or presence indicators.
- Multiple boards or board history/versioning.
- Any Firestore rules change.
