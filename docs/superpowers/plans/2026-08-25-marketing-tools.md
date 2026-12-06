# Marketing Tools Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add usable Marketing outreach, content, events, applications, and media pages following the existing app's CRUD UI and Firebase patterns.

**Architecture:** Keep the existing five Firestore data layers and add focused React pages that load data on mount, render responsive tables/cards, and use local modal forms for writes. Marketing, Software, and Team Leader retain write controls; other signed-in users remain read-only. Media is a Firestore-backed library of externally hosted asset links.

**Tech Stack:** React 19, TypeScript, Vite, Firebase Auth/Firestore/Storage, Tailwind CSS 4, daisyUI.

## Global Constraints

- Follow existing page styling and component patterns.
- Keep hash routes `mkt-outreach`, `mkt-content`, `mkt-events`, `mkt-applications`, and `mkt-media`.
- Gate write controls with `canEditMarketing(profile.department)`.
- Use `npm run build` and `npm run lint` for verification.

---

### Task 1: Shared Marketing CRUD Page Pattern

**Files:**

- Create: `src/pages/marketing/MarketingCrudPage.tsx`

**Interfaces:**

- Produces a reusable table/form shell for the four Firestore-backed pages.
- Accepts title, description, rows, columns, loading state, editable flag, add/edit/delete callbacks, and form content.

- [ ] Build a compact responsive card/table shell matching `SponsorsRosterPage`.
- [ ] Render loading and empty states and hide mutation controls when `editable` is false.
- [ ] Render an accessible modal wrapper for supplied form content.

### Task 2: Outreach and Content Pages

**Files:**

- Create: `src/pages/marketing/OutreachPage.tsx`
- Create: `src/pages/marketing/ContentPage.tsx`

**Interfaces:**

- Consume `getOutreach`, `addOutreach`, `updateOutreach`, `deleteOutreach`, and outreach types.
- Consume `getContent`, `addContent`, `updateContent`, `deleteContent`, and content types.
- Consume `useAuth` and `canEditMarketing`.

- [ ] Load and display records with search/filter fields.
- [ ] Add modal forms with required text inputs, date/time fields, status selects, and notes.
- [ ] Support edit/delete and reload after successful mutations.
- [ ] Keep pages read-only for unauthorized departments.

### Task 3: Events and Applications Pages

**Files:**

- Create: `src/pages/marketing/EventsPage.tsx`
- Create: `src/pages/marketing/ApplicationsPage.tsx`

**Interfaces:**

- Consume the corresponding Firestore data-layer functions and types.
- Use the same auth permission behavior and visual structure as Task 2.

- [ ] Display event date, location, type, attendance, status, and notes.
- [ ] Display applicant name, email, role, applied date, status, and notes.
- [ ] Add, edit, and delete records through modal forms.
- [ ] Render loading, empty, and error-safe states.

### Task 4: Media Assets Page

**Files:**

- Create: `src/pages/marketing/MediaPage.tsx`

**Interfaces:**

- Consume `getMediaAssets`, `addMediaAsset`, and `deleteMediaAsset`.

- [ ] Add an externally hosted URL and metadata for editable users.
- [ ] Store the URL and metadata in `media_assets`.
- [ ] Display assets with kind, uploader, date, and download link.
- [ ] Allow editable users to delete asset metadata.
- [ ] Show save errors without losing the existing asset list.

### Task 5: Navigation and Firebase Rules

**Files:**

- Modify: `src/App.tsx`
- Modify: `src/components/Sidebar.tsx`
- Modify: `firestore.rules`

- [ ] Verify all five routes, breadcrumbs, and sidebar entries render the new pages.
- [ ] Allow signed-in reads and Marketing/all-access writes for the five Firestore collections.

### Task 6: Verification

**Files:**

- No source changes unless verification exposes an issue.

- [ ] Run `npm run build` and confirm exit code 0.
- [ ] Run `npm run lint` and confirm exit code 0.
- [ ] Inspect `git diff` to ensure only Marketing feature files and the plan changed.
