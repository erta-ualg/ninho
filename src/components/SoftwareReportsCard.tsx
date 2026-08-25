import { useState } from "react";
import {
  saveSoftwareReport,
  SOFTWARE_AREAS,
  type SoftwareReport,
} from "../lib/softwareReports";
import { useAuth } from "../lib/authContext";
import type { ReportArea } from "../lib/reportDefinitions";

function timeAgo(date: Date): string {
  if (date.getTime() === 0) return "never";
  const days = Math.floor((Date.now() - date.getTime()) / 86_400_000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 30) return `${days}d ago`;
  return `${Math.floor(days / 30)}mo ago`;
}

function toneFor(v: number): string {
  if (v >= 80) return "progress-success";
  if (v >= 30) return "progress-warning";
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

type Props = {
  reports: Map<string, SoftwareReport>;
  onSaved?: (code: string, next: SoftwareReport) => void;
  readOnly?: boolean;
  areas?: readonly ReportArea[];
};

export default function SoftwareReportsCard({
  reports,
  onSaved,
  readOnly = false,
  areas = SOFTWARE_AREAS,
}: Props) {
  const auth = useAuth();
  const username = auth.state === "authorized" ? auth.profile.username : "";
  const [editing, setEditing] = useState<string | null>(null);
  const [completion, setCompletion] = useState(0);
  const [note, setNote] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function open(code: string) {
    const existing = reports.get(code);
    setEditing(code);
    setCompletion(existing?.completion ?? 0);
    setNote(existing?.note ?? "");
    const fallback = defaultDateRange();
    setStartDate(existing?.startDate || fallback.start);
    setEndDate(existing?.endDate || fallback.end);
    setError(null);
  }

  function close() {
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
    setError(null);
    try {
      await saveSoftwareReport({
        code: editing,
        completion,
        note,
        reportedBy: username,
        startDate,
        endDate,
      });
      onSaved?.(editing, {
        code: editing,
        completion: Math.min(100, Math.max(0, Math.round(completion))),
        note: note.trim(),
        reportedBy: username,
        startDate,
        endDate,
        updatedAt: new Date(),
      });
      setEditing(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  }

  const canSubmit =
    username !== "" &&
    Number.isFinite(completion) &&
    startDate !== "" &&
    endDate !== "" &&
    endDate >= startDate;
  const editingLabel = editing
    ? (SOFTWARE_AREAS.find((a) => a.code === editing)?.label ?? editing)
    : "";

  return (
    <div className="card bg-base-100 border border-base-300 rounded-box">
      <div className="card-body">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h2 className="card-title text-lg">Project reports</h2>
          <span className="badge badge-ghost">
            {reports.size}/{areas.length} reported
          </span>
        </div>
        <p className="text-sm text-base-content/60">
          Each software track reports its own completion. Stored in{" "}
          <code>software_status</code>.
        </p>

        <div className="space-y-5 mt-4">
          {areas.map((area) => {
            const r = reports.get(area.code);
            if (!r) {
              return (
                <div
                  key={area.code}
                  className="flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-sm font-medium">{area.label}</div>
                    <div className="text-xs text-base-content/40">
                      No report yet
                    </div>
                  </div>
                  {!readOnly && (
                    <button
                      className="btn btn-outline btn-xs"
                      onClick={() => open(area.code)}
                    >
                      Report
                    </button>
                  )}
                </div>
              );
            }
            return (
              <div key={area.code}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-sm font-medium">{area.label}</span>
                  <span className="flex items-center gap-2">
                    <span className="font-mono text-lg leading-none">
                      {r.completion}%
                    </span>
                    {!readOnly && (
                      <button
                        className="btn btn-ghost btn-xs"
                        onClick={() => open(area.code)}
                        aria-label={`Edit ${area.label}`}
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
                  </span>
                </div>
                <progress
                  className={"progress mt-1 " + toneFor(r.completion)}
                  value={r.completion}
                  max={100}
                />
                {(r.note || r.reportedBy) && (
                  <div className="mt-1 text-xs text-base-content/60">
                    {r.note && <span className="italic">“{r.note}”</span>}
                    {r.note && r.reportedBy && <span> — </span>}
                    {r.reportedBy && <span>{r.reportedBy}</span>}
                    <span className="text-base-content/40">
                      {" "}
                      · {timeAgo(r.updatedAt)}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {editing && (
        <div className="modal modal-open">
          <div className="modal-box">
            <h3 className="font-bold text-lg">Report — {editingLabel}</h3>
            <p className="py-1 text-sm text-base-content/60">
              Writes to <code>software_status/{editing}</code>.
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
              {error && (
                <div className="alert alert-error py-2 text-sm">
                  <span>Write failed: {error}</span>
                </div>
              )}
            </div>
            <div className="modal-action">
              <button
                className="btn btn-ghost"
                onClick={close}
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
          <div className="modal-backdrop" onClick={close} />
        </div>
      )}
    </div>
  );
}
