# TVSD Module: Authoring, Config Links & Submission Readiness

Date: 2026-09-12
Status: Approved design
Route context: `#/tvsd`

## 1. Overview

A TVSD (Technical Vehicle System Documentation) module that mirrors the structure of
the team's real submitted TVSD (FSG26, Car 803 — `real_tvsd_example.md` at repo root,
kept as reference). The app is a **pretty authoring workspace**: the actual submission
PDF is produced in FSG's org tool, so the app presents the TVSD clearly for the team
to author, review, and verify content.

The module combines authoring, config linkage, and submission readiness:

- **Author**: edit a single current TVSD document that mirrors the real TVSD's exact
  section skeleton (empty to start).
- **Link**: spec fields can reference config params (Theoretical/Real from the existing
  Configs feature); referenced values render live side by side, with stale-flagging and
  manual sync.
- **Track**: every field carries a readiness status; a banner shows per-subsystem
  completeness, TBD counts, stale references, and unfinished targets.

## 2. Requirements

1. **Structure mirrors the real TVSD**: sections General Info, Targets, Performance
   Forecast, Mechanical/Structural, Driver Interface, Tractive, LV-Electrics,
   Vehicle Performance, Software, Autonomous — with the real document's subsections
   and spec fields. Structure is defined in code (template), not user-editable.
2. **Single current document**: collection `tvsd`, doc `current`. One doc, no history.
3. **Empty skeleton**: structure present, all values blank, all fields `todo`, targets
   empty, forecast rows blank.
4. **Structured + narrative**: every subsystem has structured name→value fields AND a
   free-text narrative box (design trade-off / simulation-test correlation).
5. **Structured Targets**: dynamic goal rows `{ title, priority 1|2|3, description }`
   plus a narrative box for the subsystem-breakdown paragraph.
6. **Structured Performance Forecast**: fixed discipline rows (AutoX, DV AutoX,
   Acceleration, DV Acceleration, Skidpad, DV Skidpad, Endurance), each with
   `{ lastSeason, forecast, improvement }`.
7. **General Info**: editable fields (team, university, car number, team page,
   releaser, date).
8. **Per-field readiness status**: `done | tbd | estimate | na | todo`. Readiness
   banner on the single TVSD page: overall %, per-section %, TBD count, stale-ref
   count, unfinished-target count.
