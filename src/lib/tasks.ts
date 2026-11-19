import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "./firebase";

export interface DepartmentTask {
  id: string;
  /** Department page key this task belongs to, e.g. 'deps-dynamics'. */
  department: string;
  title: string;
  startDate: string;
  endDate: string;
  completed: boolean;
  createdBy: string;
  /** Username of the assigned member, or "" when unassigned. */
  assignee: string;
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
  return {
    id: d.id,
    department: typeof data.department === "string" ? data.department : "",
    title: typeof data.title === "string" ? data.title : "",
    startDate:
      typeof data.startDate === "string" ? data.startDate : fallbackStart,
    endDate: typeof data.endDate === "string" ? data.endDate : fallbackEnd,
    completed: Boolean(data.completed),
    createdBy: typeof data.createdBy === "string" ? data.createdBy : "",
    assignee: typeof data.assignee === "string" ? data.assignee : "",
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

/** Fetch every open (incomplete) task across all departments, newest first. */
export async function getOpenTasks(): Promise<DepartmentTask[]> {
  const snap = await getDocs(
    query(collection(db, COLLECTION), where("completed", "==", false)),
  );
  return snap.docs
    .map(mapDoc)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

export async function addTask(
  department: string,
  title: string,
  createdBy: string,
  startDate: string,
  endDate: string,
  assignee: string,
): Promise<void> {
  await addDoc(collection(db, COLLECTION), {
    department,
    title: title.trim(),
    startDate,
    endDate,
    completed: false,
    createdBy,
    assignee: assignee.trim(),
    createdAt: serverTimestamp(),
    completedAt: null,
  });
}

export async function deleteTask(id: string): Promise<void> {
  await deleteDoc(doc(db, COLLECTION, id));
}

/** Edit a task's title, dates, and assignee. Uses updateDoc so a
 *  concurrently deleted task fails loudly instead of being resurrected as
 *  a partial doc. Never touches createdBy/createdAt/completed fields. */
export async function updateTask(
  id: string,
  title: string,
  startDate: string,
  endDate: string,
  assignee: string,
): Promise<void> {
  await updateDoc(doc(db, COLLECTION, id), {
    title: title.trim(),
    startDate,
    endDate,
    assignee: assignee.trim(),
  });
}

/** Set a task's completed state; records completedAt when completing. */
export async function setTaskCompleted(
  id: string,
  completed: boolean,
): Promise<void> {
  await setDoc(
    doc(db, COLLECTION, id),
    {
      completed,
      completedAt: completed ? serverTimestamp() : null,
    },
    { merge: true },
  );
}
