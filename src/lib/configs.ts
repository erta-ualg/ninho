import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "./firebase";

export type ConfigSlug = "theoretical" | "real";

export interface ConfigValue {
  value: string;
  note: string;
}

export interface ConfigExtra {
  id: string;
  name: string;
  unit: string;
  value: string;
  note: string;
}

export interface CarConfig {
  slug: ConfigSlug;
  name: string;
  values: Record<string, ConfigValue>;
  extras: ConfigExtra[];
  parts: string[];
  notes: string;
  updatedAt: Date;
  updatedBy: string;
}

export const CONFIG_NAMES: Record<ConfigSlug, string> = {
  theoretical: "Theoretical",
  real: "Real",
};

function emptyConfig(slug: ConfigSlug): CarConfig {
  return {
    slug,
    name: CONFIG_NAMES[slug],
    values: {},
    extras: [],
    parts: [],
    notes: "",
    updatedAt: new Date(0),
    updatedBy: "",
  };
}

function toStr(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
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

function mapDoc(d: {
  id: string;
  data: () => Record<string, unknown>;
}): CarConfig {
  const data = d.data();
  const slug: ConfigSlug = d.id === "real" ? "real" : "theoretical";
  const values: Record<string, ConfigValue> = {};
  if (data.values && typeof data.values === "object") {
    for (const [key, v] of Object.entries(
      data.values as Record<string, unknown>,
    )) {
      const row = (v ?? {}) as { value?: unknown; note?: unknown };
      values[key] = { value: toStr(row.value), note: toStr(row.note) };
    }
  }
  const extras: ConfigExtra[] = Array.isArray(data.extras)
    ? (data.extras as unknown[]).flatMap((e) => {
        const row = (e ?? {}) as Record<string, unknown>;
        const id = toStr(row.id);
        if (!id) return [];
        return [
          {
            id,
            name: toStr(row.name),
            unit: toStr(row.unit),
            value: toStr(row.value),
            note: toStr(row.note),
          },
        ];
      })
    : [];
  return {
    slug,
    name: toStr(data.name) || CONFIG_NAMES[slug],
    values,
    extras,
    parts: Array.isArray(data.parts)
      ? (data.parts as unknown[]).map(toStr).filter(Boolean)
      : [],
    notes: toStr(data.notes),
    updatedAt: toDate(data.updatedAt),
    updatedBy: toStr(data.updatedBy),
  };
}

export async function getConfig(slug: ConfigSlug): Promise<CarConfig> {
  const snap = await getDoc(doc(db, "configs", slug));
  return snap.exists() ? mapDoc(snap) : emptyConfig(slug);
}

export async function getBothConfigs(): Promise<{
  theoretical: CarConfig;
  real: CarConfig;
}> {
  const [theoretical, real] = await Promise.all([
    getConfig("theoretical"),
    getConfig("real"),
  ]);
  return { theoretical, real };
}

export type ConfigPatch = {
  values?: Record<string, ConfigValue>;
  extras?: ConfigExtra[];
  parts?: string[];
  notes?: string;
};

export async function updateConfig(
  slug: ConfigSlug,
  patch: ConfigPatch,
  updatedBy: string,
): Promise<void> {
  const merged: Record<string, unknown> = {
    slug,
    name: CONFIG_NAMES[slug],
    updatedBy,
    updatedAt: serverTimestamp(),
  };
  if (patch.values !== undefined) merged.values = patch.values;
  if (patch.extras !== undefined) merged.extras = patch.extras;
  if (patch.parts !== undefined) merged.parts = patch.parts;
  if (patch.notes !== undefined) merged.notes = patch.notes;
  await setDoc(doc(db, "configs", slug), merged, { merge: true });
}
