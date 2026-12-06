import { useEffect, useMemo, useRef, useState } from "react";
import { getParts, type Part } from "../../lib/parts";
import { getSystemStatuses, type SystemStatus } from "../../lib/systemStatus";
import { getScratchpad, saveScratchpad } from "../../lib/scratchpad";
import {
  canWriteSystem,
  DEPARTMENT_TO_PAGE,
  isAdmin,
  canManageTasksOnPage,
} from "../../lib/auth";
import { useAuth } from "../../lib/authContext";
import SystemCompletionCard from "../../components/SystemCompletionCard";
import SystemListManager from "../../components/SystemListManager";
import TasksCard from "../../components/TasksCard";
import { CommentCell } from "../../components/CommentCell";
import { getSystems, type SystemDefinition } from "../../lib/systems";
import { SortableTh } from "../../components/SortableTh";
import { useSort } from "../../lib/useSort";

type DepartmentPageProps = {
  title: string;
  subtitle: string;
  stats: Array<{ label: string; value: string }>;
  highlights: string[];
  /** Route key used to scope this department's scratchpad, e.g. 'deps-dynamics'. */
  pageKey: string;
  /** System codes this department owns; renders the completion report widget when set. */
  systemCodes?: string[];
  /** Navigate helper, used to open a task's detail page. */
  onNavigate?: (page: string) => void;
};

