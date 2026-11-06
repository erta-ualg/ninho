"use client";

import { useEffect, useMemo, useState } from "react";
import { addDays, startOfDay } from "date-fns";
import { Gantt } from "@/components/ui/reui-gantt";
import { GanttNav } from "@/components/ui/reui-gantt-utils/gantt-nav";
import { GanttView } from "@/components/ui/reui-gantt-utils/gantt-view";
import type {
  GanttEvent,
  GanttResource,
} from "@/components/ui/reui-gantt-utils/gantt-types";
import { getSoftwareReports, type SoftwareReport } from "@/lib/softwareReports";
import { getSystemStatuses } from "@/lib/systemStatus";
import { getAllTasks, type DepartmentTask } from "@/lib/tasks";
import { SOFTWARE_REPORT_AREAS } from "@/lib/reportDefinitions";
import { getSystems, type SystemDefinition } from "@/lib/systems";
import { SortableTh } from "@/components/SortableTh";
import { useSort } from "@/lib/useSort";

// The three departments that report against the curated Gantt plan. Their
// system list lives in Firestore (`systems`), not in this file.
const SYSTEM_GROUPS = [
  {
    department: "deps-dynamics",
    label: "Dynamics",
    color: "var(--color-blue-500)",
  },
  {
    department: "deps-cha6aero",
    label: "Chassis / Aero",
    color: "var(--color-orange-500)",
  },
  {
    department: "deps-powtelec",
    label: "PowT / Elec",
    color: "var(--color-emerald-500)",
  },
] as const;

const SOFTWARE_GROUP = {
  department: "deps-software",
  label: "Software",
  color: "var(--color-violet-500)",
} as const;

const TASK_DEPARTMENTS = [
  { key: "deps-cha6aero", label: "Chassis / Aero" },
  { key: "deps-powtelec", label: "PowT / Elec" },
  { key: "deps-software", label: "Software" },
  { key: "deps-dynamics", label: "Dynamics" },
  { key: "deps-marketing", label: "Marketing" },
  { key: "deps-management", label: "Management" },
] as const;

type ProgressReport = {
  id: string;
  department: string;
  departmentLabel: string;
  areaLabel: string;
  completion: number;
  note: string;
  reportedBy: string;
  startDate: string;
  endDate: string;
  color: string;
  resourceId: string;
};

type TimelineItem =
  | {
      id: string;
      kind: "task";
      department: string;
      title: string;
      owner: string;
      startDate: string;
      endDate: string;
      completed: boolean;
    }
  | {
      id: string;
      kind: "report";
      department: string;
      title: string;
      owner: string;
      startDate: string;
      endDate: string;
      completion: number;
      note: string;
    };

function reportResources(
  systemsByDept: Record<string, SystemDefinition[]>,
): GanttResource[] {
  return [
    ...SYSTEM_GROUPS.map((group) => ({
      id: group.department,
      title: group.label,
      children: (systemsByDept[group.department] ?? []).map((system) => ({
        id: `${group.department}-${system.code}`,
        title: system.label,
      })),
    })),
    {
      id: SOFTWARE_GROUP.department,
      title: SOFTWARE_GROUP.label,
      children: SOFTWARE_REPORT_AREAS.map((area) => ({
        id: `${SOFTWARE_GROUP.department}-${area.code}`,
        title: area.label,
      })),
    },
    {
      id: "deps-marketing",
      title: "Marketing",
      children: [],
    },
    {
      id: "deps-management",
      title: "Management",
      children: [],
    },
  ];
}

function parseDateKey(value: string, fallback: Date): Date {
  const [year, month, day] = value.split("-").map(Number);
  return year && month && day
    ? new Date(year, month - 1, day)
    : startOfDay(fallback);
}

function reportEvents(
  reports: ProgressReport[],
  tasks: DepartmentTask[],
): GanttEvent[] {
  const reportBars = reports.map((report) => {
    const start = parseDateKey(report.startDate, new Date());
    const end = parseDateKey(report.endDate, addDays(start, 1));
    return {
      id: report.id,
      title: `${report.areaLabel} · ${report.completion}%`,
      start,
      end: end > start ? addDays(end, 1) : addDays(start, 1),
      allDay: true,
      color: report.color,
      resourceId: report.resourceId,
      progress: report.completion,
    };
  });
  const taskBars = tasks.map((task) => {
    const start = parseDateKey(task.startDate, task.createdAt);
    const end = parseDateKey(task.endDate, addDays(start, 1));
    return {
      id: `task-${task.id}`,
      title: task.title,
      start,
      end: end > start ? addDays(end, 1) : addDays(start, 1),
      allDay: true,
      color: "var(--color-sky-500)",
      resourceId: task.department,
      progress: task.completed ? 100 : 0,
    };
  });
  return [...reportBars, ...taskBars];
}

