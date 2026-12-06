import type { CarConfig } from "./configs";
import { FORECAST_DISCIPLINES, type TvsdSection } from "./tvsdTemplate";
import type { FieldStatus, TvsdDoc } from "./tvsd";

export interface Readiness {
  ready: number;
  total: number;
}

export function fieldReady(status: FieldStatus): boolean {
  return status === "done" || status === "estimate" || status === "na";
}

function sectionFieldCount(section: TvsdSection): number {
  return section.subsections.reduce((acc, sub) => acc + sub.fields.length, 0);
}

export function sectionReadiness(
  section: TvsdSection,
  values: TvsdDoc["values"],
  targets: TvsdDoc["targets"],
  forecast: TvsdDoc["forecast"],
): Readiness {
  let ready = 0;
  let total = sectionFieldCount(section);
  for (const sub of section.subsections) {
    for (const field of sub.fields) {
      if (fieldReady(values[field.id]?.status ?? "todo")) ready += 1;
    }
  }
  if (section.id === "targets") {
    total += targets.length;
    for (const target of targets) {
      if (target.title.trim() && target.description.trim()) ready += 1;
    }
  }
  if (section.id === "forecast") {
    total += FORECAST_DISCIPLINES.length;
    for (const discipline of FORECAST_DISCIPLINES) {
      if ((forecast[discipline.id]?.forecast ?? "").trim()) ready += 1;
    }
  }
  return { ready, total };
}

export function overallReadiness(
  sections: TvsdSection[],
  values: TvsdDoc["values"],
  targets: TvsdDoc["targets"],
  forecast: TvsdDoc["forecast"],
): Readiness {
  let ready = 0;
  let total = 0;
  for (const section of sections) {
    const r = sectionReadiness(section, values, targets, forecast);
    ready += r.ready;
    total += r.total;
  }
  return { ready, total };
}

export function tbdCount(values: TvsdDoc["values"]): number {
  return Object.values(values).filter((v) => v.status === "tbd").length;
}

export interface StaleRef {
  fieldId: string;
  paramId: string;
  side: "theoretical" | "real";
  liveValue: string;
  docValue: string;
}

export function staleRefs(
  values: TvsdDoc["values"],
  bothConfigs: { theoretical: CarConfig; real: CarConfig },
): StaleRef[] {
  const stale: StaleRef[] = [];
  for (const [fieldId, v] of Object.entries(values)) {
    if (!v.ref) continue;
    const docValue = v.value.trim();
    if (!docValue) continue;
    for (const side of ["theoretical", "real"] as const) {
      const liveValue = (
        bothConfigs[side].values[v.ref.paramId]?.value ?? ""
      ).trim();
      if (liveValue && docValue !== liveValue) {
        stale.push({
          fieldId,
          paramId: v.ref.paramId,
          side,
          liveValue,
          docValue,
        });
      }
    }
  }
  return stale;
}

export function unfinishedTargets(targets: TvsdDoc["targets"]): number {
  return targets.filter((t) => !(t.title.trim() && t.description.trim()))
    .length;
}
