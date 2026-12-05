# Software Dashboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add real recent test-run activity and editable repository widgets to the Software page.

**Architecture:** Keep the current software reports, scratchpad, tasks, and current-focus UI. Add a Firestore-backed repository data layer and modal, and load repositories plus test runs alongside the existing software reports.

**Tech Stack:** React, TypeScript, Firebase Firestore, Tailwind CSS, daisyUI.

## Global Constraints

- Preserve existing Software reports and department widgets.
- Repository reads are available to signed-in users; repository writes are Software/Team Leader only.
- Show the four newest test runs and link each to `run/{id}`.
- Do not add the deferred GitHub commit feed.
- Verify with `npm run build` and `npm run lint`.

---

### Task 1: Repository Data Layer and Form

**Files:**

- Create: `src/lib/repos.ts`
- Create: `src/components/RepoFormModal.tsx`

- [ ] Define repository fields `name`, `url`, `description`, and `status` (`active`, `maintained`, `archived`).
- [ ] Implement `getRepos`, `addRepo`, `updateRepo`, and `deleteRepo` using Firestore.
- [ ] Implement a daisyUI portal modal for adding/editing repositories.

### Task 2: Software Dashboard Widgets

**Files:**

- Modify: `src/pages/departments/SoftwarePage.tsx`
- Modify: `src/App.tsx`

- [ ] Accept `onNavigate` in `SoftwarePage` and pass it from `App.tsx`.
- [ ] Load `getTestRuns`, `getSoftwareReports`, and `getRepos` with cancellation-safe effects.
- [ ] Render four recent test runs with status, track, driver, config, and date; clicking navigates to `run/{id}`.
- [ ] Render repository cards with external links, descriptions, status badges, and Software/all-access mutation controls.
- [ ] Preserve scratchpad, tasks, current focus, and existing software reports.

### Task 3: Firestore Rules and Verification

**Files:**

- Modify: `firestore.rules`

- [ ] Add `/repos/{id}` read access for signed-in users and write access through `deptWritesSoftware(userDepartment())`.
- [ ] Run `npm run build` and confirm success.
- [ ] Run `npm run lint` and confirm no new errors.
