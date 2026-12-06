import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  where,
} from "firebase/firestore";
import { db } from "./firebase";
import type { Department } from "./auth";
import { upsertMember } from "./members";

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
    return AVATAR_HOST_SUFFIXES.some(
      (suffix) =>
        parsed.hostname.endsWith(suffix) &&
        parsed.hostname.length > suffix.length,
    )
      ? url
      : null;
  } catch {
    return null;
  }
}

export async function isUserApproved(
  email: string,
): Promise<{ approved: boolean; department?: Department }> {
  const snapshot = await getDoc(doc(db, "users", email.trim().toLowerCase()));
  if (!snapshot.exists()) return { approved: false };
  const data = snapshot.data();
  return {
    approved: true,
    department: data.department as Department | undefined,
  };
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
  const email = request.email.trim().toLowerCase();
  const status = await isUserApproved(email);
  if (status.approved) {
    throw new Error(
      `A user with email ${email} already exists with department ${status.department ?? "unknown"}. Discard this request.`,
    );
  }
  // Usernames key the members mirror and task attribution; a duplicate
  // would silently overwrite another member's mirror doc.
  const nameClash = await getDocs(
    query(collection(db, "users"), where("username", "==", username.trim())),
  );
  if (!nameClash.empty) {
    throw new Error(
      `The username ${username.trim()} is already taken by another team member. Choose a different one.`,
    );
  }
  await setDoc(
    doc(db, "users", email),
    {
      email,
      username: username.trim(),
      department,
      photoURL: request.photoURL,
      createdAt: serverTimestamp(),
    },
    { merge: true },
  );
  // Mirror the safe fields into members so assignment pickers can list this
  // member without exposing the roster's emails.
  await upsertMember({
    username: username.trim(),
    department,
    photoURL: request.photoURL,
  });
  await deleteDoc(doc(db, COLLECTION, request.id));
}

export async function deleteAccessRequest(id: string): Promise<void> {
  await deleteDoc(doc(db, COLLECTION, id));
}
