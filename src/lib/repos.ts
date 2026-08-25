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

export type RepoStatus = "active" | "maintained" | "archived";

export interface Repo {
  id: string;
  name: string;
  url: string;
  description: string;
  status: RepoStatus;
  createdAt: Date;
}

export const REPO_STATUSES: RepoStatus[] = ["active", "maintained", "archived"];

const COLLECTION = "repos";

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

function mapRepo(d: { id: string; data: () => Record<string, unknown> }): Repo {
  const data = d.data();
  return {
    id: d.id,
    name: typeof data.name === "string" ? data.name : "",
    url: typeof data.url === "string" ? data.url : "",
    description: typeof data.description === "string" ? data.description : "",
    status: REPO_STATUSES.includes(data.status as RepoStatus)
      ? (data.status as RepoStatus)
      : "active",
    createdAt: toDate(data.createdAt),
  };
}

export async function getRepos(): Promise<Repo[]> {
  const snapshot = await getDocs(collection(db, COLLECTION));
  return snapshot.docs
    .map(mapRepo)
    .sort((a, b) => a.name.localeCompare(b.name));
}

export type RepoInput = Omit<Repo, "id" | "createdAt">;

export async function addRepo(input: RepoInput): Promise<void> {
  await addDoc(collection(db, COLLECTION), {
    ...input,
    createdAt: serverTimestamp(),
  });
}

export async function updateRepo(id: string, input: RepoInput): Promise<void> {
  await setDoc(doc(db, COLLECTION, id), input, { merge: true });
}

export async function deleteRepo(id: string): Promise<void> {
  await deleteDoc(doc(db, COLLECTION, id));
}
