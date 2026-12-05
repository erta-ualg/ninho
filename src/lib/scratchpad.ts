import {
  doc,
  onSnapshot,
  getDoc,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "./firebase";

const COLLECTION = "scratchpads";

/**
 * Load a department's scratchpad text from Firestore.
 * Keyed by page route (e.g. 'deps-dynamics'). Returns '' if none stored.
 */
export async function getScratchpad(pageKey: string): Promise<string> {
  const snap = await getDoc(doc(db, COLLECTION, pageKey));
  if (!snap.exists()) return "";
  const data = snap.data() as Record<string, unknown>;
  return typeof data.text === "string" ? data.text : "";
}

/**
 * Persist a department's scratchpad. Writes with merge so partial docs are safe.
 */
export async function saveScratchpad(
  pageKey: string,
  text: string,
): Promise<void> {
  await setDoc(
    doc(db, COLLECTION, pageKey),
    { text, updatedAt: serverTimestamp() },
    { merge: true },
  );
}

/**
 * Subscribe to a page's scratchpad text. Calls onText with the current text
 * ('' if none stored / on error), then again on every change.
 * Returns an unsubscribe function for the Firestore listener.
 */
export function subscribeScratchpad(
  pageKey: string,
  onText: (text: string) => void,
  onError?: () => void,
): () => void {
  return onSnapshot(
    doc(db, COLLECTION, pageKey),
    (snap) => {
      if (!snap.exists()) {
        onText("");
        return;
      }
      const data = snap.data() as Record<string, unknown>;
      onText(typeof data.text === "string" ? data.text : "");
    },
    () => {
      if (onError) {
        onError();
        return;
      }
      onText("");
    },
  );
}
