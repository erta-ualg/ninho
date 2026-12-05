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

export type ApplicationStatus =
  "received" | "interview" | "offer" | "onboarded" | "rejected";

export interface Application {
  id: string;
  name: string;
  email: string;
  role: string;
  status: ApplicationStatus;
  appliedDate: string;
  notes: string;
  createdAt: Date;
}

const COLLECTION = "applications";

export const APPLICATION_STATUSES: ApplicationStatus[] = [
  "received",
  "interview",
  "offer",
  "onboarded",
  "rejected",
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
  return new Date(0);
}

function mapDoc(d: {
  id: string;
  data: () => Record<string, unknown>;
}): Application {
  const data = d.data() as Record<string, unknown>;
  return {
    id: d.id,
    name: typeof data.name === "string" ? data.name : "",
    email: typeof data.email === "string" ? data.email : "",
    role: typeof data.role === "string" ? data.role : "",
    status: (data.status as ApplicationStatus) ?? "received",
    appliedDate: typeof data.appliedDate === "string" ? data.appliedDate : "",
    notes: typeof data.notes === "string" ? data.notes : "",
    createdAt: toDate(data.createdAt),
  };
}

export async function getApplications(): Promise<Application[]> {
  const snap = await getDocs(collection(db, COLLECTION));
  return snap.docs
    .map(mapDoc)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

export type ApplicationInput = {
  name: string;
  email: string;
  role: string;
  status: ApplicationStatus;
  appliedDate: string;
  notes: string;
};

export async function addApplication(input: ApplicationInput): Promise<void> {
  await addDoc(collection(db, COLLECTION), {
    ...input,
    createdAt: serverTimestamp(),
  });
}

export async function updateApplication(
  id: string,
  input: ApplicationInput,
): Promise<void> {
  await setDoc(doc(db, COLLECTION, id), { ...input }, { merge: true });
}

export async function deleteApplication(id: string): Promise<void> {
  await deleteDoc(doc(db, COLLECTION, id));
}
