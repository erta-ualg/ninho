# Feedback & Support Chat via ntfy — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (- [ ]) syntax for tracking.

**Goal:** Add a red "Feedback" sidebar entry that opens a modal for sending feedback reports and starting a real-time support chat via ntfy.sh, using SSE for live message delivery.

**Architecture:** Direct browser → ntfy.sh HTTP API (no backend). src/lib/ntfy.ts wraps the API. FeedbackModal handles both feedback and chat-invite flows. ChatPage subscribes to a random topic via EventSource SSE. The sidebar entry opens the modal; App.tsx handles the chat/ route prefix.

**Tech Stack:** ntfy.sh HTTP API (POST publish + GET /sse subscribe), React 19, TypeScript 6, DaisyUI v5 modals, Tailwind CSS v4, EventSource (browser-native SSE).

## Global Constraints

- Tailwind CSS v4 + DaisyUI v5 styling (no inline styles, use DaisyUI component classes)
- No ESLint/Prettier; lint via oxlint (
pm run lint)
- Build check: 
pm run build (tsc + vite)
- 	ext-error = Tailwind utility mapping to the DaisyUI error color (red)
- No comments unless the *why* is non-obvious
- src/lib/auth.ts exports Department type; useAuth() returns { state, profile } from src/lib/authContext.tsx

---

## Task 1: Create src/lib/ntfy.ts — ntfy API wrapper

**Files:**
- Create: src/lib/ntfy.ts

**Interfaces:**
- Produces: NTFY_BASE, FEEDBACK_TOPIC, andomTopic(), sendFeedback(...), 
otifyChat(...), subscribeChat(...), sendMessage(...)

- [ ] **Step 1: Create the module**

`	ypescript
import type { Department } from "./auth";

export const NTFY_BASE = "https://ntfy.sh";
export const FEEDBACK_TOPIC = "meganinho-feedback";

const NTFY_PUBLISH_URL = ${NTFY_BASE}/;

const FEEDBACK_EMOJI: Record<string, string> = {
  error: "\u274C",
  problem: "\u26A0\uFE0F",
  feature: "\uD83D\uDCA1",
};

export function randomTopic(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return (
    "meganinho-chat-" +
    Array.from(bytes, (b) => chars[b % chars.length]).join("")
  );
}

export async function sendFeedback(input: {
  type: "error" | "problem" | "feature";
  message: string;
  sender: { name: string; email: string; department: Department };
  page: string;
}): Promise<void> {
  const { type, message, sender, page } = input;
  const body = [
    From:  <>,
    Department: ,
    Page: ,
    "",
    message,
  ].join("\n");

  const res = await fetch(NTFY_PUBLISH_URL, {
    method: "POST",
    headers: {
      Title: Meganinho feedback: ,
      Tags: FEEDBACK_EMOJI[type] ?? "meganinho",
    },
    body,
  });

  if (!res.ok) {
    throw new Error(Failed to send feedback ());
  }
}

export async function notifyChat(input: {
  topic: string;
  sender: { name: string; department: Department };
}): Promise<void> {
  const { topic, sender } = input;
  const res = await fetch(NTFY_PUBLISH_URL, {
    method: "POST",
    headers: {
      Title: "Meganinho feedback",
      Tags: "chat",
      Click: ${NTFY_BASE}/,
    },
    body: ${sender.name} () started a support chat — topic: ,
  });

  if (!res.ok) {
    throw new Error(Failed to notify ());
  }
}

export function subscribeChat(
  topic: string,
  since: string,
): EventSource {
  return new EventSource(
    ${NTFY_BASE}//sse?since=,
  );
}

export async function sendMessage(input: {
  topic: string;
  sender: { name: string };
  message: string;
}): Promise<void> {
  const res = await fetch(${NTFY_BASE}/, {
    method: "POST",
    headers: { Title: input.sender.name },
    body: input.message,
  });

  if (!res.ok) {
    throw new Error(Failed to send message ());
  }
}
`

- [ ] **Step 2: Verify build**

Run: 
pm run build
Expected: BUILD OK

- [ ] **Step 3: Commit**

`ash
git add src/lib/ntfy.ts
git commit -m "feat: add ntfy.sh API wrapper for feedback and chat"
`

---

## Task 2: Create src/components/FeedbackModal.tsx

**Files:**
- Create: src/components/FeedbackModal.tsx

**Interfaces:**
- Consumes: useAuth() from src/lib/authContext.tsx, sendFeedback() + 
otifyChat() + andomTopic() from src/lib/ntfy.ts
- Produces: <FeedbackModal open onClose /> component

- [ ] **Step 1: Create the modal component**

