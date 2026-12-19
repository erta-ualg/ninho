import { DEPARTMENT_LABELS, departmentDisplay } from "../lib/departments";
import type { CalendarEvent } from "../lib/calendarEvents";
import type { HomeSummary } from "../lib/homeSummary";
import type { DepartmentTask } from "../lib/tasks";

type Props = {
  summary: HomeSummary | null;
  loading: boolean;
  onNavigate: (page: string) => void;
};

const STATUS_LABEL: Record<string, string> = {
  backlog: "Backlog",
  open: "Open",
  in_progress: "In progress",
  validation: "Validation",
  completed: "Completed",
};

const PRIORITY_LABEL: Record<string, string> = {
  high: "High",
  medium: "Medium",
  low: "Low",
};

const PRIORITY_BADGE: Record<string, string> = {
  high: "badge-error",
  medium: "badge-warning",
  low: "badge-ghost",
};

const NOTIFICATION_BADGE: Record<string, string> = {
  error: "badge-error",
  warning: "badge-warning",
  info: "badge-info",
};

function eventWhen(event: CalendarEvent): string {
  const date = event.startDate || event.endDate;
  const time = event.allDay ? "All day" : event.startTime;
  return time ? `${date} · ${time}` : date;
}

function deadlineWhen(event: CalendarEvent): string {
  return event.endDate || event.startDate;
}

function TaskRow({
  task,
  onNavigate,
}: {
  task: DepartmentTask;
  onNavigate: (page: string) => void;
}) {
  return (
    <button
      type="button"
      className="flex w-full items-start justify-between gap-2 rounded-box border border-base-300 bg-base-200/40 p-2 text-left transition-colors hover:bg-base-200"
      onClick={() => onNavigate(`task/${task.id}`)}
    >
      <span className="min-w-0">
        <span className="block truncate text-sm font-medium">{task.title}</span>
        <span className="block text-[11px] text-base-content/50">
          {STATUS_LABEL[task.status] ?? task.status}
          {task.endDate ? ` · due ${task.endDate}` : ""}
        </span>
      </span>
      <span
        className={
          "badge badge-sm shrink-0 " +
          (PRIORITY_BADGE[task.priority] ?? "badge-ghost")
        }
      >
        {PRIORITY_LABEL[task.priority] ?? task.priority}
      </span>
    </button>
  );
}

