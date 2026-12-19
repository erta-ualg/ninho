import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  runTransaction,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from "firebase/firestore";
import { db } from "./firebase";
import { addTask, type TaskPriority } from "./tasks";

export type FeedbackType = "suggestion" | "bug" | "question" | "other";
export type FeedbackPriority = "high" | "medium" | "low";
export type FeedbackStatus = "open" | "in_progress" | "resolved" | "wont_do";

export const FEEDBACK_TYPES: FeedbackType[] = [
  "suggestion",
  "bug",
  "question",
  "other",
];
export const FEEDBACK_PRIORITIES: FeedbackPriority[] = [
  "high",
  "medium",
  "low",
];
export const FEEDBACK_STATUSES: FeedbackStatus[] = [
  "open",
  "in_progress",
  "resolved",
  "wont_do",
];

export interface FeedbackItem {
  id: string;
  /** Stable display id, e.g. `FB-123`; also stored on `tasks.feedbackId`. */
  displayId: string;
  title: string;
  description: string;
  type: FeedbackType;
  priority: FeedbackPriority;
  status: FeedbackStatus;
  author: string;
  department: string;
  /** Firestore id of the linked task, or empty. */
  taskId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface FeedbackInput {
  title: string;
  description: string;
  type: FeedbackType;
  priority: FeedbackPriority;
}

export interface FeedbackAuthor {
  username: string;
  department: string;
}

export type FeedbackChanges = Partial<
  Pick<FeedbackItem, "title" | "description" | "type" | "priority" | "status">
>;

const COLLECTION = "feedback";
const COUNTER_DOC = "feedback";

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

function isType(value: unknown): value is FeedbackType {
  return (
    typeof value === "string" && FEEDBACK_TYPES.includes(value as FeedbackType)
  );
}

function isPriority(value: unknown): value is FeedbackPriority {
  return (
    typeof value === "string" &&
    FEEDBACK_PRIORITIES.includes(value as FeedbackPriority)
  );
}

function isStatus(value: unknown): value is FeedbackStatus {
  return (
    typeof value === "string" &&
    FEEDBACK_STATUSES.includes(value as FeedbackStatus)
  );
}

function mapDoc(d: {
  id: string;
  data: () => Record<string, unknown>;
}): FeedbackItem {
  const data = d.data() as Record<string, unknown>;
  return {
    id: d.id,
    displayId: typeof data.displayId === "string" ? data.displayId : "",
    title: typeof data.title === "string" ? data.title : "",
    description: typeof data.description === "string" ? data.description : "",
    type: isType(data.type) ? data.type : "other",
    priority: isPriority(data.priority) ? data.priority : "medium",
    status: isStatus(data.status) ? data.status : "open",
    author: typeof data.author === "string" ? data.author : "",
    department: typeof data.department === "string" ? data.department : "",
    taskId: typeof data.taskId === "string" ? data.taskId : "",
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

/**
 * Create a feedback item and allocate the next `FB-###` display id from the
 * `counters/feedback` document in the same transaction.
 */
export async function createFeedback(
  input: FeedbackInput,
  author: FeedbackAuthor,
): Promise<string> {
  const counterRef = doc(db, "counters", COUNTER_DOC);
  const feedbackRef = doc(collection(db, COLLECTION));
  await runTransaction(db, async (transaction) => {
    const counter = await transaction.get(counterRef);
    const raw = counter.exists() ? counter.data().count : 0;
    const current =
      typeof raw === "number" && Number.isFinite(raw) && raw > 0 ? raw : 0;
    const next = current + 1;
    transaction.set(counterRef, { count: next }, { merge: true });
    transaction.set(feedbackRef, {
      displayId: `FB-${String(next).padStart(3, "0")}`,
      title: input.title.trim(),
      description: input.description.trim(),
      type: input.type,
      priority: input.priority,
      status: "open",
      author: author.username,
      department: author.department,
      taskId: "",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });
  return feedbackRef.id;
}

export async function getAllFeedback(): Promise<FeedbackItem[]> {
  const snap = await getDocs(collection(db, COLLECTION));
  return snap.docs
    .map(mapDoc)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

export async function getFeedback(id: string): Promise<FeedbackItem | null> {
  const snap = await getDoc(doc(db, COLLECTION, id));
  return snap.exists() ? mapDoc(snap) : null;
}

export async function updateFeedback(
  id: string,
  changes: FeedbackChanges,
): Promise<void> {
  const payload: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(changes)) {
    if (value !== undefined) payload[key] = value;
  }
  await updateDoc(doc(db, COLLECTION, id), {
    ...payload,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteFeedback(id: string): Promise<void> {
  await deleteDoc(doc(db, COLLECTION, id));
}

/**
 * Link a feedback item and a task. The task stores the display id (`FB-123`)
 * so task cards can render it without an extra read.
 */
export async function linkFeedbackToTask(
  feedbackId: string,
  taskId: string,
): Promise<void> {
  const feedbackRef = doc(db, COLLECTION, feedbackId);
  const snap = await getDoc(feedbackRef);
  if (!snap.exists()) throw new Error("Feedback item not found.");
  const data = snap.data() as Record<string, unknown>;
  const displayId = typeof data.displayId === "string" ? data.displayId : "";
  if (displayId === "") throw new Error("Feedback item has no display id.");
  const batch = writeBatch(db);
  batch.update(feedbackRef, {
    taskId,
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, "tasks", taskId), { feedbackId: displayId });
  await batch.commit();
}

export async function unlinkFeedbackFromTask(
  feedbackId: string,
  taskId: string,
): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, COLLECTION, feedbackId), {
    taskId: "",
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, "tasks", taskId), { feedbackId: "" });
  await batch.commit();
}

export interface FeedbackTaskInput {
  department: string;
  /** Defaults to the feedback title when omitted. */
  title?: string;
  startDate: string;
  endDate: string;
  createdBy: string;
  assignees?: string[];
  /** Defaults to the feedback priority when omitted. */
  priority?: TaskPriority;
}

/** Create a board task from a feedback item and link both sides. */
export async function createTaskFromFeedback(
  feedbackId: string,
  input: FeedbackTaskInput,
): Promise<string> {
  const item = await getFeedback(feedbackId);
  if (!item) throw new Error("Feedback item not found.");
  if (item.taskId !== "") {
    throw new Error("Feedback item already has a linked task.");
  }
  const taskId = await addTask(
    input.department,
    input.title?.trim() || item.title,
    input.createdBy,
    input.startDate,
    input.endDate,
    input.assignees ?? [],
    { priority: input.priority ?? item.priority },
  );
  try {
    await linkFeedbackToTask(feedbackId, taskId);
  } catch (err) {
    throw new Error(
      `Task ${taskId} was created, but linking failed: ${
        err instanceof Error ? err.message : String(err)
      }`,
    );
  }
  return taskId;
}
