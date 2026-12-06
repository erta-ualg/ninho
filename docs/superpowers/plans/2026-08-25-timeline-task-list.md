# Timeline Task List Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add an all-department task list below the Timeline chart using the same Firestore tasks as department pages.

**Architecture:** Load tasks for each department page key through the existing `getTasks` function, flatten and sort them newest-first, and render a read-only cross-team table. Department labels link back to their existing routes; chart interactions remain unchanged.

**Tech Stack:** React, TypeScript, Firebase Firestore, Tailwind CSS, daisyUI.

## Global Constraints

- Reuse the existing `tasks` collection and `DepartmentTask` shape.
- Keep the static Gantt chart unchanged.
- Show loading and empty states.
- Verify with `npm run build` and `npm run lint`.

---

### Task 1: Timeline Task List

**Files:**

- Modify: `src/pages/timeline/TimelinePage.tsx`
- Modify: `src/App.tsx`

- [ ] Accept `onNavigate` and pass it from `App.tsx`.
- [ ] Load tasks for all department page keys with cancellation-safe effects.
- [ ] Render a task table below the chart with department, title, owner, created date, and completion state.
- [ ] Link department labels to the corresponding department pages.

### Task 2: Verification

- [ ] Run `npm run build` and confirm success.
- [ ] Run `npm run lint` and confirm no new errors.
