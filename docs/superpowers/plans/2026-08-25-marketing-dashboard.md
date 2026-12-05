# Marketing Dashboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the generic Marketing department page with a live dashboard and quick links to Marketing Tools while preserving the scratchpad and tasks.

**Architecture:** `MarketingPage.tsx` owns parallel reads from the existing marketing and sponsor data layers, derives dashboard metrics, and renders a dedicated two-column layout. The existing scratchpad and task components remain scoped to `deps-marketing`; navigation is injected from `App.tsx`.

**Tech Stack:** React, TypeScript, Firebase Firestore data layers, Tailwind CSS, daisyUI.

## Global Constraints

- Use the existing page styling and two-column department layout.
- Keep `deps-marketing` as the department page route.
- Preserve scratchpad autosave and `TasksCard` behavior.
- Use existing data-layer getters without changing their schemas.
- Verify with `npm run build` and `npm run lint`.

---

### Task 1: Dedicated Marketing Dashboard

**Files:**

- Modify: `src/pages/departments/MarketingPage.tsx`

**Interfaces:**

- Consume `getOutreach`, `getContent`, `getEvents`, `getApplications`, `getMediaAssets`, and `getSponsors`.
- Consume `useAuth`, `getScratchpad`, `saveScratchpad`, and `TasksCard`.
- Export `MarketingPage({ onNavigate }: { onNavigate: (page: string) => void })`.

- [ ] Load all six collections in parallel on mount and display `—` while loading.
- [ ] Derive outreach open count, scheduled content count, upcoming event count, received applications count, media count, and sponsor active count.
- [ ] Render live stats in the main column.
- [ ] Render five quick links to `mkt-outreach`, `mkt-content`, `mkt-events`, `mkt-applications`, and `mkt-media`.
- [ ] Preserve debounced `deps-marketing` scratchpad autosave and department task permissions.

### Task 2: Route Integration

**Files:**

- Modify: `src/App.tsx`

- [ ] Pass `onNavigate={navigate}` to `MarketingPage`.

### Task 3: Verification

- [ ] Run `npm run build` and confirm exit code 0.
- [ ] Run `npm run lint` and confirm no new errors.
