import { useEffect, useState } from "react";
import { getTestRun, type TestRun } from "../../lib/testRuns";
import TestRunFormModal from "../../components/TestRunFormModal";
import { safeHref } from "../../lib/url";

const statusStyles: Record<string, string> = {
  Completed: "badge-success",
  "In Progress": "badge-info",
  Failed: "badge-error",
  Planned: "badge-ghost",
};

function formatDate(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

type Props = {
  runId: string;
  onNavigate?: (page: string) => void;
};

export default function RunDetailPage({ runId, onNavigate }: Props) {
  const [run, setRun] = useState<TestRun | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [editing, setEditing] = useState(false);

  async function load() {
    setLoading(true);
    setNotFound(false);
    const found = await getTestRun(runId);
    if (found) setRun(found);
    else setNotFound(true);
    setLoading(false);
  }

  useEffect(() => {
    let cancelled = false;
    getTestRun(runId).then((found) => {
      if (cancelled) return;
      if (found) setRun(found);
      else setNotFound(true);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [runId]);

  async function reload() {
    await load();
    setEditing(false);
  }

  if (loading) {
    return (
      <div className="max-w-full space-y-4">
        <div>
          <h1 className="text-3xl font-semibold">Test run</h1>
          <p className="text-sm italic text-base-content/50">
            A single test session's data and notes.
          </p>
        </div>
        <div className="card bg-base-100 border border-base-300 rounded-box">
          <div className="card-body">
            <span className="loading loading-spinner loading-md" />
            <p className="text-sm text-base-content/70">Loading run…</p>
          </div>
        </div>
      </div>
    );
  }

  if (notFound || !run) {
    return (
      <div className="max-w-full space-y-4">
        <div>
          <h1 className="text-3xl font-semibold">Test run</h1>
          <p className="text-sm italic text-base-content/50">
            A single test session's data and notes.
          </p>
        </div>
        <div className="card bg-base-100 border border-base-300 rounded-box">
          <div className="card-body">
            <p className="text-base-content/60">
              Run not found. It may have been deleted.
            </p>
            {onNavigate && (
              <div className="mt-2">
                <button
                  className="btn btn-outline btn-sm"
                  onClick={() => onNavigate("test-runs")}
                >
                  Back to test runs
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-full space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="flex items-center gap-3">
          <div className="hazard-stripes h-6 w-10 shrink-0" aria-hidden />
          <div>
            <h1 className="text-3xl font-semibold">Test run</h1>
            <p className="text-sm italic text-base-content/50">
              A single test session's data and notes.
            </p>
          </div>
          <div className={`badge ${statusStyles[run.status]}`}>
            {run.status}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {safeHref(run.telemetryUrl) && (
            <a
              className="btn btn-outline btn-sm"
              href={safeHref(run.telemetryUrl)}
              target="_blank"
              rel="noreferrer"
            >
              Open telemetry
            </a>
          )}
          <button
            className="btn btn-primary btn-sm"
            onClick={() => setEditing(true)}
          >
            Manage run
          </button>
        </div>
      </div>

      {/* Overview card */}
      <div className="card bg-base-100 border border-base-300 rounded-box">
        <div className="card-body">
          <div className="flex items-center gap-2 mb-2">
            <span className="eyebrow">Run summary</span>
            <span className="font-mono text-xs text-base-content/40">
              #{run.id}
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="stat bg-base-200/40 border border-base-300 rounded-box p-4">
              <div className="stat-title">When</div>
              <div className="stat-value text-lg">
                {formatDate(run.date) || "—"}
              </div>
              <div className="stat-desc">
                {run.time ? run.time : "No time set"}
              </div>
            </div>
            <div className="stat bg-base-200/40 border border-base-300 rounded-box p-4">
              <div className="stat-title">Track</div>
              <div className="stat-value text-lg">{run.track || "—"}</div>
            </div>
            <div className="stat bg-base-200/40 border border-base-300 rounded-box p-4">
              <div className="stat-title">Config</div>
              <div className="stat-value text-lg">{run.config}</div>
            </div>
            <div className="stat bg-base-200/40 border border-base-300 rounded-box p-4">
              <div className="stat-title">Driver</div>
              <div className="stat-value text-lg">{run.driver || "—"}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Details */}
      <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
        <div className="card bg-base-100 border border-base-300 rounded-box">
          <div className="card-body">
            <h2 className="card-title text-lg">Details</h2>
            <div className="mt-3 space-y-3">
              <div className="flex items-center justify-between rounded-box bg-base-200/50 px-3 py-2 text-sm">
                <span className="text-base-content/60">Commit</span>
                <span className="font-mono">{run.commit || "—"}</span>
              </div>
              <div className="flex items-center justify-between rounded-box bg-base-200/50 px-3 py-2 text-sm">
                <span className="text-base-content/60">Distance</span>
                <span className="font-mono">
                  {run.distance > 0 ? `${run.distance} km` : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-box bg-base-200/50 px-3 py-2 text-sm">
                <span className="text-base-content/60">Best lap</span>
                <span className="font-mono">{run.lapTime || "—"}</span>
              </div>
              <div className="flex items-center justify-between rounded-box bg-base-200/50 px-3 py-2 text-sm">
                <span className="text-base-content/60">Created by</span>
                <span className="font-mono">{run.createdBy || "—"}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="card bg-base-100 border border-base-300 rounded-box">
          <div className="card-body">
            <h2 className="card-title text-lg">Telemetry</h2>
            {safeHref(run.telemetryUrl) ? (
              <div className="mt-3 rounded-box bg-base-200/50 p-3">
                <a
                  href={safeHref(run.telemetryUrl)}
                  target="_blank"
                  rel="noreferrer"
                  className="break-all text-sm text-info link link-hover"
                >
                  {run.telemetryUrl}
                </a>
              </div>
            ) : (
              <p className="mt-3 text-sm text-base-content/60">
                No telemetry link attached.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Notes */}
      <div className="card bg-base-100 border border-base-300 rounded-box">
        <div className="card-body">
          <h2 className="card-title text-lg">Notes</h2>
          <p className="mt-2 text-sm text-base-content/80 whitespace-pre-wrap">
            {run.notes || "No notes."}
          </p>
        </div>
      </div>

      {editing && (
        <TestRunFormModal
          run={run}
          onClose={() => setEditing(false)}
          onSaved={reload}
        />
      )}
    </div>
  );
}