`	ypescript
import { useState } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "../lib/authContext";
import {
  sendFeedback,
  notifyChat,
  randomTopic,
} from "../lib/ntfy";

type FeedbackType = "error" | "problem" | "feature";

type Props = {
  open: boolean;
  onClose: () => void;
};

export default function FeedbackModal({ open, onClose }: Props) {
  const auth = useAuth();
  const profile =
    auth.state === "authorized"
      ? auth.profile
      : null;
  const page = window.location.hash.replace(/^#\/?/, "") || "home";

  const [type, setType] = useState<FeedbackType>("error");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  if (!open || !profile) return null;

  const canSend = message.trim().length > 0 && !busy;

  function handleClose() {
    if (busy) return;
    setType("error");
    setMessage("");
    setSent(false);
    setError(null);
    onClose();
  }

  async function handleSendFeedback() {
    if (!canSend) return;
    setBusy(true);
    setError(null);
    try {
      await sendFeedback({
        type,
        message: message.trim(),
        sender: {
          name: profile.username,
          email: profile.email,
          department: profile.department,
        },
        page,
      });
      setSent(true);
      setTimeout(handleClose, 1200);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  function handleStartChat() {
    const topic = randomTopic();
    notifyChat({
      topic,
      sender: {
        name: profile.username,
        department: profile.department,
      },
    }).catch(() => {});
    window.open(
      #/chat/,
      "_blank",
      "noopener,noreferrer",
    );
    handleClose();
  }

  return createPortal(
    <div data-theme="meganinho" className="modal modal-open">
      <div className="modal-box text-base-content">
        <h3 className="font-bold text-lg">Feedback</h3>

        {sent ? (
          <p className="py-8 text-center text-sm text-success">
            Sent — thanks!
          </p>
        ) : (
          <div className="space-y-4 py-4">
            <div>
              <label className="label text-sm pb-1">Type</label>
              <select
                className="select select-bordered select-sm w-full"
                value={type}
                onChange={(e) =>
                  setType(e.target.value as FeedbackType)
                }
              >
                <option value="error">Error</option>
                <option value="problem">Problem</option>
                <option value="feature">Feature request</option>
              </select>
            </div>

            <div>
              <label className="label text-sm pb-1">
                Message *
              </label>
              <textarea
                className="textarea textarea-bordered textarea-sm w-full"
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Describe the issue or idea..."
                autoFocus
              />
            </div>

            <p className="text-xs text-base-content/40">
              From {profile.username} ({profile.email},{" "}
              {profile.department}) &middot; page: {page}
            </p>

            {error && (
              <div className="alert alert-error py-2 text-sm">
                <span>{error}</span>
              </div>
            )}
          </div>
        )}

        <div className="modal-action">
          {!sent && (
            <>
              <button
                className="btn btn-ghost"
                onClick={handleClose}
                disabled={busy}
              >
                Cancel
              </button>
              <button
                className="btn btn-secondary btn-sm"
                onClick={handleStartChat}
                disabled={busy}
              >
                Start a chat
              </button>
              <button
                className="btn btn-primary"
                onClick={() => void handleSendFeedback()}
                disabled={!canSend}
              >
                {busy && (
                  <span className="loading loading-spinner loading-xs" />
                )}
                Send feedback
              </button>
            </>
          )}
        </div>
      </div>
      <div className="modal-backdrop" onClick={handleClose} />
    </div>,
    document.body,
  );
}
`

- [ ] **Step 2: Verify build**

Run: 
pm run build
Expected: BUILD OK

- [ ] **Step 3: Commit**

`ash
git add src/components/FeedbackModal.tsx
git commit -m "feat: add FeedbackModal with send and chat-invite actions"
`

---

## Task 3: Add the red Feedback entry to src/components/Sidebar.tsx

**Files:**
- Modify: src/components/Sidebar.tsx

**Interfaces:**
- Consumes: <FeedbackModal /> from src/components/FeedbackModal.tsx
- Produces: Red "Feedback" menu item + modal state in Sidebar

- [ ] **Step 1: Add FeedbackModal import**

At the top of src/components/Sidebar.tsx, after the existing imports, add:

`	ypescript
import FeedbackModal from "./FeedbackModal";
`

- [ ] **Step 2: Add eedbackOpen state**

After the settingsOpen state line, add:

`	ypescript
const [feedbackOpen, setFeedbackOpen] = useState(false);
`

- [ ] **Step 3: Add the red Feedback entry**

