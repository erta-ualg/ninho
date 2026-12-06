# Firestore Parts Import Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

> **Sensitive fixture removed:** The original `sampleCCBOM.csv` was removed from the repository for privacy. The examples below use a synthetic `synthetic-bom.csv` with the same columns.

**Goal:** Import the 136 part rows from `synthetic-bom.csv` into the Firestore `parts` collection as one document per row, using generated `FS26-XXX-NNN` ids.

**Architecture:** A standalone Node.js ESM script (`scripts/import-parts.mjs`) parses the CSV with `csv-parse`, maps rows to documents via a pure mapping module (`scripts/parts-mapper.mjs`), dry-runs, then writes to Firestore with the Admin SDK using a service account key. Mapping logic is tested with Node's built-in `node:test` runner.

**Tech Stack:** Node.js 24 (ESM, `node --test`), `csv-parse` (RFC4180), `firebase-admin` (Admin SDK).

## Global Constraints

- Node.js >= 22 (repo runs v24.15.0; built-in `node --test` runner used, no test framework dependency).
- Numbers in the CSV use European format: comma decimal separator, period thousands separator. Parse `"1.114,56"` → `1114.56`; empty numeric cell → `0`.
- Document id format: `FS26-XXX-NNN`, sequential per system in CSV row order, zero-padded to 3 digits (e.g. `FS26-SUS-001`).
- System code→name/prefix mapping (verbatim from spec):

| CSV system | Full name      | id prefix  |
| ---------- | -------------- | ---------- |
| BR         | Brakes         | `FS26-BRK` |
| DT         | Drivetrain     | `FS26-DRT` |
| ET         | Electronics    | `FS26-ETC` |
| FR         | Frame          | `FS26-FRM` |
| LV         | Low Voltage    | `FS26-LV`  |
| MS         | Safety         | `FS26-SAF` |
| ST         | Steering       | `FS26-STR` |
| SU         | Suspension     | `FS26-SUS` |
| WT         | Wheels & Tires | `FS26-WHL` |

- No changes to the React app. No assembly documents. Service account key referenced by path only, never committed.
- `weMade` = `makebuy == 'm'`.

## File Structure

- `scripts/parts-mapper.mjs` — pure mapping functions (number parsing, system lookup, id generation, row→document mapping). No Firestore/CSV I/O.
- `scripts/parts-mapper.test.mjs` — `node:test` tests for every mapper function.
- `scripts/import-parts.mjs` — CLI entry: reads CSV, maps rows, dry-run summary, confirmation prompt, Firestore write via batched `set()`.

---

### Task 1: Install dependencies

**Files:**

- Modify: `package.json`

**Interfaces:**

- Produces: `firebase-admin` and `csv-parse` available to `scripts/*.mjs`.

- [ ] **Step 1: Install dependencies**

Run:

```bash
npm install firebase-admin csv-parse
```

- [ ] **Step 2: Verify install**

Run: `node -e "import('firebase-admin'); import('csv-parse'); console.log('ok')"`
Expected: prints `ok`, no errors.

- [ ] **Step 3: Commit**

```bash
git add package.json package-lock.json
git commit -m "chore: add firebase-admin and csv-parse for parts import"
```

---

### Task 2: Parts mapper module (number parsing + system lookup)

**Files:**

- Create: `scripts/parts-mapper.mjs`
- Test: `scripts/parts-mapper.test.mjs`

**Interfaces:**

- Produces:
  - `parseEuropeanNumber(raw: string): number` — `"1.114,56"` → `1114.56`, `"0,00"` → `0`, `""` → `0`.
  - `SYSTEM_NAMES: Record<string, string>` — `{ BR: 'Brakes', ..., WT: 'Wheels & Tires' }`.
  - `SYSTEM_PREFIXES: Record<string, string>` — `{ BR: 'FS26-BRK', ..., WT: 'FS26-WHL' }`.

- [ ] **Step 1: Write the failing test**

```js
// scripts/parts-mapper.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  parseEuropeanNumber,
  SYSTEM_NAMES,
  SYSTEM_PREFIXES,
} from "./parts-mapper.mjs";

test("parseEuropeanNumber converts European decimal format", () => {
  assert.equal(parseEuropeanNumber("1.114,56"), 1114.56);
  assert.equal(parseEuropeanNumber("301,49"), 301.49);
  assert.equal(parseEuropeanNumber("0,00"), 0);
  assert.equal(parseEuropeanNumber(""), 0);
  assert.equal(parseEuropeanNumber("0"), 0);
});

test("system lookups cover all nine systems", () => {
  const codes = ["BR", "DT", "ET", "FR", "LV", "MS", "ST", "SU", "WT"];
  for (const code of codes) {
    assert.ok(SYSTEM_NAMES[code], `missing name for ${code}`);
    assert.ok(SYSTEM_PREFIXES[code], `missing prefix for ${code}`);
  }
  assert.equal(SYSTEM_NAMES.SU, "Suspension");
  assert.equal(SYSTEM_PREFIXES.SU, "FS26-SUS");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test scripts/parts-mapper.test.mjs`