export default function TimelinePage({
  onNavigate,
}: {
  onNavigate: (page: string) => void;
}) {
  const [tasks, setTasks] = useState<DepartmentTask[]>([]);
  const [reports, setReports] = useState<ProgressReport[]>([]);
  const [planned, setPlanned] = useState<ProgressReport[]>([]);
  const [systemsByDept, setSystemsByDept] = useState<
    Record<string, SystemDefinition[]>
  >({});
  const [loadingTasks, setLoadingTasks] = useState(true);
  const [loadingReports, setLoadingReports] = useState(true);
  const [taskError, setTaskError] = useState<string | null>(null);
  const [reportError, setReportError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getAllTasks()
      .then((allTasks) => {
        if (!cancelled) setTasks(allTasks);
      })
      .catch((error) => {
        if (!cancelled)
          setTaskError(error instanceof Error ? error.message : String(error));
      })
      .finally(() => {
        if (!cancelled) setLoadingTasks(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    // The planned systems and their completion reports are independent
    // sources; load them together so one render picks up both.
    const systemLists = Promise.all(
      SYSTEM_GROUPS.map((group) => getSystems(group.department)),
    );
    Promise.all([getSystemStatuses(), getSoftwareReports(), systemLists])
      .then(([systemStatuses, softwareReports, lists]) => {
        if (cancelled) return;

        const byDept: Record<string, SystemDefinition[]> = {};
        SYSTEM_GROUPS.forEach((group, index) => {
          byDept[group.department] = lists[index];
        });
        setSystemsByDept(byDept);

        const reported: ProgressReport[] = [];
        const plannedReports: ProgressReport[] = [];

        for (const group of SYSTEM_GROUPS) {
          for (const system of byDept[group.department] ?? []) {
            const status = systemStatuses.get(system.code);
            const entry: ProgressReport = {
              id: `report-${group.department}-${system.code}`,
              department: group.department,
              departmentLabel: group.label,
              areaLabel: system.label,
              completion: status?.completion ?? 0,
              note: status?.note ?? "",
              reportedBy: status?.reportedBy ?? "",
              // The plan owns the window; a report may not move it.
              startDate: system.startDate || status?.startDate || "",
              endDate: system.endDate || status?.endDate || "",
              color: group.color,
              resourceId: `${group.department}-${system.code}`,
            };
            // Unreported systems still belong on the timeline, at 0%.
            (status ? reported : plannedReports).push(entry);
          }
        }

        for (const area of SOFTWARE_REPORT_AREAS) {
          const report = softwareReports.get(area.code) as
            | SoftwareReport
            | undefined;
          if (!report) continue;
          reported.push({
            id: `report-${SOFTWARE_GROUP.department}-${area.code}`,
            department: SOFTWARE_GROUP.department,
            departmentLabel: SOFTWARE_GROUP.label,
            areaLabel: area.label,
            completion: report.completion,
            note: report.note,
            reportedBy: report.reportedBy,
            startDate: report.startDate,
            endDate: report.endDate,
            color: SOFTWARE_GROUP.color,
            resourceId: `${SOFTWARE_GROUP.department}-${area.code}`,
          });
        }

        const byStart = (a: ProgressReport, b: ProgressReport) =>
          b.startDate.localeCompare(a.startDate);
        setReports(reported.sort(byStart));
        setPlanned(plannedReports.sort(byStart));
        setReportError(null);
      })
      .catch((error) => {
        if (!cancelled)
          setReportError(error instanceof Error ? error.message : String(error));
      })
      .finally(() => {
        if (!cancelled) setLoadingReports(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const resources = useMemo(
    () => reportResources(systemsByDept),
    [systemsByDept],
  );
  const events = useMemo(
    () => reportEvents([...reports, ...planned], tasks),
    [reports, planned, tasks],
  );
  const items = useMemo<TimelineItem[]>(
    () =>
      [
        ...tasks.map((task) => ({
          id: `task-${task.id}`,
          kind: "task" as const,
          department: task.department,
          title: task.title,
          owner: task.createdBy,
          startDate: task.startDate,
          endDate: task.endDate,
          completed: task.completed,
        })),
        ...reports.map((report) => ({
          id: report.id,
          kind: "report" as const,
          department: report.department,
          title: report.areaLabel,
          owner: report.reportedBy,
          startDate: report.startDate,
          endDate: report.endDate,
          completion: report.completion,
          note: report.note,
        })),
      ].sort((a, b) => b.startDate.localeCompare(a.startDate)),
    [reports, tasks],
  );

  const {
    sorted: sortedItems,
    sortKey: itemsSortKey,
    sortDir: itemsSortDir,
    toggleSort: toggleItemsSort,
  } = useSort<TimelineItem>(items, (item, key) => {
    if (key === "status") {
      return item.kind === "report"
        ? item.completion
        : item.completed
          ? 100
          : 0;
    }
    return item[key as keyof TimelineItem];
  });

  return (
    <div className="max-w-full">
      <div className="mb-6 flex items-center gap-3">
        <div>
          <h1 className="text-3xl font-bold">Timeline</h1>
          <p className="text-sm italic text-base-content/50">
            Scheduled work and progress across the team.
          </p>
        </div>
        <div className="badge badge-outline badge-info gap-1">
          <span className="size-2 animate-pulse rounded-full bg-info" />
          {loadingReports ? "—" : `${reports.length} reports`}
        </div>
      </div>

      {reportError && (
        <div className="alert alert-error mb-4 py-2 text-sm">
          <span>Failed to load progress reports: {reportError}</span>
        </div>
      )}

      <div className="overflow-hidden rounded-box border border-base-300 bg-base-100">
        <Gantt
          events={events}
          resources={resources}
          defaultScale="month"
          treePanel={{ width: 240 }}
          className="h-[560px] w-full"
        >
          <GanttNav />
          <GanttView />
        </Gantt>
      </div>

      <div className="card mt-6 rounded-box border border-base-300 bg-base-100">
        <div className="card-body">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="card-title text-lg">Team activity</h2>
            <span className="badge badge-ghost">
              {loadingTasks || loadingReports
                ? "—"
                : `${items.filter((item) => item.kind === "task" && !item.completed).length} open tasks`}
            </span>
          </div>
          <p className="text-sm text-base-content/60">
            Department tasks and the latest progress reports in one place.
          </p>
          {taskError ? (
            <div className="alert alert-error mt-3 py-2 text-sm">
              <span>Failed to load tasks: {taskError}</span>
            </div>
          ) : loadingTasks || loadingReports ? (
            <p className="mt-3 text-sm text-base-content/50">
              Loading activity…
            </p>
          ) : items.length === 0 ? (
            <p className="mt-3 text-sm text-base-content/50">
              No tasks or progress reports yet.
            </p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="table table-zebra table-sm">
                <thead>
                  <tr>
                    <SortableTh label="Type" sortKey="kind" activeKey={itemsSortKey} direction={itemsSortDir} onSort={toggleItemsSort} />
                    <SortableTh label="Department" sortKey="department" activeKey={itemsSortKey} direction={itemsSortDir} onSort={toggleItemsSort} />
                    <SortableTh label="Item" sortKey="title" activeKey={itemsSortKey} direction={itemsSortDir} onSort={toggleItemsSort} />
                    <SortableTh label="Owner" sortKey="owner" activeKey={itemsSortKey} direction={itemsSortDir} onSort={toggleItemsSort} />
                    <SortableTh label="Start" sortKey="startDate" activeKey={itemsSortKey} direction={itemsSortDir} onSort={toggleItemsSort} />
                    <SortableTh label="End" sortKey="endDate" activeKey={itemsSortKey} direction={itemsSortDir} onSort={toggleItemsSort} />
                    <SortableTh label="Status" sortKey="status" activeKey={itemsSortKey} direction={itemsSortDir} onSort={toggleItemsSort} />
                  </tr>
                </thead>
                <tbody>
                  {sortedItems.map((item) => {
                    const department = TASK_DEPARTMENTS.find(
                      (entry) => entry.key === item.department,
                    );
                    return (
                      <tr key={item.id}>
                        <td>
                          <span
                            className={
                              "badge badge-sm " +
                              (item.kind === "report"
                                ? "badge-info"
                                : "badge-ghost")
                            }
                          >
                            {item.kind === "report" ? "Report" : "Task"}
                          </span>
                        </td>
                        <td>
                          <button
                            className="link link-primary"
                            onClick={() => onNavigate(item.department)}
                          >
                            {department?.label ??
                              (item.kind === "report"
                                ? reports.find(
                                    (report) =>
                                      report.department === item.department,
                                  )?.departmentLabel
                                : item.department) ??
                              item.department}
                          </button>
                        </td>
                        <td>
                          <div
                            className={
                              item.kind === "task" && item.completed
                                ? "text-base-content/40 line-through"
                                : "font-medium"
                            }
                          >
                            {item.title}
                          </div>
                          {item.kind === "report" && item.note && (
                            <div className="text-xs text-base-content/50">
                              {item.note}
                            </div>
                          )}
                        </td>
                        <td>{item.owner || "—"}</td>
                        <td className="whitespace-nowrap">
                          {item.startDate || "—"}
                        </td>
                        <td className="whitespace-nowrap">
                          {item.endDate || "—"}
                        </td>
                        <td>
                          {item.kind === "report" ? (
                            <span className="font-mono">
                              {item.completion}%
                            </span>
                          ) : (
                            <span
                              className={
                                "badge badge-sm " +
                                (item.completed
                                  ? "badge-success"
                                  : "badge-warning")
                              }
                            >
                              {item.completed ? "Completed" : "Open"}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
