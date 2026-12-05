import { collection, getDocs } from "firebase/firestore";
import { db } from "./firebase";

export interface RosterUser {
  docId: string;
  email: string;
  username: string;
  department: string;
  photoURL: string;
}

function mapDoc(d: {
  id: string;
  data: () => Record<string, unknown>;
}): RosterUser {
  const data = d.data() as Record<string, unknown>;
  return {
    docId: d.id,
    email: typeof data.email === "string" ? data.email : "",
    username: typeof data.username === "string" ? data.username : "",
    department: typeof data.department === "string" ? data.department : "",
    photoURL: typeof data.photoURL === "string" ? data.photoURL : "",
  };
}

export async function getUsers(): Promise<RosterUser[]> {
  const snap = await getDocs(collection(db, "users"));
  return snap.docs
    .map(mapDoc)
    .sort((a, b) => a.username.localeCompare(b.username));
}
