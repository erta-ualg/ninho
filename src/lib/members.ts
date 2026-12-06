import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  setDoc,
  writeBatch,
} from "firebase/firestore";
import { db } from "./firebase";

/**
 * Safe roster mirror used by assignment pickers. One doc per team member in
 * `members`, keyed by username, carrying exactly the three safe fields —
 * never an email. Readable by every team member; writable by admin
 * departments only (see the rules' /members block). Kept in sync by
 * mirroring the two `users` write sites (access approval, username change)
 * plus the roster page's "Sync members" repair action.
 */
export interface Member {
  username: string;
  /** Department key, e.g. "dynamics". */
  department: string;
  photoURL: string;
}

function mapDoc(d: {
  id: string;
  data: () => Record<string, unknown>;
}): Member {
  const data = d.data() as Record<string, unknown>;
  return {
    username: typeof data.username === "string" ? data.username : d.id,
    department: typeof data.department === "string" ? data.department : "",
    photoURL: typeof data.photoURL === "string" ? data.photoURL : "",
  };
}

/** Read the whole mirror, sorted by username. Team-readable. */
export async function getMembers(): Promise<Member[]> {
  const snap = await getDocs(collection(db, "members"));
  return snap.docs
    .map(mapDoc)
    .sort((a, b) => a.username.localeCompare(b.username));
}

/** Upsert one member doc, keyed by username. Writes exactly the three
 *  safe fields (plain set — the mirror is authoritative). */
export async function upsertMember(member: Member): Promise<void> {
  await setDoc(doc(db, "members", member.username), {
    username: member.username,
    department: member.department,
    photoURL: member.photoURL,
  });
}

/** Delete a member doc by username (username-change migration). */
export async function deleteMember(username: string): Promise<void> {
  await deleteDoc(doc(db, "members", username));
}

/**
 * Upsert every roster user as a member and prune members absent from the
 * roster, in a single Firestore batch. Users without a username are skipped
 * (their doc id is the email and there is nothing safe to key on yet).
 */
export async function syncMembers(
  users: Array<{ username: string; department: string; photoURL: string }>,
): Promise<void> {
  const existing = await getMembers();
  const wanted = new Map<
    string,
    { username: string; department: string; photoURL: string }
  >();
  for (const user of users) {
    if (user.username.trim() !== "") {
      wanted.set(user.username.trim(), user);
    }
  }
  const batch = writeBatch(db);
  for (const user of wanted.values()) {
    batch.set(doc(db, "members", user.username.trim()), {
      username: user.username.trim(),
      department: user.department,
      photoURL: user.photoURL,
    });
  }
  for (const member of existing) {
    if (!wanted.has(member.username)) {
      batch.delete(doc(db, "members", member.username));
    }
  }
  await batch.commit();
}