Find the closing </ul> of the menu (the line after the Access Requests </li> block, before {profile && (). Insert the red entry just before </ul>:

`	sx
          <li className="rounded-box">
            <button
              className="transition-all duration-200 text-error"
              onClick={() => setFeedbackOpen(true)}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-4"
              >
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
              Feedback
            </button>
          </li>
`

- [ ] **Step 4: Add FeedbackModal rendering**

Find the <UserSettingsModal ... /> line at the end of the Sidebar component and add the FeedbackModal next to it:

`	sx
        <UserSettingsModal
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
        />
        <FeedbackModal
          open={feedbackOpen}
          onClose={() => setFeedbackOpen(false)}
        />
`

- [ ] **Step 5: Verify build**

Run: 
pm run build
Expected: BUILD OK

- [ ] **Step 6: Commit**

`ash
git add src/components/Sidebar.tsx
git commit -m "feat: add red Feedback entry to sidebar"
`

---

## Task 4: Create src/pages/chat/ChatPage.tsx — SSE chat page

**Files:**
- Create: src/pages/chat/ChatPage.tsx

**Interfaces:**
- Consumes: useAuth() from src/lib/authContext.tsx, subscribeChat() + sendMessage() from src/lib/ntfy.ts
- Produces: <ChatPage topic onNavigate /> component

- [ ] **Step 1: Create the chat page**

`	ypescript
import { useEffect, useRef, useState } from "react";
import { useAuth } from "../../lib/authContext";
import { subscribeChat, sendMessage } from "../../lib/ntfy";

type ChatMessage = {
  id: string;
  name: string;
  text: string;
  at: Date;
  mine: boolean;
};

type Props = {
  topic: string;
  onNavigate: (p: string) => void;
};

export default function ChatPage({ topic, onNavigate }: Props) {
  const auth = useAuth();
  const profile =
    auth.state === "authorized" ? auth.profile : null;

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (!topic) return;

    const es = subscribeChat(topic, "1h");

    es.addEventListener("open", () => setConnected(true));

    es.addEventListener("message", (e: MessageEvent) => {
      try {
        const data = JSON.parse(e.data);
        if (data.event !== "message") return;
        const name = data.title ?? "Anonymous";
        setMessages((prev) => [
          ...prev,
          {
            id: data.id ?? String(prev.length),
            name,
            text: data.message ?? "",
            at: new Date((data.time ?? Date.now() / 1000) * 1000),
            mine: name === (profile?.username ?? ""),
          },
        ]);
      } catch {
        // malformed event — skip
      }
    });

    es.addEventListener("error", () => setConnected(false));

    return () => es.close();
  }, [topic, profile?.username]);

  async function handleSend() {
    const text = input.trim();
    if (!text || busy || !profile) return;
    setBusy(true);
    setError(null);
    try {
      await sendMessage({
        topic,
        sender: { name: profile.username },
        message: text,
      });
      setMessages((prev) => [
        ...prev,
        {
          id: local-,
          name: profile.username,
          text,
          at: new Date(),
          mine: true,
        },
      ]);
      setInput("");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  if (!topic) {
    return (
      <div className="max-w-full space-y-6">
        <p className="text-sm text-base-content/60">
          No chat topic — open one from Feedback.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-full flex flex-col h-[calc(100dvh-4rem)]">
      <div className="flex items-center gap-3 pb-3 border-b border-base-300">
        <button
          className="btn btn-ghost btn-xs"
          onClick={() => onNavigate("home")}
        >
          Back
        </button>
        <div className="min-w-0 flex-1">
          <span className="font-mono text-sm truncate block">
            {topic}
          </span>
        </div>
        <span
          className={
            "badge badge-sm " +
            (connected ? "badge-success" : "badge-warning")
          }
        >
          {connected ? "Connected" : "Reconnecting..."}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto py-4 space-y-3">
        {messages.length === 0 && (
          <p className="text-center text-sm text-base-content/40 py-12">
            This is the start of a private chat. Share the topic
            only with the person you are talking to.
          </p>
        )}
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={
              "flex " + (msg.mine ? "justify-end" : "justify-start")
            }
          >
            <div
              className={
                "max-w-[75%] rounded-box px-3 py-2 " +
                (msg.mine
                  ? "bg-primary text-primary-content"
                  : "bg-base-200 text-base-content")
              }
            >
              {!msg.mine && (
                <div className="text-xs font-medium opacity-70 mb-0.5">
                  {msg.name}
                </div>
              )}
              <div className="text-sm whitespace-pre-wrap">
                {msg.text}
              </div>
              <div className="text-[10px] opacity-50 mt-1 text-right">
                {msg.at.toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </div>
            </div>
          </div>
        ))}
        <div ref={endRef} />
      </div>

      <div className="border-t border-base-300 pt-3">
        {error && (
          <div className="alert alert-error py-1 text-xs mb-2">
            <span>{error}</span>
          </div>
        )}
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void handleSend();
          }}
        >
          <input
            className="input input-bordered input-sm flex-1"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type a message..."
            disabled={busy}
          />
          <button
            className="btn btn-primary btn-sm"
            type="submit"
            disabled={!input.trim() || busy}
          >
            {busy && (
              <span className="loading loading-spinner loading-xs" />
            )}
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
`

- [ ] **Step 2: Verify build**

Run: 
pm run build
Expected: BUILD OK

- [ ] **Step 3: Commit**

`ash
git add src/pages/chat/ChatPage.tsx
git commit -m "feat: add SSE-based ChatPage"
`

---

## Task 5: Wire ChatPage into src/App.tsx

**Files:**
- Modify: src/App.tsx

**Interfaces:**
- Consumes: <ChatPage /> from src/pages/chat/ChatPage.tsx
- Produces: chat/ route in the main content switch

- [ ] **Step 1: Add ChatPage import**

At the top of src/App.tsx, after the other page imports, add:

`	ypescript
import ChatPage from "./pages/chat/ChatPage";
`

- [ ] **Step 2: Update hashToPage**

Find the hashToPage function. Add the chat/ prefix check:

`	ypescript
function hashToPage(hash: string): string {
  const raw = hash.replace(/^#\/?/, "");
  if (isValidPage(raw)) return raw;
  if (raw.startsWith("run/")) return raw;
  if (raw.startsWith("chat/")) return raw;
  return "home";
}
`

- [ ] **Step 3: Update pageToCrumbs**

Find the switch (page) block inside pageToCrumbs. Replace the default: case:

`	ypescript
    default:
      if (page.startsWith("chat/")) {
        return [
          { label: "Home", navigate: "home" },
          { label: "Support Chat" },
        ];
      }
      return [{ label: "Home" }];
`

- [ ] **Step 4: Add the chat route in main**

Find the </main> closing tag. Just before it, add:

`	sx
              {page.startsWith("chat/") && (
                <ChatPage
                  topic={page.slice(5)}
                  onNavigate={navigate}
                />
              )}
`

- [ ] **Step 5: Verify build**

Run: 
pm run build
Expected: BUILD OK

- [ ] **Step 6: Verify lint**

Run: 
pm run lint
Expected: Only pre-existing warnings

- [ ] **Step 7: Commit**

`ash
git add src/App.tsx
git commit -m "feat: wire ChatPage into App.tsx chat/ route"
`

---

## Task 6: Wiki updates

**Files:**
- Modify: meganinho.wiki/Tech-Overview.md
- Modify: meganinho.wiki/Code-Reference-Core.md
- Modify: meganinho.wiki/Code-Reference-Pages.md

**Interfaces:**
- Consumes: knowledge from Tasks 1-5

- [ ] **Step 1: Update Tech-Overview.md**

In the data layer table (after the ccessRequests.ts row), add:

`
| 
tfy.ts | ntfy.sh HTTP API (publish + SSE subscribe) | Feedback notifications and real-time support chat |
`

In the pages table, add:

`
| chat/ChatPage.tsx | SSE-based support chat page | Real-time chat via ntfy.sh |
`

- [ ] **Step 2: Update Code-Reference-Core.md**

After the ccessRequests.ts section, add:

`markdown
### src/lib/ntfy.ts — ntfy.sh messaging wrapper

- NTFY_BASE, FEEDBACK_TOPIC — constants for the public ntfy server and the team feedback topic.
- andomTopic() — generates meganinho-chat-<16 random base62 chars>, unguessable topic name.
- sendFeedback({ type, message, sender, page }) — publishes to the feedback topic with title, tags, and multi-line body including sender identity.
- 
otifyChat({ topic, sender }) — publishes a chat-invite notification to the feedback topic with a Click header linking to the ntfy web view.
- subscribeChat(topic, since) — returns an EventSource connected to /<topic>/sse?since=<since>.
- sendMessage({ topic, sender, message }) — publishes a chat message with the sender's name as the ntfy Title header.
`

- [ ] **Step 3: Update Code-Reference-Pages.md**

After the AccessRequestsPage section, add:

`markdown
## chat/ChatPage.tsx — SSE-based support chat

- Full-page chat opened in a new tab via #/chat/<topic>.
- Subscribes to the ntfy topic via EventSource SSE (subscribeChat()).
- Sends messages via sendMessage(), rendering them optimistically.
- Shows connection status (connected/reconnecting) and a back-to-home button.
`

- [ ] **Step 4: Commit**

`ash
git add meganinho.wiki/
git commit -m "docs: add ntfy feedback/chat feature to wiki"
`

---

## Manual Verification

After all tasks:

1. 
pm run build — BUILD OK
2. 
pm run lint — only pre-existing warnings
3. Dev server (
pm run dev):
   - Red "Feedback" entry visible in sidebar above user chip
   - Click opens modal with type select + message + "Send feedback" / "Start a chat"
   - Send feedback: check ntfy.sh/meganinho-feedback receives the message
   - Start a chat: new tab opens, connects via SSE, messages flow in both directions
