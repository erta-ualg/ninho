# Configs TVSD Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the static `Configs` placeholder pages with two real, editable TVSD-style car configuration reports (Theoretical / Real) plus a side-by-side compare page with numeric deltas.

**Architecture:** A code-seeded template (`src/lib/configTemplate.ts`) defines spec sections keyed to system codes. Two Firestore docs (`configs/{theoretical|real}`) store per-config values, extras, installed parts, and notes. `ConfigPage` renders/edits one instance (inline deltas vs the other); a new `ConfigComparePage` compares both. Latest commit is read from existing `getLatestCommit()` in `testRuns.ts`.

**Tech Stack:** React 19 + TypeScript strict, Firestore (`firebase/firestore`), Tailwind/DaisyUI v5, oxlint, Vite 8, hash routing.

## Global Constraints

- **No test runner in the repo** (CLAUDE.md). Verification per task = `npm run build` (must pass) and `npm run lint` (must add **no new warnings** — the pre-existing warnings in `reui-gantt-*`, `button.tsx`, `authContext.tsx` are acceptable). Pure-logic checks use throwaway scripts in the OS temp dir, never committed.
- Linter is **oxlint** (not ESLint). Do not run `eslint`.
- Line endings: repo is on `main` (Windows); Git shows benign LF→CRLF warnings — ignore them.
- Style: new `lib/*.ts` and page files use 2-space indent, single quotes, **no semicolons** (match existing `testRuns.ts`, `parts.ts`, `CarPage.tsx`). Edits to `App.tsx` / `Sidebar.tsx` keep those files' existing semicolon style.
- No code comments unless the _why_ is non-obvious.
- No `any` in new code. TypeScript `strict` is on.
- `getLatestCommit(config)` expects the **config display name** (`'Real' | 'Theoretical'`), not the slug.
- Firestore writes go through `updateConfig` using `setDoc(..., { merge: true })`.
- Rules changes require the user to **re-publish `firestore.rules`** to the Firebase console after merge (was done manually in prior work).

---

### Task 1: Spec template in code

**Files:**

- Create: `src/lib/configTemplate.ts`

**Interfaces:**

- Produces: `ConfigParamDef { id: string; name: string; unit: string }`
- Produces: `ConfigSectionDef { id: string; title: string; systemCode?: string; params: ConfigParamDef[] }`
- Produces: `CONFIG_TEMPLATE: ConfigSectionDef[]` (ordered: overall, SU, ST, BR, WT, FR, MS, ET, LV, DT)
- Produces: `getConfigSections(): ConfigSectionDef[]`, `getConfigParams(): ConfigParamDef[]`, `findParam(id: string): ConfigParamDef | undefined`

- [ ] **Step 1: Create the template file**

`src/lib/configTemplate.ts` (pure data — no imports):

```ts
export interface ConfigParamDef {
  id: string;
  name: string;
  unit: string;
}

export interface ConfigSectionDef {
  id: string;
  title: string;
  systemCode?: string;
  params: ConfigParamDef[];
}

const p = (id: string, name: string, unit: string): ConfigParamDef => ({
  id,
  name,
  unit,
});

export const CONFIG_TEMPLATE: ConfigSectionDef[] = [
  {
    id: "overall",
    title: "Overall Specifications",
    params: [
      p("overall.weight", "Target weight (dry)", "kg"),
      p("overall.wheelbase", "Wheelbase", "mm"),
      p("overall.trackFront", "Track width (front)", "mm"),
      p("overall.trackRear", "Track width (rear)", "mm"),
      p("overall.groundClearance", "Ground clearance", "mm"),
    ],
  },
  {
    id: "su",
    title: "Suspension",
    systemCode: "SU",
    params: [
      p("su.rideHeightFront", "Ride height (front)", "mm"),
      p("su.rideHeightRear", "Ride height (rear)", "mm"),
      p("su.camberFront", "Camber (front)", "deg"),
      p("su.camberRear", "Camber (rear)", "deg"),
      p("su.toeFront", "Toe (front)", "mm"),
      p("su.toeRear", "Toe (rear)", "mm"),
      p("su.caster", "Caster", "deg"),
      p("su.springRateFront", "Spring rate (front)", "N/mm"),
      p("su.springRateRear", "Spring rate (rear)", "N/mm"),
    ],
  },
  {
    id: "st",
    title: "Steering",
    systemCode: "ST",
    params: [
      p("st.steeringRatio", "Steering ratio", ""),
      p("st.maxSteeringAngle", "Max steering angle", "deg"),
      p("st.lockToLock", "Lock to lock", "turns"),
      p("st.turnRadius", "Turning radius", "m"),
    ],
  },
  {
    id: "br",
    title: "Brakes",
    systemCode: "BR",
    params: [
      p("br.frontBias", "Brake bias (front)", "%"),
      p("br.frontRotorDiameter", "Front rotor diameter", "mm"),
      p("br.rearRotorDiameter", "Rear rotor diameter", "mm"),
      p("br.padCompound", "Brake pad compound", ""),
    ],
  },
  {
    id: "wt",
    title: "Wheels & Tires",
    systemCode: "WT",
    params: [
      p("wt.frontTyre", "Front tyre", ""),
      p("wt.rearTyre", "Rear tyre", ""),
      p("wt.frontPressure", "Front pressure (cold)", "psi"),
      p("wt.rearPressure", "Rear pressure (cold)", "psi"),
    ],
  },
  {
    id: "fr",
    title: "Frame",
    systemCode: "FR",
    params: [
      p("fr.frameMaterial", "Frame material", ""),
      p("fr.frameWeight", "Frame weight", "kg"),
      p("fr.torsionalStiffness", "Torsional stiffness", "Nm/deg"),
    ],
  },
  {
    id: "ms",
    title: "Monocoque / Structure",
    systemCode: "MS",
    params: [
      p("ms.monoWeight", "Monocoque weight", "kg"),
      p("ms.coreMaterial", "Core material", ""),
      p("ms.skinMaterial", "Skin material", ""),
    ],
  },
  {
    id: "et",
    title: "Electric Powertrain",
    systemCode: "ET",
    params: [
      p("et.motorUnit", "Motor unit", ""),
      p("et.motorPower", "Peak power", "kW"),
      p("et.motorTorque", "Peak torque", "N·m"),
      p("et.batteryCapacity", "Battery capacity", "kWh"),
      p("et.batteryVoltage", "Nominal voltage", "V"),
      p("et.maxRegen", "Max regen", "kW"),
    ],
  },
  {
    id: "lv",
    title: "Low Voltage",
    systemCode: "LV",
    params: [
      p("lv.lvBusVoltage", "LV bus voltage", "V"),
      p("lv.vcu", "VCU", ""),
      p("lv.driverDisplay", "Driver display", ""),
    ],
  },
  {
    id: "dt",
    title: "Drivetrain",
    systemCode: "DT",
    params: [
      p("dt.finalDriveRatio", "Final drive ratio", ""),
      p("dt.maxSpeed", "Top speed", "km/h"),
      p("dt.diffType", "Differential type", ""),
    ],
  },
];

export function getConfigSections(): ConfigSectionDef[] {
  return CONFIG_TEMPLATE;
}

export function getConfigParams(): ConfigParamDef[] {
  return CONFIG_TEMPLATE.flatMap((s) => s.params);
}

export function findParam(id: string): ConfigParamDef | undefined {
  return getConfigParams().find((p) => p.id === id);
}
```

