import { useEffect, useMemo, useState } from "react";
import { getTestRuns, type TestRun } from "../../lib/testRuns";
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

function TestRunsPage({ onNavigate }: { onNavigate: (page: string) => void }) {
  const [runs, setRuns] = useState<TestRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [config, setConfig] = useState("");
  const [status, setStatus] = useState("");
  const [editing, setEditing] = useState<TestRun | null>(null);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getTestRuns()
      .then((list) => {
        if (cancelled) return;
        setRuns(list);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return runs.filter(
      (r) =>
        (!q ||
          r.track.toLowerCase().includes(q) ||
          r.driver.toLowerCase().includes(q) ||
          r.notes.toLowerCase().includes(q) ||
          r.commit.toLowerCase().includes(q)) &&
        (!config || r.config === config) &&
        (!status || r.status === status),
    );
  }, [runs, query, config, status]);

  async function reload() {
    setRuns(await getTestRuns());
    setEditing(null);
    setAdding(false);
  }

  return (
    <div className="max-w-full space-y-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="flex items-center gap-3">
          <div className="hazard-stripes h-6 w-10 shrink-0" aria-hidden />
          <div>
            <h1 className="text-3xl font-semibold">Test Runs</h1>
            <p className="text-sm italic text-base-content/50">
              Car test sessions and telemetry.
            </p>
          </div>
          <div className="badge badge-outline badge-info">
            {loading ? "—" : runs.length} runs
          </div>
        </div>
        <button
          className="btn btn-primary btn-sm"
          onClick={() => setAdding(true)}
        >
          Add run
        </button>
      </div>

      {/* Filters */}
      <div className="card bg-base-100 border border-base-300 rounded-box">
        <div className="card-body">
          <div className="flex flex-wrap items-center gap-3">
            <label className="input input-bordered flex items-center gap-2 flex-1 min-w-[200px]">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                strokeLinejoin="round"
                strokeLinecap="round"
                strokeWidth="2"
                fill="none"
                stroke="currentColor"
                className="size-4 shrink-0 opacity-50"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.35-4.35" />
              </svg>
              <input
                type="text"
                className="grow"
                placeholder="Search track, driver, commit…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>

            <select
              className="select select-bordered w-36"
              value={config}
              onChange={(e) => setConfig(e.target.value)}
            >
              <option value="">All configs</option>
              <option>Theoretical</option>
              <option>Real</option>
            </select>

            <select
              className="select select-bordered w-36"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="">All status</option>
              <option>Completed</option>
              <option>In Progress</option>
              <option>Failed</option>
              <option>Planned</option>
            </select>
          </div>
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="card bg-base-100 border border-base-300 rounded-box">
          <div className="card-body">
            <span className="loading loading-spinner loading-md" />
            <p className="text-sm text-base-content/70">Loading test runs…</p>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card bg-base-100 border border-base-300 rounded-box">
          <div className="card-body">
            <p className="text-base-content/60">No test runs found.</p>
          </div>
        </div>
      ) : (
        <div className="grid gap-4">
          {filtered.map((run) => (
            <div
              key={run.id}
              className="card bg-base-100 border border-base-300 rounded-box cursor-pointer transition-colors hover:bg-base-200/40"
              onClick={() => onNavigate(`run/${run.id}`)}
            >
              <div className="card-body p-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <h3 className="card-title text-sm">{run.config}</h3>
                      <div
                        className={`badge badge-xs ${statusStyles[run.status]}`}
                      >
                        {run.status}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-base-content/60 font-mono">
                      <span>
                        {(formatDate(run.date) || run.date || "—") +
                          (run.time ? " · " + run.time : "")}
                      </span>
                      {run.commit && <span>#{run.commit}</span>}
                      {run.driver && <span>{run.driver}</span>}
                      {run.track && <span>{run.track}</span>}
                      {run.distance > 0 && <span>{run.distance} km</span>}
                      {run.lapTime && <span>{run.lapTime}</span>}
                    </div>

                    {run.notes && (
                      <p className="mt-1.5 text-sm text-base-content/70 line-clamp-2">
                        {run.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {safeHref(run.telemetryUrl) && (
                      <a
                        className="btn btn-outline btn-xs"
                        href={safeHref(run.telemetryUrl)}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                      >
                        Telemetry
                      </a>
                    )}
                    <button
                      className="btn btn-ghost btn-xs"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditing(run);
                      }}
                    >
                      Edit
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {(editing || adding) && (
        <TestRunFormModal
          run={editing}
          onClose={() => {
            setEditing(null);
            setAdding(false);
          }}
          onSaved={reload}
        />
      )}
    </div>
  );
}

export default TestRunsPage;
