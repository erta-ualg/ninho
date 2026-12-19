import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
  type DocumentData,
  type Timestamp,
} from "firebase/firestore";
import { db } from "./firebase";

const COLLECTION = "notes";

export type NoteScope = "personal" | "department" | "shared";

export interface Note {
  id: string;
  title: string;
  body: string;
  scope: NoteScope;
  ownerUsername: string;
  department: string;
  sharedWith: string[];
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface NoteInput {
  title: string;
  body: string;
  scope: NoteScope;
  department?: string;
  sharedWith?: string[];
}

function mapDoc(id: string, data: DocumentData): Note {
  const scope: NoteScope =
    data.scope === "department" || data.scope === "shared"
      ? data.scope
      : "personal";
  return {
    id,
    title: typeof data.title === "string" ? data.title : "",
    body: typeof data.body === "string" ? data.body : "",
    scope,
    ownerUsername:
      typeof data.ownerUsername === "string" ? data.ownerUsername : "",
    department: typeof data.department === "string" ? data.department : "",
    sharedWith: Array.isArray(data.sharedWith)
      ? data.sharedWith.filter((u): u is string => typeof u === "string")
      : [],
    createdAt: data.createdAt ?? null,
    updatedAt: data.updatedAt ?? null,
  };
}

/**
 * Load every note the caller may see: their personal notes, notes shared
 * with them, and their department's notes. Each audience is its own query so
 * the Firestore rules can mirror the same checks. Newest first.
 */
export async function getMyNotes(
  username: string,
  department: string,
): Promise<Note[]> {
  const col = collection(db, COLLECTION);
  const [personal, shared, dept] = await Promise.all([
    getDocs(
      query(
        col,
        where("scope", "==", "personal"),
        where("ownerUsername", "==", username),
      ),
    ),
    getDocs(
      query(
        col,
        where("scope", "==", "shared"),
        where("sharedWith", "array-contains", username),
      ),
    ),
    department
      ? getDocs(
          query(
            col,
            where("scope", "==", "department"),
            where("department", "==", department),
          ),
        )
      : Promise.resolve(null),
  ]);

  const byId = new Map<string, Note>();
  for (const snap of [personal, shared, dept]) {
    snap?.forEach((d) => byId.set(d.id, mapDoc(d.id, d.data())));
  }
  return [...byId.values()].sort(
    (a, b) => (b.updatedAt?.toMillis() ?? 0) - (a.updatedAt?.toMillis() ?? 0),
  );
}

/**
 * Create a note owned by `ownerUsername`. Returns the new document id.
 */
export async function addNote(
  ownerUsername: string,
  input: NoteInput,
): Promise<string> {
  const ref = await addDoc(collection(db, COLLECTION), {
    title: input.title,
    body: input.body,
    scope: input.scope,
    ownerUsername,
    department: input.department ?? "",
    sharedWith: input.sharedWith ?? [],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

/**
 * Update the editable fields of a note and bump updatedAt.
 */
export async function updateNote(
  id: string,
  changes: Partial<NoteInput>,
): Promise<void> {
  await updateDoc(doc(db, COLLECTION, id), {
    ...changes,
    updatedAt: serverTimestamp(),
  });
}

/**
 * Permanently delete a note.
 */
export async function deleteNote(id: string): Promise<void> {
  await deleteDoc(doc(db, COLLECTION, id));
}