export default function DepartmentPage({
  title,
  subtitle,
  stats,
  highlights,
  pageKey,
  systemCodes,
  onNavigate,
}: DepartmentPageProps) {
  const auth = useAuth();
  const myDepartment =
    auth.state === "authorized" ? auth.profile.department : null;
  // Can edit this department's systems if the signed-in user belongs to this
  // department's page (or is Software, which writes everything).
  const canEditSystems =
    myDepartment !== null &&
    systemCodes != null &&
    systemCodes.length > 0 &&
    (DEPARTMENT_TO_PAGE[myDepartment] === pageKey ||
      systemCodes.every((code) => canWriteSystem(myDepartment, code)));
  // A user manages tasks on this page if it's their own department, or they
  // have admin access (Software, Team Leader, Technical Directors).
  const canManageTasks =
    myDepartment !== null && canManageTasksOnPage(myDepartment, pageKey);
  // Technical Directors and up manage the systems list on any department
  // page (role gate, matching the rules' isAdminDept — not page ownership).
  const canManageSystems = myDepartment !== null && isAdmin(myDepartment);
  const username = auth.state === "authorized" ? auth.profile.username : "";
  const [scratchpad, setScratchpad] = useState("");
  const [scratchpadLoaded, setScratchpadLoaded] = useState(false);
  const [scratchpadState, setScratchpadState] = useState<
    "idle" | "waiting" | "saved"
  >("idle");
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const SAVE_DELAY_MS = 1200;
  const [parts, setParts] = useState<Part[]>([]);
  const [statuses, setStatuses] = useState<Map<string, SystemStatus>>(
    new Map(),
  );
  const [systemDefs, setSystemDefs] = useState<SystemDefinition[]>([]);
  const [loading, setLoading] = useState(Boolean(systemCodes?.length));
  const [error, setError] = useState<string | null>(null);

  // Load this department's scratchpad once.
  useEffect(() => {
    let cancelled = false;
    getScratchpad(pageKey)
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
  }, [pageKey]);

  // Debounce: only save once the user has stopped typing for SAVE_DELAY_MS.
  // Every keystroke resets the timer, so saving never interrupts active writing.
  function handleScratchpadChange(value: string) {
    setScratchpad(value);
    if (!scratchpadLoaded) return;
    setScratchpadState("waiting");
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      try {
        await saveScratchpad(pageKey, value);
        setScratchpadState("saved");
      } catch {
        setScratchpadState("idle");
      }
    }, SAVE_DELAY_MS);
  }

  useEffect(() => {
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!systemCodes || systemCodes.length === 0) return;
    let cancelled = false;
    Promise.all([getParts(), getSystemStatuses(), getSystems(pageKey)])
      .then(([partDocs, statusMap, defs]) => {
        if (cancelled) return;
        setParts(partDocs);
        setStatuses(statusMap);
        setSystemDefs(defs);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : String(err));
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [systemCodes, pageKey]);

  // The systems list for this department (maintained in-app by Technical
  // Directors and up). Planned dates travel with each system so the
  // reporter cannot drift them.
  const systems = useMemo(
    () =>
      systemDefs.map((def) => ({
        code: def.code,
        label: def.label,
        plannedStart: def.startDate,
        plannedEnd: def.endDate,
      })),
    [systemDefs],
  );

  async function reloadSystems() {
    try {
      setSystemDefs(await getSystems(pageKey));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  // Department-scoped live data (when the dept owns systems).
  const hasOwnedSystems = Boolean(systemCodes && systemCodes.length > 0);
  const deptParts = useMemo(
    () =>
      hasOwnedSystems
        ? parts.filter(
            (p) =>
              p.status === "Active" && systemCodes!.includes(p.system_code),
          )
        : [],
    [parts, systemCodes, hasOwnedSystems],
  );
  const deptStats = useMemo(() => {
    if (!hasOwnedSystems) return null;
    const units = deptParts.reduce((acc, p) => acc + p.qty_per_car, 0);
    const cost = deptParts.reduce((acc, p) => acc + p.cost_eur_total, 0);
    const made = deptParts.filter((p) => p.makebuy === "m").length;
    const costed = deptParts.filter((p) => p.cost_eur > 0).length;
    const costedPct =
      deptParts.length === 0
        ? 0
        : Math.round((costed / deptParts.length) * 100);
    return {
      parts: deptParts.length,
      units,
      cost,
      made,
      buy: deptParts.length - made,
      costedPct,
    };
  }, [deptParts, hasOwnedSystems]);

  const completionAvg = useMemo(() => {
    if (!hasOwnedSystems) return null;
    const reported = systems.filter((s) => statuses.has(s.code));
    if (reported.length === 0) return null;
    const avg =
      reported.reduce((acc, s) => acc + statuses.get(s.code)!.completion, 0) /
      reported.length;
    return Math.round(avg);
  }, [systems, statuses, hasOwnedSystems]);

  const deptCostDrivers = useMemo(() => {
    if (!hasOwnedSystems) return [];
    return deptParts
      .map((p) => ({ part: p, total: p.qty_per_car * p.cost_eur }))
      .filter((e) => e.total > 0)
      .sort((a, b) => b.total - a.total)
      .slice(0, 3);
  }, [deptParts, hasOwnedSystems]);

  const reportedCount = systems.filter((s) => statuses.has(s.code)).length;

  const {
    sorted: sortedDeptParts,
    sortKey: deptPartsSortKey,
    sortDir: deptPartsSortDir,
    toggleSort: toggleDeptPartsSort,
  } = useSort<Part>(deptParts, (part, key) => part[key as keyof Part]);

  return (
    <div className="max-w-full space-y-6">
      {/* Compact header: title + subtitle on one line */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h1 className="text-3xl font-semibold">{title}</h1>
        <div className="badge badge-outline badge-info">Department</div>
        <span className="text-sm italic text-base-content/50">{subtitle}</span>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        {/* Main column: stats + completion + parts */}
        <div className="space-y-6 min-w-0">
          {/* Overview stats (completion folded in) */}
          <div className="card bg-base-100 border border-base-300 rounded-box">
            <div className="card-body">
              <div className="flex items-center gap-2 mb-2">
                <span className="eyebrow">Overview</span>
                <div className="badge badge-success badge-outline badge-sm">
                  Live
                </div>
              </div>

              <div className="stats shadow">
                {deptStats && !loading ? (
                  <>
                    <div className="stat">
                      <div className="stat-title">Parts</div>
                      <div className="stat-value">{deptStats.parts}</div>
                      <div className="stat-desc">Active BOM lines</div>
                    </div>
                    <div className="stat">
                      <div className="stat-title">Est. cost</div>
                      <div className="stat-value">
                        €{deptStats.cost.toFixed(0)}
                      </div>
                      <div className="stat-desc">BOM total</div>
                    </div>
                    <div className="stat">
                      <div className="stat-title">Make / Buy</div>
                      <div className="stat-value">
                        {deptStats.made} / {deptStats.buy}
                      </div>
                      <div className="stat-desc">In-house vs purchased</div>
                    </div>
                    <div className="stat">
                      <div className="stat-title">Costed</div>
                      <div className="stat-value">{deptStats.costedPct}%</div>
                      <div className="stat-desc">Lines priced</div>
                    </div>
                    {completionAvg != null && (
                      <div className="stat">
                        <div className="stat-title">Completion</div>
                        <div className="stat-value text-primary">
                          {completionAvg}%
                        </div>
                        <div className="stat-desc">
                          {reportedCount} systems reported
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  stats.map((stat) => (
                    <div key={stat.label} className="stat">
                      <div className="stat-title">{stat.label}</div>
                      <div className="stat-value">{stat.value}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {systemCodes && systemCodes.length > 0 && (
            <>
              {error && (
                <div className="alert alert-error">
                  <span>Failed to load systems: {error}</span>
                </div>
              )}
              {loading ? (
                <div className="card bg-base-100 border border-base-300 rounded-box">
                  <div className="card-body">
                    <span className="loading loading-spinner loading-md" />
                    <p className="text-sm text-base-content/70">
                      Loading your systems…
                    </p>
                  </div>
                </div>
              ) : !error ? (
                <>
                  {canManageSystems && (
                    <SystemListManager
                      department={pageKey}
                      systems={systemDefs}
                      onChanged={() => void reloadSystems()}
                    />
                  )}
                  <SystemCompletionCard
                    systems={systems}
                    statuses={statuses}
                    readOnly={!canEditSystems}
                    onSaved={(code, next) =>
                      setStatuses((prev) => new Map(prev).set(code, next))
                    }
                  />

                  {/* Parts in scope */}
                  <div className="card bg-base-100 border border-base-300 rounded-box overflow-hidden">
                    <div className="card-body">
                      <h2 className="card-title text-lg">Parts in scope</h2>
                      {deptParts.length === 0 ? (
                        <p className="mt-3 text-sm text-base-content/60">
                          No parts assigned to this department's systems.
                        </p>
                      ) : (
                        <div className="mt-3 overflow-x-auto">
                          <table className="table table-zebra table-sm">
                            <thead>
                              <tr>
                                <SortableTh
                                  label="ID"
                                  sortKey="id"
                                  activeKey={deptPartsSortKey}
                                  direction={deptPartsSortDir}
                                  onSort={toggleDeptPartsSort}
                                />
                                <SortableTh
                                  label="Name"
                                  sortKey="displayName"
                                  activeKey={deptPartsSortKey}
                                  direction={deptPartsSortDir}
                                  onSort={toggleDeptPartsSort}
                                />
                                <th>Comments</th>
                                <SortableTh
                                  label="System"
                                  sortKey="system"
                                  activeKey={deptPartsSortKey}
                                  direction={deptPartsSortDir}
                                  onSort={toggleDeptPartsSort}
                                />
                                <SortableTh
                                  label="Qty"
                                  sortKey="qty_per_car"
                                  activeKey={deptPartsSortKey}
                                  direction={deptPartsSortDir}
                                  onSort={toggleDeptPartsSort}
                                  className="text-right"
                                />
                                <SortableTh
                                  label="Unit cost"
                                  sortKey="cost_eur"
                                  activeKey={deptPartsSortKey}
                                  direction={deptPartsSortDir}
                                  onSort={toggleDeptPartsSort}
                                  className="text-right"
                                />
                                <SortableTh
                                  label="Make / Buy"
                                  sortKey="makebuy"
                                  activeKey={deptPartsSortKey}
                                  direction={deptPartsSortDir}
                                  onSort={toggleDeptPartsSort}
                                />
                              </tr>
                            </thead>
                            <tbody>
                              {sortedDeptParts.map((p) => (
                                <tr key={p.id}>
                                  <td className="font-mono text-xs text-base-content/60">
                                    {p.id}
                                  </td>
                                  <td className="font-medium">
                                    {p.displayName}
                                  </td>
                                  <td className="max-w-[220px] text-sm text-base-content/60">
                                    <CommentCell text={p.comments} />
                                  </td>
                                  <td>{p.system}</td>
                                  <td className="text-right font-mono">
                                    {p.qty_per_car}
                                  </td>
                                  <td className="text-right font-mono">
                                    €{p.cost_eur.toFixed(2)}
                                  </td>
                                  <td>
                                    <span
                                      className={
                                        "badge badge-sm " +
                                        (p.makebuy === "m"
                                          ? "badge-primary"
                                          : "badge-outline")
                                      }
                                    >
                                      {p.makebuy === "m" ? "Make" : "Buy"}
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
                </>
              ) : null}
            </>
          )}
        </div>

        {/* Side column: scratchpad + cost drivers + focus */}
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
                onChange={(event) => handleScratchpadChange(event.target.value)}
              />
              <div className="label">Shared with the team</div>
            </div>
          </div>

          <TasksCard
            department={pageKey}
            canManage={canManageTasks}
            username={username}
            onOpenTask={
              onNavigate ? (id) => onNavigate(`task/${id}`) : undefined
            }
          />

          <div className="card bg-base-100 border border-base-300 rounded-box">
            <div className="card-body">
              <h2 className="card-title text-lg">Cost drivers</h2>
              {deptCostDrivers.length === 0 ? (
                <p className="mt-2 text-sm text-base-content/60">
                  No costed parts yet.
                </p>
              ) : (
                <ul className="mt-3 space-y-3">
                  {deptCostDrivers.map(({ part, total }) => (
                    <li
                      key={part.id}
                      className="flex items-center justify-between gap-3 text-sm"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-medium">
                          {part.displayName}
                        </div>
                        <div className="font-mono text-[11px] text-base-content/50">
                          {part.id} · {part.qty_per_car} × €
                          {part.cost_eur.toFixed(2)}
                        </div>
                      </div>
                      <div className="font-mono whitespace-nowrap">
                        €{total.toFixed(2)}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="card bg-base-100 border border-base-300 rounded-box">
            <div className="card-body">
              <h2 className="card-title text-lg">Current focus</h2>
              <ul className="mt-2 list-disc pl-5 text-sm text-base-content/70 space-y-1.5">
                {highlights.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
