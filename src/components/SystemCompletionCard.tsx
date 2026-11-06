import { useState } from "react";
import { saveSystemStatus, type SystemStatus } from "../lib/systemStatus";
import { useAuth } from "../lib/authContext";

type SystemCompletionCardProps = {
  systems: {
    code: string;
    label: string;
    /** Planned window from the curated plan; hides the date inputs when set. */
    plannedStart?: string;
    plannedEnd?: string;
  }[];
  statuses: Map<string, SystemStatus>;
  /** Called after a successful write with the optimistic local status. */
  onSaved?: (code: string, status: SystemStatus) => void;
  /** Hides all report/edit controls — overview-only display. */
  readOnly?: boolean;
};

function timeAgo(date: Date): string {
  if (date.getTime() === 0) return "never";
  const days = Math.floor((Date.now() - date.getTime()) / 86_400_000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 30) return `${days}d ago`;
  return `${Math.floor(days / 30)}mo ago`;
}

function toneFor(completion: number): string {
  if (completion >= 80) return "progress-success";
  if (completion >= 30) return "progress-warning";
  return "progress-error";
}

function defaultDateRange() {
  const start = new Date();
  const end = new Date(start.getTime() + 86_400_000);
  return {
    start: start.toISOString().slice(0, 10),
    end: end.toISOString().slice(0, 10),
  };
}