- [ ] **Step 2: Build + lint**

Run: `npm run build`
Expected: `tsc` and `vite build` succeed (only the pre-existing chunk-size warning).

Run: `npm run lint`
Expected: only the pre-existing warnings; nothing referencing `configTemplate.ts`.

- [ ] **Step 3: Commit**

```bash
git add src/lib/configTemplate.ts
git commit -m "feat: add code-seeded config spec template"
```

---

### Task 2: Config Firestore data layer

**Files:**

- Create: `src/lib/configs.ts`

**Interfaces:**

- Consumes: `CONFIG_NAMES` pattern; `ConfigSlug = 'theoretical' | 'real'`
- Produces: `CarConfig { slug; name; values: Record<string, { value: string; note: string }>; extras: { id; name; unit; value; note }[]; parts: string[]; notes: string; updatedAt: Date; updatedBy: string }`
- Produces: `getConfig(slug): Promise<CarConfig>` (empty default when missing)
- Produces: `getBothConfigs(): Promise<{ theoretical: CarConfig; real: CarConfig }>`
- Produces: `updateConfig(slug, patch, updatedBy): Promise<void>` where `patch = { values?; extras?; parts?; notes? }` — merge write that always sets `slug`, `name`, `updatedBy`, `updatedAt: serverTimestamp()`

- [ ] **Step 1: Create the data layer**

`src/lib/configs.ts`:

```ts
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
```

- [ ] **Step 2: Build + lint**

Run: `npm run build` → tsc/vite succeed.
Run: `npm run lint` → no new warnings.

- [ ] **Step 3: Commit**

```bash
git add src/lib/configs.ts
git commit -m "feat: add configs Firestore data layer"
```

---

### Task 3: Numeric delta utilities

**Files:**

- Create: `src/lib/configDelta.ts`
- Test (throwaway, temp dir): `C:\Users\Zinix\AppData\Local\Temp\opencode\config_delta_check.mjs`

**Interfaces:**

- Produces: `parseNumber(value: string): number | null`
- Produces: `numericDelta(theoretical: string, real: string): NumericDelta | null` where `NumericDelta = { abs: number; pct: number }`, `abs = theoretical − real` (rounded to 2 dp), `pct = abs / |real| × 100` (rounded to 1 dp; 0 when `real ≈ 0`), `null` when either side fails to parse
- Produces: `zeroDelta(d: NumericDelta): boolean`
- Produces: `deltaBadgeClass(d: NumericDelta): string` → `'badge-success'` when zero, else `'badge-neutral'`
- Produces: `formatSigned(n: number): string` → `'+1.5'` / `'−1.5'` / `'0'` (uses U+2212 minus)

- [ ] **Step 1: Write the throwaway algorithm check (fails first)**

`C:\Users\Zinix\AppData\Local\Temp\opencode\config_delta_check.mjs`:

```js
// Throwaway algorithm check for configDelta.ts (mirrors the final code).
const EPSILON = 1e-9;

function parseNumber(value) {
  if (!value) return null;
  const match = value.replace(/\s/g, "").match(/[+-]?\d+(?:[.,]\d+)?/);
  if (!match) return null;
  const n = Number(match[0].replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

function numericDelta(theoretical, real) {
  const t = parseNumber(theoretical);
  const r = parseNumber(real);
  if (t === null || r === null) return null;
  const abs = Math.round((t - r) * 100) / 100;
  const pct =
    Math.abs(r) < EPSILON ? 0 : Math.round((abs / Math.abs(r)) * 1000) / 10;
  return { abs, pct };
}

function zeroDelta(d) {
  return Math.abs(d.abs) < EPSILON && Math.abs(d.pct) < EPSILON;
}

function formatSigned(n) {
  if (Math.abs(n) < EPSILON) return "0";
  const rounded = Math.round(n * 100) / 100;
  return rounded > 0 ? `+${rounded}` : `\u2212${Math.abs(rounded)}`;
}

let failures = 0;
function eq(actual, expected, label) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  console.log(`${ok ? "PASS" : "FAIL"} ${label}: ${JSON.stringify(actual)}`);
  if (!ok) failures++;
}

eq(parseNumber("25 mm"), 25, 'parse "25 mm"');
eq(parseNumber("1,5"), 1.5, 'parse "1,5"');
eq(parseNumber("-2.05"), -2.05, 'parse "-2.05"');
eq(parseNumber(""), null, "parse empty");
eq(parseNumber("TBD"), null, 'parse "TBD"');
eq(numericDelta("25", "30"), { abs: -5, pct: -16.7 }, "delta 25 vs 30");
eq(numericDelta("30", "25"), { abs: 5, pct: 20 }, "delta 30 vs 25");
eq(numericDelta("25", ""), null, "delta unset one side");
eq(numericDelta("0", "0"), { abs: 0, pct: 0 }, "zero vs zero");
eq(zeroDelta({ abs: 0, pct: 0 }), true, "zeroDelta true");
eq(zeroDelta({ abs: 1, pct: 4 }), false, "zeroDelta false");
eq(formatSigned(-1.5), "\u22121.5", "formatSigned negative");
eq(formatSigned(1.5), "+1.5", "formatSigned positive");
eq(formatSigned(0), "0", "formatSigned zero");

if (failures === 0) console.log("ALL CONFIG DELTA CHECKS PASSED");
process.exit(failures === 0 ? 0 : 1);
```