Expected: FAIL — `Cannot find module './parts-mapper.mjs'`.

- [ ] **Step 3: Write the minimal implementation**

```js
// scripts/parts-mapper.mjs
export function parseEuropeanNumber(raw) {
  if (raw == null || String(raw).trim() === "") return 0;
  const cleaned = String(raw).replace(/\./g, "").replace(",", ".");
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : 0;
}

export const SYSTEM_NAMES = {
  BR: "Brakes",
  DT: "Drivetrain",
  ET: "Electronics",
  FR: "Frame",
  LV: "Low Voltage",
  MS: "Safety",
  ST: "Steering",
  SU: "Suspension",
  WT: "Wheels & Tires",
};

export const SYSTEM_PREFIXES = {
  BR: "FS26-BRK",
  DT: "FS26-DRT",
  ET: "FS26-ETC",
  FR: "FS26-FRM",
  LV: "FS26-LV",
  MS: "FS26-SAF",
  ST: "FS26-STR",
  SU: "FS26-SUS",
  WT: "FS26-WHL",
};
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test scripts/parts-mapper.test.mjs`
Expected: PASS — all tests green.

- [ ] **Step 5: Commit**

```bash
git add scripts/parts-mapper.mjs scripts/parts-mapper.test.mjs
git commit -m "feat: add parts mapper number parsing and system lookup"
```

---

### Task 3: Parts mapper — id generation

**Files:**

- Modify: `scripts/parts-mapper.mjs`
- Test: `scripts/parts-mapper.test.mjs`

**Interfaces:**

- Consumes: `SYSTEM_PREFIXES` from Task 2.
- Produces: `generateIds(rows: Array<{ system: string }>): Map<string, string>` — assigns `FS26-XXX-NNN` to each row, sequential per system in array order, zero-padded to 3 digits. Keyed by the row object itself.

- [ ] **Step 1: Write the failing test**

Append to `scripts/parts-mapper.test.mjs`:

```js
import { generateIds } from "./parts-mapper.mjs";

test("generateIds numbers sequentially per system in row order", () => {
  const rows = [
    { system: "SU" },
    { system: "SU" },
    { system: "BR" },
    { system: "SU" },
  ];
  const ids = generateIds(rows);
  assert.equal(ids.get(rows[0]), "FS26-SUS-001");
  assert.equal(ids.get(rows[1]), "FS26-SUS-002");
  assert.equal(ids.get(rows[2]), "FS26-BRK-001");
  assert.equal(ids.get(rows[3]), "FS26-SUS-003");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test scripts/parts-mapper.test.mjs`
Expected: FAIL — `generateIds is not a function`.

- [ ] **Step 3: Write the minimal implementation**

Add to `scripts/parts-mapper.mjs`:

```js
export function generateIds(rows) {
  const counters = {};
  const ids = new Map();
  for (const row of rows) {
    const code = row.system;
    counters[code] = (counters[code] ?? 0) + 1;
    ids.set(
      row,
      `${SYSTEM_PREFIXES[code]}-${String(counters[code]).padStart(3, "0")}`,
    );
  }
  return ids;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test scripts/parts-mapper.test.mjs`
Expected: PASS — all tests green.

- [ ] **Step 5: Commit**

```bash
git add scripts/parts-mapper.mjs scripts/parts-mapper.test.mjs
git commit -m "feat: add per-system sequential id generation"
```

---

### Task 4: Parts mapper — row to document

**Files:**

- Modify: `scripts/parts-mapper.mjs`
- Test: `scripts/parts-mapper.test.mjs`

**Interfaces:**

- Consumes: `parseEuropeanNumber`, `SYSTEM_NAMES` from Task 2.
- Produces: `mapRowToPart(row: Record<string, string>, id: string): object` — returns the full document per the spec schema table.

- [ ] **Step 1: Write the failing test**

Append to `scripts/parts-mapper.test.mjs`:

