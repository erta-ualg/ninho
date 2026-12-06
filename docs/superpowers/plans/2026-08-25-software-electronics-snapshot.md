# Software Electronics Snapshot Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a live electronics and hardware snapshot to the Software page.

**Architecture:** Reuse `getParts()` and filter active parts with system codes `ET`, `LV`, or `DT`. Derive summary metrics and show the five highest-cost components without adding a new collection or edit flow.

**Tech Stack:** React, TypeScript, Firebase Firestore, Tailwind CSS, daisyUI.

## Global Constraints

- Preserve the existing Software reports, recent runs, repositories, scratchpad, tasks, and current-focus sections.
- Use `cost_eur_total` for total cost and `cost_eur > 0` for costed percentage.
- Verify with `npm run build` and `npm run lint`.

---

### Task 1: Electronics Snapshot

**Files:**

- Modify: `src/pages/departments/SoftwarePage.tsx`

- [ ] Load `getParts()` with cancellation-safe state handling.
- [ ] Filter active `ET`, `LV`, and `DT` parts and derive count, total cost, costed percentage, and make/buy counts.
- [ ] Render the summary and up to five highest-cost components in a responsive card.
- [ ] Render a clear empty state when no matching parts exist.

### Task 2: Verification

- [ ] Run `npm run build` and confirm success.
- [ ] Run `npm run lint` and confirm no new errors.
