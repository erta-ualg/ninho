import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut as fbSignOut,
  type User,
} from "firebase/auth";
import {
  collection,
  deleteField,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { auth, db } from "./firebase";
import { DEPARTMENT_SYSTEM_CODES } from "./departments";
import { deleteMember, upsertMember } from "./members";
import { normalizeLeadership, type LeadershipRole } from "./leadership";

export {
  isDepartmentLeader,
  isLeader,
  isTeamLeader,
  isTechnicalDirector,
} from "./leadership";
export type { LeadershipRole } from "./leadership";

/** Canonical department keys stored in the `users` collection. */
export type Department =
  | "dynamics"
  | "cha6aero"
  | "powtelec"
  | "software"
  | "teamleader"
  | "mechtechdir"
  | "electechdir"
  | "marketing"
  | "management";

/** Map a stored department to the app's route key (page key). */
export const DEPARTMENT_TO_PAGE: Record<Department, string> = {
  dynamics: "deps-dynamics",
  cha6aero: "deps-cha6aero",
  powtelec: "deps-powtelec",
  software: "deps-software",
  teamleader: "deps-software",
  mechtechdir: "deps-software",
  electechdir: "deps-software",
  marketing: "deps-marketing",
  management: "deps-management",
};

export interface UserProfile {
  uid: string;
  /** users doc id = the user's lowercase email (so rules can resolve the department). */
  docId: string;
  email: string;
  username: string;
  department: Department;
  /** Explicit roles, with legacy department values folded in by loadProfile. */
  leadership: LeadershipRole[];
}

/**
 * Validate a username: Pascal Case, no spaces.
 * e.g. "Bruno", "MariaSofia", "EngineerX" — first char uppercase, then letters/digits.
 */
export function isValidUsername(value: string): boolean {
  return /^[A-Z][A-Za-z0-9]*$/.test(value);
}

/** Human-readable explanation of the username format. */
export const USERNAME_RULES =
  "No spaces. Pascal Case — each word starts with a capital letter (e.g. BrunoFernandes).";

export type AuthStatus =
  | { state: "loading" }
  | { state: "signed-out" }
  | { state: "authorized"; user: User; profile: UserProfile }
  | { state: "rejected"; user: User };

export async function loadProfile(user: User): Promise<UserProfile | null> {
  const AUTH_LOG = "[auth]";
  console.log(
    `${AUTH_LOG} loadProfile() called for uid=${user.uid} email=${user.email ?? "(none)"}`,
  );
  try {
    // Users docs are keyed by the user's lowercase email, so rules can resolve
    // the department deterministically (rules cannot run collection queries).
    const email = (user.email ?? "").trim().toLowerCase();
    if (!email) {
      console.log(
        `${AUTH_LOG} signed-in user has no email — cannot match. Rejecting.`,
      );
      return null;
    }
    const snap = await getDoc(doc(db, "users", email));
    console.log(`${AUTH_LOG} users/${email} doc exists=${snap.exists()}`);
    if (!snap.exists()) {
      console.log(`${AUTH_LOG} no user doc found — user will be REJECTED`);
      return null;
    }
    const data = snap.data() as Record<string, unknown>;
    console.log(`${AUTH_LOG} user doc data:`, JSON.stringify(data));
    const department = data.department as Department;
    if (!Object.hasOwn(DEPARTMENT_TO_PAGE, department)) {
      console.log(
        `${AUTH_LOG} INVALID or missing department "${String(department)}" — valid values are: ${Object.keys(DEPARTMENT_TO_PAGE).join(", ")}. Rejecting.`,
      );
      return null;
    }
    const profile: UserProfile = {
      uid: user.uid,
      docId: email,
      email: user.email ?? "",
      username: typeof data.username === "string" ? data.username : "",
      department,
      leadership: normalizeLeadership(department, data.leadership),
    };
    console.log(`${AUTH_LOG} profile loaded OK:`, JSON.stringify(profile));
    return profile;
  } catch (err) {
    console.error(`${AUTH_LOG} loadProfile() threw:`, err);
    return null;
  }
}

export async function signInWithGoogle(): Promise<void> {
  const AUTH_LOG = "[auth]";
  console.log(`${AUTH_LOG} signInWithGoogle() called — opening Google popup`);
  try {
    const result = await signInWithPopup(auth, new GoogleAuthProvider());
    console.log(
      `${AUTH_LOG} signInWithPopup resolved. user=${result.user.uid} (${result.user.email})`,
    );
    console.log(
      `${AUTH_LOG} providerId = ${result.providerId}, operationType = ${result.operationType}`,
    );
  } catch (err) {
    console.error(`${AUTH_LOG} signInWithGoogle() FAILED:`, err);
    throw err;
  }
}

export async function signOut(): Promise<void> {
  const AUTH_LOG = "[auth]";
  console.log(`${AUTH_LOG} signOut() called`);
  try {
    await fbSignOut(auth);
    console.log(`${AUTH_LOG} signOut() completed`);
  } catch (err) {
    console.error(`${AUTH_LOG} signOut() FAILED:`, err);
    throw err;
  }
}

/** Update the signed-in user's username in their users/{docId} document.
 *  Also migrates the members mirror and re-points tasks assigned to the
 *  old username (task updates only enforce createdBy immutability). */
export async function updateUsername(
  docId: string,
  username: string,
): Promise<void> {
  const AUTH_LOG = "[auth]";
  console.log(
    `${AUTH_LOG} updateUsername(docId=${docId}, username=${username})`,
  );
  try {
    const before = await getDoc(doc(db, "users", docId));
    const oldData = before.data() as
      | { username?: unknown; department?: unknown; photoURL?: unknown }
      | undefined;
    const oldUsername =
      typeof oldData?.username === "string" ? oldData.username : "";
    const department =
      typeof oldData?.department === "string" ? oldData.department : "";
    const photoURL =
      typeof oldData?.photoURL === "string" ? oldData.photoURL : "";
    // Usernames key the members mirror and task attribution; a duplicate
    // would silently overwrite another member's mirror doc.
    if (username.trim() !== "" && username.trim() !== oldUsername) {
      const nameClash = await getDocs(
        query(
          collection(db, "users"),
          where("username", "==", username.trim()),
        ),
      );
      if (nameClash.docs.some((d) => d.id !== docId)) {
        throw new Error(
          `The username ${username.trim()} is already taken by another team member. Choose a different one.`,
        );
      }
    }
    await setDoc(doc(db, "users", docId), { username }, { merge: true });
    console.log(`${AUTH_LOG} users/${docId} username updated OK`);
    if (username.trim() !== "" && username.trim() !== oldUsername) {
      await upsertMember({
        username: username.trim(),
        department,
        photoURL,
      });
      if (oldUsername !== "") {
        try {
          await deleteMember(oldUsername);
        } catch (err) {
          // A missing old member doc is fine (mirror drift); anything else
          // is logged but must not fail the username change itself.
          console.warn(`${AUTH_LOG} members/${oldUsername} cleanup:`, err);
        }
        // Re-point tasks assigned to the old username — both field shapes:
        // the assignees array (current) and the legacy single assignee.
        // One update per doc: Firestore batches reject duplicate writes to
        // the same document.
        const [arraySnap, legacySnap] = await Promise.all([
          getDocs(
            query(
              collection(db, "tasks"),
              where("assignees", "array-contains", oldUsername),
            ),
          ),
          getDocs(
            query(
              collection(db, "tasks"),
              where("assignee", "==", oldUsername),
            ),
          ),
        ]);
        const touched = new Map<
          string,
          { ref: any; hasArray: boolean; hasLegacy: boolean; data: any }
        >();
        for (const taskDoc of arraySnap.docs) {
          touched.set(taskDoc.id, {
            ref: taskDoc.ref,
            hasArray: true,
            hasLegacy: false,
            data: taskDoc.data(),
          });
        }
        for (const taskDoc of legacySnap.docs) {
          const seen = touched.get(taskDoc.id);
          if (seen) {
            seen.hasLegacy = true;
          } else {
            touched.set(taskDoc.id, {
              ref: taskDoc.ref,
              hasArray: false,
              hasLegacy: true,
              data: taskDoc.data(),
            });
          }
        }
        if (touched.size > 0) {
          const batch = writeBatch(db);
          for (const { ref, hasArray, hasLegacy, data } of touched.values()) {
            const current: string[] = Array.isArray(data.assignees)
              ? (data.assignees as unknown[]).filter(
                  (name): name is string =>
                    typeof name === "string" && name !== "",
                )
              : [];
            const next: string[] = hasArray
              ? [
                  ...new Set(
                    current.map((name) =>
                      name === oldUsername ? username.trim() : name,
                    ),
                  ),
                ]
              : [username.trim()];
            const payload = hasLegacy
              ? { assignees: next, assignee: deleteField() }
              : { assignees: next };
            batch.update(ref, payload);
          }
          await batch.commit();
        }
      }
    }
  } catch (err) {
    console.error(`${AUTH_LOG} updateUsername() FAILED:`, err);
    throw err;
  }
}

/**
 * Admin access over engineering: every system, software reports, access
 * requests and the users roster emails. Software, Team Leader and the
 * Technical Directors have it.
 */
export function isAdmin(department: Department): boolean {
  return (
    department === "software" ||
    department === "teamleader" ||
    department === "mechtechdir" ||
    department === "electechdir"
  );
}

/** Full admin: everything isAdmin covers plus Marketing and Management tools. */
function hasAllAccess(department: Department): boolean {
  return department === "software" || department === "teamleader";
}

/** Whether a department may manage the tasks shown on a department page —
 *  exactly the gates the department cards use, shared with the task detail
 *  page so the affordances never diverge. */
export function canManageTasksOnPage(
  department: Department,
  pageKey: string,
): boolean {
  if (pageKey === "deps-management") {
    // Management's card: Management, Software, Team Leader (TDs excluded —
    // matches canEditManagement).
    return department === "management" || hasAllAccess(department);
  }
  if (pageKey === "deps-marketing") {
    // Marketing's card: Marketing, Software, Team Leader (TDs excluded —
    // matches deptEditsMarketing minus management).
    return department === "marketing" || hasAllAccess(department);
  }
  // Department pages: own department or admin (Software, Team Leader,
  // Technical Directors).
  return isAdmin(department) || DEPARTMENT_TO_PAGE[department] === pageKey;
}

/**
 * Whether a department may write a given system code.
 * Admin departments (see isAdmin) may write everything;
 * other departments only their owned codes.
 */
export function canWriteSystem(
  department: Department,
  systemCode: string,
): boolean {
  const allowed =
    isAdmin(department) ||
    (DEPARTMENT_SYSTEM_CODES[DEPARTMENT_TO_PAGE[department]]?.includes(
      systemCode,
    ) ??
      false);
  console.log(
    `[auth:perm] canWriteSystem(department=${department}, systemCode=${systemCode}) → ${allowed}`,
  );
  return allowed;
}

/** Whether the department may write software reports (admin only). */
export function canWriteSoftware(department: Department): boolean {
  const allowed = isAdmin(department);
  console.log(
    `[auth:perm] canWriteSoftware(department=${department}) → ${allowed}`,
  );
  return allowed;
}

/** Whether the department may write system completion reports at all. */
export function canWriteSystems(department: Department): boolean {
  const owned = DEPARTMENT_SYSTEM_CODES[DEPARTMENT_TO_PAGE[department]];
  const allowed = (owned?.length ?? 0) > 0 || isAdmin(department);
  console.log(
    `[auth:perm] canWriteSystems(department=${department}) → ${allowed} (owned=[${(owned ?? []).join(", ")}])`,
  );
  return allowed;
}

/** Whether the department may edit the Marketing tools
 *  (Marketing, Management, and all-access). */
export function canEditMarketing(department: Department): boolean {
  const allowed =
    department === "marketing" ||
    department === "management" ||
    hasAllAccess(department);
  console.log(
    `[auth:perm] canEditMarketing(department=${department}) → ${allowed}`,
  );
  return allowed;
}

/** Whether the department may edit Management tools — finance, milestones,
 *  and compliance (Management + all-access). */
export function canEditManagement(department: Department): boolean {
  const allowed = department === "management" || hasAllAccess(department);
  console.log(
    `[auth:perm] canEditManagement(department=${department}) → ${allowed}`,
  );
  return allowed;
}

/** Generate a random 6-digit access code using a CSPRNG (never Math.random). */
function generateCode(): string {
  const code = String(
    100000 + (crypto.getRandomValues(new Uint32Array(1))[0]! % 900000),
  );
  console.log(`[auth] generateCode() → ${code}`);
  return code;
}

/**
 * Record an access request for a rejected user so an admin can match
 * a caller's code to their email. Returns the 6-digit code to show them.
 */
export async function submitAccessRequest(
  email: string,
  uid: string,
  name = "",
  photoURL = "",
): Promise<string> {
  const AUTH_LOG = "[auth]";
  const code = generateCode();
  const docId = `${Date.now()}`;
  console.log(
    `${AUTH_LOG} submitAccessRequest(email=${email}, uid=${uid}) — code=${code}, docId=access_requests/${docId}`,
  );
  try {
    await setDoc(doc(db, "access_requests", docId), {
      code,
      email,
      uid,
      name,
      photoURL,
      createdAt: serverTimestamp(),
    });
    console.log(`${AUTH_LOG} access_requests/${docId} written OK`);
  } catch (err) {
    console.error(`${AUTH_LOG} submitAccessRequest() write FAILED:`, err);
    throw err;
  }
  return code;
}