- [ ] **Step 2: Run it — expect failures (functions not defined yet in the module)**

Run: `node "C:\Users\Zinix\AppData\Local\Temp\opencode\config_delta_check.mjs"`
Expected: `PASS` lines for all cases (the script embeds the logic) — this validates the algorithm, not the module.

- [ ] **Step 3: Create the module**

`src/lib/configDelta.ts`:

```ts
const EPSILON = 1e-9;

export function parseNumber(value: string): number | null {
  if (!value) return null;
  const match = value.replace(/\s/g, "").match(/[+-]?\d+(?:[.,]\d+)?/);
  if (!match) return null;
  const n = Number(match[0].replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

export interface NumericDelta {
  abs: number;
  pct: number;
}

export function numericDelta(
  theoretical: string,
  real: string,
): NumericDelta | null {
  const t = parseNumber(theoretical);
  const r = parseNumber(real);
  if (t === null || r === null) return null;
  const abs = Math.round((t - r) * 100) / 100;
  const pct =
    Math.abs(r) < EPSILON ? 0 : Math.round((abs / Math.abs(r)) * 1000) / 10;
  return { abs, pct };
}

export function zeroDelta(d: NumericDelta): boolean {
  return Math.abs(d.abs) < EPSILON && Math.abs(d.pct) < EPSILON;
}

export function deltaBadgeClass(d: NumericDelta): string {
  return zeroDelta(d) ? "badge-success" : "badge-neutral";
}

export function formatSigned(n: number): string {
  if (Math.abs(n) < EPSILON) return "0";
  const rounded = Math.round(n * 100) / 100;
  return rounded > 0 ? `+${rounded}` : `\u2212${Math.abs(rounded)}`;
}
```

- [ ] **Step 4: Build + lint**

Run: `npm run build` → succeeds.
Run: `npm run lint` → no new warnings.

- [ ] **Step 5: Commit**

```bash
git add src/lib/configDelta.ts
git commit -m "feat: add numeric delta utilities for config comparison"
```

Leave the throwaway `.mjs` in the temp dir (never committed).

---

### Task 4: Firestore rules for `configs`

**Files:**

- Modify: `firestore.rules` (insert after the TEST RUNS block, lines ~150-155)

- [ ] **Step 1: Add the configs match block**

Insert directly below the TEST RUNS block (after line 155 `}`):

```
    // ---------------------------------------------------------------
    // CAR CONFIGS (team members only — roster-gated reads and writes)
    // ---------------------------------------------------------------
    match /configs/{slug} {
      allow read: if isTeamMember();
      allow write: if isTeamMember();
    }
```

- [ ] **Step 2: Review**

Open `firestore.rules` and confirm: the block sits inside the `match /databases/{database}/documents` body, braces balance (run `node -e "const s=require('fs').readFileSync('firestore.rules','utf8');let n=0;for(const c of s){if(c==='{')n++;if(c==='}')n--}console.log(n===0?'braces balanced':'BRACE ERR '+n)"` → `braces balanced`).

- [ ] **Step 3: Commit**

```bash
git add firestore.rules
git commit -m "feat: allow team members to read and edit car configs"
```

> Reminder for the user: re-publish `firestore.rules` to the Firebase console after merge.

---

### Task 5: ConfigPage — read mode

**Files:**

- Rewrite: `src/pages/configs/ConfigPage.tsx` (delete the static `configContent` map)

**Interfaces:**

- Consumes: `useAuth(): AuthStatus` from `../../lib/authContext` (profile when `state === 'authorized'`; `profile.username`)
- Consumes: `CONFIG_NAMES`, `getBothConfigs`, `getConfig`? (no — `getBothConfigs`), `CarConfig`, `ConfigSlug` from `../../lib/configs`
- Consumes: `CONFIG_TEMPLATE`, `ConfigParamDef` from `../../lib/configTemplate`
- Consumes: `getParts`, `Part` from `../../lib/parts`
- Consumes: `getLatestCommit` from `../../lib/testRuns`
- Consumes: `numericDelta`, `zeroDelta`, `formatSigned` from `../../lib/configDelta`
- Produces: `ConfigPage({ page }: { page: string })` reading `config-theoretical` / `config-real`
- Produces: `SlugOf(page)` helper and `formatDate(d: Date)` helper (inline in file)

- [ ] **Step 1: Write the read-mode page**

`src/pages/configs/ConfigPage.tsx`:

