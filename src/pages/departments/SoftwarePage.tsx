import { useEffect, useMemo, useRef, useState } from "react";
import { getScratchpad, saveScratchpad } from "../../lib/scratchpad";
import { canWriteSoftware, isAdmin } from "../../lib/auth";
import { useAuth } from "../../lib/authContext";
import { getSystems, type SystemDefinition } from "../../lib/systems";
import { getSystemStatuses, type SystemStatus } from "../../lib/systemStatus";
import SystemCompletionCard from "../../components/SystemCompletionCard";
import SystemListManager from "../../components/SystemListManager";
import TasksCard from "../../components/TasksCard";
import RepoFormModal from "../../components/RepoFormModal";
import { getTestRuns, type TestRun } from "../../lib/testRuns";
import { deleteRepo, getRepos, type Repo } from "../../lib/repos";
import { getParts, type Part } from "../../lib/parts";
import { safeHref } from "../../lib/url";

const PAGE_KEY = "deps-software";

const runStatusStyles: Record<string, string> = {
  Completed: "badge-success",
  "In Progress": "badge-info",
  Failed: "badge-error",
  Planned: "badge-ghost",
};

const repoStatusStyles: Record<string, string> = {
  active: "badge-success",
  maintained: "badge-info",
  archived: "badge-ghost",
};

