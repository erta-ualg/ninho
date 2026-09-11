import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { db } from "./firebase";
import type { Department } from "./auth";

export interface AccessRequest {
  id: string;
  code: string;
  email: string;
  uid: string;
  name: string;
  photoURL: string;
  createdAt: Date;
}

const COLLECTION = "access_requests";

const AVATAR_HOST_SUFFIXES = ["googleusercontent.com", "gstatic.com"];

export function safePhotoUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" || parsed.username || parsed.password) {
      return null;
    }
    return AVATAR_HOST_SUFFIXES.some((suffix) =>
      parsed.hostname.endsWith(suffix) && parsed.hostname.length > suffix.length,
    )
      ? url
      : null;
  } catch {
    return null;
  }
}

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

function mapRequest(d: {
  id: string;
  data: () => Record<string, unknown>;
}): AccessRequest {
  const data = d.data();
  return {
    id: d.id,
    code: typeof data.code === "string" ? data.code : "",
    email: typeof data.email === "string" ? data.email : "",
    uid: typeof data.uid === "string" ? data.uid : "",
    name: typeof data.name === "string" ? data.name : "",
    photoURL: typeof data.photoURL === "string" ? data.photoURL : "",
    createdAt: toDate(data.createdAt),
  };
}

export async function getAccessRequests(): Promise<AccessRequest[]> {
  const snapshot = await getDocs(collection(db, COLLECTION));
  return snapshot.docs
    .map(mapRequest)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

export async function approveAccessRequest(
  request: AccessRequest,
  username: string,
  department: Department,
): Promise<void> {
  await setDoc(
    doc(db, "users", request.email.trim().toLowerCase()),
    {
      email: request.email.trim().toLowerCase(),
      username: username.trim(),
      department,
      photoURL: request.photoURL,
      createdAt: serverTimestamp(),
    },
    { merge: true },
  );
  await deleteDoc(doc(db, COLLECTION, request.id));
}

export async function deleteAccessRequest(id: string): Promise<void> {
  await deleteDoc(doc(db, COLLECTION, id));
}