```tsx
import { useCallback, useEffect, useMemo, useState } from "react";
import { getParts, type Part } from "../../lib/parts";
import { getLatestCommit } from "../../lib/testRuns";
import {
  CONFIG_NAMES,
  getBothConfigs,
  type CarConfig,
  type ConfigSlug,
} from "../../lib/configs";
import { CONFIG_TEMPLATE, type ConfigParamDef } from "../../lib/configTemplate";
import { formatSigned, numericDelta, zeroDelta } from "../../lib/configDelta";

type ConfigPageProps = {
  page: string;
};

function SlugOf(page: string): ConfigSlug {
  return page === "config-real" ? "real" : "theoretical";
}

function formatDate(d: Date): string {
  if (d.getTime() === 0) return "";
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function ConfigPage({ page }: ConfigPageProps) {
  const slug = SlugOf(page);
  const ownName = CONFIG_NAMES[slug];
  const otherName = CONFIG_NAMES[slug === "real" ? "theoretical" : "real"];

  const [config, setConfig] = useState<CarConfig | null>(null);
  const [other, setOther] = useState<CarConfig | null>(null);
  const [parts, setParts] = useState<Part[]>([]);
  const [latestCommit, setLatestCommit] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    Promise.all([getBothConfigs(), getParts(), getLatestCommit(ownName)])
      .then(([both, partList, commit]) => {
        setConfig(both[slug]);
        setOther(both[slug === "real" ? "theoretical" : "real"]);
        setParts(partList);
        setLatestCommit(commit);
        setLoading(false);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : String(err));
        setLoading(false);
      });
  }, [slug, ownName]);

  useEffect(() => {
    load();
  }, [load]);

  const partById = useMemo(() => new Map(parts.map((p) => [p.id, p])), [parts]);
  const installedParts = useMemo(
    () =>
      (config?.parts ?? [])
        .map((id) => partById.get(id))
        .filter((p): p is Part => Boolean(p)),
    [config, partById],
  );

  function inlineDelta(param: ConfigParamDef): string | null {
    if (!config || !other) return null;
    const mine = config.values[param.id]?.value ?? "";
    const theirs = other.values[param.id]?.value ?? "";
    const d = numericDelta(mine, theirs);
    if (!d || zeroDelta(d)) return null;
    const unit = param.unit ? ` ${param.unit}` : "";
    return `${formatSigned(d.abs)}${unit} vs ${otherName}`;
  }

  if (loading) {
    return (
      <div className="max-w-full space-y-6">
        <div className="flex items-center gap-3">
          <h1 className="text-3xl font-bold">{ownName}</h1>
          <div className="badge badge-outline badge-success">Config</div>
        </div>
        <div className="card bg-base-100 border border-base-300 rounded-box">
          <div className="card-body">
            <span className="loading loading-spinner loading-md" />
            <p className="text-sm text-base-content/70">
              Loading {ownName} config…
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (error || !config) {
    return (
      <div className="max-w-full space-y-6">
        <h1 className="text-3xl font-bold">{ownName}</h1>
        <div className="alert alert-error">
          <span>Failed to load config: {error}</span>
        </div>
      </div>
    );
  }

  const updatedByLine = config.updatedBy
    ? `${config.updatedBy}${formatDate(config.updatedAt) ? ` · ${formatDate(config.updatedAt)}` : ""}`
    : "no updates yet";

  if (!editing) {
    return (
      <div className="max-w-full space-y-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold">{config.name}</h1>
            <div className="badge badge-outline badge-success">Config</div>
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
          <span className="badge badge-outline badge-neutral font-mono">
            Latest commit {latestCommit ? latestCommit.slice(0, 7) : "—"}
          </span>
        </div>

        <div className="space-y-6">
          {CONFIG_TEMPLATE.map((section) => (
            <div
              key={section.id}
              className="card bg-base-100 border border-base-300 rounded-box"
            >
              <div className="card-body">
                <div className="flex items-center gap-2">
                  <h2 className="card-title text-lg">{section.title}</h2>
                  {section.systemCode && (
                    <span className="badge badge-ghost badge-sm font-mono">
                      {section.systemCode}
                    </span>
                  )}
                </div>
                <ul className="mt-2 divide-y divide-base-200">
                  {section.params.map((param) => {
                    const entry = config.values[param.id];
                    const value = entry?.value ?? "";
                    const note = entry?.note ?? "";
                    const delta = inlineDelta(param);
                    return (
                      <li
                        key={param.id}
                        className="flex items-start justify-between gap-4 py-2.5"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-medium">
                            {param.name}
                          </div>
                          {note && (
                            <div className="mt-0.5 text-xs text-base-content/50">
                              {note}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-right">
                          {delta && (
                            <span className="badge badge-outline badge-neutral font-mono">
                              {delta}
                            </span>
                          )}
                          <div className="font-mono text-sm text-base-content">
                            {value ? (
                              value
                            ) : (
                              <span className="text-base-content/40">—</span>
                            )}
                            {value && param.unit ? (
                              <span className="ml-1 text-base-content/50">
                                {param.unit}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          ))}

          {config.extras.length > 0 && (
            <div className="card bg-base-100 border border-base-300 rounded-box">
              <div className="card-body">
                <h2 className="card-title text-lg">Additional specs</h2>
                <ul className="mt-2 divide-y divide-base-200">
                  {config.extras.map((extra) => (
                    <li
                      key={extra.id}
                      className="flex items-start justify-between gap-4 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium">{extra.name}</div>
                        {extra.note && (
                          <div className="mt-0.5 text-xs text-base-content/50">
                            {extra.note}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-right">
                        <div className="font-mono text-sm text-base-content">
                          {extra.value ? (
                            extra.value
                          ) : (
                            <span className="text-base-content/40">—</span>
                          )}
                          {extra.value && extra.unit ? (
                            <span className="ml-1 text-base-content/50">
                              {extra.unit}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          <div className="card bg-base-100 border border-base-300 rounded-box">
            <div className="card-body">
              <h2 className="card-title text-lg">
                Installed parts
                <span className="badge badge-outline badge-neutral badge-sm">
                  {installedParts.length}
                </span>
              </h2>
              {installedParts.length === 0 ? (
                <p className="text-sm text-base-content/60">
                  No installed parts yet.
                </p>
              ) : (
                <ul className="mt-2 divide-y divide-base-200">
                  {installedParts.map((part) => (
                    <li
                      key={part.id}
                      className="flex items-center justify-between gap-4 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="badge badge-ghost badge-xs font-mono">
                            {part.system_code}
                          </span>
                          <span className="text-sm font-medium">
                            {part.displayName}
                          </span>
                        </div>
                        <div className="font-mono text-[11px] text-base-content/50">
                          {part.id}
                        </div>
                      </div>
                      <div className="font-mono text-sm text-base-content/70">
                        ×{part.qty_per_car}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="card bg-base-100 border border-base-300 rounded-box">
            <div className="card-body">
              <h2 className="card-title text-lg">Notes</h2>
              {config.notes ? (
                <p className="whitespace-pre-wrap text-sm text-base-content/70">
                  {config.notes}
                </p>
              ) : (
                <p className="text-sm text-base-content/60">No notes yet.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Edit mode is added in Task 6 — placeholder return for now.
  return (
    <div className="max-w-full space-y-6">
      <h1 className="text-3xl font-bold">{config.name}</h1>
      <p className="text-sm text-base-content/60">Editing coming next.</p>
    </div>
  );
}
```

- [ ] **Step 2: Build + lint**

Run: `npm run build` → succeeds.
Run: `npm run lint` → no new warnings.

- [ ] **Step 3: Smoke — page renders in read mode**

Using the webapp-testing helper, boot the dev server and hit `#/config-theoretical`:

```bash
python "C:\Users\Zinix\.agents\skills\webapp-testing\scripts\with_server.py" --run "python C:\Users\Zinix\AppData\Local\Temp\opencode\config_smoke_probe.py" --server "npm run dev" --port 5173
```

`C:\Users\Zinix\AppData\Local\Temp\opencode\config_smoke_probe.py` (throwaway — asserts the app boots, AuthGate shows, and no crash on the config route):

