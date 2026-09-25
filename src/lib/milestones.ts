import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { db } from "./firebase";

export interface Milestone {
  id: string;
  title: string;
  dueDate: string;
  completed: boolean;
  createdBy: string;
  createdAt: Date;
  completedAt: Date | null;
}

const COLLECTION = "milestones";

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
}): Milestone {
  const data = d.data() as Record<string, unknown>;
  return {
    id: d.id,
    title: typeof data.title === "string" ? data.title : "",
    dueDate: typeof data.dueDate === "string" ? data.dueDate : "",
    completed: Boolean(data.completed),
    createdBy: typeof data.createdBy === "string" ? data.createdBy : "",
    createdAt: toDate(data.createdAt),
    completedAt: data.completedAt ? toDate(data.completedAt) : null,
  };
}

/** Fetch every milestone, soonest due date first. */
export async function getMilestones(): Promise<Milestone[]> {
  return (await getDocs(collection(db, COLLECTION))).docs
    .map(mapDoc)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

export async function addMilestone(
  title: string,
  dueDate: string,
  createdBy: string,
): Promise<void> {
  await addDoc(collection(db, COLLECTION), {
    title,
    dueDate,
    completed: false,
    createdBy,
    createdAt: serverTimestamp(),
    completedAt: null,
  });
}

export async function deleteMilestone(id: string): Promise<void> {
  await deleteDoc(doc(db, COLLECTION, id));
}

/** Set a milestone's completed state; records completedAt when completing. */
export async function setMilestoneCompleted(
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
