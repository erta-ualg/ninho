import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import { db } from "./firebase";

export type CompetitionStatus = "planned" | "confirmed" | "done";

export interface Competition {
  id: string;
  name: string;
  season: string;
  startDate: string;
  endDate: string;
  location: string;
  status: CompetitionStatus;
  createdBy: string;
  createdAt: Date;
}

export interface CompetitionInput {
  name: string;
  season: string;
  startDate: string;
  endDate: string;
  location: string;
  status: CompetitionStatus;
  createdBy: string;
}

export type CompetitionChanges = Partial<Omit<CompetitionInput, "createdBy">>;

const COLLECTION = "competitions";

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

function isStatus(value: unknown): value is CompetitionStatus {
  return value === "planned" || value === "confirmed" || value === "done";
}

function mapDoc(d: {
  id: string;
  data: () => Record<string, unknown>;
}): Competition {
  const data = d.data() as Record<string, unknown>;
  return {
    id: d.id,
    name: typeof data.name === "string" ? data.name : "",
    season: typeof data.season === "string" ? data.season : "",
    startDate: typeof data.startDate === "string" ? data.startDate : "",
    endDate: typeof data.endDate === "string" ? data.endDate : "",
    location: typeof data.location === "string" ? data.location : "",
    status: isStatus(data.status) ? data.status : "planned",
    createdBy: typeof data.createdBy === "string" ? data.createdBy : "",
    createdAt: toDate(data.createdAt),
  };
}

export async function getCompetitions(): Promise<Competition[]> {
  const snap = await getDocs(collection(db, COLLECTION));
  return snap.docs
    .map(mapDoc)
    .sort(
      (a, b) =>
        a.startDate.localeCompare(b.startDate) || a.name.localeCompare(b.name),
    );
}

export async function addCompetition(input: CompetitionInput): Promise<string> {
  const ref = await addDoc(collection(db, COLLECTION), {
    name: input.name.trim(),
    season: input.season.trim(),
    startDate: input.startDate,
    endDate: input.endDate,
    location: input.location.trim(),
    status: input.status,
    createdBy: input.createdBy,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateCompetition(
  id: string,
  changes: CompetitionChanges,
): Promise<void> {
  const payload: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(changes)) {
    if (value !== undefined) payload[key] = value;
  }
  await updateDoc(doc(db, COLLECTION, id), payload);
}

export async function deleteCompetition(id: string): Promise<void> {
  await deleteDoc(doc(db, COLLECTION, id));
}
