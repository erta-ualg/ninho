# Feedback & Support Chat via ntfy — Design Spec

Date: 2026-09-11

## Goal

Add a feedback channel to the Meganinho sidebar that lets any team member send the owner(dev) an error/problem/feature report, and open a real-time one-on-one support chat — both powered by ntfy.sh, with no backend of our own.

## Approach

Direct ntfy publish from the client (`fetch` POST), plus a custom chat client built into the app using ntfy's SSE endpoint (`EventSource`). No ntfy web app involved, no Firebase involvement, no Cloud Functions.

- Publishing is CORS-enabled on ntfy.sh and works from the browser with no auth.
- Receiving uses the SSE stream `GET https://ntfy.sh/<topic>/sse`, which `EventSource` consumes natively; ntfy serves the correct CORS headers (their own example app runs from any origin).
- The chat topic is a random, unguessable string — the topic name is effectively the password. The app tells the owner which topic to join by publishing to a single fixed **feedback topic** the owner subscribes to.

## Components

### 1. `src/lib/ntfy.ts` (new)

Client-side module wrapping ntfy's HTTP API.

```
export const NTFY_BASE = "https://ntfy.sh";
export const FEEDBACK_TOPIC = "meganinho-feedback";

// Topic generator — "meganinho-chat-" + 16 random base62 chars ([0-9A-Za-z], ≤64 chars total)
export function randomTopic(): string;

// Feedback — POST to FEEDBACK_TOPIC. Title = "Meganinho feedback: <Type>", tag emoji per type.
// Body block (multi-line): From / email / department / page, then the message.
export async function sendFeedback(input: {
  type: "error" | "problem" | "feature";
  message: string;
  sender: { name: string; email: string; department: string };
  page: string;
}): Promise<void>;

// Chat invite — POST to FEEDBACK_TOPIC announcing a new chat topic.
export function notifyChat(input: {
  topic: string;
  sender: { name: string; department: string };
}): Promise<void>;

// Subscribe — returns EventSource for <topic>/sse. Caller owns close().
export function subscribeChat(topic: string, since: string): EventSource;

// Publish a chat message — POST to <topic>, Title = sender name. Async, resolves on 2xx.
export async function sendMessage(input: {
  topic: string;
  sender: { name: string };
  message: string;
}): Promise<void>;
```

Validation notes:

- `randomTopic()` uses `crypto.getRandomValues()` (matches the existing pattern for access codes in `auth.ts`).
- `sendFeedback` and `sendMessage` throw on non-2xx responses; the caller shows the error inline.
- Message body length is not truncated client-side; ntfy limits are documented upstream and out of scope.

### 2. `src/components/FeedbackModal.tsx` (new)

Opened from the sidebar. Matches the existing modal pattern (`UserSettingsModal` — DaisyUI `modal modal-open`, `createPortal` to `document.body`, `data-theme="meganinho"`).

**Props:** `{ open: boolean; onClose: () => void }`

**State:** `type`, `message`, `busy`, `error`, `sent` (green confirmation).

**Identity:** reads `profile` via `useAuth()` (`name`/`username`, `email`, `department`) and the current page from `location.hash`.

**Layout:**

- Header: "Feedback"
- Type select: Error / Problem / Feature
- Message textarea (required; Send disabled when empty)
- Muted line summarizing what will be included: username, email, department, current page
- Error alert (inline)
- Success state: green "Sent — thanks!" then auto-close
- Modal actions: `Send feedback` (primary) | `Start a chat` (secondary)

**Start a chat flow:**

1. `const topic = randomTopic()`
2. `notifyChat({ topic, sender })` → publishes "🧑‍💻 <name> (<dept>) started a support chat — topic: <topic>" to `FEEDBACK_TOPIC`, with `X-click: https://ntfy.sh/<topic>` so the owner's notification opens the chat in the ntfy web app.
3. `window.open('#/chat/' + topic, '_blank', 'noopener,noreferrer')`
4. Close the modal.

- If `notifyChat` fails (offline), still open the chat tab; the owner can paste the topic later. Show no error for the invite failure — chat still works, only the notify is lost. (Simplest: fire-and-forget with `.catch(() => {})`.)

**Send feedback flow:**

1. `sendFeedback({ type, message, sender, page })`
2. On success: green "Sent" state; close after a short delay.
3. On failure: inline error, keep form content.

### 3. `src/pages/chat/ChatPage.tsx` (new)

Full-page chat at route `chat/`. Props: `{ topic: string; onNavigate: (p: string) => void }`.

**State:** messages `ChatMessage[]`, input text, `connected` status, `error`.

```
type ChatMessage = { id: string; name: string; text: string; at: Date; mine: boolean };
```

**Subscribe (mount/effect):**