export default function HomeOverview({ summary, loading, onNavigate }: Props) {
  if (!summary) {
    if (!loading) return null;
    return (
      <div className="card bg-base-100 border border-base-300 rounded-box">
        <div className="card-body">
          <span className="loading loading-spinner loading-md" />
          <p className="text-sm text-base-content/70">Loading your overview…</p>
        </div>
      </div>
    );
  }

  const leadership = summary.leadership;
  const kpis = [
    { label: "My pending tasks", value: summary.pendingTasks.length },
    {
      label: "Overdue",
      value: summary.overdue.length,
      tone: summary.overdue.length > 0 ? "text-error" : "",
    },
    { label: "Due in 7 days", value: summary.dueIn7Days.length },
    { label: "Events this week", value: summary.eventsThisWeek.length },
    { label: "Polls to answer", value: summary.pollsToAnswer.length },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <span className="eyebrow">My overview</span>
        <span className="badge badge-success badge-outline badge-sm">Live</span>
      </div>

      <div className="stats stats-vertical shadow sm:stats-horizontal w-full">
        {kpis.map((kpi) => (
          <div className="stat" key={kpi.label}>
            <div className="stat-title">{kpi.label}</div>
            <div className={"stat-value " + (kpi.tone ?? "")}>{kpi.value}</div>
          </div>
        ))}
      </div>

      <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
        <div className="card bg-base-100 border border-base-300 rounded-box">
          <div className="card-body gap-2">
            <div className="flex items-center justify-between gap-2">
              <h2 className="card-title text-base">My next 7 days</h2>
              <button
                type="button"
                className="btn btn-ghost btn-xs"
                onClick={() => onNavigate("calendar")}
              >
                Open calendar
              </button>
            </div>
            {summary.eventsThisWeek.length === 0 ? (
              <p className="text-sm text-base-content/50">
                No events this week.
              </p>
            ) : (
              <ul className="space-y-2">
                {summary.eventsThisWeek.slice(0, 5).map((event) => (
                  <li
                    key={event.id}
                    className="rounded-box border border-base-300 bg-base-200/40 p-2"
                  >
                    <div className="text-sm font-medium">{event.title}</div>
                    <div className="text-[11px] text-base-content/50">
                      {eventWhen(event)}
                      {event.category ? ` · ${event.category}` : ""}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="card bg-base-100 border border-base-300 rounded-box">
          <div className="card-body gap-2">
            <div className="flex items-center justify-between gap-2">
              <h2 className="card-title text-base">My tasks</h2>
              <button
                type="button"
                className="btn btn-ghost btn-xs"
                onClick={() => onNavigate("todo")}
              >
                View all
              </button>
            </div>
            {summary.myTasks.length === 0 ? (
              <p className="text-sm text-base-content/50">
                No tasks assigned to you.
              </p>
            ) : (
              <div className="space-y-2">
                {summary.myTasks.slice(0, 5).map((task) => (
                  <TaskRow key={task.id} task={task} onNavigate={onNavigate} />
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="card bg-base-100 border border-base-300 rounded-box">
          <div className="card-body gap-2">
            <div className="flex items-center justify-between gap-2">
              <h2 className="card-title text-base">Upcoming deadlines</h2>
              <button
                type="button"
                className="btn btn-ghost btn-xs"
                onClick={() => onNavigate("deadlines")}
              >
                View all
              </button>
            </div>
            {summary.upcomingDeadlines.length === 0 ? (
              <p className="text-sm text-base-content/50">
                No deadlines in the next two weeks.
              </p>
            ) : (
              <ul className="space-y-2">
                {summary.upcomingDeadlines.slice(0, 5).map((event) => (
                  <li key={event.id}>
                    <button
                      type="button"
                      className="flex w-full items-center justify-between gap-2 rounded-box border border-base-300 bg-base-200/40 p-2 text-left transition-colors hover:bg-base-200"
                      onClick={() => onNavigate("deadlines")}
                    >
                      <span className="truncate text-sm font-medium">
                        {event.title}
                      </span>
                      <span className="font-mono text-[11px] text-base-content/50">
                        {deadlineWhen(event)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="card bg-base-100 border border-base-300 rounded-box">
          <div className="card-body gap-2">
            <div className="flex items-center justify-between gap-2">
              <h2 className="card-title text-base">My requests</h2>
              <button
                type="button"
                className="btn btn-ghost btn-xs"
                onClick={() => onNavigate("requests")}
              >
                New request
              </button>
            </div>
            {summary.myRequests.length === 0 ? (
              <p className="text-sm text-base-content/50">
                No active requests.
              </p>
            ) : (
              <ul className="space-y-2">
                {summary.myRequests.slice(0, 5).map((request) => (
                  <li key={request.id}>
                    <button
                      type="button"
                      className="flex w-full items-center justify-between gap-2 rounded-box border border-base-300 bg-base-200/40 p-2 text-left transition-colors hover:bg-base-200"
                      onClick={() => onNavigate("requests")}
                    >
                      <span className="truncate text-sm font-medium">
                        {request.title}
                      </span>
                      <span className="badge badge-ghost badge-sm">
                        {request.status}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="card bg-base-100 border border-base-300 rounded-box">
          <div className="card-body gap-2">
            <div className="flex items-center justify-between gap-2">
              <h2 className="card-title text-base">Polls to answer</h2>
              <button
                type="button"
                className="btn btn-ghost btn-xs"
                onClick={() => onNavigate("polls")}
              >
                Open polls
              </button>
            </div>
            {summary.pollsToAnswer.length === 0 ? (
              <p className="text-sm text-base-content/50">
                No polls waiting for you.
              </p>
            ) : (
              <ul className="space-y-2">
                {summary.pollsToAnswer.slice(0, 5).map((poll) => (
                  <li key={poll.id}>
                    <button
                      type="button"
                      className="flex w-full items-center justify-between gap-2 rounded-box border border-base-300 bg-base-200/40 p-2 text-left transition-colors hover:bg-base-200"
                      onClick={() => onNavigate("polls")}
                    >
                      <span className="truncate text-sm font-medium">
                        {poll.title}
                      </span>
                      <span className="font-mono text-[11px] text-base-content/50">
                        {poll.responseDeadline}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="card bg-base-100 border border-base-300 rounded-box">
          <div className="card-body gap-2">
            <div className="flex items-center justify-between gap-2">
              <h2 className="card-title text-base">Notifications</h2>
            </div>
            {summary.notifications.length === 0 ? (
              <p className="text-sm text-base-content/50">
                Nothing needs your attention.
              </p>
            ) : (
              <ul className="space-y-2">
                {summary.notifications.map((notification) => (
                  <li key={notification.id}>
                    {notification.page ? (
                      <button
                        type="button"
                        className="flex w-full items-center justify-between gap-2 rounded-box border border-base-300 bg-base-200/40 p-2 text-left text-sm transition-colors hover:bg-base-200"
                        onClick={() => onNavigate(notification.page!)}
                      >
                        <span>{notification.text}</span>
                        <span
                          className={
                            "badge badge-sm shrink-0 " +
                            (NOTIFICATION_BADGE[notification.tone] ??
                              "badge-ghost")
                          }
                        >
                          {notification.tone}
                        </span>
                      </button>
                    ) : (
                      <div className="flex items-center justify-between gap-2 rounded-box border border-base-300 bg-base-200/40 p-2 text-sm">
                        <span>{notification.text}</span>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {leadership && (
        <div className="card bg-base-100 border border-base-300 rounded-box">
          <div className="card-body gap-3">
            <div className="flex items-center gap-2">
              <span className="eyebrow">Needs your attention</span>
              <span className="badge badge-outline badge-sm">Leadership</span>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <div className="label">Requests to answer</div>
                <p className="text-sm">
                  {leadership.pendingRequests} manufacturing ·{" "}
                  {leadership.pendingSponsorships} sponsorships
                </p>
              </div>
              <div>
                <div className="label">Overdue by department</div>
                {leadership.overdueByDepartment.length === 0 ? (
                  <p className="text-sm text-base-content/50">
                    Nothing overdue.
                  </p>
                ) : (
                  <ul className="space-y-1 text-sm">
                    {leadership.overdueByDepartment.map((row) => (
                      <li
                        key={row.department}
                        className="flex items-center justify-between gap-2"
                      >
                        <span>
                          {DEPARTMENT_LABELS[row.department] ??
                            departmentDisplay(row.department)}
                        </span>
                        <span className="badge badge-error badge-sm">
                          {row.count}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <div className="label">Tasks without owner</div>
                {leadership.unassignedTasks.length === 0 ? (
                  <p className="text-sm text-base-content/50">
                    All tasks have an owner.
                  </p>
                ) : (
                  <ul className="space-y-1 text-sm">
                    {leadership.unassignedTasks.slice(0, 5).map((task) => (
                      <li
                        key={task.id}
                        className="flex items-center justify-between gap-2"
                      >
                        <span className="truncate">{task.title}</span>
                        <button
                          type="button"
                          className="btn btn-ghost btn-xs"
                          onClick={() => onNavigate(`task/${task.id}`)}
                        >
                          Assign
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
