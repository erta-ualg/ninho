# Configs: Theoretical & Real Technical Specification Reports

Date: 2026-09-11
Status: Approved design
Route context: `#/config-theoretical`, `#/config-real`, new `#/config-compare`

## 1. Overview

Turn the static `Configs` placeholder pages into real, editable car configuration
reports for FS26 — a TVSD-inspired technical specification document per config.

- **Theoretical** — the baseline/design-intent setup.
- **Real** — the current build state on the car.

Each config is an instance of a shared specification template (seeded in code),
with its own values, extra lines, installed parts, and notes. A third page compares
the two side by side, including numeric deltas. Deltas also appear inline on each
config page next to values that differ from the other config.

## 2. Requirements

1. Shared template: spec lines grouped by system code + an Overalls section. Template
   is defined in code (not user-editable).
2. Two config instances (Theoretical / Real) render the same template and store their
   own values.
3. Each config can have extra lines not present in the template (free-form lists).
4. Each config curates its own **installed parts** list, chosen from the `parts`
   collection (parts collection itself is untouched).
5. Each config has a single free-text **notes** textarea.
6. **Latest commit**: read-only field wired to the existing
   `getLatestCommit(config)` helper in `src/lib/testRuns.ts` (scans test runs for the
   latest commit of that config). Full commit management is a later feature.
7. **Compare page** (`#/config-compare`): side-by-side table of both configs with a
   numeric delta column.
8. **Inline delta**: on the Theoretical and Real pages, each template value shows a
   small `vs <Other>` delta annotation when both sides have parseable numeric values.
9. Any logged-in team member can edit config values, extras, parts, and notes freely.
   No review/approval gate.
10. Permissions are enforced by Firestore rules (new rules for `configs`).

## 3. Data model

Firestore collection `configs`, two documents keyed by slug:

```
configs/theoretical
configs/real
```

Document shape:

| Field       | Type                                              | Notes                      |
| ----------- | ------------------------------------------------- | -------------------------- |
| `slug`      | string                                            | `'theoretical' \| 'real'`  |
| `name`      | string                                            | `'Theoretical' \| 'Real'`  |
| `values`    | map: `paramId -> { value: string, note: string }` | keyed by template param id |
| `extras`    | array of `{ id, name, unit, value, note }`        | config-specific lines      |
| `parts`     | array of part ids (string)                        | curated installed parts    |
| `notes`     | string                                            | free-text notes            |
| `updatedAt` | Timestamp                                         | set on each save           |
| `updatedBy` | string                                            | username of last editor    |

Notes:

- `values` keys that reference template params; unknown keys are ignored at render
  (defensive against template changes).
- Empty `note` / `value` strings are trimmed; empty `value` → treated as "not set".
- `parts` entries that no longer resolve to a part are skipped at render (defensive
  against parts deletion).

## 4. Template (in code)