- `const es = subscribeChat(topic, '1h')` — `since=1h` window so a recently-opened topic shows its first message and reopens recover a bit of history.
- `es.addEventListener('message', ...)` → `JSON.parse(e.data)` → append.
- `es.addEventListener('open', ...)` → `connected = true`.
- `es.addEventListener('error', ...)` → note reconnecting state; EventSource reconnects automatically, so no manual retry loop.
- Cleanup: `es.close()` on unmount / topic prop change.

**Send:**

- `sendMessage({ topic, sender: profile, message })`.
- On success: append message optimistically right away (matches how `worked` apps render), clear input.
- On failure: inline error, keep input text.

**Layout:**

- Header: topic name + "Back to Meganinho" (`onNavigate('home')`) + connected indicator.
- Messages list, auto-scrolled to bottom on new message.
- Each message: sender name + time on top, bubble body.
- Input bar (bottom): text input + Send button (Enter submits).
- Empty state: "This is the start of a private chat. Share the topic only with the person you're talking to."

**Guard:** if `!topic`, render a notice ("No chat topic — open one from Feedback").

### 4. `src/components/Sidebar.tsx` (edit)

- New red entry rendered **above the user footer** (between `<ul className="menu ...">` and the `{profile && <div className="border-t ...">}` block).
- Label: "Feedback"; styling: `text-error` (red) to stand out, matching menu-item layout (icon + label).
- `onClick` → `setFeedbackOpen(true)`.
- New `FeedbackModal` rendered alongside `UserSettingsModal`.

### 5. `src/App.tsx` (edit)

- New route pattern `chat/` mirrors the existing `run/` prefix routing — no query-param parsing needed (topics are `[A-Za-z0-9_-]`, so a path segment is safe).
- `hashToPage`: return `raw` unchanged when it starts with `chat/` (parallel to the existing `run/` check).
- `main`: `{page.startsWith("chat/") && <ChatPage topic={page.slice(5)} onNavigate={navigate} />}`.
- `pageToCrumbs`: prefix case for `chat/` → `[{ label: "Home", navigate: "home" }, { label: "Support Chat" }]`.
- `ChatPage` is not in `isValidPage` — the prefix check handles it, same as `run/`.

## Data flow summary

```
User clicks "Feedback" (red, sidebar)
  └─ FeedbackModal opens
       ├─ "Send feedback" → POST ntfy.sh/meganinho-feedback (Title/Tags) → owner's subscribed devices
       └─ "Start a chat"  → generate meganinho-chat-<random> → notify owner on feedback topic
                           → window.open('#/chat/<random>')
                                 └─ ChatPage: EventSource <topic>/sse (receive) + fetch POST (send)
```

Both parties chat in the same random topic: the reporter via the in-app `ChatPage`, the owner via the ntfy web app (`https://ntfy.sh/<topic>` from the notification's click action) or the ntfy phone app.

## Security

- ntfy topics are public-to-guessers; the chat topic is a 16-char base62 random (≈ 95 bits of entropy) — unguessable, so effectively private. It is shared deliberately: reporter knows it, owner learns it from the feedback-topic invite.
- `FEEDBACK_TOPIC = "meganinho-feedback"` is fixed and visible in client source. It is a trust-based channel (same model as the Firebase web config): only team members' browsers can publish since the app is auth-gated, but the topic name itself is not a secret.
- No user secrets, cookies, or sessions are involved. ntfy requires no sign-up.
- `noopener,noreferrer` on the new-tab `window.open`.

## Error handling

- Feedback send: non-2xx → inline error in modal; content retained.
- Chat send: non-2xx → inline error; input retained.
- Chat receive: EventSource auto-reconnects; UI shows "Reconnecting…" during `error` events. Messages sent while disconnected are lost to the reporter's view but still cached on ntfy and recovered by `since=` on reconnect; the owner's client may have them.
- Invite notify failure: swallowed (chat still opens); owner is told the topic via any follow-up message.

## Verification

- `npm run build` + `npm run lint` pass.
- Manual (dev server + a browser):
  1. Sidebar shows the red Feedback entry above the user chip; opening it renders the modal.
  2. Send feedback → ntfy.sh/meganinho-feedback receives the message with title "Meganinho feedback: <Type>" (check by subscribing in an ntfy tab).
  3. Start a chat → confirm the invite notification on the feedback topic, a new tab opens on `#/chat/meganinho-chat-…`, and the page connects.
  4. Two clients: publish a message from the ntfy web app on the topic and confirm it appears in `ChatPage` in real time; send from `ChatPage` and see it in the ntfy tab.
  5. Empty topic guard renders the notice.
- Rules: no Firestore changes; nothing to publish in the console.

## Out of scope

- Notifications in the meganinho app itself (toast when a reply arrives) — the chat is open in its own tab.
- Attachments/screenshots in feedback or chat (text-only via ntfy).
- Rate limiting / abuse handling beyond trusting ntfy's defaults.
- Per-topic `localStorage` last-seen cursor (`since`) — initial design uses a fixed `1h` window; revisit if sessions are long.
