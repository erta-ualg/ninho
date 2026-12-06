import { useState } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "../lib/authContext";
import { sendFeedback, notifyChat, randomTopic } from "../lib/ntfy";

type FeedbackType = "error" | "problem" | "feature";

type Props = {
  open: boolean;
  onClose: () => void;
};

export default function FeedbackModal({ open, onClose }: Props) {
  const auth = useAuth();
  const profile = auth.state === "authorized" ? auth.profile : null;
  const page = window.location.hash.replace(/^#\/?/, "") || "home";

  const [type, setType] = useState<FeedbackType>("error");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  if (!open || !profile) return null;
  const user = profile;

  const canSend = message.trim().length > 0 && !busy;

  function reset() {
    setType("error");
    setMessage("");
    setSent(false);
    setError(null);
  }

  function handleClose() {
    if (busy) return;
    reset();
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
          name: user.username,
          email: user.email,
          department: user.department,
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
        name: user.username,
        department: user.department,
      },
    }).catch(() => {});
    window.open(`#/chat/${topic}`, "_blank", "noopener,noreferrer");
    handleClose();
  }

  return createPortal(
    <div data-theme="meganinho" className="modal modal-open">
      <div className="modal-box text-base-content">
        <h3 className="font-bold text-lg">Feedback</h3>

        {sent ? (
          <p className="py-8 text-center text-sm text-success">
            Sent â€” thanks!
          </p>
        ) : (
          <div className="space-y-4 py-4">
            <div>
              <label className="label text-sm pb-1">Type</label>
              <select
                className="select select-bordered select-sm w-full"
                value={type}
                onChange={(e) => setType(e.target.value as FeedbackType)}
              >
                <option value="error">Error</option>
                <option value="problem">Problem</option>
                <option value="feature">Feature request</option>
              </select>
            </div>

            <div>
              <label className="label text-sm pb-1">Message *</label>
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
              From {user.username} ({user.email}, {user.department}) &middot;
              page: {page}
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
                className="btn btn-outline btn-primary"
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
