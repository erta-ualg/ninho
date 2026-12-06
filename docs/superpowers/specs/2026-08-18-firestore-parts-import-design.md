# Firestore Parts Import — Design Spec

Date: 2026-08-18

> **Sensitive fixture removed:** The original `sampleCCBOM.csv` was removed from the repository for privacy. The examples below use a synthetic `synthetic-bom.csv` with the same columns.

## Goal

Import the 136 part rows from `synthetic-bom.csv` (exported from the FSG website) into the Firestore `parts` collection, creating the collection if it does not exist. Each CSV row becomes one document. No changes to the React app.

## Approach

A standalone Node.js ESM script, `scripts/import-parts.mjs`, that:

1. Parses `synthetic-bom.csv` using `csv-parse`.
2. Maps each row to the parts document schema.
3. Generates `FS26-XXX-NNN` ids, sequential per system in CSV row order.
4. Authenticates to Firestore with the Admin SDK via a service account key.
5. Prints a dry-run summary first; only writes after confirmation.
6. Writes documents to `parts/{id}`, creating the collection implicitly.

New dev dependencies: `firebase-admin`, `csv-parse`.

## Schema Mapping

| Field             | Source                                                                        |
| ----------------- | ----------------------------------------------------------------------------- |
| `id`              | Generated `FS26-XXX-NNN` (sequential per system in CSV order)                 |
| `displayName`     | `part`                                                                        |
| `system`          | Full system name (e.g. `Suspension`)                                          |
| `system_code`     | CSV `system` (e.g. `SU`)                                                      |
| `weMade`          | `makebuy == 'm'`                                                              |
| `supplier`        | `""` (empty, reserved)                                                        |
| `material`        | `""` (empty, reserved)                                                        |
| `cost_eur`        | `part_costs` parsed from European decimal format (e.g. `"301,49"` → `301.49`) |
| `weight_g`        | `0` (reserved)                                                                |
| `status`          | `"Active"`                                                                    |
| `cad_url`         | `""` (empty, reserved)                                                        |
| `rationale`       | `""` (empty, reserved)                                                        |
| `qty_per_car`     | `part_quantity`                                                               |
| `qty_spares`      | `0`                                                                           |
| `is_assembly`     | `false`                                                                       |
| `parent_assembly` | `assembly_no`                                                                 |
| `processes`       | `[]` (reserved)                                                               |
| `fasteners`       | `[]` (reserved)                                                               |
| `datasheet_url`   | `""` (empty, reserved)                                                        |
| `certifications`  | `[]` (reserved)                                                               |
| `serial_number`   | `""` (empty, reserved)                                                        |
| `comments`        | `part_comments`                                                               |
| `cost_eur_total`  | `part_costs_sum` parsed                                                       |
| `fsg_part_no`     | `part_no`                                                                     |
| `assembly`        | CSV `assembly`                                                                |
| `sub_assembly`    | CSV `sub_assembly`                                                            |
| `makebuy`         | `b` / `m`                                                                     |

## System Code Mapping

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

## CSV Parsing Notes

- The CSV contains quoted fields with embedded quotes and commas (e.g. `"Impaxx™ 700 (4"" x 24"" x 20"")"`), so `csv-parse` with default RFC4180 handling is required — do not hand-split on commas.
- Numbers use European formatting: comma as decimal separator and period as thousands separator. Parse e.g. `"1.114,56"` → `1114.56`.
- Empty numeric cells parse to `0`.

## Script Behavior

- Read CSV from `synthetic-bom.csv` (path overridable via CLI arg).
- Print counts per system and the first few docs as a dry-run.
- Require confirmation before writing. Provide `--yes` to skip the prompt for non-interactive use.
- Authenticate via `GOOGLE_APPLICATION_CREDENTIALS` env var or `--key <path>` flag.
- The service account key file must not be committed; the repo `.gitignore` already covers `*.local`, the key is referenced by path only.
- Exit with a summary of documents written.

## Out of Scope

- No Firestore reads.
- No changes to the React frontend.
- No assembly documents (assemblies referenced via `parent_assembly` only).
- No idempotency/merge handling — writes are plain creates; re-running may fail on existing ids (acceptable for a one-off import).
