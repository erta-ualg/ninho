import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { db } from "./firebase";

export type RunStatus = "Planned" | "In Progress" | "Completed" | "Failed";

export interface TestRun {
  id: string;
  date: string;
  time: string;
  track: string;
  driver: string;
  config: string;
  status: RunStatus;
  notes: string;
  telemetryUrl: string;
  commit: string;
  distance: number;
  lapTime: string;
  createdBy: string;
  createdAt: Date;
}

const COLLECTION = "test_runs";

export const RUN_STATUSES: RunStatus[] = [
  "Planned",
  "In Progress",
  "Completed",
  "Failed",
];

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
  if (typeof value === "string") {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return new Date(0);
}

function toNum(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function mapDoc(d: {
  id: string;
  data: () => Record<string, unknown>;
}): TestRun {
  const data = d.data() as Record<string, unknown>;
  return {
    id: d.id,
    date: typeof data.date === "string" ? data.date : "",
    time: typeof data.time === "string" ? data.time : "",
    track: typeof data.track === "string" ? data.track : "",
    driver: typeof data.driver === "string" ? data.driver : "",
    config: typeof data.config === "string" ? data.config : "",
    status: (data.status as RunStatus) ?? "Planned",
    notes: typeof data.notes === "string" ? data.notes : "",
    telemetryUrl:
      typeof data.telemetryUrl === "string" ? data.telemetryUrl : "",
    commit: typeof data.commit === "string" ? data.commit : "",
    distance: toNum(data.distance),
    lapTime: typeof data.lapTime === "string" ? data.lapTime : "",
    createdBy: typeof data.createdBy === "string" ? data.createdBy : "",
    createdAt: toDate(data.createdAt),
  };
}

/** Fetch all test runs, newest first. */
export async function getTestRuns(): Promise<TestRun[]> {
  const snap = await getDocs(collection(db, COLLECTION));
  return snap.docs
    .map(mapDoc)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

/** Fetch a single test run by document id. Returns null if it doesn't exist. */
export async function getTestRun(id: string): Promise<TestRun | null> {
  const snap = await getDoc(doc(db, COLLECTION, id));
  return snap.exists() ? mapDoc(snap) : null;
}

/**
 * The most recent commit hash recorded for a given config ('Real' | 'Theoretical').
 * Scans test runs (newest first) for one with a matching config and a commit set.
 * Returns '' if none found.
 */
export async function getLatestCommit(config: string): Promise<string> {
  const runs = await getTestRuns();
  const match = runs.find((r) => r.config === config && r.commit.trim() !== "");
  return match ? match.commit.trim() : "";
}

export type TestRunInput = {
  date: string;
  time: string;
  track: string;
  driver: string;
  config: string;
  status: RunStatus;
  notes: string;
  telemetryUrl: string;
  commit: string;
  distance: number;
  lapTime: string;
};

export async function addTestRun(
  input: TestRunInput,
  createdBy: string,
): Promise<void> {
  await addDoc(collection(db, COLLECTION), {
    ...input,
    distance: toNum(input.distance),
    createdBy,
    createdAt: serverTimestamp(),
  });
}

export async function updateTestRun(
  id: string,
  input: TestRunInput,
): Promise<void> {
  await setDoc(
    doc(db, COLLECTION, id),
    { ...input, distance: toNum(input.distance) },
    { merge: true },
  );
}

export async function deleteTestRun(id: string): Promise<void> {
  await deleteDoc(doc(db, COLLECTION, id));
}
