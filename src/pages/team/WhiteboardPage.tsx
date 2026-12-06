import { useEffect, useRef, useState } from "react";
import { saveScratchpad, subscribeScratchpad } from "../../lib/scratchpad";

const BOARD_KEY = "team-whiteboard";
const SAVE_DELAY_MS = 1200;

type Status = "connecting" | "synced" | "saving" | "error";

export default function WhiteboardPage() {
  const [text, setText] = useState("");
  const [status, setStatus] = useState<Status>("connecting");
  const textRef = useRef("");
  const applyingRemoteRef = useRef(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeScratchpad(
      BOARD_KEY,
      (value) => {
        if (value === textRef.current) {
          setStatus("synced");
          return;
        }
        applyingRemoteRef.current = true;
        textRef.current = value;
        setText(value);
        applyingRemoteRef.current = false;
        setStatus("synced");
      },
      () => setStatus("error"),
    );
    return () => {
      unsubscribe();
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, []);

  function handleChange(value: string) {
    setText(value);
    if (applyingRemoteRef.current) return;
    textRef.current = value;
    setStatus("saving");
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      try {
        await saveScratchpad(BOARD_KEY, value);
        setStatus("synced");
      } catch {
        setStatus("error");
      }
    }, SAVE_DELAY_MS);
  }

  const statusLabel =
    status === "connecting"
      ? "Connecting…"
      : status === "saving"
        ? "Saving…"
        : status === "error"
          ? "Error"
          : "Synced";

  return (
    <div className="max-w-full space-y-3">
      <div className="flex items-center gap-3">
        <div className="hazard-stripes h-6 w-10 shrink-0" aria-hidden />
        <div>
          <h1 className="text-3xl font-semibold">Team Whiteboard</h1>
          <p className="text-sm italic text-base-content/50">
            Shared live notes for the whole team.
          </p>
        </div>
        <span
          className={
            "text-[11px] font-mono " +
            (status === "error" ? "text-error" : "text-base-content/40")
          }
        >
          {statusLabel}
        </span>
      </div>
      <textarea
        aria-label="Team whiteboard"
        className="textarea textarea-bordered h-[calc(100dvh-9rem)] w-full resize-none font-mono leading-relaxed"
        placeholder="Write anything — notes, links, decisions. Saved live for the whole team."
        value={text}
        onChange={(event) => handleChange(event.target.value)}
      />
    </div>
  );
}