/** Render a YYYY-MM-DD plan date without timezone drift. */
function formatPlanDate(value: string): string {
  const parts = value.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return value;
  }
  const [year, month, day] = parts;
  return new Date(year, month - 1, day).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function SystemCompletionCard({
  systems,
  statuses,
  onSaved,
  readOnly = false,
}: SystemCompletionCardProps) {
  const auth = useAuth();
  const username = auth.state === "authorized" ? auth.profile.username : "";
  const [editing, setEditing] = useState<{
    code: string;
    label: string;
    plannedStart?: string;
    plannedEnd?: string;
  } | null>(null);
  const [completion, setCompletion] = useState(0);
  const [note, setNote] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  function openEditor(system: {
    code: string;
    label: string;
    plannedStart?: string;
    plannedEnd?: string;
  }) {
    const existing = statuses.get(system.code);
    setEditing(system);
    setCompletion(existing?.completion ?? 0);
    setNote(existing?.note ?? "");
    const fallback = defaultDateRange();
    // The curated plan owns the window; a report may not move it.
    setStartDate(
      system.plannedStart || existing?.startDate || fallback.start,
    );
    setEndDate(system.plannedEnd || existing?.endDate || fallback.end);
    setSaveError(null);
  }

  function closeEditor() {
    if (saving) return;
    setEditing(null);
  }

  async function submit() {
    if (
      !editing ||
      username === "" ||
      saving ||
      !startDate ||
      !endDate ||
      endDate < startDate
    )
      return;
    setSaving(true);
    setSaveError(null);
    try {
      await saveSystemStatus({
        code: editing.code,
        completion,
        note,
        reportedBy: username,
        startDate,
        endDate,
      });
      onSaved?.(editing.code, {
        code: editing.code,
        completion,
        note: note.trim(),
        reportedBy: username,
        startDate,
        endDate,
        updatedAt: new Date(),
      });
      setEditing(null);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  }

  const reportedCount = systems.filter((s) => statuses.has(s.code)).length;
  const canSubmit =
    username !== "" &&
    Number.isFinite(completion) &&
    startDate !== "" &&
    endDate !== "" &&
    endDate >= startDate;

  return (
    <div className="card bg-base-100 border border-base-300 rounded-box">
      <div className="card-body">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h2 className="card-title text-lg">System completion</h2>
          <span className="badge badge-ghost">
            {reportedCount}/{systems.length} reported
          </span>
        </div>
        <p className="text-sm text-base-content/60">
          Each department reports how complete its system is. Stored per system
          in the <code>system_status</code> collection.
        </p>

        {systems.length === 0 && (
          <p className="mt-4 text-sm text-base-content/60">
            No systems to report on.
          </p>
        )}

        <div className="space-y-5 mt-4">
          {systems.map((system) => {
            const status = statuses.get(system.code);

            return (
              <div key={system.code}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-sm font-medium">{system.label}</span>
                  <div className="flex items-center gap-2">
                    {status ? (
                      <>
                        <span className="font-mono text-lg leading-none">
                          {status.completion}%
                        </span>
                        {!readOnly && (
                          <button
                            className="btn btn-ghost btn-xs"
                            onClick={() => openEditor(system)}
                            aria-label={`Edit ${system.label} report`}
                          >
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              width="12"
                              height="12"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                              <path d="m15 5 4 4" />
                            </svg>
                          </button>
                        )}
                      </>
                    ) : (
                      !readOnly && (
                        <button
                          className="btn btn-outline btn-xs"
                          onClick={() => openEditor(system)}
                        >
                          Report
                        </button>
                      )
                    )}
                  </div>
                </div>

                {status ? (
                  <>
                    <progress
                      className={"progress mt-1 " + toneFor(status.completion)}
                      value={status.completion}
                      max={100}
                    />
                    {(status.note || status.reportedBy) && (
                      <div className="mt-1 text-xs text-base-content/60">
                        {status.note && (
                          <span className="italic">“{status.note}”</span>
                        )}
                        {status.note && status.reportedBy && <span> — </span>}
                        {status.reportedBy && <span>{status.reportedBy}</span>}
                        <span className="text-base-content/40">
                          {" "}
                          · {timeAgo(status.updatedAt)}
                        </span>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="mt-1 text-xs text-base-content/40">
                    No report yet
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Editor modal */}
      {editing && (
        <div className="modal modal-open">
          <div className="modal-box">
            <h3 className="font-bold text-lg">
              Report completion — {editing.label}
            </h3>
            <p className="py-1 text-sm text-base-content/60">
              Writes to <code>system_status/{editing.code}</code>.
            </p>

            <div className="space-y-4 py-2">
              <div>
                <label className="label text-sm pb-1">Completion %</label>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={completion}
                    onChange={(e) => setCompletion(Number(e.target.value))}
                    className="range range-primary range-sm grow"
                  />
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={completion}
                    onChange={(e) =>
                      setCompletion(
                        Math.min(100, Math.max(0, Number(e.target.value))),
                      )
                    }
                    className="input input-bordered input-sm w-20 font-mono"
                  />
                </div>
              </div>

              {editing.plannedStart && editing.plannedEnd ? (
                <div className="flex items-center justify-between rounded-box bg-base-200/50 px-3 py-2 text-sm">
                  <span className="text-base-content/60">Planned window</span>
                  <span className="font-mono text-xs">
                    {formatPlanDate(editing.plannedStart)} →{" "}
                    {formatPlanDate(editing.plannedEnd)}
                  </span>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label text-sm pb-1">Planned start</label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="input input-bordered input-sm w-full"
                    />
                  </div>
                  <div>
                    <label className="label text-sm pb-1">Planned end</label>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="input input-bordered input-sm w-full"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="label text-sm pb-1">
                  Note <span className="text-base-content/40">(optional)</span>
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="What's the state of things?"
                  className="input input-bordered input-sm w-full"
                />
              </div>

              <div className="flex items-center justify-between rounded-box bg-base-200/50 px-3 py-2 text-xs">
                <span className="text-base-content/60">Reporting as</span>
                <span className="font-medium">{username}</span>
              </div>

              {saveError && (
                <div className="alert alert-error py-2 text-sm">
                  <span>Write failed: {saveError}</span>
                </div>
              )}
            </div>

            <div className="modal-action">
              <button
                className="btn btn-ghost"
                onClick={closeEditor}
                disabled={saving}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={submit}
                disabled={!canSubmit || saving}
              >
                {saving && (
                  <span className="loading loading-spinner loading-xs" />
                )}
                Save report
              </button>
            </div>
          </div>
          <div className="modal-backdrop" onClick={closeEditor} />
        </div>
      )}
    </div>
  );
}
