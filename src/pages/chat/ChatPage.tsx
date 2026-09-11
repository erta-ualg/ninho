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

const PENDING_PREFIX = "local-";
const PENDING_WINDOW_MS = 20_000;

export default function ChatPage({ topic, onNavigate }: Props) {
  const auth = useAuth();
  const profile = auth.state === "authorized" ? auth.profile : null;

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
      let data: Record<string, unknown>;
      try {
        data = JSON.parse(e.data as string);
      } catch {
        return;
      }
      if (data.event !== "message") return;

      const text = typeof data.message === "string" ? data.message : "";
      const name = typeof data.title === "string" ? data.title : "Anonymous";
      const at = new Date(
        (typeof data.time === "number" ? data.time : Date.now() / 1000) * 1000,
      );

      setMessages((prev) => {
        const id = String(data.id ?? Date.now());
        // Deduplicate: ntfy lacks protocol-level id:, so every EventSource
        // reconnect replays since=1h and re-delivers all messages.
        const idExists = prev.some((m) => m.id === id);
        if (idExists) return prev;

        if (name === profile?.username) {
          // Echo of a message sent from this tab — replace the pending
          // optimistic entry with the server id instead of appending a copy.
          const pending = prev.findIndex(
            (m) =>
              m.id.startsWith(PENDING_PREFIX) &&
              m.mine &&
              m.text === text &&
              Date.now() - m.at.getTime() < PENDING_WINDOW_MS,
          );
          if (pending !== -1) {
            const next = [...prev];
            next[pending] = {
              ...next[pending]!,
              id,
            };
            return next;
          }
        }
        return [
          ...prev,
          { id, name, text, at, mine: name === profile?.username },
        ];
      });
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
      setMessages((prev) => {
        // If the echo already added a real entry (e.g. echo arrived
        // before this microtask committed), skip the optimistic bubble.
        const exists = prev.some(
          (m) => m.mine && m.text === text,
        );
        if (exists) return prev;
        return [
          ...prev,
          {
            id: `${PENDING_PREFIX}${Date.now()}`,
            name: profile.username,
            text,
            at: new Date(),
            mine: true,
          },
        ];
      });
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
    <div className="flex h-[calc(100dvh-8rem)] flex-col">
      <div className="flex items-center gap-3 border-b border-base-300 pb-3">
        <button
          className="btn btn-ghost btn-xs"
          onClick={() => onNavigate("home")}
        >
          Back
        </button>
        <div className="min-w-0 flex-1">
          <span className="block truncate font-mono text-sm">{topic}</span>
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

      <div className="flex-1 space-y-3 overflow-y-auto py-4">
        {messages.length === 0 && (
          <p className="py-12 text-center text-sm text-base-content/40">
            This is the start of a private chat. Share the topic only with the
            person you are talking to.
          </p>
        )}
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={"flex " + (msg.mine ? "justify-end" : "justify-start")}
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
                <div className="mb-0.5 text-xs font-medium opacity-70">
                  {msg.name}
                </div>
              )}
              <div className="whitespace-pre-wrap text-sm">{msg.text}</div>
              <div className="mt-1 text-right text-[10px] opacity-50">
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
          <div className="alert alert-error mb-2 py-1 text-xs">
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
            {busy && <span className="loading loading-spinner loading-xs" />}
            Send
          </button>
        </form>
      </div>
    </div>
  );
}