# Sponsors Budget Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove the sponsor `received` money field and present the single `committed` number to users as "Budget".

**Architecture:** Type-driven removal. The `Sponsor` / `SponsorInput` types couple all four files, so the change lands as one coherent commit: drop `received` from the data layer and fix the three consumers (form, overview, roster). The stored Firestore key stays `committed`; only labels change. Stale `received` values in Firestore are left in place and never read.

**Tech Stack:** React 19, TypeScript 6 (strict), Firebase 12, oxlint. No test runner — verification is `npm run build` + `npm run lint`.

## Global Constraints

- No test runner exists. Verify with `npm run build` and `npm run lint` only.
- Firestore key stays `committed`; do not rename it. Only user-visible labels become "Budget".
- Stale `received` values in existing Firestore docs are NOT migrated or deleted.
- `todo.md` is user WIP and must never be staged or committed.
- Commit directly on the `dev` branch (no feature branch, no worktree).
- Follow existing file conventions: `sponsors.ts` and `SponsorFormModal.tsx` use semicolons/double quotes; `SponsorsOverviewPage.tsx` and `SponsorsRosterPage.tsx` use no semicolons/single quotes. Do not reformat unrelated lines.

---

### Task 1: Remove `received` and relabel `committed` as Budget

**Files:**
- Modify: `src/lib/sponsors.ts`
- Modify: `src/components/SponsorFormModal.tsx`
- Modify: `src/pages/sponsors/SponsorsOverviewPage.tsx`
- Modify: `src/pages/sponsors/SponsorsRosterPage.tsx`

**Interfaces:**
- Consumes: nothing from earlier tasks.
- Produces: `Sponsor` and `SponsorInput` no longer have a `received` property. `committed: number` remains on both. No new exports.

- [ ] **Step 1: Remove `received` from the data layer**

In `src/lib/sponsors.ts`:

Delete the `received: number;` line from the `Sponsor` interface (was line 57).
Delete the `received: number;` line from `SponsorInput` (was line 141).
Delete `received: toNumber(data.received),` from `mapDoc` (was line 110).
Delete `received: toNumber(input.received),` from `addSponsor` (was line 161).
Delete `received: toNumber(input.received),` from `updateSponsor` (was line 181).

Result for `addSponsor`:

```ts
  await addDoc(collection(db, COLLECTION), {
    ...input,
    committed: toNumber(input.committed),
    notes: initialNotes.map((n) => ({
      text: n.text,
      by: n.by,
      at: n.at instanceof Date ? n.at : new Date(),
    })),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
```

Result for `updateSponsor`:

```ts
  await setDoc(
    doc(db, COLLECTION, id),
    {
      ...input,
      committed: toNumber(input.committed),
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
```

- [ ] **Step 2: Update the form modal**

In `src/components/SponsorFormModal.tsx`:

Delete `received: 0,` from `empty`.
Delete `received: sponsor.received,` from the edit-mode initializer.

Replace the two-column money row (the `<div className="grid grid-cols-2 gap-3">` block containing Committed and Received) with a single full-width field:

```tsx
          <div>
            <label className="label text-sm pb-1">Budget (€)</label>
            <input
              type="number"
              min={0}
              value={form.committed}
              onChange={(e) => set("committed", Number(e.target.value))}
              className="input input-bordered input-sm w-full font-mono"
            />
          </div>
```

- [ ] **Step 3: Update the overview page**

In `src/pages/sponsors/SponsorsOverviewPage.tsx`:

Remove the `received` reduce (was line 39) and drop `received` from the returned object (was line 41):

```tsx
  const stats = useMemo(() => {
    const active = sponsors.filter(s => s.status === 'active')
    const committed = sponsors.reduce((a, s) => a + s.committed, 0)
    const pending = sponsors.filter(s => s.status === 'pending' || s.status === 'lead')
    return { total: sponsors.length, active: active.length, committed, pending: pending.length }
  }, [sponsors])
```

Delete the entire "Received" stat `<div className="stat">` block (was lines 91-95). Relabel the Committed card title:

```tsx
            <div className="stat">
              <div className="stat-title">Budget</div>
              <div className="stat-value">{loading ? '—' : '€' + stats.committed.toFixed(0)}</div>
              <div className="stat-desc">Across all partners</div>
            </div>
```

- [ ] **Step 4: Update the roster page**

In `src/pages/sponsors/SponsorsRosterPage.tsx`:

Delete the `<th className="text-right">Received</th>` header line.
Change the Committed header to `<th className="text-right">Budget</th>`.
Delete the Received cell:

```tsx
                      <td className="text-right font-mono">
                        €{s.received.toFixed(0)}
                      </td>
```

Change both `colSpan={10}` occurrences (loading row and empty row) to `colSpan={9}`.

- [ ] **Step 5: Verify build and lint**

Run: `npm run build`
Expected: exit 0. The pre-existing Rollup chunk-size warning and the pre-existing `gantt-view.tsx` exhaustive-deps warning are acceptable.

Run: `npm run lint`
Expected: exit 0.

- [ ] **Step 6: Confirm no `received` references remain**

Run: `git grep -n "received" -- src/lib/sponsors.ts src/components/SponsorFormModal.tsx src/pages/sponsors/SponsorsOverviewPage.tsx src/pages/sponsors/SponsorsRosterPage.tsx`
Expected: no output.

- [ ] **Step 7: Commit**

Stage only the four source files (never `todo.md`):

```bash
git add src/lib/sponsors.ts src/components/SponsorFormModal.tsx src/pages/sponsors/SponsorsOverviewPage.tsx src/pages/sponsors/SponsorsRosterPage.tsx
git commit -m "refactor: drop sponsor received field and relabel committed as budget"
```

## Self-Review

- **Spec coverage:** data layer removal → Step 1; form single Budget field → Step 2; overview stat removal + relabel → Step 3; roster column removal + colSpan → Step 4; verification (build/lint, no `received`, no migration) → Steps 5-6. All spec sections covered.
- **Placeholder scan:** none.
- **Type consistency:** `committed: number` unchanged across all four files; no new names introduced.