```js
import { mapRowToPart } from "./parts-mapper.mjs";

test("mapRowToPart produces the full document schema", () => {
  const row = {
    system: "SU",
    assembly: "A-Arms front lower",
    sub_assembly: "",
    assembly_no: "1538-SU-A0004",
    part: "Inferior A - Arms front",
    part_comments: "AISI 4130 Chromoly",
    makebuy: "m",
    part_quantity: "2",
    part_costs: "0,00",
    part_costs_sum: "0,00",
    part_no: "1538-SU-00004",
  };
  const doc = mapRowToPart(row, "FS26-SUS-001");
  assert.equal(doc.id, "FS26-SUS-001");
  assert.equal(doc.displayName, "Inferior A - Arms front");
  assert.equal(doc.system, "Suspension");
  assert.equal(doc.system_code, "SU");
  assert.equal(doc.weMade, true);
  assert.equal(doc.cost_eur, 0);
  assert.equal(doc.qty_per_car, 2);
  assert.equal(doc.status, "Active");
  assert.equal(doc.is_assembly, false);
  assert.equal(doc.parent_assembly, "1538-SU-A0004");
  assert.equal(doc.comments, "AISI 4130 Chromoly");
  assert.equal(doc.fsg_part_no, "1538-SU-00004");
  assert.equal(doc.assembly, "A-Arms front lower");
  assert.equal(doc.sub_assembly, "");
  assert.equal(doc.makebuy, "m");
  assert.equal(doc.supplier, "");
  assert.equal(doc.weight_g, 0);
  assert.equal(doc.qty_spares, 0);
  assert.deepEqual(doc.processes, []);
  assert.deepEqual(doc.fasteners, []);
  assert.deepEqual(doc.certifications, []);
});

test("mapRowToPart handles bought parts and European costs", () => {
  const row = {
    system: "ET",
    assembly: "Engine / Motors",
    sub_assembly: "",
    assembly_no: "1538-ET-A0003",
    part: "Motor",
    part_comments: "Kunray kr5v 72v 5000w",
    makebuy: "b",
    part_quantity: "2",
    part_costs: "301,49",
    part_costs_sum: "602,98",
    part_no: "1538-ET-00003",
  };
  const doc = mapRowToPart(row, "FS26-ETC-001");
  assert.equal(doc.weMade, false);
  assert.equal(doc.cost_eur, 301.49);
  assert.equal(doc.cost_eur_total, 602.98);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test scripts/parts-mapper.test.mjs`
Expected: FAIL — `mapRowToPart is not a function`.

- [ ] **Step 3: Write the minimal implementation**

Add to `scripts/parts-mapper.mjs`:

```js
export function mapRowToPart(row, id) {
  return {
    id,
    displayName: row.part ?? "",
    system: SYSTEM_NAMES[row.system] ?? row.system ?? "",
    system_code: row.system ?? "",
    weMade: row.makebuy === "m",
    supplier: "",
    material: "",
    cost_eur: parseEuropeanNumber(row.part_costs),
    weight_g: 0,
    status: "Active",
    cad_url: "",
    rationale: "",
    qty_per_car: parseInt(row.part_quantity ?? "0", 10) || 0,
    qty_spares: 0,
    is_assembly: false,
    parent_assembly: row.assembly_no ?? "",
    processes: [],
    fasteners: [],
    datasheet_url: "",
    certifications: [],
    serial_number: "",
    comments: row.part_comments ?? "",
    cost_eur_total: parseEuropeanNumber(row.part_costs_sum),
    fsg_part_no: row.part_no ?? "",
    assembly: row.assembly ?? "",
    sub_assembly: row.sub_assembly ?? "",
    makebuy: row.makebuy ?? "",
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test scripts/parts-mapper.test.mjs`
Expected: PASS — all tests green.

- [ ] **Step 5: Commit**

```bash
git add scripts/parts-mapper.mjs scripts/parts-mapper.test.mjs
git commit -m "feat: map CSV rows to parts documents"
```

---

### Task 5: Import CLI script

**Files:**

- Create: `scripts/import-parts.mjs`
- Modify: `package.json` (add `import:parts` script)

**Interfaces:**

- Consumes: `parseEuropeanNumber` (unused directly — via mapper), `generateIds`, `mapRowToPart`, `SYSTEM_NAMES`, `SYSTEM_PREFIXES` from Tasks 2–4; `csv-parse` and `firebase-admin`.
- Produces: runnable CLI:
  - `node scripts/import-parts.mjs [csvPath] [--dry-run] [--yes] [--key <path>]`
  - Default `csvPath` = `synthetic-bom.csv`.
  - Prints per-system counts + first 3 sample docs as dry-run.
  - Without `--yes`, prompts `Write N docs to Firestore? (y/N)` via stdin.
  - Writes all docs in one Firestore batch (`parts/{id}`).
  - Authentication: `--key <path>` uses a service account cert; otherwise `GOOGLE_APPLICATION_CREDENTIALS` (application default).
  - Prints `Imported N documents to parts.` on success.

- [ ] **Step 1: Write the script**

