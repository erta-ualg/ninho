import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "./firebase";

export type TaskStatus =
  "backlog" | "open" | "in_progress" | "validation" | "completed";
export type TaskPriority = "high" | "medium" | "low";

export const TASK_STATUSES: TaskStatus[] = [
  "backlog",
  "open",
  "in_progress",
  "validation",
  "completed",
];

export const TASK_PRIORITIES: TaskPriority[] = ["high", "medium", "low"];

function isTaskStatus(value: unknown): value is TaskStatus {
  return (
    typeof value === "string" && TASK_STATUSES.includes(value as TaskStatus)
  );
}

function isTaskPriority(value: unknown): value is TaskPriority {
  return (
    typeof value === "string" && TASK_PRIORITIES.includes(value as TaskPriority)
  );
}

export interface DepartmentTask {
  id: string;
  /** Department page key this task belongs to, e.g. 'deps-dynamics'. */
  department: string;
  title: string;
  startDate: string;
  endDate: string;
  /** Kept in sync with `status` for older task views. */
  completed: boolean;
  status: TaskStatus;
  priority: TaskPriority;
  cancelled: boolean;
  feedbackId: string;
  createdBy: string;
  /** Assigned member usernames; empty when unassigned. Legacy docs carry a
   *  single `assignee` string instead — mapDoc folds it in. */
  assignees: string[];
  createdAt: Date;
  completedAt: Date | null;
}

const COLLECTION = "tasks";

function toDate(value: unknown): Date {
  if (value instanceof Date) return value;
  if (
    value &&
    typeof value === "object" &&
    "toDate" in value &&
    typeof (value as { toDate?: unknown }).toDate === "function"
  ) {
    return (value as { toDate: () => Date }).toDate();
  }
  return new Date(0);
}

function mapDoc(d: {
  id: string;
  data: () => Record<string, unknown>;
}): DepartmentTask {
  const data = d.data() as Record<string, unknown>;
  const createdAt = toDate(data.createdAt);
  const fallbackStart = dateKey(createdAt);
  const fallbackEnd = dateKey(new Date(createdAt.getTime() + 86_400_000));
  const status: TaskStatus = isTaskStatus(data.status)
    ? data.status
    : data.completed === true
      ? "completed"
      : "open";
  return {
    id: d.id,
    department: typeof data.department === "string" ? data.department : "",
    title: typeof data.title === "string" ? data.title : "",
    startDate:
      typeof data.startDate === "string" ? data.startDate : fallbackStart,
    endDate: typeof data.endDate === "string" ? data.endDate : fallbackEnd,
    completed: status === "completed",
    status,
    priority: isTaskPriority(data.priority) ? data.priority : "medium",
    cancelled: Boolean(data.cancelled),
    feedbackId: typeof data.feedbackId === "string" ? data.feedbackId : "",
    createdBy: typeof data.createdBy === "string" ? data.createdBy : "",
    assignees: Array.isArray(data.assignees)
      ? data.assignees.filter(
          (name): name is string => typeof name === "string" && name !== "",
        )
      : typeof data.assignee === "string" && data.assignee !== ""
        ? [data.assignee]
        : [],
    createdAt,
    completedAt: data.completedAt ? toDate(data.completedAt) : null,
  };
}

