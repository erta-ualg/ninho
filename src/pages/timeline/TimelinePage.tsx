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
import { getSystemStatuses, type SystemStatus } from "@/lib/systemStatus";
import { getAllTasks, type DepartmentTask } from "@/lib/tasks";
import {
  expandSystemReportAreas,
  SOFTWARE_REPORT_AREAS,
} from "@/lib/reportDefinitions";
import { SortableTh } from "@/components/SortableTh";
import { useSort } from "@/lib/useSort";

const REPORT_GROUPS = [
  {
    department: "deps-dynamics",
    label: "Dynamics",
    color: "var(--color-blue-500)",
    areas: expandSystemReportAreas([
      { code: "SU", label: "Suspension" },
      { code: "ST", label: "Steering" },
      { code: "BR", label: "Brakes" },
      { code: "WT", label: "Wheels & tires" },
    ]),
  },
  {
    department: "deps-cha6aero",
    label: "Chassis / Aero",
    color: "var(--color-orange-500)",
    areas: expandSystemReportAreas([
      { code: "FR", label: "Frame" },
      { code: "MS", label: "Mechanical systems" },
    ]),
  },
  {
    department: "deps-powtelec",
    label: "PowT / Elec",
    color: "var(--color-emerald-500)",
    areas: expandSystemReportAreas([
      { code: "ET", label: "Electronics" },
      { code: "LV", label: "Low voltage" },
      { code: "DT", label: "Data telemetry" },
    ]),
  },
  {
    department: "deps-software",
    label: "Software",
    color: "var(--color-violet-500)",
    areas: SOFTWARE_REPORT_AREAS,
  },
] as const;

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

function reportResources(): GanttResource[] {
  return [
    ...REPORT_GROUPS,
    {
      department: "deps-marketing",
      label: "Marketing",
      color: "var(--color-pink-500)",
      areas: [],
    },
    {
      department: "deps-management",
      label: "Management",
      color: "var(--color-slate-500)",
      areas: [],
    },
  ].map((group) => ({
    id: group.department,
    title: group.label,
    children: group.areas.map((area) => ({
      id: `${group.department}-${area.code}`,
      title: area.label,
    })),
  }));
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
  const [loadingTasks, setLoadingTasks] = useState(true);
  const [loadingReports, setLoadingReports] = useState(true);
  const [taskError, setTaskError] = useState<string | null>(null);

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
    Promise.all([getSystemStatuses(), getSoftwareReports()])
      .then(([systemStatuses, softwareReports]) => {
        if (cancelled) return;
        const next: ProgressReport[] = [];
        for (const group of REPORT_GROUPS) {
          for (const area of group.areas) {
            const report =
              group.department === "deps-software"
                ? (softwareReports.get(area.code) as SoftwareReport | undefined)
                : (systemStatuses.get(area.code) as SystemStatus | undefined);
            if (!report) continue;
            next.push({
              id: `report-${group.department}-${area.code}`,
              department: group.department,
              departmentLabel: group.label,
              areaLabel: area.label,
              completion: report.completion,
              note: report.note,
              reportedBy: report.reportedBy,
              startDate: report.startDate,
              endDate: report.endDate,
              color: group.color,
              resourceId: `${group.department}-${area.code}`,
            });
          }
        }
        setReports(next.sort((a, b) => b.startDate.localeCompare(a.startDate)));
      })
      .finally(() => {
        if (!cancelled) setLoadingReports(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const resources = useMemo(reportResources, []);
  const events = useMemo(() => reportEvents(reports, tasks), [reports, tasks]);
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