```js
// scripts/import-parts.mjs
import { readFileSync } from "node:fs";
import { parse } from "csv-parse/sync";
import { parseArgs } from "node:util";
import readline from "node:readline/promises";
import {
  generateIds,
  mapRowToPart,
  SYSTEM_NAMES,
  SYSTEM_PREFIXES,
} from "./parts-mapper.mjs";

function parseCli() {
  const { values, positionals } = parseArgs({
    options: {
      "dry-run": { type: "boolean", default: false },
      yes: { type: "boolean", default: false },
      key: { type: "string" },
    },
    allowPositionals: true,
  });
  const csvPath = positionals[0] ?? "synthetic-bom.csv";
  return { csvPath, ...values };
}

function readRows(csvPath) {
  const content = readFileSync(csvPath, "utf8");
  return parse(content, {
    columns: true,
    skip_empty_lines: true,
    trim: false,
  });
}

function countBySystem(rows) {
  const counts = {};
  for (const row of rows) {
    const code = row.system;
    counts[code] = (counts[code] ?? 0) + 1;
  }
  return counts;
}

async function confirm(count) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  const answer = await rl.question(
    `Write ${count} documents to Firestore 'parts' collection? (y/N) `,
  );
  rl.close();
  return answer.trim().toLowerCase() === "y";
}

async function main() {
  const { csvPath, "dry-run": dryRun, yes, key } = parseCli();

  const rows = readRows(csvPath);
  if (rows.length === 0) {
    console.error(`No rows found in ${csvPath}`);
    process.exit(1);
  }

  const ids = generateIds(rows);
  const docs = rows.map((row) => mapRowToPart(row, ids.get(row)));

  console.log(`Read ${rows.length} rows from ${csvPath}`);
  console.log("Counts per system:");
  for (const [code, count] of Object.entries(countBySystem(rows))) {
    const name = SYSTEM_NAMES[code] ?? code;
    const prefix = SYSTEM_PREFIXES[code] ?? code;
    console.log(`  ${prefix} (${name}): ${count}`);
  }

  console.log("Sample documents:");
  for (const doc of docs.slice(0, 3)) {
    console.log(JSON.stringify(doc, null, 2));
  }

  if (dryRun) {
    console.log("Dry run complete — no documents written.");
    return;
  }

  if (!yes && !(await confirm(docs.length))) {
    console.log("Aborted — no documents written.");
    return;
  }

  let admin;
  try {
    const { initializeApp, cert, applicationDefault } =
      await import("firebase-admin/app");
    if (key) {
      admin = initializeApp({ credential: cert(key) });
    } else {
      admin = initializeApp({ credential: applicationDefault() });
    }
  } catch (error) {
    console.error(
      "Failed to initialize Firebase. Provide --key <path> or set GOOGLE_APPLICATION_CREDENTIALS.",
    );
    console.error(error.message);
    process.exit(1);
  }

  const { getFirestore } = await import("firebase-admin/firestore");
  const db = getFirestore(admin);
  const batch = db.batch();
  const partsCol = db.collection("parts");
  for (const doc of docs) {
    batch.set(partsCol.doc(doc.id), doc);
  }
  await batch.commit();

  console.log(`Imported ${docs.length} documents to 'parts'.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
```

- [ ] **Step 2: Verify dry-run works without Firebase**

Run: `node scripts/import-parts.mjs --dry-run`
Expected: prints `Read 136 rows from synthetic-bom.csv`, per-system counts summing to 136, three sample documents, then `Dry run complete — no documents written.` No Firebase errors.

- [ ] **Step 3: Add the npm script**

Add to `package.json` scripts:

```json
"import:parts": "node scripts/import-parts.mjs"
```

- [ ] **Step 4: Commit**

```bash
git add scripts/import-parts.mjs package.json
git commit -m "feat: add Firestore parts import CLI"
```

---

### Task 6: Full test run + smoke test

**Files:**

- No source changes.

**Interfaces:**

- Consumes: all prior tasks.

- [ ] **Step 1: Run the full test suite**

Run: `node --test scripts/`
Expected: PASS — all `parts-mapper` tests green.

- [ ] **Step 2: Run lint**

Run: `npm run lint`
Expected: passes (no new violations). If `scripts/*.mjs` are linted and flagged, that is acceptable as long as it is pre-existing config behavior; do not add suppressions without checking with the user.

- [ ] **Step 3: Commit any lint-driven fixes (if needed)**

```bash
git add -A
git commit -m "fix: lint cleanup for import scripts"
```

Only if Step 2 produced changes.

---

## Notes for the executor

- Task 5 requires a real service account to actually write to Firestore. The dry-run and all mapper tests work without credentials. Coordinate the real run with the user: they provide the key path via `--key` or `GOOGLE_APPLICATION_CREDENTIALS`.
- The `parts` collection is created implicitly by Firestore on first write.
- Re-running the import may fail on existing document ids (`ALREADY_EXISTS`); this is acceptable per the spec (plain creates, no merge).