```python
import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto("http://localhost:5173/#/config-theoretical", wait_until="domcontentloaded")
    page.wait_for_timeout(3500)
    body = page.inner_text("body").lower()
    print("boot text sample:", body[:120].replace("\n", " | "))
    # AuthGate gates data until sign-in; crash-free mount is the assertion here.
    assert "sign in" in body or "config" in body, "page did not render anything"
    assert not errors, f"page errors: {errors}"
    print("CONFIG PAGE SMOKE OK")
    browser.close()
```

Create the probe file, run the command, expect `CONFIG PAGE SMOKE OK`.
(Full data rendering needs a signed-in session — see Task 9 / final user check.)

- [ ] **Step 4: Commit**

```bash
git add src/pages/configs/ConfigPage.tsx
git commit -m "feat: render config spec report read mode with inline deltas"
```

---

### Task 6: ConfigPage — edit mode

**Files:**

- Modify: `src/pages/configs/ConfigPage.tsx` (replace the Task 5 placeholder `return` with the edit-mode UI)

**Interfaces:**

- Consumes: `ConfigValue`, `ConfigExtra` from `../../lib/configs`; `updateConfig` from `../../lib/configs`
- Consumes: `username` (already derived in Task 5)
- Behavior: `startEditing()` seeds drafts from `config`; draft state `draftValues: Record<string, ConfigValue>`, `draftExtras: ConfigExtra[]`, `draftParts: string[]`, `draftNotes: string`, `partsQuery: string`, `saving: boolean`. `save()` → `updateConfig(slug, { values, extras, parts, notes }, username)`, then reload + exit edit. `cancel()` restores read mode.

- [ ] **Step 1: Add edit-mode state and handlers to the component**

Add the auth import to the top of `ConfigPage.tsx` (above the `getParts` import):

```tsx
import { useAuth } from "../../lib/authContext";
```

Inside `ConfigPage`, directly after the `otherName` declaration (append):

```tsx
const auth = useAuth();
const username = auth.state === "authorized" ? auth.profile.username : "";
```

Then add the draft state after the `editing` state (append to the existing `useState` block):

```tsx
const [draftValues, setDraftValues] = useState<
  Record<string, { value: string; note: string }>
>({});
const [draftExtras, setDraftExtras] = useState<
  {
    id: string;
    name: string;
    unit: string;
    value: string;
    note: string;
  }[]
>([]);
const [draftParts, setDraftParts] = useState<string[]>([]);
const [draftNotes, setDraftNotes] = useState("");
const [partsQuery, setPartsQuery] = useState("");
const [saving, setSaving] = useState(false);

const filteredParts = useMemo(() => {
  const q = partsQuery.trim().toLowerCase();
  const match = parts.filter(
    (p) =>
      !q ||
      p.id.toLowerCase().includes(q) ||
      p.displayName.toLowerCase().includes(q) ||
      p.system.toLowerCase().includes(q),
  );
  return match.slice(0, 60);
}, [parts, partsQuery]);
```

Add these handlers after the `inlineDelta` function:

