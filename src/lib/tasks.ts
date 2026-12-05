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

export interface DepartmentTask {
  id: string;
  /** Department page key this task belongs to, e.g. 'deps-dynamics'. */
  department: string;
  title: string;
  startDate: string;
  endDate: string;
  completed: boolean;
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
  return {
    id: d.id,
    department: typeof data.department === "string" ? data.department : "",
    title: typeof data.title === "string" ? data.title : "",
    startDate:
      typeof data.startDate === "string" ? data.startDate : fallbackStart,
    endDate: typeof data.endDate === "string" ? data.endDate : fallbackEnd,
    completed: Boolean(data.completed),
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

/** Fetch every open (incomplete) task across all departments, newest first. */
export async function getOpenTasks(): Promise<DepartmentTask[]> {
  const snap = await getDocs(
    query(collection(db, COLLECTION), where("completed", "==", false)),
  );
  return snap.docs
    .map(mapDoc)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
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
): Promise<void> {
  await addDoc(collection(db, COLLECTION), {
    department,
    title: title.trim(),
    startDate,
    endDate,
    completed: false,
    createdBy,
    assignees: assignees
      .map((name) => name.trim())
      .filter((name) => name !== ""),
    createdAt: serverTimestamp(),
    completedAt: null,
  });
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
