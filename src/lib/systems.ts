import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "./firebase";

/**
 * Reportable systems the departments file completion reports against. One
 * document per system in `systems`, keyed by a stable slug that doubles as
 * the `system_status` report id. Maintained in-app by Technical Directors
 * and up (docs/superpowers/specs/2026-11-17-td-system-categories-design.md).
 */
export interface SystemDefinition {
  /** Slug; also the document id in `systems` and `system_status`. */
  code: string;
  /** Department route key, e.g. "deps-dynamics". */
  department: string;
  label: string;
  /** Planned window (YYYY-MM-DD), owned by the plan rather than the reporter. */
  startDate: string;
  endDate: string;
  /** Display order within the department. */
  order: number;
}

/**
 * Read the curated system list for one department, in plan order.
 *
 * The list used to be derived from the parts `system_code`s; it now comes from
 * the team leader's Gantt export so departments report against the season plan.
 */
export async function getSystems(
  department: string,
): Promise<SystemDefinition[]> {
  const snap = await getDocs(
    query(collection(db, "systems"), where("department", "==", department)),
  );
  return snap.docs
    .map((doc) => {
      const data = doc.data() as Record<string, unknown>;
      return {
        code: doc.id,
        department:
          typeof data.department === "string" ? data.department : department,
        label: typeof data.label === "string" ? data.label : doc.id,
        startDate: typeof data.startDate === "string" ? data.startDate : "",
        endDate: typeof data.endDate === "string" ? data.endDate : "",
        order: typeof data.order === "number" ? data.order : 0,
      };
    })
    .sort((a, b) => a.order - b.order || a.label.localeCompare(b.label));
}

/**
 * Slug from a label: lowercase, diacritics folded, runs of
 * non-alphanumerics collapsed to single dashes, trimmed.
 */
export function slugifyLabel(label: string): string {
  return label
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Department slug prefixes. The Firestore rules let non-admin members file
 * system_status reports only against codes matching their department's
 * prefix regex (dyn-.* / (cha|aero)-.* / (powt|elec)-.*), so every generated
 * code MUST carry its department's prefix to be reportable by that
 * department's members. Software has no prefix (its reporters are admins).
 */
const DEPARTMENT_SLUG_PREFIXES: Record<string, string> = {
  "deps-dynamics": "dyn-",
  "deps-cha6aero": "cha-",
  "deps-powtelec": "powt-",
};

/**
 * Create a system for `department` (page key, e.g. "deps-dynamics") at
 * display position `order`. The code is the department's prefix followed by
 * a unique slug of the label; an existing doc is never overwritten —
 * collisions append -2, -3, …. Returns the generated code.
 */
export async function createSystem(input: {
  department: string;
  label: string;
  startDate: string;
  endDate: string;
  order: number;
}): Promise<string> {
  const prefix = DEPARTMENT_SLUG_PREFIXES[input.department] ?? "";
  const base = prefix + (slugifyLabel(input.label) || "system");
  let code = base;
  for (let n = 2; ; n++) {
    const snap = await getDoc(doc(db, "systems", code));
    if (!snap.exists()) break;
    code = `${base}-${n}`;
  }
  await setDoc(doc(db, "systems", code), {
    department: input.department,
    label: input.label.trim(),
    startDate: input.startDate,
    endDate: input.endDate,
    order: input.order,
  });
  return code;
}

/** Update an existing system's display fields; `code` is immutable.
 *  updateDoc (not setDoc-merge) so editing a concurrently deleted system
 *  fails loudly instead of resurrecting a partial, invisible doc. */
export async function updateSystem(input: {
  code: string;
  label: string;
  startDate: string;
  endDate: string;
}): Promise<void> {
  await updateDoc(doc(db, "systems", input.code), {
    label: input.label.trim(),
    startDate: input.startDate,
    endDate: input.endDate,
  });
}

/**
 * Delete a system definition. Filed `system_status` reports are
 * intentionally left orphaned: they disappear from the app (which renders
 * from the `systems` list) but remain recoverable in Firestore.
 */
export async function deleteSystem(code: string): Promise<void> {
  await deleteDoc(doc(db, "systems", code));
}
