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

export type ContentStatus = "draft" | "scheduled" | "posted";

export interface ContentItem {
  id: string;
  platform: string;
  topic: string;
  date: string;
  time: string;
  status: ContentStatus;
  link: string;
  notes: string;
  createdAt: Date;
}

const COLLECTION = "content";

export const CONTENT_STATUSES: ContentStatus[] = [
  "draft",
  "scheduled",
  "posted",
];

export const CONTENT_PLATFORMS = [
  "Instagram",
  "LinkedIn",
  "Facebook",
  "Website",
  "Email",
  "Other",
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
}): ContentItem {
  const data = d.data() as Record<string, unknown>;
  return {
    id: d.id,
    platform: typeof data.platform === "string" ? data.platform : "",
    topic: typeof data.topic === "string" ? data.topic : "",
    date: typeof data.date === "string" ? data.date : "",
    time: typeof data.time === "string" ? data.time : "",
    status: (data.status as ContentStatus) ?? "draft",
    link: typeof data.link === "string" ? data.link : "",
    notes: typeof data.notes === "string" ? data.notes : "",
    createdAt: toDate(data.createdAt),
  };
}

export async function getContent(): Promise<ContentItem[]> {
  const snap = await getDocs(collection(db, COLLECTION));
  return snap.docs
    .map(mapDoc)
    .sort((a, b) => (b.date || "").localeCompare(a.date || ""));
}

export type ContentInput = {
  platform: string;
  topic: string;
  date: string;
  time: string;
  status: ContentStatus;
  link: string;
  notes: string;
};

export async function addContent(input: ContentInput): Promise<void> {
  await addDoc(collection(db, COLLECTION), {
    ...input,
    createdAt: serverTimestamp(),
  });
}

export async function updateContent(
  id: string,
  input: ContentInput,
): Promise<void> {
  await setDoc(doc(db, COLLECTION, id), { ...input }, { merge: true });
}

export async function deleteContent(id: string): Promise<void> {
  await deleteDoc(doc(db, COLLECTION, id));
}