```tsx
function startEditing() {
  if (!config) return;
  setDraftValues(
    Object.fromEntries(
      Object.entries(config.values).map(([k, v]) => [k, { ...v }]),
    ),
  );
  setDraftExtras(config.extras.map((e) => ({ ...e })));
  setDraftParts([...config.parts]);
  setDraftNotes(config.notes);
  setEditing(true);
}

function setDraftValue(id: string, field: "value" | "note", value: string) {
  setDraftValues((prev) => {
    const cur = prev[id] ?? { value: "", note: "" };
    return { ...prev, [id]: { ...cur, [field]: value } };
  });
}

function setExtra(
  id: string,
  field: "name" | "unit" | "value" | "note",
  value: string,
) {
  setDraftExtras((prev) =>
    prev.map((e) => (e.id === id ? { ...e, [field]: value } : e)),
  );
}

function addExtra() {
  setDraftExtras((prev) => [
    ...prev,
    {
      id: `extra-${Date.now()}-${prev.length}`,
      name: "",
      unit: "",
      value: "",
      note: "",
    },
  ]);
}

function removeExtra(id: string) {
  setDraftExtras((prev) => prev.filter((e) => e.id !== id));
}

function togglePart(id: string) {
  setDraftParts((prev) =>
    prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
  );
}

async function save() {
  if (!config || !username) return;
  setSaving(true);
  setError(null);
  try {
    await updateConfig(
      slug,
      {
        values: draftValues,
        extras: draftExtras,
        parts: draftParts,
        notes: draftNotes,
      },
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

- [ ] **Step 2: Replace the edit-mode placeholder return**

Replace the Task 5 placeholder block:

```tsx
// Edit mode is added in Task 6 — placeholder return for now.
return (
  <div className="max-w-full space-y-6">
    <h1 className="text-3xl font-bold">{config.name}</h1>
    <p className="text-sm text-base-content/60">Editing coming next.</p>
  </div>
);
```

with the full edit-mode UI:

```tsx
return (
  <div className="max-w-full space-y-6">
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <div className="flex items-center gap-3">
        <h1 className="text-3xl font-bold">{config.name}</h1>
        <div className="badge badge-outline badge-success">Config</div>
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
      {CONFIG_TEMPLATE.map((section) => (
        <div
          key={section.id}
          className="card bg-base-100 border border-base-300 rounded-box"
        >
          <div className="card-body">
            <div className="flex items-center gap-2">
              <h2 className="card-title text-lg">{section.title}</h2>
              {section.systemCode && (
                <span className="badge badge-ghost badge-sm font-mono">
                  {section.systemCode}
                </span>
              )}
            </div>
            <ul className="mt-2 divide-y divide-base-200">
              {section.params.map((param) => {
                const entry = draftValues[param.id] ?? { value: "", note: "" };
                return (
                  <li
                    key={param.id}
                    className="grid gap-2 py-2.5 sm:grid-cols-[1fr_auto_auto]"
                  >
                    <div>
                      <div className="text-sm font-medium">{param.name}</div>
                      <input
                        type="text"
                        className="input input-bordered input-sm w-full max-w-md mt-1"
                        placeholder="Note (optional)"
                        value={entry.note}
                        onChange={(e) =>
                          setDraftValue(param.id, "note", e.target.value)
                        }
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        className="input input-bordered input-sm w-36 text-right font-mono"
                        placeholder="—"
                        value={entry.value}
                        onChange={(e) =>
                          setDraftValue(param.id, "value", e.target.value)
                        }
                      />
                      {param.unit && (
                        <span className="w-14 text-xs text-base-content/50">
                          {param.unit}
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      ))}

      <div className="card bg-base-100 border border-base-300 rounded-box">
        <div className="card-body">
          <div className="flex items-center justify-between gap-3">
            <h2 className="card-title text-lg">Additional specs</h2>
            <button className="btn btn-ghost btn-sm" onClick={addExtra}>
              Add line
            </button>
          </div>
          {draftExtras.length === 0 ? (
            <p className="text-sm text-base-content/60">
              No extra lines in this config. Add one to list a spec not in the
              shared template.
            </p>
          ) : (
            <ul className="mt-2 space-y-3">
              {draftExtras.map((extra, i) => (
                <li
                  key={extra.id}
                  className="space-y-2 rounded-box border border-base-200 p-3"
                >
                  <div className="grid gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      className="input input-bordered input-sm"
                      placeholder="Name (e.g. Ride height front)"
                      value={extra.name}
                      onChange={(e) =>
                        setExtra(extra.id, "name", e.target.value)
                      }
                    />
                    <input
                      type="text"
                      className="input input-bordered input-sm"
                      placeholder="Unit (e.g. mm, optional)"
                      value={extra.unit}
                      onChange={(e) =>
                        setExtra(extra.id, "unit", e.target.value)
                      }
                    />
                  </div>
                  <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
                    <input
                      type="text"
                      className="input input-bordered input-sm w-full"
                      placeholder="Note (optional)"
                      value={extra.note}
                      onChange={(e) =>
                        setExtra(extra.id, "note", e.target.value)
                      }
                    />
                    <input
                      type="text"
                      className="input input-bordered input-sm w-36 text-right font-mono"
                      placeholder="Value"
                      value={extra.value}
                      onChange={(e) =>
                        setExtra(extra.id, "value", e.target.value)
                      }
                    />
                  </div>
                  <button
                    className="btn btn-ghost btn-xs text-error"
                    onClick={() => removeExtra(extra.id)}
                  >
                    Remove
                  </button>
                  {i + 1 < draftExtras.length && (
                    <span className="sr-only">separator</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="card bg-base-100 border border-base-300 rounded-box">
        <div className="card-body">
          <h2 className="card-title text-lg">
            Installed parts
            <span className="badge badge-outline badge-neutral badge-sm">
              {draftParts.length}
            </span>
          </h2>
          <label className="input input-bordered flex items-center gap-2 max-w-md">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              strokeLinejoin="round"
              strokeLinecap="round"
              strokeWidth="2"
              fill="none"
              stroke="currentColor"
              className="size-4 shrink-0 opacity-50"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" />
            </svg>
            <input
              type="text"
              className="grow"
              placeholder="Search parts…"
              value={partsQuery}
              onChange={(e) => setPartsQuery(e.target.value)}
            />
          </label>

          <div className="mt-3 grid gap-2 lg:grid-cols-2">
            {filteredParts.map((part) => {
              const added = draftParts.includes(part.id);
              return (
                <button
                  key={part.id}
                  type="button"
                  className={
                    "flex items-center justify-between gap-3 rounded-box border px-3 py-2 text-left transition-all " +
                    (added
                      ? "border-primary bg-primary/10"
                      : "border-base-300 hover:border-base-content/30")
                  }
                  onClick={() => togglePart(part.id)}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="badge badge-ghost badge-xs font-mono">
                        {part.system_code}
                      </span>
                      <span className="truncate text-sm font-medium">
                        {part.displayName}
                      </span>
                    </div>
                    <div className="font-mono text-[11px] text-base-content/50">
                      {part.id}
                    </div>
                  </div>
                  <span
                    className={
                      "badge badge-sm " +
                      (added ? "badge-primary" : "badge-ghost")
                    }
                  >
                    {added ? "On" : "Off"}
                  </span>
                </button>
              );
            })}
          </div>
          {parts.length > 60 && (
            <p className="mt-2 text-xs text-base-content/50">
              Showing up to 60 parts — narrow the search to pick more.
            </p>
          )}
        </div>
      </div>

      <div className="card bg-base-100 border border-base-300 rounded-box">
        <div className="card-body">
          <h2 className="card-title text-lg">Notes</h2>
          <textarea
            className="textarea textarea-bordered w-full"
            rows={4}
            placeholder="Free-form notes about this config…"
            value={draftNotes}
            onChange={(e) => setDraftNotes(e.target.value)}
          />
        </div>
      </div>
    </div>
  </div>
);
```

- [ ] **Step 3: Add the `updateConfig` import**

Replace the `../../lib/configs` import in `ConfigPage.tsx` with:

```tsx
import {
  CONFIG_NAMES,
  getBothConfigs,
  updateConfig,
  type CarConfig,
  type ConfigSlug,
} from "../../lib/configs";
```

- [ ] **Step 4: Build + lint**

Run: `npm run build` → succeeds. Note: `setDraftValue`'s object literal for the input field — verify the edit-mode Sheet compiles (tsc will catch type mismatch on `[field]: value` inside the object spread).
Run: `npm run lint` → no new warnings.

- [ ] **Step 5: Commit**

```bash
git add src/pages/configs/ConfigPage.tsx
git commit -m "feat: add inline edit mode for config reports"
```

---

### Task 7: Compare page

**Files:**

- Create: `src/pages/configs/ComparePage.tsx`

**Interfaces:**

- Consumes: `CONFIG_NAMES`, `getBothConfigs`, `CarConfig`, `ConfigSlug` from `../../lib/configs`
- Consumes: `CONFIG_TEMPLATE` from `../../lib/configTemplate`
- Consumes: `getLatestCommit` from `../../lib/testRuns`
- Consumes: `numericDelta`, `zeroDelta`, `deltaBadgeClass`, `formatSigned` from `../../lib/configDelta`
- Produces: `default export ComparePage()` — no props

- [ ] **Step 1: Write the compare page**

`src/pages/configs/ComparePage.tsx`:

```tsx
import { useEffect, useState } from "react";
import { CONFIG_TEMPLATE } from "../../lib/configTemplate";
import {
  CONFIG_NAMES,
  getBothConfigs,
  type CarConfig,
} from "../../lib/configs";
import { getLatestCommit } from "../../lib/testRuns";
import {
  deltaBadgeClass,
  formatSigned,
  numericDelta,
  zeroDelta,
} from "../../lib/configDelta";

function nameKey(name: string): string {
  return name.trim().toLowerCase();
}

function DeltaCell({
  theoText,
  realText,
  unit,
}: {
  theoText: string;
  realText: string;
  unit: string;
}) {
  const d = numericDelta(theoText, realText);
  if (!d) return <span className="text-base-content/40">—</span>;
  if (zeroDelta(d))
    return (
      <span className="badge badge-outline badge-success font-mono">0</span>
    );
  const base = `${formatSigned(d.abs)}${unit ? ` ${unit}` : ""}`;
  const pct = ` (${formatSigned(d.pct)}%)`;
  return (
    <span className={`badge badge-outline ${deltaBadgeClass(d)} font-mono`}>
      {base}
      {pct}
    </span>
  );
}

function ValueCell({ text }: { text: string }) {
  return text ? (
    <span className="font-mono text-sm">{text}</span>
  ) : (
    <span className="text-base-content/40">—</span>
  );
}

export default function ComparePage() {
  const [theo, setTheo] = useState<CarConfig | null>(null);
  const [real, setReal] = useState<CarConfig | null>(null);
  const [commits, setCommits] = useState<{ theoretical: string; real: string }>(
    {
      theoretical: "",
      real: "",
    },
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      getBothConfigs(),
      getLatestCommit(CONFIG_NAMES.theoretical),
      getLatestCommit(CONFIG_NAMES.real),
    ])
      .then(([both, theoCommit, realCommit]) => {
        if (cancelled) return;
        setTheo(both.theoretical);
        setReal(both.real);
        setCommits({ theoretical: theoCommit, real: realCommit });
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : String(err));
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <div className="max-w-full space-y-6">
        <h1 className="text-3xl font-bold">Theoretical vs Real</h1>
        <p className="text-sm text-base-content/70">Loading comparison…</p>
      </div>
    );
  }

  if (error || !theo || !real) {
    return (
      <div className="max-w-full space-y-6">
        <h1 className="text-3xl font-bold">Theoretical vs Real</h1>
        <div className="alert alert-error">
          <span>Failed to load configs: {error}</span>
        </div>
      </div>
    );
  }

  const extras = [
    ...theo.extras
      .filter(
        (e) => !real.extras.some((r) => nameKey(r.name) === nameKey(e.name)),
      )
      .map((e) => ({ ...e, side: "theoretical" as const })),
    ...real.extras
      .filter(
        (e) => !theo.extras.some((t) => nameKey(t.name) === nameKey(e.name)),
      )
      .map((e) => ({ ...e, side: "real" as const })),
  ];

  return (
    <div className="max-w-full space-y-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="flex items-center gap-3">
          <h1 className="text-3xl font-bold">Theoretical vs Real</h1>
          <div className="badge badge-outline badge-info">Compare</div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 text-sm text-base-content/70">
        <span className="badge badge-outline badge-neutral font-mono">
          {CONFIG_NAMES.theoretical} commit{" "}
          {commits.theoretical ? commits.theoretical.slice(0, 7) : "—"}
        </span>
        <span className="badge badge-outline badge-neutral font-mono">
          {CONFIG_NAMES.real} commit{" "}
          {commits.real ? commits.real.slice(0, 7) : "—"}
        </span>
      </div>

      <div className="space-y-6">
        {CONFIG_TEMPLATE.map((section) => (
          <div
            key={section.id}
            className="card bg-base-100 border border-base-300 rounded-box"
          >
            <div className="card-body">
              <div className="flex items-center gap-2">
                <h2 className="card-title text-lg">{section.title}</h2>
                {section.systemCode && (
                  <span className="badge badge-ghost badge-sm font-mono">
                    {section.systemCode}
                  </span>
                )}
              </div>
              <div className="mt-2 overflow-x-auto">
                <table className="table table-sm">
                  <thead>
                    <tr>
                      <th className="w-1/4 min-w-[160px]">Param</th>
                      <th className="w-14">Unit</th>
                      <th>{CONFIG_NAMES.theoretical}</th>
                      <th>{CONFIG_NAMES.real}</th>
                      <th className="w-40">Δ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {section.params.map((param) => (
                      <tr key={param.id}>
                        <td className="text-sm font-medium">{param.name}</td>
                        <td className="text-xs text-base-content/50">
                          {param.unit || "—"}
                        </td>
                        <td>
                          <ValueCell
                            text={theo.values[param.id]?.value ?? ""}
                          />
                        </td>
                        <td>
                          <ValueCell
                            text={real.values[param.id]?.value ?? ""}
                          />
                        </td>
                        <td className="text-right">
                          <DeltaCell
                            theoText={theo.values[param.id]?.value ?? ""}
                            realText={real.values[param.id]?.value ?? ""}
                            unit={param.unit}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ))}

        <div className="card bg-base-100 border border-base-300 rounded-box">
          <div className="card-body">
            <h2 className="card-title text-lg">Additional (one side only)</h2>
            {extras.length === 0 ? (
              <p className="text-sm text-base-content/60">
                No config-specific lines.
              </p>
            ) : (
              <div className="mt-2 overflow-x-auto">
                <table className="table table-sm">
                  <thead>
                    <tr>
                      <th className="w-1/4 min-w-[160px]">Param</th>
                      <th className="w-14">Unit</th>
                      <th>{CONFIG_NAMES.theoretical}</th>
                      <th>{CONFIG_NAMES.real}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {extras.map((extra) => (
                      <tr key={`${extra.side}-${extra.id}`}>
                        <td className="text-sm font-medium">{extra.name}</td>
                        <td className="text-xs text-base-content/50">
                          {extra.unit || "—"}
                        </td>
                        <td>
                          <ValueCell
                            text={
                              extra.side === "theoretical" ? extra.value : ""
                            }
                          />
                        </td>
                        <td>
                          <ValueCell
                            text={extra.side === "real" ? extra.value : ""}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Build + lint**

Run: `npm run build` → succeeds.
Run: `npm run lint` → no new warnings.

- [ ] **Step 3: Commit**

```bash
git add src/pages/configs/ComparePage.tsx
git commit -m "feat: add theoretical vs real compare page"
```

---

### Task 8: Wire the compare route, sidebar, and About page

**Files:**

- Modify: `src/App.tsx` (import; `isValidPage`; `pageToCrumbs`; route render)
- Modify: `src/components/Sidebar.tsx` (Compare entry under Configs)
- Modify: `src/pages/about/AboutPage.tsx` (repoint hubs row to `config-compare`)

**Interfaces:**

- Consumes: `ComparePage` (Task 7 default export)
- Behavior: `#/config-compare` renders `ComparePage`; `#/config-theoretical` and `#/config-real` render `ConfigPage`. Watch out: `config-compare` also matches `page.startsWith("config-")`, so the existing broad render condition must be narrowed.

- [ ] **Step 1: App.tsx — import + valid page**

Add import after the existing `ConfigPage` import (line 17):

```tsx
import ComparePage from "./pages/configs/ComparePage";
```

Add `"config-compare"` to `isValidPage` right after `"config-real"` (line 47):

```tsx
    "config-compare",
```

- [ ] **Step 2: App.tsx — breadcrumbs**

Add a case to `pageToCrumbs` after the `config-real` case (after line 131):

```tsx
    case "config-compare":
      return [
        { label: "Home", navigate: "home" },
        { label: "Configs" },
        { label: "Compare" },
      ];
```

- [ ] **Step 3: App.tsx — render (replace the broad config- match)**

Replace line 319:

```tsx
{
  page.startsWith("config-") && <ConfigPage page={page} />;
}
```

with:

```tsx
{
  page === "config-theoretical" && <ConfigPage page={page} />;
}
{
  page === "config-real" && <ConfigPage page={page} />;
}
{
  page === "config-compare" && <ComparePage />;
}
```

- [ ] **Step 4: Sidebar — Compare entry**

After the Real `<li>` (line 229 `</li>`), inside the Configs `<ul>`, add:

```tsx
<li
  className={"rounded-box " + (page === "config-compare" ? "menu-active" : "")}
>
  <button
    className="transition-all duration-200"
    onClick={() => onNavigate("config-compare")}
  >
    Compare
  </button>
</li>
```

- [ ] **Step 5: AboutPage — repoint hub**

Replace line 19:

```tsx
  { page: 'config-real', label: 'Configs', detail: 'Theoretical vs Real' },
```

with:

```tsx
  { page: 'config-compare', label: 'Configs', detail: 'Theoretical vs Real comparison' },
```

- [ ] **Step 6: Build + lint**

Run: `npm run build` → succeeds.
Run: `npm run lint` → no new warnings.

- [ ] **Step 7: Smoke — compare route mounts**

Re-run the Task 5 probe against `#/config-compare`, expecting `CONFIG PAGE SMOKE OK` (or a new sibling probe hitting the compare route; the assertion is crash-free mount + rendered text).

- [ ] **Step 8: Commit**

```bash
git add src/App.tsx src/components/Sidebar.tsx src/pages/about/AboutPage.tsx
git commit -m "feat: route and navigate to the config compare page"
```

---

### Task 9: Wiki + final verification

**Files:**

- Modify: `meganinho.wiki/Code-Reference-Pages.md` (Configs row; add ComparePage)
- Modify: `meganinho.wiki/Tech-Overview.md` (pages list + data layer table: `configs.ts`, `configTemplate.ts`, `configDelta.ts`)

**Interfaces:**

- Consumes: the names/types produced by Tasks 1-8.

- [ ] **Step 1: Update the wiki**

In `meganinho.wiki/Code-Reference-Pages.md`, replace the placeholder `ConfigPage` line with:

```markdown
- `configs/ConfigPage.tsx` — car configuration report (Theoretical / Real): renders the code-seeded spec template, per-config values, extras, installed parts, notes, latest commit (read-only via test runs), and inline deltas vs the other config; edit mode saves through `configs.ts`.
- `configs/ComparePage.tsx` — side-by-side Theoretical vs Real table with numeric delta badges; extras present on only one side listed separately.
```

In `meganinho.wiki/Tech-Overview.md`:

- pages folder list (line ~97): add `compare` after `configs`.
- data layer table: add rows for `configs.ts` (config docs CRUD), `configTemplate.ts` (seed template + helpers), `configDelta.ts` (numeric delta parsing).

- [ ] **Step 2: Final full build + lint**

Run: `npm run build` → succeeds.
Run: `npm run lint` → only pre-existing warnings.

- [ ] **Step 3: Commit wiki (submodule) + parent**

```bash
git add Code-Reference-Pages.md Tech-Overview.md
git commit -m "docs: document configs TVSD feature"
```

Then from the repo root:

```bash
git add meganinho.wiki
git commit -m "docs: add configs TVSD feature to wiki"
```

- [ ] **Step 4: Report + publish checklist**

Report to the user:

- Configs feature implemented (template, data layer, delta utils, rules, two pages, compare, wiring).
- `npm run build` and `npm run lint` pass.
- **User actions:** (1) re-publish `firestore.rules` to the Firebase Console; (2) sign in and sanity-check: open `#/config-theoretical`, edit a value + add one extra + toggle an installed part + write a note, Save, verify it persists and the inline delta badge appears; open `#/config-compare` and confirm the Δ values make sense.

---

## Self-Review (done before handoff)

- **Spec coverage:** template→Task 1; data model/rules→Tasks 2+4; delta util→Task 3; config pages (read + edit, extras, parts, notes, latest commit, inline delta)→Tasks 5+6; compare page + delta column→Task 7; wiring/sidebar/about→Task 8; verification/wiki→Task 9. All spec sections mapped.
- **Placeholder scan:** every code step contains complete code. The only step without a full file is Task 6 which is surgically precise (handlers + replace-block). No "TBD"/"TODO"/"similar to".
- **Type consistency:** `ConfigSlug = 'theoretical' | 'real'` (Task 2) reused in Tasks 5/6; `CONFIG_NAMES[slug]` everywhere; delta arg order `(theoretical, real)` consistent across Task 3 module, Task 5 `inlineDelta`, and Task 7 `DeltaCell`. `getLatestCommit` always called with `CONFIG_NAMES[...]`. App render narrowed so `config-compare` never hits `ConfigPage`.
