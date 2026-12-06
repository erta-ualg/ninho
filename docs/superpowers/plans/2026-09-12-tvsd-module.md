# TVSD Module Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the TVSD (Technical Vehicle System Documentation) into an in-app authoring workspace mirroring the real FSG26 submission (`real_tvsd_example.md`), with per-field readiness tracking and live config references.

**Architecture:** A code-seeded template (`tvsdTemplate.ts`) mirrors the real TVSD's section skeleton. A single Firestore doc `tvsd/current` stores values, targets (goals), and the performance forecast. Pure readiness/staleness logic (`tvsdReadiness.ts`) computes submission readiness and detects stale config-ref values against the existing Theoretical/Real configs. One page (`TvsdPage.tsx`, route `tvsd`) renders read + edit modes with a readiness banner.

**Tech Stack:** React 19, TypeScript, Firebase (Firestore v9), daisyUI v5, oxlint.

## Global Constraints

- No test runner in the repo. Per-task verification: `npm run build` (must pass) and `npm run lint` (oxlint, must add NO new warnings — pre-existing warnings in reui-gantt-*, button.tsx, authContext.tsx are acceptable).
- tsconfig: `noUnusedLocals`, `noUnusedParameters`, `verbatimModuleSyntax`, `erasableSyntaxOnly` ON. No `any`. No comments unless the why is non-obvious.
- New lib/page files: no semicolons, single quotes, 2-space indent. Existing-file edits (App.tsx, Sidebar.tsx, AboutPage.tsx) keep the file's existing style (semicolons, double quotes).
- Committed files end with a trailing newline.
- Config param id for torsional stiffness is `fr.torsionalStiffness` (NOT `su.*`). Config param id for battery voltage is `et.batteryVoltage`. Verified in `src/lib/configTemplate.ts`.
- The `configs` collection documents are `configs/theoretical` and `configs/real`; `getBothConfigs()` returns `{ theoretical: CarConfig; real: CarConfig }`. `CarConfig.values` is `Record<string, { value: string; note: string }>`.
- `useAuth()` returns `{ status, refreshProfile }`; on `state === 'authorized'`, `profile.username` is the editor's username.
- Real TVSD reference document: `real_tvsd_example.md` at repo root (do not modify; it is reference material, NOT seeded into the app).

---

### Task 1: TVSD spec template

**Files:**

- Create: `src/lib/tvsdTemplate.ts`

**Interfaces:**

- Consumes: nothing (pure data module).
- Produces: `TvsdFieldKind`, `TvsdField { id, label, kind, refParamId? }`, `TvsdSubsection { id, label, fields }`, `TvsdSection { id, label, subsections }`, `ForecastDiscipline { id, label }`, `FORECAST_DISCIPLINES`, `TVSD_TEMPLATE: TvsdSection[]`, `getTvsdSections()`, `getTvsdFields()`, `findTvsdField(id)`.

- [ ] **Step 1: Create the template module**

Create `src/lib/tvsdTemplate.ts` with exactly this content:

```ts
export type TvsdFieldKind = "text" | "narrative" | "config-ref";

export interface TvsdField {
  id: string;
  label: string;
  kind: TvsdFieldKind;
  refParamId?: string;
}

export interface TvsdSubsection {
  id: string;
  label: string;
  fields: TvsdField[];
}

export interface TvsdSection {
  id: string;
  label: string;
  subsections: TvsdSubsection[];
}

export interface ForecastDiscipline {
  id: string;
  label: string;
}

const f = (
  id: string,
  label: string,
  kind: TvsdFieldKind = "text",
  refParamId?: string,
): TvsdField =>
  refParamId ? { id, label, kind, refParamId } : { id, label, kind };

export const FORECAST_DISCIPLINES: ForecastDiscipline[] = [
  { id: "autoX", label: "AutoX" },
  { id: "dvAutoX", label: "DV AutoX" },
  { id: "acceleration", label: "Acceleration" },
  { id: "dvAcceleration", label: "DV Acceleration" },
  { id: "skidpad", label: "Skidpad" },
  { id: "dvSkidpad", label: "DV Skidpad" },
  { id: "endurance", label: "Endurance" },
];

export const TVSD_TEMPLATE: TvsdSection[] = [
  {
    id: "general",
    label: "General Information",
    subsections: [
      {
        id: "general",
        label: "",
        fields: [
          f("team", "Team"),
          f("university", "University"),
          f("carNumber", "Car number"),
          f("teamPage", "Team page"),
          f("releaser", "Releaser"),
          f("date", "Date"),
        ],
      },
    ],
  },
  {
    id: "targets",
    label: "Targets",
    subsections: [
      {
        id: "targets",
        label: "",
        fields: [f("targetsNarrative", "Subsystem breakdown", "narrative")],
      },
    ],
  },
  {
    id: "forecast",
    label: "Performance Forecast",
    subsections: [{ id: "forecast", label: "", fields: [] }],
  },
  {
    id: "mechanical",
    label: "Mechanical / Structural Engineering",
    subsections: [
      {
        id: "chassis",
        label: "Chassis & Primary Structure",
        fields: [
          f("chassisConstruction", "Chassis construction"),
          f("bareFrameWeight", "Bare frame weight"),
          f(
            "torsionalStiffness",
            "Chassis torsional stiffness",
            "config-ref",
            "fr.torsionalStiffness",
          ),
          f("crushZoneMaterial", "Crush zone material"),
          f("feaStack", "Primary FEA/CAE stack"),
          f("chassisNarrative", "Design trade-off", "narrative"),
        ],
      },
      {
        id: "aero",
        label: "Aerodynamics & Attachments",
        fields: [
          f("aeroPackageMass", "Aero package mass"),
          f("frontWingMounting", "Front wing mounting strategy"),
          f("underbodyAttachment", "Underbody / diffuser attachment"),
          f("aeroNarrative", "Design trade-off", "narrative"),
        ],
      },
    ],
  },
  {
    id: "driver",
    label: "Driver Interface",
    subsections: [
      {
        id: "controls",
        label: "Controls & Displays",
        fields: [
          f("steeringWheelControls", "Steering wheel controls"),
          f("driverInfoSystem", "Primary driver information system"),
          f("criticalInfo", "Critical info displayed"),
          f("pedalCharacteristics", "Pedal characteristics"),
          f("controlsNarrative", "Interface design balance", "narrative"),
        ],
      },
      {
        id: "ergonomics",
        label: "Ergonomics & Safety Integration",
        fields: [
          f("pedalBoxAdjustability", "Pedal box adjustability"),
          f("seatIntegration", "Seat integration"),
          f("driverVisibility", "Driver visibility"),
          f("steeringWheel", "Steering wheel"),
        ],
      },
    ],
  },
  {
    id: "tractive",
    label: "Tractive System",
    subsections: [
      {
        id: "accumulator",
        label: "Accumulator & Cooling",
        fields: [
          f("accumulatorCell", "Accumulator cell"),
          f(
            "voltage",
            "Voltage (nominal / max)",
            "config-ref",
            "et.batteryVoltage",
          ),
          f("usableEnergy", "Usable energy capacity"),
          f("peakDischargeRegen", "Peak discharge / regen power"),
          f("coolingLayout", "Cooling system layout"),
          f("coolantFlow", "Nominal coolant flow rate"),
          f("accumulatorNarrative", "Design trade-off", "narrative"),
        ],
      },
      {
        id: "drivetrain",
        label: "Motor, Gearbox & Inverter",
        fields: [
          f("motorConfig", "Motor configuration"),
          f("motorPeakPower", "Motor type & peak power"),
          f("gearbox", "Gearbox"),
          f("inverter", "Inverter"),
          f("switchingFreq", "Switching frequency"),
        ],
      },
    ],
  },
  {
    id: "lv",
    label: "LV-Electrics / Electronics",
    subsections: [
      {
        id: "power",
        label: "Power & Distribution",
        fields: [
          f("lvBattery", "LV battery"),
          f("powerDistribution", "Power distribution"),
          f("harnessMass", "Wiring harness mass"),
          f("connectors", "Primary connectors"),
          f("peakLoad", "Peak load"),
          f(
            "powerNarrative",
            "Electrical architecture & reliability",
            "narrative",
          ),
        ],
      },
      {
        id: "safety",
        label: "Safety & Control",
        fields: [
          f("keyControlUnits", "Key control units"),
          f("commProtocols", "Key communication protocols"),
          f("criticalSensor", "Critical sensor"),
        ],
      },
    ],
  },
  {
    id: "performance",
    label: "Vehicle Performance",
    subsections: [
      {
        id: "performance",
        label: "",
        fields: [
          f("performancePrioritisation", "Performance prioritisation"),
          f("torqueControl", "Torque control strategy"),
          f("suspensionType", "Suspension type (F/R)"),
          f("steeringSystem", "Steering system"),
          f("lockToLock", "Steering lock-to-lock"),
          f("damperType", "Damper type"),
          f("brakeSystem", "Brake system"),
          f("brakeDiscs", "Brake discs"),
          f("tire", "Tire"),
          f(
            "performanceNarrative",
            "Simulation & test correlation",
            "narrative",
          ),
        ],
      },
    ],
  },
  {
    id: "software",
    label: "Software",
    subsections: [
      {
        id: "software",
        label: "",
        fields: [
          f("vcuUpdateRate", "VCU update rate"),
          f("dataLogging", "Data logging"),
          f("telemetryMethod", "Telemetry method"),
          f("cicdPipeline", "CI/CD pipeline"),
          f("safetyMechanisms", "Primary safety mechanisms"),
          f(
            "softwareNarrative",
            "Software functional safety & robustness",
            "narrative",
          ),
        ],
      },
    ],
  },
  {
    id: "autonomous",
    label: "Autonomous Functionality",
    subsections: [
      {
        id: "autonomous",
        label: "",
        fields: [f("notApplicable", "Autonomous functionality")],
      },
    ],
  },
];

export function getTvsdSections(): TvsdSection[] {
  return TVSD_TEMPLATE;
}

export function getTvsdFields(): TvsdField[] {
  return TVSD_TEMPLATE.flatMap((section) =>
    section.subsections.flatMap((sub) => sub.fields),
  );
}

export function findTvsdField(id: string): TvsdField | undefined {
  return getTvsdFields().find((field) => field.id === id);
}
```

