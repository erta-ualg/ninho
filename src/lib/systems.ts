import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "./firebase";

/**
 * A curated system completion target, seeded from the season Gantt schedule
 * (see scripts/import-systems.mjs). One document per system in `systems`,
 * keyed by a stable slug that doubles as the `system_status` report id.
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
