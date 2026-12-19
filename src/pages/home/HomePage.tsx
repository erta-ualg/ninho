import { useEffect, useMemo, useState } from "react";
import { getParts, type Part } from "../../lib/parts";
import { getSystemStatuses, type SystemStatus } from "../../lib/systemStatus";
import { getSystems, type SystemDefinition } from "../../lib/systems";
import { getAllTasks, type DepartmentTask } from "../../lib/tasks";
import { getSponsors, type Sponsor } from "../../lib/sponsors";
import { getMilestones, type Milestone } from "../../lib/milestones";
import { getComplianceItems, type ComplianceItem } from "../../lib/compliance";
import { useAuth } from "../../lib/authContext";
import { DEPARTMENT_TO_PAGE, isAdmin } from "../../lib/auth";
import {
  DEPARTMENT_SYSTEM_CODES,
  departmentDisplay,
} from "../../lib/departments";
import {
  getEventsForViewer,
  type CalendarEvent,
} from "../../lib/calendarEvents";
import { buildHomeSummary, type HomeSummary } from "../../lib/homeSummary";
import SystemCompletionCard from "../../components/SystemCompletionCard";
import HomeOverview from "../../components/HomeOverview";

type HomePageProps = {
  onNavigate: (page: string) => void;
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export default function HomePage({ onNavigate }: HomePageProps) {
  const auth = useAuth();
  const [parts, setParts] = useState<Part[]>([]);
  const [statuses, setStatuses] = useState<Map<string, SystemStatus>>(
    new Map(),
  );
  const [softwareSystems, setSoftwareSystems] = useState<SystemDefinition[]>(
    [],
  );
  const [tasks, setTasks] = useState<DepartmentTask[]>([]);
  const [sponsors, setSponsors] = useState<Sponsor[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [complianceItems, setComplianceItems] = useState<ComplianceItem[]>([]);
  const [summary, setSummary] = useState<HomeSummary | null>(null);
  const [loading, setLoading] = useState(true);

  const me = auth.state === "authorized" ? auth.profile : null;

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      getParts(),
      getSystemStatuses(),
      getSystems("deps-software"),
      getAllTasks(),
      getSponsors(),
      getMilestones(),
      getComplianceItems(),
      me ? getEventsForViewer(me) : Promise.resolve<CalendarEvent[]>([]),
    ])
      .then(
        ([
          partDocs,
          statusMap,
          softwareSystemList,
          taskList,
          sponsorList,
          milestoneList,
          complianceList,
          eventList,
        ]) => {
          if (cancelled) return;
          setParts(partDocs);
          setStatuses(statusMap);
          setSoftwareSystems(softwareSystemList);
          setTasks(taskList);
          setSponsors(sponsorList);
          setMilestones(milestoneList);
          setComplianceItems(complianceList);
          setSummary(me ? buildHomeSummary(me, taskList, eventList) : null);
          setLoading(false);
        },
      )
      .catch(() => {
        if (cancelled) return;
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [me]);

  const myPage = me ? DEPARTMENT_TO_PAGE[me.department] : null;
  const myDeptLabel = me ? departmentDisplay(me.department) : "";

  const active = parts.filter((p) => p.status === "Active");
  const decommissioned = parts.length - active.length;
  const systems = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of active) {
      if (p.system_code && !map.has(p.system_code)) {
        map.set(p.system_code, p.system || p.system_code);
      }
    }
    return [...map.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([code, label]) => ({ code, label }));
  }, [active]);

  const madeCount = active.filter((p) => p.makebuy === "m").length;
  const buyCount = active.length - madeCount;
  const costed = active.filter((p) => p.cost_eur > 0).length;
  const costedPct =
    active.length === 0 ? 0 : Math.round((costed / active.length) * 100);
  const unPriced = active.filter((p) => p.cost_eur <= 0).length;
  const unreported = systems.filter((s) => !statuses.has(s.code)).length;
  const totalCost = active.reduce((acc, p) => acc + p.cost_eur_total, 0);

  const carCompletion = useMemo(() => {
    const reported = systems.filter((s) => statuses.has(s.code));
    if (reported.length === 0) return null;
    return Math.round(
      reported.reduce((acc, s) => acc + statuses.get(s.code)!.completion, 0) /
        reported.length,
    );
  }, [systems, statuses]);

  const confirmedIncome = sponsors
    .filter((s) => s.status === "active")
    .reduce((sum, s) => sum + s.committed, 0);
  const openTasksTotal = tasks.filter((t) => !t.completed).length;
  const overdueMilestones = milestones.filter(
    (m) => !m.completed && m.dueDate !== "" && m.dueDate < todayIso(),
  ).length;
  const overdueCompliance = complianceItems.filter(
    (c) => !c.completed && c.dueDate !== "" && c.dueDate < todayIso(),
  ).length;
  const overdueTotal = overdueMilestones + overdueCompliance;

  const lane = useMemo(() => {
    if (!me || !myPage) return null;
    const myOpenTasks = tasks.filter(
      (t) => t.department === myPage && !t.completed,
    ).length;
    if (
      me.department === "dynamics" ||
      me.department === "cha6aero" ||
      me.department === "powtelec"
    ) {
      const codes = DEPARTMENT_SYSTEM_CODES[myPage] ?? [];
      const reported = codes.filter((c) => statuses.has(c));
      const completion =
        reported.length === 0
          ? null
          : Math.round(
              reported.reduce(
                (acc, c) => acc + statuses.get(c)!.completion,
                0,
              ) / reported.length,
            );
      return {
        kind: "systems" as const,
        completion,
        reportedOf: `${reported.length}/${codes.length} systems reported`,
        openTasks: myOpenTasks,
      };
    }
    if (isAdmin(me.department)) {
      const reported = softwareSystems.filter((s) => statuses.has(s.code));
      const completion =
        reported.length === 0
          ? null
          : Math.round(
              reported.reduce(
                (acc, s) => acc + statuses.get(s.code)!.completion,
                0,
              ) / reported.length,
            );
      return {
        kind: "software" as const,
        completion,
        reportedOf: `${reported.length}/${softwareSystems.length} tracks reported`,
        openTasks: myOpenTasks,
      };
    }
    if (me.department === "marketing") {
      const pipeline = sponsors.filter(
        (s) => s.status === "active" || s.status === "pending",
      ).length;
      return {
        kind: "marketing" as const,
        pipeline,
        confirmedIncome,
        openTasks: myOpenTasks,
      };
    }
    return {
      kind: "management" as const,
      net: confirmedIncome - totalCost,
      overdueTotal,
      openTasks: myOpenTasks,
    };
  }, [
    me,
    myPage,
    tasks,
    statuses,
    softwareSystems,
    sponsors,
    confirmedIncome,
    totalCost,
    overdueTotal,
  ]);

  const actions = [
    {
      label: "Systems awaiting a completion report",
      detail:
        unreported > 0
          ? `${unreported} of ${systems.length} have no report yet`
          : "All systems reported",
      page: "car",
      state: unreported > 0 ? "warn" : "ok",
    },
    {
      label: "Parts without a unit cost",
      detail: `${unPriced} lines still need pricing`,
      page: "parts-active",
      state: unPriced > 0 ? "warn" : "ok",
    },
    {
      label: "Decommissioned parts",
      detail:
        decommissioned > 0
          ? `${decommissioned} no longer active`
          : "Nothing decommissioned",
      page: "parts-retired",
      state: decommissioned > 0 ? "warn" : "ok",
    },
    {
      label: "Milestones overdue",
      detail:
        overdueMilestones > 0
          ? `${overdueMilestones} past their due date`
          : "Nothing overdue",
      page: "deps-management",
      state: overdueMilestones > 0 ? "warn" : "ok",
    },
    {
      label: "Compliance items overdue",
      detail:
        overdueCompliance > 0
          ? `${overdueCompliance} past their due date`
          : "Nothing overdue",
      page: "deps-management",
      state: overdueCompliance > 0 ? "warn" : "ok",
    },
  ];

  const shortcuts = useMemo(() => {
    const list: { label: string; detail: string; page: string }[] = [];
    if (myPage) {
      list.push({
        label: `Your department — ${myDeptLabel}`,
        detail: "Tasks, scratchpad, reports",
        page: myPage,
      });
    }
    list.push(
      { label: "Car overview", detail: "Live build state", page: "car" },
      {
        label: "Parts BOM",
        detail: "Full bill of materials",
        page: "parts-active",
      },
      { label: "Test Runs", detail: "Session results", page: "test-runs" },
      { label: "Timeline", detail: "Project chronology", page: "timeline" },
      {
        label: "Sponsors",
        detail: "Active sponsors & outreach funnel",
        page: "sponsors-overview",
      },
      { label: "TVSD", detail: "Submission readiness", page: "tvsd" },
    );
    return list;
  }, [myPage, myDeptLabel]);

  return (
    <div className="max-w-full space-y-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <div className="hazard-stripes h-6 w-10 shrink-0" aria-hidden />
        <div>
          <h1 className="text-4xl font-semibold">ERTA Build Console</h1>
          <p className="text-sm italic text-base-content/50">
            Live build state — what's specified, reported, and still to do.
          </p>
        </div>
        {me && (
          <span className="ml-auto text-sm text-base-content/60">
            Welcome back, <span className="font-mono">{me.username}</span> ·{" "}
            {myDeptLabel}
          </span>
        )}
      </div>

      <HomeOverview
        summary={summary}
        loading={loading}
        onNavigate={onNavigate}
      />

      {/* Headline stats + contribution grid */}
      <div className="card bg-base-100 border border-base-300 rounded-box">
        <div className="card-body">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="flex-1 min-w-[280px]">
              <div className="flex items-center gap-2 mb-3">
                <span className="eyebrow">Build snapshot</span>
                <div className="badge badge-success badge-outline badge-sm">
                  Live
                </div>
              </div>
              <div className="stats shadow">
                <div className="stat">
                  <div className="stat-title">Parts</div>
                  <div className="stat-value">
                    {loading ? "—" : active.length}
                  </div>
                  <div className="stat-desc">Active BOM lines</div>
                </div>
                <div className="stat">
                  <div className="stat-title">Systems</div>
                  <div className="stat-value">
                    {loading ? "—" : systems.length}
                  </div>
                  <div className="stat-desc">Across the car</div>
                </div>
                <div className="stat">
                  <div className="stat-title">Est. cost</div>
                  <div className="stat-value">
                    {loading ? "—" : "€" + totalCost.toFixed(0)}
                  </div>
                  <div className="stat-desc">BOM total</div>
                </div>
                <div className="stat">
                  <div className="stat-title">Make / Buy</div>
                  <div className="stat-value">
                    {loading ? "—" : madeCount + " / " + buyCount}
                  </div>
                  <div className="stat-desc">In-house vs purchased</div>
                </div>
                <div className="stat">
                  <div className="stat-title">Costed</div>
                  <div className="stat-value">
                    {loading ? "—" : costedPct + "%"}
                  </div>
                  <div className="stat-desc">Lines with unit cost</div>
                </div>
              </div>
            </div>

            <div className="shrink-0">
              <div className="flex items-center justify-end gap-2 mb-3">
                <span className="eyebrow">Commit activity · 30 days</span>
              </div>
              <GitTree />
            </div>
          </div>
        </div>
      </div>

      {/* Your lane + Team pulse */}
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div className="card bg-base-100 border border-base-300 rounded-box">
          <div className="card-body">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="eyebrow">Your lane</span>
                {me && (
                  <div className="badge badge-outline badge-sm">
                    {myDeptLabel}
                  </div>
                )}
              </div>
              {myPage && (
                <button
                  className="btn btn-ghost btn-xs"
                  onClick={() => onNavigate(myPage)}
                >
                  Open →
                </button>
              )}
            </div>
            {!lane ? (
              <p className="mt-3 text-sm text-base-content/50">
                Sign in to see your department here.
              </p>
            ) : (
              <div className="stats stats-vertical shadow sm:stats-horizontal mt-1">
                {lane.kind === "systems" && (
                  <>
                    <div className="stat">
                      <div className="stat-title">Completion</div>
                      <div className="stat-value text-primary">
                        {loading
                          ? "—"
                          : lane.completion == null
                            ? "—"
                            : `${lane.completion}%`}
                      </div>
                      <div className="stat-desc">
                        {loading ? " " : lane.reportedOf}
                      </div>
                    </div>
                    <div className="stat">
                      <div className="stat-title">Open tasks</div>
                      <div className="stat-value">
                        {loading ? "—" : lane.openTasks}
                      </div>
                      <div className="stat-desc">In your department</div>
                    </div>
                  </>
                )}
                {lane.kind === "software" && (
                  <>
                    <div className="stat">
                      <div className="stat-title">Completion</div>
                      <div className="stat-value text-primary">
                        {loading
                          ? "—"
                          : lane.completion == null
                            ? "—"
                            : `${lane.completion}%`}
                      </div>
                      <div className="stat-desc">
                        {loading ? " " : lane.reportedOf}
                      </div>
                    </div>
                    <div className="stat">
                      <div className="stat-title">Open tasks</div>
                      <div className="stat-value">
                        {loading ? "—" : lane.openTasks}
                      </div>
                      <div className="stat-desc">In Software</div>
                    </div>
                  </>
                )}
                {lane.kind === "marketing" && (
                  <>
                    <div className="stat">
                      <div className="stat-title">Sponsor pipeline</div>
                      <div className="stat-value">
                        {loading ? "—" : lane.pipeline}
                      </div>
                      <div className="stat-desc">Active + pending</div>
                    </div>
                    <div className="stat">
                      <div className="stat-title">Open tasks</div>
                      <div className="stat-value">
                        {loading ? "—" : lane.openTasks}
                      </div>
                      <div className="stat-desc">In Marketing</div>
                    </div>
                  </>
                )}
                {lane.kind === "management" && (
                  <>
                    <div className="stat">
                      <div className="stat-title">Net position</div>
                      <div
                        className={
                          "stat-value " +
                          (lane.net >= 0 ? "text-success" : "text-error")
                        }
                      >
                        {loading ? "—" : "€" + lane.net.toFixed(0)}
                      </div>
                      <div className="stat-desc">Sponsor income − BOM cost</div>
                    </div>
                    <div className="stat">
                      <div className="stat-title">Open tasks</div>
                      <div className="stat-value">
                        {loading ? "—" : lane.openTasks}
                      </div>
                      <div className="stat-desc">
                        {lane.overdueTotal > 0
                          ? `${lane.overdueTotal} overdue elsewhere`
                          : "In Management"}
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="card bg-base-100 border border-base-300 rounded-box">
          <div className="card-body">
            <div className="flex items-center gap-2">
              <span className="eyebrow">Team pulse</span>
              <div className="badge badge-success badge-outline badge-sm">
                Live
              </div>
            </div>
            <div className="stats stats-vertical shadow sm:stats-horizontal mt-1">
              <div className="stat">
                <div className="stat-title">Build</div>
                <div className="stat-value text-primary">
                  {loading
                    ? "—"
                    : carCompletion == null
                      ? "—"
                      : `${carCompletion}%`}
                </div>
                <div className="stat-desc">Avg system completion</div>
              </div>
              <div className="stat">
                <div className="stat-title">Sponsor income</div>
                <div className="stat-value">
                  {loading ? "—" : "€" + confirmedIncome.toFixed(0)}
                </div>
                <div className="stat-desc">Confirmed</div>
              </div>
              <div className="stat">
                <div className="stat-title">Open tasks</div>
                <div className="stat-value">
                  {loading ? "—" : openTasksTotal}
                </div>
                <div className="stat-desc">Across the team</div>
              </div>
              <div className="stat">
                <div className="stat-title">Overdue</div>
                <div
                  className={
                    "stat-value " + (overdueTotal > 0 ? "text-error" : "")
                  }
                >
                  {loading ? "—" : overdueTotal}
                </div>
                <div className="stat-desc">Milestones &amp; compliance</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[1.5fr_1fr]">
        {/* Completion strip */}
        <SystemCompletionCard systems={systems} statuses={statuses} readOnly />

        {/* Action items + shortcuts */}
        <div className="space-y-6">
          <div className="card bg-base-100 border border-base-300 rounded-box">
            <div className="card-body">
              <h2 className="card-title text-lg">Needs attention</h2>
              <ul className="mt-3 space-y-2">
                {actions.map((a) => (
                  <li key={a.label}>
                    <button
                      className="flex w-full items-center justify-between gap-3 rounded-box border border-base-300 bg-base-200/40 p-3 text-left transition-colors hover:bg-base-200"
                      onClick={() => onNavigate(a.page)}
                    >
                      <div>
                        <div className="text-sm font-medium">{a.label}</div>
                        <div className="text-xs text-base-content/60">
                          {a.detail}
                        </div>
                      </div>
                      <span
                        className={
                          "badge badge-sm shrink-0 " +
                          (a.state === "ok" ? "badge-success" : "badge-warning")
                        }
                      >
                        {a.state === "ok" ? "OK" : "Action"}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="card bg-base-100 border border-base-300 rounded-box">
            <div className="card-body">
              <h2 className="card-title text-lg">Jump to</h2>
              <div className="mt-3 grid grid-cols-1 gap-2">
                {shortcuts.map((s) => (
                  <button
                    key={s.page}
                    className="flex items-center justify-between rounded-box border border-base-300 px-3 py-2 text-left transition-colors hover:bg-base-200"
                    onClick={() => onNavigate(s.page)}
                  >
                    <span className="text-sm font-medium">{s.label}</span>
                    <span className="text-xs text-base-content/50">
                      {s.detail}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const levels = [
  "bg-base-300",
  "bg-primary/15",
  "bg-primary/35",
  "bg-primary/60",
  "bg-primary",
];

const departments = [
  "Suspension",
  "Brakes",
  "Powertrain",
  "Electronics",
  "Cooling",
  "Bodywork",
];

const commitData = [
  [
    0, 0, 2, 3, 5, 1, 0, 0, 4, 6, 2, 1, 0, 3, 4, 2, 0, 0, 1, 5, 3, 2, 0, 0, 4,
    6, 2, 1, 0, 3,
  ],
  [
    1, 2, 0, 0, 3, 4, 2, 1, 0, 0, 5, 3, 2, 0, 0, 1, 4, 2, 0, 0, 3, 5, 1, 0, 0,
    2, 4, 3, 1, 0,
  ],
  [
    0, 0, 1, 2, 0, 0, 3, 4, 2, 1, 0, 0, 5, 3, 2, 0, 0, 1, 4, 2, 0, 0, 3, 5, 1,
    0, 0, 2, 4, 3,
  ],
  [
    3, 4, 2, 1, 0, 0, 5, 3, 2, 0, 0, 1, 4, 2, 0, 0, 3, 5, 1, 0, 0, 2, 4, 3, 0,
    0, 1, 2, 0, 0,
  ],
  [
    0, 0, 0, 1, 2, 0, 0, 0, 3, 4, 2, 1, 0, 0, 0, 5, 3, 2, 0, 0, 0, 1, 4, 2, 0,
    0, 0, 3, 5, 1,
  ],
  [
    2, 1, 0, 0, 0, 3, 4, 2, 0, 0, 0, 5, 3, 2, 1, 0, 0, 0, 4, 2, 0, 0, 0, 3, 5,
    2, 1, 0, 0, 0,
  ],
];

function cellLevel(count: number): number {
  if (count === 0) return 0;
  if (count <= 2) return 1;
  if (count <= 4) return 2;
  if (count <= 6) return 3;
  return 4;
}

function GitTree() {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-1">
        <div className="flex flex-col gap-[3px] mr-1">
          {departments.map((d, i) => (
            <div key={i} className="h-3 flex items-center">
              <span className="text-[9px] font-mono text-base-content/50 whitespace-nowrap pr-2 w-20 text-right">
                {d}
              </span>
            </div>
          ))}
        </div>
        <div className="flex gap-[3px]">
          {Array.from({ length: 30 }, (_, day) => (
            <div key={day} className="flex flex-col gap-[3px]">
              {commitData.map((dept, di) => (
                <div
                  key={di}
                  className={`size-3 rounded-sm ${levels[cellLevel(dept[day])]} transition-colors duration-200 hover:ring-1 hover:ring-base-content/30`}
                  title={`${departments[di]}: ${dept[day]} commits on day ${day + 1}`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-1 self-end text-[10px] text-base-content/50 font-mono">
        <span>0</span>
        {levels.map((cls, i) => (
          <div key={i} className={`size-2.5 rounded-sm ${cls}`} />
        ))}
        <span>6+</span>
      </div>
    </div>
  );
}