9. **Config references**: some spec fields declare `refParamId`; the field renders the
   doc's typed value plus **both** the Theoretical and Real values of that config
   param side by side. A side whose live value differs from the typed value (when the
   typed value is non-empty and the side's value is non-empty) is flagged **stale**.
   Stale sides offer a one-tap **sync** that writes the config value into the field.
   No auto-overwrite.
10. **Edit model**: any team member edits freely (same as configs). Local draft +
    Save via `updateTvsd`, Cancel discards, `saving` state.
11. **Permissions** enforced by Firestore rules (new rules for `tvsd`).
12. **No PDF export**: the app is a pretty presentation workspace; the PDF is produced
    in the FSG org tool.

## 3. Data model

Firestore collection `tvsd`, single document `current`:

| Field       | Type                                                                      | Notes                      |
| ----------- | ------------------------------------------------------------------------- | -------------------------- |
| `slug`      | string                                                                    | `'current'`                |
| `name`      | string                                                                    | e.g. `'TVSD 2026'`         |
| `values`    | map: `fieldId -> { value: string, status: FieldStatus, ref?: ConfigRef }` | keyed by template field id |
| `targets`   | array of `{ id, title, priority: 1\|2\|3, description }`                  | dynamic goal rows          |
| `forecast`  | map: `disciplineId -> { lastSeason, forecast, improvement }`              | fixed rows from template   |
| `updatedAt` | Timestamp                                                                 | set on each save           |
| `updatedBy` | string                                                                    | username of last editor    |

```ts
export type FieldStatus = "done" | "tbd" | "estimate" | "na" | "todo";
export interface ConfigRef {
  paramId: string;
}
export interface TvsdValue {
  value: string;
  status: FieldStatus;
  ref?: ConfigRef;
}
```

Notes:

- `values` keys reference template fields; unknown keys are ignored at render.
- A field whose `ref` is set is a **config-ref field**: the `value` is the doc's typed
  text; the `ref.paramId` pulls the live config values for display.
- Status `todo` is the default for an empty/blank field; `tbd`/`estimate`/`na` are
  explicit team choices; `done` means filled and confirmed.

## 4. Template (in code)

`src/lib/tvsdTemplate.ts`:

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
export const TVSD_TEMPLATE: TvsdSection[];
```

Helpers: `getTvsdSections(): TvsdSection[]`, `getTvsdFields(): TvsdField[]`,
`findTvsdField(id): TvsdField | undefined`.

### Section skeleton (mirrors `real_tvsd_example.md`)

| Section id    | Label                               | Subsections                                                                      | Fields (kind)                                                                                               |
| ------------- | ----------------------------------- | -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `general`     | General Information                 | —                                                                                | `team` (text), `university` (text), `carNumber` (text), `teamPage` (text), `releaser` (text), `date` (text) |
| `targets`     | Targets                             | —                                                                                | `targetsNarrative` (narrative) — goals live in the doc `targets` array                                      |
| `forecast`    | Performance Forecast                | —                                                                                | (no fields; rows live in the doc `forecast` map)                                                            |
| `mechanical`  | Mechanical / Structural Engineering | `chassis` (Chassis & Primary Structure), `aero` (Aerodynamics & Attachments)     | see table below                                                                                             |
| `driver`      | Driver Interface                    | `controls` (Controls & Displays), `ergonomics` (Ergonomics & Safety Integration) | see below                                                                                                   |
| `tractive`    | Tractive System                     | `accumulator` (Accumulator & Cooling), `drivetrain` (Motor, Gearbox & Inverter)  | see below                                                                                                   |
| `lv`          | LV-Electrics / Electronics          | `power` (Power & Distribution), `safety` (Safety & Control)                      | see below                                                                                                   |
| `performance` | Vehicle Performance                 | —                                                                                | see below                                                                                                   |
| `software`    | Software                            | —                                                                                | see below                                                                                                   |
| `autonomous`  | Autonomous Functionality            | —                                                                                | `notApplicable` (text)                                                                                      |

### Fields per subsystem

`mechanical.chassis`:
`chassisConstruction` (text), `bareFrameWeight` (text), `torsionalStiffness`
(config-ref → `fr.torsionalStiffness`), `crushZoneMaterial` (text), `feaStack` (text),
`chassisNarrative` (narrative).

`mechanical.aero`:
`aeroPackageMass` (text), `frontWingMounting` (text), `underbodyAttachment` (text),
`aeroNarrative` (narrative).

`driver.controls`:
`steeringWheelControls` (text), `driverInfoSystem` (text), `criticalInfo` (text),
`pedalCharacteristics` (text), `controlsNarrative` (narrative).

`driver.ergonomics`:
`pedalBoxAdjustability` (text), `seatIntegration` (text), `driverVisibility` (text),
`steeringWheel` (text).

`tractive.accumulator`:
`accumulatorCell` (text), `voltage` (config-ref → `et.batteryVoltage`),
`usableEnergy` (text), `peakDischargeRegen` (text), `coolingLayout` (text),
`coolantFlow` (text), `accumulatorNarrative` (narrative).

`tractive.drivetrain`:
`motorConfig` (text), `motorPeakPower` (text), `gearbox` (text), `inverter` (text),
`switchingFreq` (text).

`lv.power`:
`lvBattery` (text), `powerDistribution` (text), `harnessMass` (text),
`connectors` (text), `peakLoad` (text), `powerNarrative` (narrative).

`lv.safety`:
`keyControlUnits` (text), `commProtocols` (text), `criticalSensor` (text).

`performance` (no subsections):
`performancePrioritisation` (text), `torqueControl` (text), `suspensionType` (text),
`steeringSystem` (text), `lockToLock` (text), `damperType` (text), `brakeSystem` (text),
`brakeDiscs` (text), `tire` (text), `performanceNarrative` (narrative).

`software` (no subsections):
`vcuUpdateRate` (text), `dataLogging` (text), `telemetryMethod` (text),
`cicdPipeline` (text), `safetyMechanisms` (text), `softwareNarrative` (narrative).

### Forecast disciplines

`autoX`, `dvAutoX`, `acceleration`, `dvAcceleration`, `skidpad`, `dvSkidpad`,
`endurance`.

## 5. Data layer

`src/lib/tvsd.ts`:

- `getTvsd(): Promise<TvsdDoc>` — reads `tvsd/current`; returns empty-default when no
  doc exists (structure comes from the template at render, not stored).
- `updateTvsd(patch: TvsdPatch, updatedBy: string): Promise<void>` — `setDoc` with
  `merge: true`; patch may carry partial `values`, `targets`, `forecast`. Coerces
  inputs (trim strings, coerce statuses to the union, drop invalid refs).

## 6. Readiness & staleness (pure logic)

`src/lib/tvsdReadiness.ts`:

- `fieldReady(status: FieldStatus): boolean` — `done | estimate | na` → ready;
  `tbd | todo` → not ready.
- `sectionReadiness(section, values, targets, forecast)` → `{ ready, total }` for a
  section: counts every template field in that section (narrative counts as a field);
  for the `targets` section additionally each target as one field (ready when title +
  description non-empty); for the `forecast` section each discipline row as one field
  (ready when `forecast` non-empty).
- `overallReadiness(...)` → `{ ready, total }` across all sections.
- `tbdCount(values)`, `staleRefs(values, bothConfigs)` → `StaleRef[]` where
  `StaleRef = { fieldId, paramId, side: 'theoretical' | 'real', liveValue, docValue }`
  (a side is stale when both docValue and liveValue are non-empty and trimmed values
  differ).
- `unfinishedTargets(targets)` — count of targets not ready, for the banner.

## 7. Page & UI

`src/pages/tvsd/TvsdPage.tsx`, route `#/tvsd`, sidebar entry `TVSD`,
breadcrumb `Home / TVSD`.

- **Readiness banner** (top): overall `ready/total` + %, per-section chips with %, `n`
  TBDs, `n` stale refs, `n` unfinished targets.
- **Read mode**: sections rendered from the template; each field shows its value (or
  `—` when blank) and its status badge; config-ref fields show the typed value plus
  `Theo:` / `Real:` chips (live config values). Stale sides get a warning badge + sync
  button (sync writes the config value into the draft). Targets render as a list;
  forecast as a table.
- **Edit mode**: toggle like configs — inline inputs, a status `<select>` per field,
  narrative textareas, targets editor (add/remove rows with title / priority select /
  description), forecast table editor (3 inputs per discipline row). Cancel discards;
  Save writes the draft via `updateTvsd`; `saving` state.
- Config-ref sync in edit mode updates the draft (the live values load on read; sync
  is still manual one-tap per side). A field has one `value` string, so syncing the
  theoretical side writes that value over the field text, and syncing the real side
  overwrites it again — last tapped side wins. The stale badge clears once the field
  text equals that side's live value.
- Local loading/error state, per app convention. `<main key={page}>` remounts on
  navigation, so the load effect uses the same `cancelled` cleanup flag as
  ConfigPage/ComparePage.

## 8. Firestore rules

`firestore.rules` — add after the `configs` block:

```
match /tvsd/{docId} {
  allow read: if isTeamMember()
  allow write: if isTeamMember()
}
```

Must be re-published to the Firebase Console (user action) after merge.

## 9. Verification

- No test runner in repo. Per-task verification: `npm run build` (pass) + `npm run
lint` (oxlint, no new warnings).
- Pure-logic verification via throwaway scripts in the temp dir for readiness and
  stale-detection math.
- Playwright boot smoke on `#/tvsd` (auth shell expected offline; signed-in flow is a
  user action).
- tsconfig constraints: `noUnusedLocals`, `noUnusedParameters`, `verbatimModuleSyntax`,
  `erasableSyntaxOnly`. No `any`. No comments unless the why is non-obvious. New files
  use no semicolons / single quotes / 2-space indent; existing-file edits keep their
  style. Committed files end with a trailing newline.

## 10. Docs

- Wiki (submodule): `Code-Reference-Pages.md` + `Tech-Overview.md` rows for `tvsd.ts`,
  `tvsdTemplate.ts`, `tvsdReadiness.ts`, `TvsdPage.tsx`; pages list adds `tvsd`.

## 11. Non-goals

- No PDF export / generation (PDF is produced in the FSG org tool).
- No per-car/season history — a single current document.
- No department-scoped editing or review/approval workflow.
- No auto-sync of config refs (manual sync only).
- No in-app schema editing (structure is code-seeded).
- `real_tvsd_example.md` is reference material only; it is not seeded into the app
  (empty skeleton instead).
