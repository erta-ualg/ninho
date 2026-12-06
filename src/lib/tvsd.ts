import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "./firebase";

export type FieldStatus = "done" | "tbd" | "estimate" | "na" | "todo";

export interface ConfigRef {
  paramId: string;
}

export interface TvsdValue {
  value: string;
  status: FieldStatus;
  ref?: ConfigRef;
}

export interface TvsdTarget {
  id: string;
  title: string;
  priority: 1 | 2 | 3;
  description: string;
}

export interface TvsdForecastRow {
  lastSeason: string;
  forecast: string;
  improvement: string;
}

export interface TvsdDoc {
  slug: string;
  name: string;
  values: Record<string, TvsdValue>;
  targets: TvsdTarget[];
  forecast: Record<string, TvsdForecastRow>;
  updatedAt: Date;
  updatedBy: string;
}

const TVSD_NAME = "TVSD 2026";

const STATUSES: FieldStatus[] = ["done", "tbd", "estimate", "na", "todo"];

function toStatus(value: unknown): FieldStatus {
  return typeof value === "string" && (STATUSES as string[]).includes(value)
    ? (value as FieldStatus)
    : "todo";
}

function toPriority(value: unknown): 1 | 2 | 3 {
  return value === 1 || value === 2 || value === 3 ? value : 2;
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

function emptyTvsd(): TvsdDoc {
  return {
    slug: "current",
    name: TVSD_NAME,
    values: {},
    targets: [],
    forecast: {},
    updatedAt: new Date(0),
    updatedBy: "",
  };
}

function mapDoc(d: {
  id: string;
  data: () => Record<string, unknown>;
}): TvsdDoc {
  const data = d.data();
  const values: Record<string, TvsdValue> = {};
  if (data.values && typeof data.values === "object") {
    for (const [key, v] of Object.entries(
      data.values as Record<string, unknown>,
    )) {
      const row = (v ?? {}) as {
        value?: unknown;
        status?: unknown;
        ref?: unknown;
      };
      const refRow = (row.ref ?? {}) as { paramId?: unknown };
      const paramId = toStr(refRow.paramId);
      values[key] = {
        value: toStr(row.value),
        status: toStatus(row.status),
        ...(paramId ? { ref: { paramId } } : {}),
      };
    }
  }
  const targets: TvsdTarget[] = Array.isArray(data.targets)
    ? (data.targets as unknown[]).flatMap((t) => {
        const row = (t ?? {}) as Record<string, unknown>;
        const id = toStr(row.id);
        if (!id) return [];
        return [
          {
            id,
            title: toStr(row.title),
            priority: toPriority(row.priority),
            description: toStr(row.description),
          },
        ];
      })
    : [];
  const forecast: Record<string, TvsdForecastRow> = {};
  if (data.forecast && typeof data.forecast === "object") {
    for (const [key, v] of Object.entries(
      data.forecast as Record<string, unknown>,
    )) {
      const row = (v ?? {}) as {
        lastSeason?: unknown;
        forecast?: unknown;
        improvement?: unknown;
      };
      forecast[key] = {
        lastSeason: toStr(row.lastSeason),
        forecast: toStr(row.forecast),
        improvement: toStr(row.improvement),
      };
    }
  }
  return {
    slug: "current",
    name: toStr(data.name) || TVSD_NAME,
    values,
    targets,
    forecast,
    updatedAt: toDate(data.updatedAt),
    updatedBy: toStr(data.updatedBy),
  };
}

export async function getTvsd(): Promise<TvsdDoc> {
  const snap = await getDoc(doc(db, "tvsd", "current"));
  return snap.exists() ? mapDoc(snap) : emptyTvsd();
}

export type TvsdPatch = {
  values?: Record<string, TvsdValue>;
  targets?: TvsdTarget[];
  forecast?: Record<string, TvsdForecastRow>;
};

export async function updateTvsd(
  patch: TvsdPatch,
  updatedBy: string,
): Promise<void> {
  const merged: Record<string, unknown> = {
    slug: "current",
    name: TVSD_NAME,
    updatedBy,
    updatedAt: serverTimestamp(),
  };
  if (patch.values !== undefined) merged.values = patch.values;
  if (patch.targets !== undefined) merged.targets = patch.targets;
  if (patch.forecast !== undefined) merged.forecast = patch.forecast;
  await setDoc(doc(db, "tvsd", "current"), merged, { merge: true });
}