- [ ] **Step 2: Verify build + lint**

Run from repo root:
`npm run build` → must succeed (only the pre-existing chunk-size warning).
`npm run lint` → must show no new warnings (the new file is not imported yet, so oxlint won't lint it — note that in the report).

- [ ] **Step 3: Self-review**

Confirm the file matches the code above exactly; all 10 sections present in order (general, targets, forecast, mechanical, driver, tractive, lv, performance, software, autonomous); config-ref fields reference exactly `fr.torsionalStiffness` and `et.batteryVoltage`; the file ends with a trailing newline; `git status` shows only this new file.

- [ ] **Step 4: Commit**

```bash
git add src/lib/tvsdTemplate.ts
git commit -m "feat: add code-seeded TVSD spec template"
```

---

### Task 2: TVSD Firestore data layer

**Files:**

- Create: `src/lib/tvsd.ts`

**Interfaces:**

- Consumes: `db` from `./firebase`. Template types from Task 1 are NOT needed here (values are keyed by field id strings; the template stays the render-time source of structure).
- Produces: `FieldStatus = 'done' | 'tbd' | 'estimate' | 'na' | 'todo'`, `ConfigRef { paramId }`, `TvsdValue { value, status, ref? }`, `TvsdTarget { id, title, priority: 1|2|3, description }`, `TvsdForecastRow { lastSeason, forecast, improvement }`, `TvsdDoc`, `TvsdPatch`, `getTvsd()`, `updateTvsd(patch, updatedBy)`.

- [ ] **Step 1: Create the data layer**

Create `src/lib/tvsd.ts` with exactly this content:

```ts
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
```

- [ ] **Step 2: Verify build + lint**

Run from repo root:
`npm run build` → must succeed.
`npm run lint` → must show no new warnings.

- [ ] **Step 3: Self-review**

Confirm the file matches; statuses coerce to the union (anything else → `todo`); priority coerce to `1|2|3` (anything else → `2`); `getTvsd` returns an empty default (NOT null) for a missing doc; `updateTvsd` merges per-field so partial saves don't clobber; file ends with trailing newline; `git status` shows only this new file.

- [ ] **Step 4: Commit**

```bash
git add src/lib/tvsd.ts
git commit -m "feat: add TVSD Firestore data layer"
```

---

### Task 3: Readiness & staleness pure logic

**Files:**

- Create: `src/lib/tvsdReadiness.ts`

**Interfaces:**

- Consumes: `FieldStatus`, `TvsdDoc` types from `./tvsd`; `FORECAST_DISCIPLINES`, `TvsdSection` from `./tvsdTemplate`; `CarConfig` type from `./configs`.
- Produces: `Readiness { ready, total }`, `fieldReady(status)`, `sectionReadiness(section, values, targets, forecast)`, `overallReadiness(sections, values, targets, forecast)`, `tbdCount(values)`, `StaleRef`, `staleRefs(values, bothConfigs)`, `unfinishedTargets(targets)`.

- [ ] **Step 1: Write the algorithm check (throwaway)**

Create `C:\Users\Zinix\AppData\Local\Temp\opencode\tvsd_readiness_check.mjs` with exactly this content (self-contained — replicates the pure math inline so it runs without bundling):

```js
function fieldReady(status) {
  return status === "done" || status === "estimate" || status === "na";
}

const disciplines = [
  "autoX",
  "dvAutoX",
  "acceleration",
  "dvAcceleration",
  "skidpad",
  "dvSkidpad",
  "endurance",
];

const template = [
  {
    id: "general",
    subsections: [
      {
        fields: [
          "team",
          "university",
          "carNumber",
          "teamPage",
          "releaser",
          "date",
        ],
      },
    ],
  },
  { id: "targets", subsections: [{ fields: ["targetsNarrative"] }] },
  { id: "forecast", subsections: [{ fields: [] }] },
  {
    id: "mechanical",
    subsections: [
      {
        fields: [
          "chassisConstruction",
          "bareFrameWeight",
          "torsionalStiffness",
          "crushZoneMaterial",
          "feaStack",
          "chassisNarrative",
        ],
      },
      {
        fields: [
          "aeroPackageMass",
          "frontWingMounting",
          "underbodyAttachment",
          "aeroNarrative",
        ],
      },
    ],
  },
  {
    id: "driver",
    subsections: [
      {
        fields: [
          "steeringWheelControls",
          "driverInfoSystem",
          "criticalInfo",
          "pedalCharacteristics",
          "controlsNarrative",
        ],
      },
      {
        fields: [
          "pedalBoxAdjustability",
          "seatIntegration",
          "driverVisibility",
          "steeringWheel",
        ],
      },
    ],
  },
  {
    id: "tractive",
    subsections: [
      {
        fields: [
          "accumulatorCell",
          "voltage",
          "usableEnergy",
          "peakDischargeRegen",
          "coolingLayout",
          "coolantFlow",
          "accumulatorNarrative",
        ],
      },
      {
        fields: [
          "motorConfig",
          "motorPeakPower",
          "gearbox",
          "inverter",
          "switchingFreq",
        ],
      },
    ],
  },
  {
    id: "lv",
    subsections: [
      {
        fields: [
          "lvBattery",
          "powerDistribution",
          "harnessMass",
          "connectors",
          "peakLoad",
          "powerNarrative",
        ],
      },
      { fields: ["keyControlUnits", "commProtocols", "criticalSensor"] },
    ],
  },
  {
    id: "performance",
    subsections: [
      {
        fields: [
          "performancePrioritisation",
          "torqueControl",
          "suspensionType",
          "steeringSystem",
          "lockToLock",
          "damperType",
          "brakeSystem",
          "brakeDiscs",
          "tire",
          "performanceNarrative",
        ],
      },
    ],
  },
  {
    id: "software",
    subsections: [
      {
        fields: [
          "vcuUpdateRate",
          "dataLogging",
          "telemetryMethod",
          "cicdPipeline",
          "safetyMechanisms",
          "softwareNarrative",
        ],
      },
    ],
  },
  { id: "autonomous", subsections: [{ fields: ["notApplicable"] }] },
];

function sectionReadiness(section, values, targets, forecast) {
  let ready = 0;
  let total = section.subsections.reduce(
    (acc, sub) => acc + sub.fields.length,
    0,
  );
  for (const sub of section.subsections) {
    for (const field of sub.fields) {
      if (fieldReady(values[field]?.status ?? "todo")) ready += 1;
    }
  }
  if (section.id === "targets") {
    total += targets.length;
    for (const t of targets)
      if (t.title.trim() && t.description.trim()) ready += 1;
  }
  if (section.id === "forecast") {
    total += disciplines.length;
    for (const d of disciplines)
      if ((forecast[d]?.forecast ?? "").trim()) ready += 1;
  }
  return { ready, total };
}

function overallReadiness(sections, values, targets, forecast) {
  let ready = 0;
  let total = 0;
  for (const section of sections) {
    const r = sectionReadiness(section, values, targets, forecast);
    ready += r.ready;
    total += r.total;
  }
  return { ready, total };
}

function staleRefs(values, both) {
  const stale = [];
  for (const [fieldId, v] of Object.entries(values)) {
    if (!v.ref) continue;
    const docValue = v.value.trim();
    if (!docValue) continue;
    for (const side of ["theoretical", "real"]) {
      const liveValue = (both[side].values[v.ref.paramId]?.value ?? "").trim();
      if (liveValue && docValue !== liveValue)
        stale.push({
          fieldId,
          paramId: v.ref.paramId,
          side,
          liveValue,
          docValue,
        });
    }
  }
  return stale;
}

function unfinishedTargets(targets) {
  return targets.filter((t) => !(t.title.trim() && t.description.trim()))
    .length;
}

const assert = (cond, msg) => {
  if (!cond) {
    console.error("FAIL:", msg);
    process.exit(1);
  }
  console.log("ok:", msg);
};

const empty = overallReadiness(template, {}, [], {});
assert(empty.ready === 0, `empty skeleton has 0 ready (got ${empty.ready})`);
assert(
  empty.total === 64,
  `empty skeleton total is 64 template fields (got ${empty.total})`,
);

const allDone = {};
for (const section of template)
  for (const sub of section.subsections)
    for (const field of sub.fields)
      allDone[field] = { value: "x", status: "done" };
const targets = [
  { title: "a", description: "b" },
  { title: "c", description: "d" },
];
const forecast = {};
for (const d of disciplines) forecast[d] = { forecast: "0s" };
const full = overallReadiness(template, allDone, targets, forecast);
assert(
  full.ready === full.total,
  `all-ready matches total (${full.ready}/${full.total})`,
);
assert(
  full.total === 73,
  `full total is 64 + 2 targets + 7 disciplines = 73 (got ${full.total})`,
);

assert(fieldReady("done") === true, "done is ready");
assert(fieldReady("estimate") === true, "estimate is ready");
assert(fieldReady("na") === true, "na is ready");
assert(fieldReady("tbd") === false, "tbd is not ready");
assert(fieldReady("todo") === false, "todo is not ready");

const both = {
  theoretical: {
    values: { "fr.torsionalStiffness": { value: "1200 Nm/deg" } },
  },
  real: { values: { "fr.torsionalStiffness": { value: "1100 Nm/deg" } } },
};
const s1 = staleRefs(
  { tor: { value: "1200 Nm/deg", ref: { paramId: "fr.torsionalStiffness" } } },
  both,
);
assert(
  s1.length === 1 && s1[0].side === "real",
  "doc matching theo is stale only on real side",
);
const s2 = staleRefs(
  { tor: { value: "999 Nm/deg", ref: { paramId: "fr.torsionalStiffness" } } },
  both,
);
assert(s2.length === 2, "doc matching neither side is stale on both sides");
const s3 = staleRefs(
  { tor: { value: "", ref: { paramId: "fr.torsionalStiffness" } } },
  both,
);
assert(s3.length === 0, "empty doc value is not stale");
const s4 = staleRefs({ other: { value: "x" } }, both);
assert(s4.length === 0, "no ref means not stale");

assert(
  unfinishedTargets([{ title: "a", description: "" }]) === 1,
  "target with empty description is unfinished",
);
assert(
  unfinishedTargets([{ title: "a", description: "b" }]) === 0,
  "complete target is finished",
);

console.log("ALL TVSD READINESS CHECKS PASSED");
```

- [ ] **Step 2: Run the check to verify it passes**

Run: `node C:\Users\Zinix\AppData\Local\Temp\opencode\tvsd_readiness_check.mjs`
Expected: all `ok:` lines, ending with `ALL TVSD READINESS CHECKS PASSED`. If any assert fails, fix the script's expected values only if the math itself is wrong — the script replicates the target implementation, so a failure means the intended logic is inconsistent; reconcile before proceeding.

- [ ] **Step 3: Create the readiness module**

Create `src/lib/tvsdReadiness.ts` with exactly this content (mirrors the verified script):

```ts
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
```

- [ ] **Step 4: Delete the throwaway check**

Delete `C:\Users\Zinix\AppData\Local\Temp\opencode\tvsd_readiness_check.mjs`. It must NOT be committed.

- [ ] **Step 5: Verify build + lint**

Run from repo root:
`npm run build` → must succeed.
`npm run lint` → must show no new warnings.

- [ ] **Step 6: Self-review**

Confirm the module mirrors the verified script exactly; `fieldReady` maps the 5 statuses correctly; `sectionReadiness` adds targets only for the `targets` section and disciplines only for the `forecast` section; `staleRefs` returns the union of both sides and skips empty doc values; file ends with trailing newline; `git status` shows only this new file.

- [ ] **Step 7: Commit**

```bash
git add src/lib/tvsdReadiness.ts
git commit -m "feat: add TVSD readiness and staleness logic"
```

---

### Task 4: Firestore rules

**Files:**

- Modify: `firestore.rules` (insert block after the `configs` block at lines 157-163)

**Interfaces:**

- Consumes: existing helpers `isTeamMember()` (defined ~line 30).
- Produces: a `tvsd` collection match block.

- [ ] **Step 1: Insert the tvsd block**

Read `firestore.rules` and insert this block immediately AFTER the `configs` match block (currently lines 157-163), keeping the file's comment-banner style:

```
    // ---------------------------------------------------------------
    // TVSD (team members only — roster-gated reads and writes)
    // ---------------------------------------------------------------
    match /tvsd/{docId} {
      allow read: if isTeamMember();
      allow write: if isTeamMember();
    }
```

- [ ] **Step 2: Verify the diff**

Run `git diff firestore.rules` — confirm ONLY the new tvsd block was added (plus, if the file previously lacked a trailing newline, a one-line trailing-newline fix on the final brace is acceptable). No existing collection rules changed.

- [ ] **Step 3: Self-review**

Confirm the helper name `isTeamMember()` already exists in the file and is reused; braces balance; block sits after `configs`, before `outreach`. Note: `.rules` files are not compiled by build/lint — this diff-self-review is the verification.

- [ ] **Step 4: Commit**

```bash
git add firestore.rules
git commit -m "feat: allow team members to read and edit the TVSD"
```

---

### Task 5: TvsdPage — read mode

**Files:**

- Create: `src/pages/tvsd/TvsdPage.tsx`

**Interfaces:**

- Consumes: `getTvsd`, `FieldStatus`, `TvsdDoc` from `../../lib/tvsd`; `FORECAST_DISCIPLINES`, `TVSD_TEMPLATE`, `TvsdField` from `../../lib/tvsdTemplate`; `getBothConfigs`, `CarConfig` from `../../lib/configs`; `overallReadiness`, `sectionReadiness`, `staleRefs`, `tbdCount`, `unfinishedTargets` from `../../lib/tvsdReadiness`. NOTE: `useAuth`/`username` are NOT needed in read mode (they arrive in Task 6 where `save()` needs them) — do not import them here (`noUnusedLocals` is ON).
- Produces: a default-exported `TvsdPage` component with read mode fully rendered, an `editing` state, an Edit button that flips it, and a minimal placeholder edit branch (replaced in Task 6). The route wiring is Task 7 — do NOT touch App.tsx here.

- [ ] **Step 1: Create the read-mode page**

Create `src/pages/tvsd/TvsdPage.tsx` with exactly this content. This file uses no semicolons, single quotes, 2-space indent:

```tsx
import { useCallback, useEffect, useMemo, useState } from "react";
import { getTvsd, type FieldStatus, type TvsdDoc } from "../../lib/tvsd";
import {
  FORECAST_DISCIPLINES,
  TVSD_TEMPLATE,
  type TvsdField,
} from "../../lib/tvsdTemplate";
import { getBothConfigs, type CarConfig } from "../../lib/configs";
import {
  overallReadiness,
  sectionReadiness,
  staleRefs,
  tbdCount,
  unfinishedTargets,
} from "../../lib/tvsdReadiness";

function formatDate(d: Date): string {
  if (d.getTime() === 0) return "";
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function statusBadgeClass(status: FieldStatus): string {
  switch (status) {
    case "done":
      return "badge-success";
    case "estimate":
      return "badge-warning";
    case "tbd":
      return "badge-error";
    case "na":
      return "badge-neutral";
    case "todo":
      return "badge-ghost";
  }
}

function pct(ready: number, total: number): number {
  return total === 0 ? 0 : Math.round((ready / total) * 100);
}

export default function TvsdPage() {
  const [tvsd, setTvsd] = useState<TvsdDoc | null>(null);
  const [both, setBoth] = useState<{
    theoretical: CarConfig;
    real: CarConfig;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);

  const load = useCallback((isCancelled?: () => boolean) => {
    setLoading(true);
    setError(null);
    Promise.all([getTvsd(), getBothConfigs()])
      .then(([doc, cfg]) => {
        if (isCancelled?.()) return;
        setTvsd(doc);
        setBoth(cfg);
        setLoading(false);
      })
      .catch((err) => {
        if (isCancelled?.()) return;
        setError(err instanceof Error ? err.message : String(err));
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    let cancelled = false;
    load(() => cancelled);
    return () => {
      cancelled = true;
    };
  }, [load]);

  const overall = useMemo(
    () =>
      tvsd
        ? overallReadiness(
            TVSD_TEMPLATE,
            tvsd.values,
            tvsd.targets,
            tvsd.forecast,
          )
        : { ready: 0, total: 0 },
    [tvsd],
  );
  const sectionStats = useMemo(() => {
    if (!tvsd) return [];
    return TVSD_TEMPLATE.map((section) => ({
      section,
      ...sectionReadiness(section, tvsd.values, tvsd.targets, tvsd.forecast),
    }));
  }, [tvsd]);
  const tbd = useMemo(() => (tvsd ? tbdCount(tvsd.values) : 0), [tvsd]);
  const stale = useMemo(
    () => (tvsd && both ? staleRefs(tvsd.values, both) : []),
    [tvsd, both],
  );
  const unfinished = useMemo(
    () => (tvsd ? unfinishedTargets(tvsd.targets) : 0),
    [tvsd],
  );

  function liveValue(field: TvsdField, side: "theoretical" | "real"): string {
    if (!both || !field.refParamId) return "";
    return (both[side].values[field.refParamId]?.value ?? "").trim();
  }

  function isStale(field: TvsdField, side: "theoretical" | "real"): boolean {
    if (!tvsd) return false;
    const docValue = (tvsd.values[field.id]?.value ?? "").trim();
    const live = liveValue(field, side);
    return Boolean(docValue && live && docValue !== live);
  }

  function renderRefChips(field: TvsdField) {
    if (field.kind !== "config-ref" || !field.refParamId) return null;
    return (
      <div className="mt-1 flex flex-wrap gap-2">
        {(["theoretical", "real"] as const).map((side) => {
          const live = liveValue(field, side);
          const staleSide = isStale(field, side);
          return (
            <span
              key={side}
              className={
                "badge badge-sm font-mono " +
                (staleSide ? "badge-warning" : "badge-ghost")
              }
              title={
                staleSide
                  ? "Stale — config value changed"
                  : `${side} config value`
              }
            >
              {side === "theoretical" ? "Theo" : "Real"}: {live || "—"}
            </span>
          );
        })}
      </div>
    );
  }

  if (loading) {
    return (
      <div className="max-w-full space-y-6">
        <div className="flex items-center gap-3">
          <h1 className="text-3xl font-bold">TVSD</h1>
          <div className="badge badge-outline badge-success">
            Technical Vehicle System Documentation
          </div>
        </div>
        <div className="card bg-base-100 border border-base-300 rounded-box">
          <div className="card-body">
            <span className="loading loading-spinner loading-md" />
            <p className="text-sm text-base-content/70">Loading TVSD…</p>
          </div>
        </div>
      </div>
    );
  }

  if (error || !tvsd) {
    return (
      <div className="max-w-full space-y-6">
        <h1 className="text-3xl font-bold">TVSD</h1>
        <div className="alert alert-error">
          <span>Failed to load TVSD: {error}</span>
        </div>
      </div>
    );
  }

  const updatedByLine = tvsd.updatedBy
    ? `${tvsd.updatedBy}${formatDate(tvsd.updatedAt) ? ` · ${formatDate(tvsd.updatedAt)}` : ""}`
    : "no updates yet";

  if (!editing) {
    return (
      <div className="max-w-full space-y-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold">{tvsd.name}</h1>
            <div className="badge badge-outline badge-success">TVSD</div>
          </div>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => setEditing(true)}
          >
            Edit
          </button>
        </div>

        <div className="flex flex-wrap gap-2 text-sm text-base-content/70">
          <span>
            <span className="font-mono">Last update:</span> {updatedByLine}
          </span>
        </div>

        <div className="card bg-base-100 border border-base-300 rounded-box">
          <div className="card-body">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <div>
                <div className="text-3xl font-bold">
                  {pct(overall.ready, overall.total)}%
                </div>
                <div className="text-xs text-base-content/60">
                  {overall.ready}/{overall.total} fields ready
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {sectionStats.map(({ section, ready, total }) => (
                  <span
                    key={section.id}
                    className="badge badge-outline badge-neutral font-mono"
                  >
                    {section.label}: {pct(ready, total)}%
                  </span>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                {tbd > 0 && (
                  <span className="badge badge-error">{tbd} TBD</span>
                )}
                {stale.length > 0 && (
                  <span className="badge badge-warning">
                    {stale.length} stale
                  </span>
                )}
                {unfinished > 0 && (
                  <span className="badge badge-neutral">
                    {unfinished} targets
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          {TVSD_TEMPLATE.map((section) => (
            <div
              key={section.id}
              className="card bg-base-100 border border-base-300 rounded-box"
            >
              <div className="card-body">
                <h2 className="card-title text-lg">{section.label}</h2>

                {section.id === "forecast" ? (
                  <div className="overflow-x-auto mt-2">
                    <table className="table table-sm">
                      <thead>
                        <tr>
                          <th>Discipline</th>
                          <th>Last season</th>
                          <th>2026 forecast</th>
                          <th>Improvement</th>
                        </tr>
                      </thead>
                      <tbody>
                        {FORECAST_DISCIPLINES.map((discipline) => {
                          const row = tvsd.forecast[discipline.id];
                          return (
                            <tr key={discipline.id}>
                              <td className="font-medium">
                                {discipline.label}
                              </td>
                              <td className="font-mono text-sm">
                                {row?.lastSeason || (
                                  <span className="text-base-content/40">
                                    —
                                  </span>
                                )}
                              </td>
                              <td className="font-mono text-sm">
                                {row?.forecast || (
                                  <span className="text-base-content/40">
                                    —
                                  </span>
                                )}
                              </td>
                              <td className="font-mono text-sm">
                                {row?.improvement || (
                                  <span className="text-base-content/40">
                                    —
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {section.subsections.map((sub) => (
                      <div key={sub.id}>
                        {sub.label && (
                          <h3 className="text-sm font-semibold text-base-content/70">
                            {sub.label}
                          </h3>
                        )}
                        {section.id === "targets" && (
                          <div className="mt-2 space-y-3">
                            {tvsd.targets.length === 0 ? (
                              <p className="text-sm text-base-content/60">
                                No targets yet.
                              </p>
                            ) : (
                              tvsd.targets.map((target) => (
                                <div
                                  key={target.id}
                                  className="rounded-box border border-base-200 p-3"
                                >
                                  <div className="flex items-center gap-2">
                                    <span className="badge badge-ghost badge-sm font-mono">
                                      Prio {target.priority}
                                    </span>
                                    <span className="text-sm font-semibold">
                                      {target.title || "—"}
                                    </span>
                                  </div>
                                  {target.description && (
                                    <p className="mt-1 text-sm text-base-content/70">
                                      {target.description}
                                    </p>
                                  )}
                                </div>
                              ))
                            )}
                          </div>
                        )}
                        <ul className="mt-2 divide-y divide-base-200">
                          {sub.fields.map((field) => {
                            const entry = tvsd.values[field.id];
                            const value = entry?.value ?? "";
                            const status = entry?.status ?? "todo";
                            const isNarrative = field.kind === "narrative";
                            return (
                              <li
                                key={field.id}
                                className="flex items-start justify-between gap-4 py-2.5"
                              >
                                <div className="min-w-0">
                                  <div className="text-sm font-medium">
                                    {field.label}
                                  </div>
                                  {isNarrative ? (
                                    value ? (
                                      <p className="mt-0.5 whitespace-pre-wrap text-sm text-base-content/70">
                                        {value}
                                      </p>
                                    ) : (
                                      <p className="text-sm text-base-content/40">
                                        —
                                      </p>
                                    )
                                  ) : (
                                    <div className="font-mono text-sm text-base-content">
                                      {value ? (
                                        value
                                      ) : (
                                        <span className="text-base-content/40">
                                          —
                                        </span>
                                      )}
                                    </div>
                                  )}
                                  {renderRefChips(field)}
                                </div>
                                <span
                                  className={
                                    "badge badge-sm " + statusBadgeClass(status)
                                  }
                                >
                                  {status}
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-full space-y-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="flex items-center gap-3">
          <h1 className="text-3xl font-bold">{tvsd.name}</h1>
          <div className="badge badge-outline badge-success">TVSD</div>
        </div>
        <button
          className="btn btn-ghost btn-sm"
          onClick={() => setEditing(false)}
        >
          Cancel
        </button>
      </div>
      <div className="alert alert-info">
        <span>Edit mode ships in the next task.</span>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verify build + lint**

Run from repo root:
`npm run build` → must succeed.
`npm run lint` → must show no new warnings.

- [ ] **Step 3: Boot smoke (if able)**

Optional: start `npm run dev` and load `http://localhost:5173/#/tvsd` via the webapp-testing skill's `with_server.py` (route isn't wired until Task 7, so the app will redirect to home — a boot without console errors is acceptable; note it). If you can't run it, say so in the report.

- [ ] **Step 4: Self-review**

Confirm the file matches; every import is used; hooks are all unconditional (no early return before them); read mode renders forecast as a table, targets as a list, config-ref fields with Theo/Real chips; the edit branch is the minimal placeholder (no Save handler yet); file ends with trailing newline; `git status` shows only this new file.

- [ ] **Step 5: Commit**

```bash
git add src/pages/tvsd/TvsdPage.tsx
git commit -m "feat: render TVSD report read mode with readiness banner"
```

---

### Task 6: TvsdPage — edit mode

**Files:**

- Modify: `src/pages/tvsd/TvsdPage.tsx` (add draft state + handlers, replace the placeholder edit branch)

**Interfaces:**

- Consumes: `getTvsdFields` (add to the tvsdTemplate import), `updateTvsd`, `FieldStatus`, `TvsdTarget`, `TvsdValue`, `TvsdForecastRow` (add to the tvsd import). Everything else already imported in Task 5.
- Produces: the complete edit mode — inline value inputs, per-field status select, narrative textareas, targets editor, forecast table editor, config-ref sync buttons, Save/Cancel with `saving` state.

- [ ] **Step 1: Update the imports**

In `src/pages/tvsd/TvsdPage.tsx`, add the `useAuth` import at the top and change the two import statements:

Add at the very top, above the `import { useCallback... }` line:

```tsx
import { useAuth } from "../../lib/authContext";
```

From:

```tsx
import { getTvsd, type FieldStatus, type TvsdDoc } from "../../lib/tvsd";
import {
  FORECAST_DISCIPLINES,
  TVSD_TEMPLATE,
  type TvsdField,
} from "../../lib/tvsdTemplate";
```

To:

```tsx
import {
  getTvsd,
  updateTvsd,
  type FieldStatus,
  type TvsdDoc,
  type TvsdForecastRow,
  type TvsdTarget,
  type TvsdValue,
} from "../../lib/tvsd";
import {
  FORECAST_DISCIPLINES,
  TVSD_TEMPLATE,
  getTvsdFields,
  type TvsdField,
} from "../../lib/tvsdTemplate";
```

- [ ] **Step 2: Add the auth + draft state**

Add the `auth`/`username` lines and the draft state right after the existing `const [editing, setEditing] = useState(false)`:

```tsx
const auth = useAuth();
const username = auth.state === "authorized" ? auth.profile.username : "";
const [saving, setSaving] = useState(false);
const [draftValues, setDraftValues] = useState<Record<string, TvsdValue>>({});
const [draftTargets, setDraftTargets] = useState<TvsdTarget[]>([]);
const [draftForecast, setDraftForecast] = useState<
  Record<string, TvsdForecastRow>
>({});
```

- [ ] **Step 3: Add the handlers**

Add these functions right after the `renderRefChips` function (before the `if (loading)` return):

```tsx
function startEditing() {
  if (!tvsd) return;
  setDraftValues(
    Object.fromEntries(
      getTvsdFields().map((field) => {
        const existing = tvsd.values[field.id];
        const base: TvsdValue = existing
          ? { ...existing }
          : { value: "", status: "todo" };
        if (field.kind === "config-ref" && field.refParamId) {
          base.ref = { paramId: field.refParamId };
        }
        return [field.id, base];
      }),
    ),
  );
  setDraftTargets(tvsd.targets.map((t) => ({ ...t })));
  setDraftForecast(
    Object.fromEntries(
      Object.entries(tvsd.forecast).map(([k, v]) => [k, { ...v }]),
    ),
  );
  setEditing(true);
}

function setDraftValue(id: string, field: "value" | "status", value: string) {
  setDraftValues((prev) => {
    const cur = prev[id] ?? { value: "", status: "todo" };
    if (field === "status")
      return { ...prev, [id]: { ...cur, status: value as FieldStatus } };
    return { ...prev, [id]: { ...cur, value } };
  });
}

function setTarget(id: string, field: "title" | "description", value: string) {
  setDraftTargets((prev) =>
    prev.map((t) => (t.id === id ? { ...t, [field]: value } : t)),
  );
}

function setTargetPriority(id: string, value: string) {
  const priority = Number(value) as 1 | 2 | 3;
  setDraftTargets((prev) =>
    prev.map((t) => (t.id === id ? { ...t, priority } : t)),
  );
}

function addTarget() {
  setDraftTargets((prev) => [
    ...prev,
    {
      id: `target-${Date.now()}-${prev.length}`,
      title: "",
      priority: 1,
      description: "",
    },
  ]);
}

function removeTarget(id: string) {
  setDraftTargets((prev) => prev.filter((t) => t.id !== id));
}

function setForecast(
  id: string,
  field: "lastSeason" | "forecast" | "improvement",
  value: string,
) {
  setDraftForecast((prev) => ({
    ...prev,
    [id]: {
      ...(prev[id] ?? { lastSeason: "", forecast: "", improvement: "" }),
      [field]: value,
    },
  }));
}

function draftIsStale(field: TvsdField, side: "theoretical" | "real"): boolean {
  const docValue = (draftValues[field.id]?.value ?? "").trim();
  const live = liveValue(field, side);
  return Boolean(docValue && live && docValue !== live);
}

function syncRef(field: TvsdField, side: "theoretical" | "real") {
  if (!both || !field.refParamId) return;
  const live = (both[side].values[field.refParamId]?.value ?? "").trim();
  if (!live) return;
  setDraftValues((prev) => {
    const cur = prev[field.id] ?? { value: "", status: "todo" };
    return { ...prev, [field.id]: { ...cur, value: live } };
  });
}

async function save() {
  if (!tvsd) return;
  if (!username) {
    setError("You must have a username set in your profile before saving.");
    return;
  }
  setSaving(true);
  setError(null);
  try {
    await updateTvsd(
      { values: draftValues, targets: draftTargets, forecast: draftForecast },
      username,
    );
    setEditing(false);
    setSaving(false);
    load();
  } catch (err) {
    setError(err instanceof Error ? err.message : String(err));
    setSaving(false);
  }
}
```

- [ ] **Step 4: Wire the Edit button**

In the read-mode branch, change the Edit button's onClick from `onClick={() => setEditing(true)}` to `onClick={startEditing}`.

- [ ] **Step 5: Replace the placeholder edit branch**

Replace the entire Task-5 placeholder edit return (the final `return (...)` with the `Cancel` button and the `alert alert-info` block) with exactly this:

```tsx
return (
  <div className="max-w-full space-y-6">
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <div className="flex items-center gap-3">
        <h1 className="text-3xl font-bold">{tvsd.name}</h1>
        <div className="badge badge-outline badge-success">TVSD</div>
      </div>
      <div className="flex items-center gap-2">
        <button
          className="btn btn-primary btn-sm"
          onClick={() => void save()}
          disabled={saving}
        >
          {saving && <span className="loading loading-spinner loading-xs" />}
          Save
        </button>
        <button
          className="btn btn-ghost btn-sm"
          onClick={() => setEditing(false)}
          disabled={saving}
        >
          Cancel
        </button>
      </div>
    </div>

    {error && (
      <div className="alert alert-error">
        <span>Failed to save: {error}</span>
      </div>
    )}

    <div className="space-y-6">
      {TVSD_TEMPLATE.map((section) => (
        <div
          key={section.id}
          className="card bg-base-100 border border-base-300 rounded-box"
        >
          <div className="card-body">
            <h2 className="card-title text-lg">{section.label}</h2>

            {section.id === "forecast" ? (
              <div className="overflow-x-auto mt-2">
                <table className="table table-sm">
                  <thead>
                    <tr>
                      <th>Discipline</th>
                      <th>Last season</th>
                      <th>2026 forecast</th>
                      <th>Improvement</th>
                    </tr>
                  </thead>
                  <tbody>
                    {FORECAST_DISCIPLINES.map((discipline) => {
                      const row = draftForecast[discipline.id] ?? {
                        lastSeason: "",
                        forecast: "",
                        improvement: "",
                      };
                      return (
                        <tr key={discipline.id}>
                          <td className="font-medium">{discipline.label}</td>
                          <td>
                            <input
                              type="text"
                              className="input input-bordered input-sm w-full"
                              placeholder="—"
                              value={row.lastSeason}
                              onChange={(e) =>
                                setForecast(
                                  discipline.id,
                                  "lastSeason",
                                  e.target.value,
                                )
                              }
                            />
                          </td>
                          <td>
                            <input
                              type="text"
                              className="input input-bordered input-sm w-full"
                              placeholder="—"
                              value={row.forecast}
                              onChange={(e) =>
                                setForecast(
                                  discipline.id,
                                  "forecast",
                                  e.target.value,
                                )
                              }
                            />
                          </td>
                          <td>
                            <input
                              type="text"
                              className="input input-bordered input-sm w-full"
                              placeholder="—"
                              value={row.improvement}
                              onChange={(e) =>
                                setForecast(
                                  discipline.id,
                                  "improvement",
                                  e.target.value,
                                )
                              }
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="space-y-4">
                {section.subsections.map((sub) => (
                  <div key={sub.id}>
                    {sub.label && (
                      <h3 className="text-sm font-semibold text-base-content/70">
                        {sub.label}
                      </h3>
                    )}
                    {section.id === "targets" && (
                      <div className="mt-2 space-y-3">
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-sm font-semibold">Goals</span>
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={addTarget}
                          >
                            Add goal
                          </button>
                        </div>
                        {draftTargets.length === 0 ? (
                          <p className="text-sm text-base-content/60">
                            No goals yet.
                          </p>
                        ) : (
                          draftTargets.map((target) => (
                            <div
                              key={target.id}
                              className="space-y-2 rounded-box border border-base-200 p-3"
                            >
                              <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
                                <input
                                  type="text"
                                  className="input input-bordered input-sm"
                                  placeholder="Goal title"
                                  value={target.title}
                                  onChange={(e) =>
                                    setTarget(
                                      target.id,
                                      "title",
                                      e.target.value,
                                    )
                                  }
                                />
                                <select
                                  className="select select-bordered select-sm w-32"
                                  value={target.priority}
                                  onChange={(e) =>
                                    setTargetPriority(target.id, e.target.value)
                                  }
                                >
                                  <option value={1}>Prio 1</option>
                                  <option value={2}>Prio 2</option>
                                  <option value={3}>Prio 3</option>
                                </select>
                              </div>
                              <input
                                type="text"
                                className="input input-bordered input-sm w-full"
                                placeholder="Description"
                                value={target.description}
                                onChange={(e) =>
                                  setTarget(
                                    target.id,
                                    "description",
                                    e.target.value,
                                  )
                                }
                              />
                              <button
                                className="btn btn-ghost btn-xs text-error"
                                onClick={() => removeTarget(target.id)}
                              >
                                Remove
                              </button>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                    <ul className="mt-2 divide-y divide-base-200">
                      {sub.fields.map((field) => {
                        const entry = draftValues[field.id] ?? {
                          value: "",
                          status: "todo",
                        };
                        return (
                          <li key={field.id} className="py-2.5">
                            <div className="flex items-start justify-between gap-4">
                              <div className="min-w-0 flex-1">
                                <div className="text-sm font-medium">
                                  {field.label}
                                </div>
                                {field.kind === "narrative" ? (
                                  <textarea
                                    className="textarea textarea-bordered w-full mt-1"
                                    rows={4}
                                    placeholder="Free-form narrative…"
                                    value={entry.value}
                                    onChange={(e) =>
                                      setDraftValue(
                                        field.id,
                                        "value",
                                        e.target.value,
                                      )
                                    }
                                  />
                                ) : (
                                  <input
                                    type="text"
                                    className="input input-bordered input-sm w-full max-w-md mt-1"
                                    placeholder="Value"
                                    value={entry.value}
                                    onChange={(e) =>
                                      setDraftValue(
                                        field.id,
                                        "value",
                                        e.target.value,
                                      )
                                    }
                                  />
                                )}
                                {field.kind === "config-ref" &&
                                  field.refParamId && (
                                    <div className="mt-1 flex flex-wrap items-center gap-2">
                                      {(["theoretical", "real"] as const).map(
                                        (side) => {
                                          const live = liveValue(field, side);
                                          const staleSide = draftIsStale(
                                            field,
                                            side,
                                          );
                                          return (
                                            <div
                                              key={side}
                                              className="flex items-center gap-1"
                                            >
                                              <span
                                                className={
                                                  "badge badge-sm font-mono " +
                                                  (staleSide
                                                    ? "badge-warning"
                                                    : "badge-ghost")
                                                }
                                              >
                                                {side === "theoretical"
                                                  ? "Theo"
                                                  : "Real"}
                                                : {live || "—"}
                                              </span>
                                              {live && staleSide && (
                                                <button
                                                  className="btn btn-ghost btn-xs"
                                                  onClick={() =>
                                                    syncRef(field, side)
                                                  }
                                                  title="Sync config value into field"
                                                >
                                                  sync
                                                </button>
                                              )}
                                            </div>
                                          );
                                        },
                                      )}
                                    </div>
                                  )}
                              </div>
                              <select
                                className="select select-bordered select-sm"
                                value={entry.status}
                                onChange={(e) =>
                                  setDraftValue(
                                    field.id,
                                    "status",
                                    e.target.value,
                                  )
                                }
                              >
                                <option value="done">Done</option>
                                <option value="tbd">TBD</option>
                                <option value="estimate">Estimate</option>
                                <option value="na">N/A</option>
                                <option value="todo">Todo</option>
                              </select>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  </div>
);
```

- [ ] **Step 6: Verify build + lint**

Run from repo root:
`npm run build` → must succeed.
`npm run lint` → must show no new warnings. Watch specifically for `rules-of-hooks` (all hooks must stay unconditional at the top — the draft state additions are at the top, and the early returns still come after all hooks) and `no-unused-vars`.

- [ ] **Step 7: Boot smoke (if able)**

Same as Task 5: load `#/tvsd` (route still not wired; shell boot acceptable). If you can't run it, say so.

- [ ] **Step 8: Self-review**

Confirm: Edit → `startEditing` seeds drafts for EVERY template field (config-ref fields get their `ref` from the template), targets/forecast copy; Cancel discards without writing; Save writes the full draft then re-loads; `saving` disables both buttons; `save` shows an error alert when `username` is empty instead of silently no-oping; sync writes the tapped side's live value into the draft (last-tapped side wins) and the stale badge clears once the draft text matches; `git status` shows only this one file changed.

- [ ] **Step 9: Commit**

```bash
git add src/pages/tvsd/TvsdPage.tsx
git commit -m "feat: add TVSD inline edit mode with config-ref sync"
```

---

### Task 7: Route, sidebar, and About wiring

**Files:**

- Modify: `src/App.tsx` (import + `isValidPage` ~line 49 + `pageToCrumbs` + render block ~line 329)
- Modify: `src/components/Sidebar.tsx` (TVSD entry after the Configs `</details>` at line 245 + new `DocumentIcon`)
- Modify: `src/pages/about/AboutPage.tsx` (HUBS array)

**Interfaces:**

- Consumes: `TvsdPage` from Task 5/6 (default export, no props).
- Produces: route `tvsd` reachable as `#/tvsd`, sidebar `TVSD` entry, About hub row.

- [ ] **Step 1: App.tsx — import + valid page + crumbs + render**

Edit `src/App.tsx` (this file uses semicolons and double quotes — keep the existing style):

1. After the `import ComparePage from "./pages/configs/ComparePage";` line, add:

```tsx
import TvsdPage from "./pages/tvsd/TvsdPage";
```

2. In `isValidPage`, after `"config-compare",` add:

```tsx
    "tvsd",
```

3. In `pageToCrumbs`, after the `config-compare` case (which ends with `];`), add:

```tsx
    case "tvsd":
      return [{ label: "Home", navigate: "home" }, { label: "TVSD" }];
```

4. In the render block, after `{page === "config-compare" && <ComparePage />}`, add:

```tsx
{
  page === "tvsd" && <TvsdPage />;
}
```

- [ ] **Step 2: Sidebar.tsx — entry + icon**

Edit `src/components/Sidebar.tsx`:

1. After the Configs `<details>` closing `</li>` (the one ending at line 245), insert this new entry before the Parts `<li>`:

```tsx
<li className={"rounded-box " + (page === "tvsd" ? "menu-active" : "")}>
  <button
    className="transition-all duration-200"
    onClick={() => onNavigate("tvsd")}
  >
    <DocumentIcon /> TVSD
  </button>
</li>
```

2. Add a `DocumentIcon` component near the other icons (after the `TimelineIcon` function). Match the file's icon style:

```tsx
function DocumentIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      strokeLinejoin="round"
      strokeLinecap="round"
      strokeWidth="2"
      fill="none"
      stroke="currentColor"
      className="size-4"
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M14 2v6h6" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
    </svg>
  );
}
```

- [ ] **Step 3: AboutPage.tsx — hub row**

Edit `src/pages/about/AboutPage.tsx` (this file uses single quotes, no semicolons). In the `HUBS` array, after the `config-compare` row, add:

```tsx
  { page: 'tvsd', label: 'TVSD', detail: 'Submission document & readiness' },
```

- [ ] **Step 4: Verify build + lint**

Run from repo root:
`npm run build` → must succeed.
`npm run lint` → must show no new warnings.

- [ ] **Step 5: Boot smoke**

Start `npm run dev` and load `http://localhost:5173/#/tvsd` via the webapp-testing skill's `with_server.py`. Expected: the app boots, the hash stays `#/tvsd` (no redirect to home), no console errors; the page shows the auth shell (real data needs a signed-in session). Also load `#/config-theoretical` to confirm ConfigPage still resolves.

- [ ] **Step 6: Self-review**

`git diff` shows exactly the three files; `tvsd` is in `isValidPage` so the hash isn't rejected; the crumbs case exists; the render condition is an exact-equality match so unknown `tvsd-*` prefixes can't reach the page; the sidebar entry highlights on `page === "tvsd"`; the About row is the only AboutPage change; trailing newlines preserved.

- [ ] **Step 7: Commit**

```bash
git add src/App.tsx src/components/Sidebar.tsx src/pages/about/AboutPage.tsx
git commit -m "feat: route and navigate to the TVSD page"
```

---

### Task 8: Wiki + final verification

**Files:**

- Modify: `meganinho.wiki/Code-Reference-Pages.md` (add TvsdPage line)
- Modify: `meganinho.wiki/Tech-Overview.md` (pages list + data layer table)

**Interfaces:**

- Consumes: the names/types produced by Tasks 1-7.

- [ ] **Step 1: Update the wiki**

In `meganinho.wiki/Code-Reference-Pages.md`, in the "Other pages" section (the `configs/ConfigPage.tsx` line ~220), add after the existing `configs` lines:

```markdown
- `tvsd/TvsdPage.tsx` — TVSD authoring workspace: code-seeded section skeleton (General Info, Targets, Performance Forecast, subsystems), per-field readiness statuses, live config references (Theoretical/Real with stale flagging + manual sync), targets/goals editor, and forecast table; readiness banner on top.
```

In `meganinho.wiki/Tech-Overview.md`:

- pages folder list (line ~97): add `tvsd` to the folder list (e.g. after `configs`).
- data layer table (lines 51-71): add rows after the `configs.ts`/`configTemplate.ts`/`configDelta.ts` rows:

```markdown
| `tvsd.ts` | The `tvsd` collection | TVSD document values, targets (goals), and performance forecast |
| `tvsdTemplate.ts` | (definitions) | The code-seeded TVSD section skeleton and forecast disciplines |
| `tvsdReadiness.ts` | (helper) | Per-field readiness, TBD counts, and stale config-reference detection |
```

- [ ] **Step 2: Final full build + lint**

Run from repo root:
`npm run build` → succeeds.
`npm run lint` → only pre-existing warnings.

- [ ] **Step 3: Commit wiki (submodule) + parent**

First, inside the `meganinho.wiki` directory:

```bash
git add Code-Reference-Pages.md Tech-Overview.md
git commit -m "docs: document TVSD module"
```

Then, from the repo root:

```bash
git add meganinho.wiki
git commit -m "docs: add TVSD module to wiki"
```

- [ ] **Step 4: Report + publish checklist**

Report to the user:

- TVSD module implemented (template, data layer, readiness logic, rules, page read + edit, wiring).
- `npm run build` and `npm run lint` pass.
- **User actions:** (1) re-publish `firestore.rules` to the Firebase Console; (2) sign in and sanity-check: open `#/tvsd`, edit a value + set a status + add a goal + fill a forecast row, Save, verify it persists, the readiness % changes, and the config-ref chips (e.g. Chassis torsional stiffness, Voltage) show live Theoretical/Real values with a sync button when stale; push `main` and the wiki submodule.

---

## Self-Review (done before handoff)

- **Spec coverage:** template→Task 1; data model/rules→Tasks 2+4; readiness/staleness→Task 3; page read→Task 5; page edit (values, statuses, targets, forecast, ref sync, save)→Task 6; route/sidebar/about→Task 7; wiki+verification→Task 8. All spec sections mapped.
- **Placeholder scan:** every code step contains complete code. No "TBD"/"TODO"/"similar to". The config-ref param ids are verified against `configTemplate.ts` (`fr.torsionalStiffness`, `et.batteryVoltage`).
- **Type consistency:** `FieldStatus`/`TvsdDoc`/`TvsdTarget`/`TvsdValue`/`TvsdForecastRow` (Task 2) reused across Tasks 3/5/6; `FORECAST_DISCIPLINES` (Task 1) used in Task 3's `sectionReadiness` and Tasks 5/6 rendering; `TVSD_TEMPLATE` used in Tasks 5/6; `getTvsdFields` used in Task 6 `startEditing`; `updateTvsd(slug, patch, updatedBy)` call matches Task 2's signature. Section ids `targets` and `forecast` are special-cased in `sectionReadiness` and match the template. The App render uses exact equality (`page === "tvsd"`), not `startsWith`, so no prefix trap.
