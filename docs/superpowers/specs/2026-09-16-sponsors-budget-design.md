# Sponsors: remove `received`, relabel `committed` as "Budget"

Date: 2026-09-16
Status: approved
Scope: `src/lib/sponsors.ts`, `src/components/SponsorFormModal.tsx`, `src/pages/sponsors/SponsorsOverviewPage.tsx`, `src/pages/sponsors/SponsorsRosterPage.tsx`

## Problem

Sponsors currently carry two money numbers: `committed` (what a sponsor has
promised) and `received` (what has actually been banked). The team only needs to
know how much money it can use, so `received` adds a field to maintain and a
percentage that nobody acts on. Remove `received` and present the single money
number as "Budget".

## Decisions

- **Hard remove `received`.** Delete it from the data model, input type, mappers,
  and write functions. No deprecated placeholder field.
- **UI-only rename.** The stored Firestore key stays `committed`; only
  user-visible labels change to "Budget". No key migration.
- **No data cleanup now.** Existing sponsor docs keep their stale `received`
  value. `mapDoc` reads known fields only, so the stale value is never surfaced
  or rewritten. A future cleanup can delete the field if desired.
- **No Firestore rules change.** `firestore.rules` does not reference either
  field.

## Changes

### `src/lib/sponsors.ts`

- Remove `received` from the `Sponsor` interface.
- Remove `received` from `SponsorInput`.
- Remove `received: toNumber(data.received)` from `mapDoc`.
- Remove `received: toNumber(input.received)` from `addSponsor` and
  `updateSponsor`.
- `committed` and its `toNumber` coercion stay unchanged.

### `src/components/SponsorFormModal.tsx`

- Remove `received: 0` from `empty`.
- Remove `received: sponsor.received` from the edit-mode initializer.
- Replace the two-column Committed/Received row with a single full-width input:
  label `Budget (€)`, bound to `committed`, `toNumber` handling unchanged
  (`Number(e.target.value)`).

### `src/pages/sponsors/SponsorsOverviewPage.tsx`

- Remove the `received` reduce and its entry in the returned `stats` object.
- Delete the "Received" stat card, including its `% of committed` description.
- Relabel the "Committed" stat card title to `Budget`. Its value keeps the
  `€ + stats.committed.toFixed(0)` formatting and the "Across all partners"
  description.

### `src/pages/sponsors/SponsorsRosterPage.tsx`

- Remove the "Received" table header and cell.
- Relabel the "Committed" header to `Budget`.
- Update the loading/empty row `colSpan` from `10` to `9`.

## Verification

- `npm run build` and `npm run lint` pass (no test runner in this project).
- Manual check on the dev server: the sponsor form shows one money field,
  "Budget (€)"; the Overview shows a "Budget" stat and no "Received" stat; the
  Roster shows a "Budget" column and no "Received" column.
- No `received` references remain in the four files (grep).

## Out of scope

- Migrating or deleting stale `received` values in Firestore.
- Renaming the `committed` Firestore key.
- Any other sponsor field.