export default function SoftwarePage({
  onNavigate,
}: {
  onNavigate: (page: string) => void;
}) {
  const auth = useAuth();
  const canEdit =
    auth.state === "authorized" && canWriteSoftware(auth.profile.department);
  // Technical Directors and up manage the systems list on this page (role
  // gate, matching the rules' isAdminDept — not page ownership).
  const canManageSystems =
    auth.state === "authorized" && isAdmin(auth.profile.department);
  const username = auth.state === "authorized" ? auth.profile.username : "";
  const [scratchpad, setScratchpad] = useState("");
  const [scratchpadLoaded, setScratchpadLoaded] = useState(false);
  const [scratchpadState, setScratchpadState] = useState<
    "idle" | "waiting" | "saved"
  >("idle");
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [systems, setSystems] = useState<SystemDefinition[]>([]);
  const [statuses, setStatuses] = useState<Map<string, SystemStatus>>(
    new Map(),
  );
  const [loadingReports, setLoadingReports] = useState(true);
  const [reportError, setReportError] = useState<string | null>(null);
  const [recentRuns, setRecentRuns] = useState<TestRun[]>([]);
  const [loadingRuns, setLoadingRuns] = useState(true);
  const [repos, setRepos] = useState<Repo[]>([]);
  const [loadingRepos, setLoadingRepos] = useState(true);
  const [repoError, setRepoError] = useState<string | null>(null);
  const [editingRepo, setEditingRepo] = useState<Repo | null>(null);
  const [addingRepo, setAddingRepo] = useState(false);
  const [parts, setParts] = useState<Part[]>([]);
  const [loadingParts, setLoadingParts] = useState(true);

  useEffect(() => {
    let cancelled = false;
    getScratchpad(PAGE_KEY)
      .then((text) => {
        if (cancelled) return;
        setScratchpad(text);
        setScratchpadLoaded(true);
      })
      .catch(() => {
        if (cancelled) return;
        setScratchpadLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    getParts()
      .then((list) => {
        if (!cancelled) setParts(list);
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setLoadingParts(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    getTestRuns()
      .then((runs) => {
        if (!cancelled) setRecentRuns(runs.slice(0, 4));
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setLoadingRuns(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    getRepos()
      .then((list) => {
        if (!cancelled) setRepos(list);
      })
      .catch((err) => {
        if (!cancelled)
          setRepoError(err instanceof Error ? err.message : String(err));
      })
      .finally(() => {
        if (!cancelled) setLoadingRepos(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function handleScratchpadChange(value: string) {
    setScratchpad(value);
    if (!scratchpadLoaded) return;
    setScratchpadState("waiting");
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      try {
        await saveScratchpad(PAGE_KEY, value);
        setScratchpadState("saved");
      } catch {
        setScratchpadState("idle");
      }
    }, 1200);
  }

  useEffect(() => {
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getSystems(PAGE_KEY), getSystemStatuses()])
      .then(([systemList, statusMap]) => {
        if (cancelled) return;
        setSystems(systemList);
        setStatuses(statusMap);
        setReportError(null);
        setLoadingReports(false);
      })
      .catch((error) => {
        if (cancelled) return;
        setReportError(error instanceof Error ? error.message : String(error));
        setLoadingReports(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const avgCompletion = useMemo(() => {
    const vals = systems
      .map((system) => statuses.get(system.code))
      .filter(Boolean) as SystemStatus[];
    if (vals.length === 0) return null;
    return Math.round(
      vals.reduce((acc, status) => acc + status.completion, 0) / vals.length,
    );
  }, [systems, statuses]);

  const reportedCount = systems.filter((system) =>
    statuses.has(system.code),
  ).length;

  const electronicsParts = useMemo(
    () =>
      parts.filter(
        (part) =>
          part.status === "Active" &&
          ["ET", "LV", "DT"].includes(part.system_code),
      ),
    [parts],
  );
  const electronicsSummary = useMemo(() => {
    const costed = electronicsParts.filter((part) => part.cost_eur > 0).length;
    const made = electronicsParts.filter((part) => part.makebuy === "m").length;
    return {
      totalCost: electronicsParts.reduce(
        (total, part) => total + (part.cost_eur_total || 0),
        0,
      ),
      costedPercent:
        electronicsParts.length === 0
          ? 0
          : Math.round((costed / electronicsParts.length) * 100),
      made,
      buy: electronicsParts.length - made,
      keyParts: [...electronicsParts]
        .sort((a, b) => (b.cost_eur_total || 0) - (a.cost_eur_total || 0))
        .slice(0, 5),
    };
  }, [electronicsParts]);

  async function reloadRepos() {
    try {
      setRepos(await getRepos());
      setEditingRepo(null);
      setAddingRepo(false);
      setRepoError(null);
    } catch (err) {
      setRepoError(err instanceof Error ? err.message : String(err));
    }
  }

  async function reloadSystems() {
    try {
      setSystems(await getSystems(PAGE_KEY));
      setReportError(null);
    } catch (err) {
      setReportError(err instanceof Error ? err.message : String(err));
    }
  }

  async function removeRepo(repo: Repo) {
    if (!window.confirm(`Delete ${repo.name}?`)) return;
    try {
      await deleteRepo(repo.id);
      await reloadRepos();
    } catch (err) {
      setRepoError(err instanceof Error ? err.message : String(err));
    }
  }

  return (
    <div className="max-w-full space-y-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h1 className="text-3xl font-semibold">Software & IT</h1>
        <div className="badge badge-outline badge-info">Department</div>
        <span className="text-sm italic text-base-content/50">
          Simulation, onboard telemetry, dashboards, and automation work sit in
          this lane.
        </span>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        {/* Main column */}
        <div className="space-y-6 min-w-0">
          <div className="card bg-base-100 border border-base-300 rounded-box">
            <div className="card-body">
              <div className="flex items-center gap-2">
                <span className="eyebrow">Overview</span>
                <div className="badge badge-success badge-outline badge-sm">
                  Live
                </div>
              </div>
              <div className="mt-3 stats shadow">
                <div className="stat">
                  <div className="stat-title">Tracks</div>
                  <div className="stat-value">
                    {loadingReports ? "—" : systems.length}
                  </div>
                  <div className="stat-desc">
                    Electronics / Telemetry / Software
                  </div>
                </div>
                <div className="stat">
                  <div className="stat-title">Reported</div>
                  <div className="stat-value">
                    {loadingReports ? "—" : reportedCount}
                  </div>
                  <div className="stat-desc">
                    of {systems.length} tracks
                  </div>
                </div>
                <div className="stat">
                  <div className="stat-title">Avg completion</div>
                  <div className="stat-value text-primary">
                    {loadingReports
                      ? "—"
                      : avgCompletion != null
                        ? `${avgCompletion}%`
                        : "—"}
                  </div>
                  <div className="stat-desc">Across reported tracks</div>
                </div>
              </div>
            </div>
          </div>

          {reportError && (
            <div className="alert alert-error py-2 text-sm">
              <span>Failed to load reports: {reportError}</span>
            </div>
          )}

          {loadingReports ? (
            <div className="card bg-base-100 border border-base-300 rounded-box">
              <div className="card-body">
                <span className="loading loading-spinner loading-md" />
                <p className="text-sm text-base-content/70">Loading reports…</p>
              </div>
            </div>
          ) : (
            <>
              {canManageSystems && (
                <SystemListManager
                  department={PAGE_KEY}
                  systems={systems}
                  onChanged={() => void reloadSystems()}
                />
              )}
              <SystemCompletionCard
                systems={systems.map((system) => ({
                  code: system.code,
                  label: system.label,
                  plannedStart: system.startDate || undefined,
                  plannedEnd: system.endDate || undefined,
                }))}
                statuses={statuses}
                readOnly={!canEdit}
                onSaved={(code, next) =>
                  setStatuses((prev) => new Map(prev).set(code, next))
                }
              />
            </>
          )}

          <div className="card rounded-box border border-base-300 bg-base-100">
            <div className="card-body">
              <div className="flex items-center justify-between gap-3">
                <h2 className="card-title text-lg">Recent test runs</h2>
                <button
                  className="btn btn-ghost btn-xs"
                  onClick={() => onNavigate("test-runs")}
                >
                  View all
                </button>
              </div>
              {loadingRuns ? (
                <p className="mt-3 text-sm text-base-content/60">
                  Loading test runs…
                </p>
              ) : recentRuns.length === 0 ? (
                <p className="mt-3 text-sm text-base-content/60">
                  No test runs yet.
                </p>
              ) : (
                <div className="mt-3 overflow-x-auto">
                  <table className="table table-zebra table-sm">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Track</th>
                        <th>Driver</th>
                        <th>Config</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentRuns.map((run) => (
                        <tr
                          key={run.id}
                          className="cursor-pointer"
                          onClick={() => onNavigate(`run/${run.id}`)}
                        >
                          <td className="whitespace-nowrap">
                            {run.date || "—"}
                            {run.time && (
                              <span className="ml-1 text-xs text-base-content/50">
                                {run.time}
                              </span>
                            )}
                          </td>
                          <td className="font-medium">{run.track || "—"}</td>
                          <td>{run.driver || "—"}</td>
                          <td>{run.config || "—"}</td>
                          <td>
                            <span
                              className={
                                "badge badge-sm " +
                                (runStatusStyles[run.status] ?? "badge-ghost")
                              }
                            >
                              {run.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          <div className="card rounded-box border border-base-300 bg-base-100">
            <div className="card-body">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="card-title text-lg">Repositories</h2>
                {canEdit && (
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => setAddingRepo(true)}
                  >
                    Add repository
                  </button>
                )}
              </div>
              {repoError && (
                <div className="alert alert-error mt-3 py-2 text-sm">
                  <span>{repoError}</span>
                </div>
              )}
              {loadingRepos ? (
                <p className="mt-3 text-sm text-base-content/60">
                  Loading repositories…
                </p>
              ) : repos.length === 0 ? (
                <p className="mt-3 text-sm text-base-content/60">
                  No repositories tracked yet.
                </p>
              ) : (
                <div className="mt-3 space-y-2">
                  {repos.map((repo) => (
                    <div
                      className="flex flex-wrap items-center justify-between gap-3 rounded-box border border-base-300 bg-base-200/40 p-3"
                      key={repo.id}
                    >
                      <div className="min-w-0">
                        <a
                          className="link link-primary font-medium"
                          href={safeHref(repo.url)}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {repo.name}
                        </a>
                        <p className="text-sm text-base-content/60">
                          {repo.description || "No description"}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={
                            "badge badge-sm " +
                            (repoStatusStyles[repo.status] ?? "badge-ghost")
                          }
                        >
                          {repo.status}
                        </span>
                        {canEdit && (
                          <>
                            <button
                              className="btn btn-ghost btn-xs"
                              onClick={() => setEditingRepo(repo)}
                            >
                              Edit
                            </button>
                            <button
                              className="btn btn-ghost btn-xs text-error"
                              onClick={() => void removeRepo(repo)}
                            >
                              Delete
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="card rounded-box border border-base-300 bg-base-100">
            <div className="card-body">
              <div className="flex items-center justify-between gap-3">
                <h2 className="card-title text-lg">
                  Electronics &amp; hardware
                </h2>
                <span className="badge badge-ghost">ET · LV · DT</span>
              </div>
              {loadingParts ? (
                <p className="mt-3 text-sm text-base-content/60">
                  Loading electronics parts…
                </p>
              ) : electronicsParts.length === 0 ? (
                <p className="mt-3 text-sm text-base-content/60">
                  No electronics parts found.
                </p>
              ) : (
                <>
                  <div className="mt-3 stats stats-vertical shadow sm:stats-horizontal">
                    <div className="stat">
                      <div className="stat-title">Parts</div>
                      <div className="stat-value">
                        {electronicsParts.length}
                      </div>
                      <div className="stat-desc">Active hardware lines</div>
                    </div>
                    <div className="stat">
                      <div className="stat-title">Est. cost</div>
                      <div className="stat-value">
                        €{electronicsSummary.totalCost.toFixed(0)}
                      </div>
                      <div className="stat-desc">Per-car total</div>
                    </div>
                    <div className="stat">
                      <div className="stat-title">Costed</div>
                      <div className="stat-value">
                        {electronicsSummary.costedPercent}%
                      </div>
                      <div className="stat-desc">Lines with unit cost</div>
                    </div>
                    <div className="stat">
                      <div className="stat-title">Make / Buy</div>
                      <div className="stat-value">
                        {electronicsSummary.made} / {electronicsSummary.buy}
                      </div>
                      <div className="stat-desc">In-house vs purchased</div>
                    </div>
                  </div>
                  <div className="mt-4 overflow-x-auto">
                    <table className="table table-zebra table-sm">
                      <thead>
                        <tr>
                          <th>Key component</th>
                          <th>System</th>
                          <th className="text-right">Qty</th>
                          <th className="text-right">Unit cost</th>
                        </tr>
                      </thead>
                      <tbody>
                        {electronicsSummary.keyParts.map((part) => (
                          <tr key={part.id}>
                            <td className="font-medium">{part.displayName}</td>
                            <td>{part.system || part.system_code}</td>
                            <td className="text-right font-mono">
                              {part.qty_per_car}
                            </td>
                            <td className="text-right font-mono">
                              €{part.cost_eur.toFixed(2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Side column */}
        <div className="space-y-6">
          <div className="card bg-base-100 border border-base-300 rounded-box">
            <div className="card-body p-4">
              <div className="flex items-center justify-between gap-3 mb-2">
                <span className="eyebrow">Scratchpad</span>
                <span className="text-[11px] font-mono text-base-content/40">
                  {scratchpadState === "waiting"
                    ? "Waiting…"
                    : scratchpadState === "saved"
                      ? "Saved"
                      : "Auto-saves"}
                </span>
              </div>
              <textarea
                className="textarea h-28 w-full resize-none"
                placeholder="Capture notes, decisions, and follow-ups..."
                value={scratchpad}
                onChange={(e) => handleScratchpadChange(e.target.value)}
              />
              <div className="label">Shared with the team</div>
            </div>
          </div>

          <TasksCard
            department={PAGE_KEY}
            canManage={canEdit}
            username={username}
            onOpenTask={(id) => onNavigate(`task/${id}`)}
          />

          <div className="card bg-base-100 border border-base-300 rounded-box">
            <div className="card-body">
              <h2 className="card-title text-lg">Current focus</h2>
              <ul className="mt-2 list-disc pl-5 text-sm text-base-content/70 space-y-1.5">
                <li>BeamNG car &amp; scenes</li>
                <li>Onboard telemetry package</li>
                <li>Sensor &amp; system integration</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
      {(addingRepo || editingRepo) && (
        <RepoFormModal
          repo={editingRepo}
          onClose={() => {
            setAddingRepo(false);
            setEditingRepo(null);
          }}
          onSaved={() => void reloadRepos()}
        />
      )}
    </div>
  );
}