`src/lib/configTemplate.ts`:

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
export const CONFIG_TEMPLATE: ConfigSectionDef[];
```

Sections (order matters):

| id        | title                  | systemCode |
| --------- | ---------------------- | ---------- |
| `overall` | Overall Specifications | —          |
| `su`      | Suspension             | SU         |
| `st`      | Steering               | ST         |
| `br`      | Brakes                 | BR         |
| `wt`      | Wheels & Tires         | WT         |
| `fr`      | Frame                  | FR         |
| `ms`      | Monocoque / Structure  | MS         |
| `et`      | Electric Powertrain    | ET         |
| `lv`      | Low Voltage            | LV         |
| `dt`      | Drivetrain             | DT         |

Param ids are stable strings, e.g. `'su.rideHeightFront'`, `'overall.weight'`.
Each section seeds a starter parameter set (name + unit). Structure changes require a
code change (per design decision).

Helpers exported:

- `getConfigSections()` — flattened sections for rendering.
- `getConfigParams()` — flattened param definitions (id, name, unit).
- `findParam(id)` — template param lookup (used to keep renders stable if a values
  key references a param removed from the template).

## 5. Data layer

`src/lib/configs.ts` (mirrors existing `lib/*.ts` patterns):

- `type ConfigSlug = 'theoretical' | 'real'`
- `interface ConfigValue { value: string; note: string }`
- `interface ConfigExtra { id: string; name: string; unit: string; value: string; note: string }`
- `interface CarConfig { slug, name, values: Record<string, ConfigValue>, extras: ConfigExtra[], parts: string[], notes, updatedAt: Date, updatedBy }`
- `getConfig(slug): Promise<CarConfig>` — `getDoc(configs/{slug})`; returns empty default document if missing.
- `updateConfig(slug, patch): Promise<void>` — `setDoc(..., { merge: true })` on
  `values`, `extras`, `parts`, `notes`, `updatedAt: serverTimestamp()`, `updatedBy`.
  Arrays are written as whole units (edited as a unit in the UI, so merge is safe).
- `getBothConfigs(): Promise<{ theoretical: CarConfig; real: CarConfig }>`
  — parallel `getDoc` calls (used by both the pages for inline delta and the compare page).

`getLatestCommit(config)` is reused from `src/lib/testRuns.ts` (no change).

### Delta computation

`src/lib/configDelta.ts`:

- `parseNumber(value: string): number | null` — strips non-numeric characters, keeps the
  first numeric token `-?[0-9]+([.,][0-9]+)?`.
- `numericDelta(theo: string, real: string): { abs: number; pct: number } | null`
  — `null` when either side fails to parse.
- `deltaBadgeClass(delta)`: green when `abs` is 0, neutral otherwise (no good/bad
  judgement — a difference is informational, not inherently wrong).

## 6. Pages

### 6.1 ConfigPage (rewritten) — `config-theoretical`, `config-real`

Loads its own config, the other config (for inline delta), the full parts list, and
`getLatestCommit(name)` in parallel (`useEffect` + local loading/error state, matching
`TestRunsPage` pattern).

Read mode:

- Header: title + `Config` badge; subtitle shows `Last update by X · updatedAt` and
  `Latest commit <hash>` (read-only, from test-runs; `—` when none).
- Body: one card per template section. Each row: param **name**, current **value +
  unit**, optional note (muted, under value), and when the other config has a
  parseable numeric value and differs, an inline badge:
  `−2.0 mm vs Real` (or `vs Theoretical`). Zero-delta rows get no badge
  (cleaner); the delta is visible on the compare page.
- Extras section(s): extra lines rendered after template sections (grouped under a
  plain "Additional specs" card).
- **Installed parts** card: resolves `parts` ids, lists part `id`, `system`, display
  name, `qty_per_car`. Empty state: "No installed parts yet."
- **Notes** card: renders the notes text or empty-state.

Edit mode (toggle button in header): inline text inputs for value and note per
template row; add/remove extra lines (name, unit, value, note); installed parts
picker (search box filters parts list, click toggles membership, current picks
shown); notes textarea. Save → `updateConfig(slug, patch)`; Cancel discards local
state. Errors shown in an `alert`.

### 6.2 ComparePage (new) — `config-compare`

Loads both configs + template. Read-only table: one row per template param
(flattened across sections), grouped by section cards:

| Param | Unit | Theoretical | Real | Δ |

- Value cells show set values; `—` when unset.
- Δ shows absolute value + (unit) and `+x.x%`/`−x.x%` when the theoretical side is
  the baseline and both parse. `0` when equal (rendered as "0").
- Extras appear as trailing rows in "Additional (one side only)" cards: rows only
  in Theoretical or only in Real get the value in their column and `—` on the other.
- Header shows both config titles and their latest-commit values (read-only).
- No editing.

### 6.3 App wiring

- `App.tsx`: add `'config-compare'` to the valid-pages list; render
  `ConfigPage` for both config routes and `ComparePage` for `config-compare`;
  add breadcrumb `Home / Configs / Compare`.
- `Sidebar.tsx`: add a `Compare` entry under the existing two configs entries.
- `AboutPage.tsx`: the hubs row currently links `config-real` with detail
  "Configs · Theoretical vs Real" — repoint it to `config-compare` (detail
  "Configs · Theoretical vs Real comparison").
- `configContent` placeholder map in `ConfigPage.tsx` is deleted (replaced by real
  data).

## 7. Firestore rules

Add to `firestore.rules`:

- `configs/{slug}`: `read: if signed in` and authenticated users can
  `create/update/delete` on `configs/{id}` (everyone edits freely; keep
  `request.auth.uid != null && exists(/databases/$(database)/documents/users/$(request.auth.token.email))`
  consistent with the rest of the rules where applicable). The user re-publishes rules
  to the Firebase Console after merge (same as the previous sponsor-rules work).

## 8. Error handling & loading

- All pages: local `loading` / `error` state; spinner card while loading; `alert
alert-error` on failure (matches existing pages).
- No global state manager; components own their data (existing convention).

## 9. Out of scope (explicit)

- Full commit management (linking commits to configs, editing them) — only the
  read-only latest-commit via test runs now.
- Attachments / figures / PDF export (real TVSD has these) — future.
- Dated note entries — single textarea only.
- User-editable template, department-scoped editing, review/approval workflow,
  value version history — all rejected/not required.

## 10. Verification

No test framework in the repo. Verify by:

- `npm run build` (tsc + vite) and `npm run lint` (oxlint) — must be clean of new warnings.
- Dev-server smoke via the Playwright helper: boot app, open `#/config-theoretical`,
  `#/config-real`, `#/config-compare` and assert the pages render (fields present).
- Full edit-flow verification (edit values, add extra, add parts, save, reload)
  requires a signed-in session in a real browser; ask the user to confirm after merge.