function dateKey(date: Date): string {
  if (date.getTime() === 0) return "";
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/** Fetch all tasks for a department page key, newest first. */
export async function getTasks(department: string): Promise<DepartmentTask[]> {
  const snap = await getDocs(collection(db, COLLECTION));
  return snap.docs
    .map(mapDoc)
    .filter((t) => t.department === department)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

/** Fetch every task across all departments, newest first. */
export async function getAllTasks(): Promise<DepartmentTask[]> {
  const snap = await getDocs(collection(db, COLLECTION));
  return snap.docs
    .map(mapDoc)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

/** Fetch every open (incomplete, non-cancelled) task, newest first. */
export async function getOpenTasks(): Promise<DepartmentTask[]> {
  // Full scan during the dual-read window: legacy docs may lack `completed`
  // or `status`. Narrow to a status query after the backfill.
  const snap = await getDocs(collection(db, COLLECTION));
  return snap.docs
    .map(mapDoc)
    .filter((task) => !task.completed && !task.cancelled)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

/** Fetch tasks assigned to a username, including legacy single-assignee docs. */
export async function getMyTasks(username: string): Promise<DepartmentTask[]> {
  const [current, legacy] = await Promise.all([
    getDocs(
      query(
        collection(db, COLLECTION),
        where("assignees", "array-contains", username),
      ),
    ),
    getDocs(
      query(collection(db, COLLECTION), where("assignee", "==", username)),
    ),
  ]);
  const byId = new Map<string, DepartmentTask>();
  for (const taskDoc of current.docs) byId.set(taskDoc.id, mapDoc(taskDoc));
  for (const taskDoc of legacy.docs) byId.set(taskDoc.id, mapDoc(taskDoc));
  return [...byId.values()].sort(
    (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
  );
}

/** Department tasks; explicit alias for the new task views. */
export function getDepartmentTasks(
  department: string,
): Promise<DepartmentTask[]> {
  return getTasks(department);
}

/** Every task across departments; explicit alias for the new task views. */
export function getTeamTasks(): Promise<DepartmentTask[]> {
  return getAllTasks();
}

/** Fetch one task by id; null when missing or deleted. */
export async function getTask(id: string): Promise<DepartmentTask | null> {
  const snap = await getDoc(doc(db, COLLECTION, id));
  return snap.exists() ? mapDoc(snap) : null;
}

export async function addTask(
  department: string,
  title: string,
  createdBy: string,
  startDate: string,
  endDate: string,
  assignees: string[],
  options: { status?: TaskStatus; priority?: TaskPriority } = {},
): Promise<string> {
  const normalizedStatus = isTaskStatus(options.status)
    ? options.status
    : "open";
  const normalizedPriority = isTaskPriority(options.priority)
    ? options.priority
    : "medium";
  const ref = await addDoc(collection(db, COLLECTION), {
    department,
    title: title.trim(),
    startDate,
    endDate,
    completed: normalizedStatus === "completed",
    status: normalizedStatus,
    priority: normalizedPriority,
    cancelled: false,
    feedbackId: "",
    createdBy,
    assignees: assignees
      .map((name) => name.trim())
      .filter((name) => name !== ""),
    createdAt: serverTimestamp(),
    completedAt: normalizedStatus === "completed" ? serverTimestamp() : null,
  });
  return ref.id;
}

export async function deleteTask(id: string): Promise<void> {
  await deleteDoc(doc(db, COLLECTION, id));
}

/** Edit a task's title, dates, and assignees. Uses updateDoc so a
 *  concurrently deleted task fails loudly instead of being resurrected as
 *  a partial doc. Never touches createdBy/createdAt/completed fields.
 *  Writes the assignees array and removes the legacy single assignee field
 *  so legacy docs converge on edit. */
export async function updateTask(
  id: string,
  title: string,
  startDate: string,
  endDate: string,
  assignees: string[],
): Promise<void> {
  const names = [...new Set(assignees.map((name) => name.trim()))].filter(
    (name) => name !== "",
  );
  await updateDoc(doc(db, COLLECTION, id), {
    title: title.trim(),
    startDate,
    endDate,
    assignees: names,
    assignee: deleteField(),
  });
}

/** Set a task's completed state; keeps `status` and `completedAt` in sync.
 *  During the dual-write window, reopening resets status to "open"; the board
 *  UI should use setTaskStatus to preserve in_progress/validation. */
export async function setTaskCompleted(
  id: string,
  completed: boolean,
): Promise<void> {
  await setDoc(
    doc(db, COLLECTION, id),
    {
      completed,
      status: completed ? "completed" : "open",
      completedAt: completed ? serverTimestamp() : null,
    },
    { merge: true },
  );
}

/** Move a task through the status workflow, keeping `completed` in sync. */
export async function setTaskStatus(
  id: string,
  status: TaskStatus,
): Promise<void> {
  const normalized = isTaskStatus(status) ? status : "open";
  await updateDoc(doc(db, COLLECTION, id), {
    status: normalized,
    completed: normalized === "completed",
    completedAt: normalized === "completed" ? serverTimestamp() : null,
  });
}

export async function setTaskPriority(
  id: string,
  priority: TaskPriority,
): Promise<void> {
  await updateDoc(doc(db, COLLECTION, id), {
    priority: isTaskPriority(priority) ? priority : "medium",
  });
}

export async function setTaskCancelled(
  id: string,
  cancelled: boolean,
): Promise<void> {
  await updateDoc(doc(db, COLLECTION, id), { cancelled: Boolean(cancelled) });
}

/** Link or unlink a feedback item; the feedback document owns the reverse link. */
export async function setTaskFeedbackId(
  id: string,
  feedbackId: string,
): Promise<void> {
  await updateDoc(doc(db, COLLECTION, id), {
    feedbackId: feedbackId.trim(),
  });
}
