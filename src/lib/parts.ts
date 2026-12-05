import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { db } from "./firebase";

export interface Part {
  id: string;
  displayName: string;
  system: string;
  system_code: string;
  weMade: boolean;
  supplier: string;
  material: string;
  cost_eur: number;
  weight_g: number;
  status: string;
  cad_url: string;
  rationale: string;
  qty_per_car: number;
  qty_spares: number;
  is_assembly: boolean;
  parent_assembly: string;
  processes: string[];
  fasteners: string[];
  datasheet_url: string;
  certifications: string[];
  serial_number: string;
  comments: string;
  cost_eur_total: number;
  fsg_part_no: string;
  assembly: string;
  sub_assembly: string;
  makebuy: string;
}

/**
 * One-shot fetch of all parts from Firestore, sorted by id for deterministic ordering.
 * Returns a plain array; callers can `await getParts()` e.g. in a useEffect or handler.
 */
export async function getParts(): Promise<Part[]> {
  const q = query(collection(db, "parts"), orderBy("id"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<Part, "id">),
  }));
}

/**
 * The editable fields for a part, as shown in the add/edit form.
 * `cost_eur_total` is derived (qty × unit) and not edited directly.
 */
export type PartInput = {
  displayName: string;
  system: string;
  system_code: string;
  supplier: string;
  material: string;
  cost_eur: number;
  weight_g: number;
  status: string;
  qty_per_car: number;
  qty_spares: number;
  assembly: string;
  sub_assembly: string;
  comments: string;
  fsg_part_no: string;
  serial_number: string;
  rationale: string;
  cad_url: string;
  datasheet_url: string;
  makebuy: string;
  processes: string[];
  fasteners: string[];
  certifications: string[];
};

/** Generate a sensible part id for a new part, e.g. FS26-SUS-001. */
export function nextPartId(systemCode: string, existingIds: string[]): string {
  const code = systemCode.trim().toUpperCase() || "GEN";
  const nums = existingIds
    .filter((id) => new RegExp(`^FS26-${code}-\\d+$`).test(id))
    .map((id) => parseInt(id.split("-")[2], 10))
    .filter((n) => Number.isFinite(n));
  const next = (nums.length ? Math.max(...nums) : 0) + 1;
  return `FS26-${code}-${String(next).padStart(3, "0")}`;
}

/** Create a new part. `id` is the document id (e.g. FS26-SUS-001). */
export async function addPart(id: string, input: PartInput): Promise<void> {
  const normalized = normalizePartInput(input);
  await setDoc(doc(db, "parts", id), {
    id,
    ...normalized,
    weMade: input.makebuy === "m",
    cost_eur_total:
      toFiniteNumber(normalized.qty_per_car) *
      toFiniteNumber(normalized.cost_eur),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

/** Update an existing part's editable fields. */
export async function updatePart(id: string, input: PartInput): Promise<void> {
  const normalized = normalizePartInput(input);
  await setDoc(
    doc(db, "parts", id),
    {
      ...normalized,
      weMade: input.makebuy === "m",
      cost_eur_total:
        toFiniteNumber(normalized.qty_per_car) *
        toFiniteNumber(normalized.cost_eur),
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
}

/** Delete a part. */
export async function deletePart(id: string): Promise<void> {
  await deleteDoc(doc(db, "parts", id));
}

/** Coerces to a finite number, falling back to 0 (rejects NaN and +-Infinity). */
function toFiniteNumber(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

/** Coerce the editable input to safe primitive values (no undefined). */
function normalizePartInput(input: PartInput): Record<string, unknown> {
  return {
    displayName: input.displayName.trim(),
    system: input.system.trim(),
    system_code: input.system_code.trim().toUpperCase(),
    supplier: input.supplier.trim(),
    material: input.material.trim(),
    cost_eur: toFiniteNumber(input.cost_eur),
    weight_g: toFiniteNumber(input.weight_g),
    status: input.status.trim(),
    qty_per_car: toFiniteNumber(input.qty_per_car),
    qty_spares: toFiniteNumber(input.qty_spares),
    assembly: input.assembly.trim(),
    sub_assembly: input.sub_assembly.trim(),
    comments: input.comments.trim(),
    fsg_part_no: input.fsg_part_no.trim(),
    serial_number: input.serial_number.trim(),
    rationale: input.rationale.trim(),
    cad_url: input.cad_url.trim(),
    datasheet_url: input.datasheet_url.trim(),
    makebuy: input.makebuy === "m" ? "m" : "b",
    processes: Array.isArray(input.processes) ? input.processes : [],
    fasteners: Array.isArray(input.fasteners) ? input.fasteners : [],
    certifications: Array.isArray(input.certifications)
      ? input.certifications
      : [],
  };
}
