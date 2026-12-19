import type { UserProfile } from "./auth";
import { getEventsForViewer, type CalendarEvent } from "./calendarEvents";
import { isLeader } from "./leadership";
import { getAllTasks, type DepartmentTask } from "./tasks";

export type HomeNotificationTone = "error" | "warning" | "info";

export interface HomeNotification {
  id: string;
  text: string;
  page?: string;
  tone: HomeNotificationTone;
}

/** Forward contract for the Meeting Polls workstream (#20). */
export interface HomePoll {
  id: string;
  title: string;
  meetingNumber: number;
  responseDeadline: string;
}

/** Forward contract for the Requests workstream (#22). */
export interface HomeRequest {
  id: string;
  title: string;
  status: string;
}

export interface HomeLeadershipSummary {
  overdueByDepartment: { department: string; count: number }[];
  unassignedTasks: DepartmentTask[];
  pendingRequests: number;
  pendingSponsorships: number;
}

export interface HomeSummary {
  /** Open tasks assigned to the signed-in member. */
  pendingTasks: DepartmentTask[];
  overdue: DepartmentTask[];
  dueIn7Days: DepartmentTask[];
  eventsThisWeek: CalendarEvent[];
  pollsToAnswer: HomePoll[];
  myRequests: HomeRequest[];
  upcomingDeadlines: CalendarEvent[];
  myTasks: DepartmentTask[];
  notifications: HomeNotification[];
  /** Present only for TL/DL/TD viewers. */
  leadership: HomeLeadershipSummary | null;
}

function dateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function taskDate(task: DepartmentTask): string {
  return task.endDate || "9999-12-31";
}

function compareTasks(a: DepartmentTask, b: DepartmentTask): number {
  return (
    taskDate(a).localeCompare(taskDate(b)) || a.title.localeCompare(b.title)
  );
}

function eventDate(event: CalendarEvent): string {
  return event.endDate || event.startDate;
}

function compareDeadlines(a: CalendarEvent, b: CalendarEvent): number {
  return (
    eventDate(a).localeCompare(eventDate(b)) || a.title.localeCompare(b.title)
  );
}

/**
 * Pure builder for the Home summary from already-fetched task and event
 * lists. Shared so the Home page can reuse its build-snapshot queries.
 */
export function buildHomeSummary(
  profile: UserProfile,
  allTasks: DepartmentTask[],
  events: CalendarEvent[],
): HomeSummary {
  const now = new Date();
  const today = dateKey(now);
  const weekEnd = dateKey(addDays(now, 7));
  const twoWeeksEnd = dateKey(addDays(now, 14));

  const activeTasks = allTasks.filter((task) => !task.cancelled);
  const myTasks = activeTasks
    .filter((task) => task.assignees.includes(profile.username))
    .sort(compareTasks);
  const pendingTasks = myTasks.filter((task) => task.status !== "completed");
  const overdue = pendingTasks.filter(
    (task) => task.endDate !== "" && task.endDate < today,
  );
  const dueIn7Days = pendingTasks.filter(
    (task) => task.endDate >= today && task.endDate <= weekEnd,
  );

  const eventsThisWeek = events.filter(
    (event) =>
      event.kind !== "deadline" &&
      event.startDate <= weekEnd &&
      eventDate(event) >= today,
  );
  const upcomingDeadlines = events
    .filter(
      (event) =>
        event.kind === "deadline" &&
        eventDate(event) >= today &&
        eventDate(event) <= twoWeeksEnd,
    )
    .sort(compareDeadlines);

  const notifications: HomeNotification[] = [
    ...overdue.slice(0, 5).map((task) => ({
      id: `overdue-${task.id}`,
      text: `Overdue task: ${task.title}`,
      page: `task/${task.id}`,
      tone: "error" as const,
    })),
    ...dueIn7Days.slice(0, 5).map((task) => ({
      id: `due-${task.id}`,
      text: `Due soon: ${task.title}`,
      page: `task/${task.id}`,
      tone: "warning" as const,
    })),
    ...upcomingDeadlines.slice(0, 5).map((event) => ({
      id: `deadline-${event.id}`,
      text: `Upcoming deadline: ${event.title}`,
      page: "deadlines",
      tone: "info" as const,
    })),
  ];

  let leadership: HomeLeadershipSummary | null = null;
  if (isLeader(profile)) {
    const teamPending = activeTasks.filter(
      (task) => task.status !== "completed",
    );
    const teamOverdue = teamPending.filter(
      (task) => task.endDate !== "" && task.endDate < today,
    );
    const byDepartment = new Map<string, number>();
    for (const task of teamOverdue) {
      const key = task.department || "unassigned";
      byDepartment.set(key, (byDepartment.get(key) ?? 0) + 1);
    }
    leadership = {
      overdueByDepartment: [...byDepartment.entries()]
        .map(([department, count]) => ({ department, count }))
        .sort(
          (a, b) =>
            b.count - a.count || a.department.localeCompare(b.department),
        ),
      unassignedTasks: teamPending
        .filter((task) => task.assignees.length === 0)
        .sort(compareTasks),
      pendingRequests: 0,
      pendingSponsorships: 0,
    };
  }

  return {
    pendingTasks,
    overdue,
    dueIn7Days,
    eventsThisWeek,
    pollsToAnswer: [],
    myRequests: [],
    upcomingDeadlines,
    myTasks,
    notifications,
    leadership,
  };
}

/**
 * One typed summary for the Home page. Polls and requests are forward
 * contracts: #20 and #22 will fill them when their collections land.
 */
export async function getHomeSummary(
  profile: UserProfile,
): Promise<HomeSummary> {
  const [allTasks, events] = await Promise.all([
    getAllTasks(),
    getEventsForViewer(profile),
  ]);
  return buildHomeSummary(profile, allTasks, events);
}
