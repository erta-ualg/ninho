# Sidebar Reorganization Design

Date: 2026-09-17
Status: approved
Scope: `src/components/Sidebar.tsx`

## Problem

The sidebar is one long flat list mixing every page — Home, TODO, Car,
Departments, Team, Commits, Test Runs, Timeline, Configs, TVSD, Parts, History,
Sponsors, Marketing Tools, About, Access Requests, Feedback. The only grouping
is a few ad-hoc `<details>` collapsibles. Related pages (engineering, outreach,
people) are scattered, so the nav feels disorganized and hard to scan.

## Decisions

- **Reorganize into 5 labeled sections** driven by domain, ordered by frequency
  of use. Approach A (in-place restructure of `Sidebar.tsx`, no component
  refactor, no route changes).
- **Labeled section headers** using the existing `eyebrow-light` mono-uppercase
  class (already used in the dark sidebar).
- **Departments stays a collapsible `<details>` group** (unchanged).
- **All other collapsibles stay collapsible** (Configs, Parts, Sponsors,
  Marketing Tools) with their sub-items unchanged.
- **No route/App changes.** Active-state logic, icons, profile footer, and
  Feedback stay as-is.

## Target structure (top → bottom)

**HOME & TEAM**

- Home
- TODO
- Timeline
- Users (roster) — moved out of the old "Team" group into this section as a flat item
- Whiteboard — moved out of the old "Team" group into this section as a flat item

**ENGINEERING**

- Car
- Configs (collapsible: Theoretical / Real / Compare)
- Parts (collapsible: BOM / Storage / Decommissioned)
- TVSD
- Test Runs
- History

**DEPARTMENTS**

- Departments (collapsible: Chassis/Aero / PowT/Elec / Software / Dynamics / Marketing / Management)

**OUTREACH**

- Sponsors (collapsible: Overview / Roster)
- Marketing Tools (collapsible: Outreach / Content / Events / Applications / Media)

**ADMIN**

- Commits
- About
- Access Requests (role-gated, remains conditional on `software`/`teamleader`)

## Changes to `src/components/Sidebar.tsx`

- Remove the standalone "Team" `<details>` group (lines 167-201). Its two
  children (Users, Whiteboard) become flat `<li>` items under HOME & TEAM,
  each keeping its icon-less button and `menu-active` state.
- Reorder the existing flat items (Home, TODO, Car, Commits, Test Runs,
  Timeline, TVSD, History, About) and the existing `<details>` groups into the
  5 sections above.
- Insert section header rows inside the `<ul className="menu">`, before each
  section's first item, as non-interactive list items:

```tsx
<li className="eyebrow-light px-2 pb-1 pt-4">HOME &amp; TEAM</li>
```

The existing `menu` `px-2` padding applies; headers get `pt-4` (spacing above)
and `pb-1` (gap to first item). The first section uses the same header with
`pt-4` for consistency (the logo divider already sits above the menu).

- Unchanged: logo block, `<ul className="menu w-full grow px-2 pt-2">`, all
  icon components, `menu-active` rules, `<details>` `open={...}` conditions
  (Departments `page.startsWith("deps-")`, Configs `config-`, Parts `parts-`,
  Sponsors `sponsors-`, Marketing Tools `mkt-`), Feedback item, profile footer.

## Notes on moved items

- Users and Whiteboard lose their "Team" collapsible wrapper but keep identical
  buttons, navigation, and active states. Their `<details open>` condition
  (`page === "users-roster" || page === "whiteboard"`) disappears with the group
  — each becomes a flat item, so the active state is per-item `menu-active`.
- Access Requests keeps its existing conditional render (Software/Team Leader
  only) and moves under ADMIN.

## Verification

- `npm run build` and `npm run lint` both exit 0 (no test runner).
- Dev server: navigate from each section; verify every route still works, the
  correct item shows `menu-active`, and each collapsible still opens on its
  matching page.
- Sidebar renders 5 labeled sections in order; Departments stays collapsible.

## Out of scope

- New icons or icon changes.
- New components or extracting a nav config.
- Any change to routes, breadcrumbs, pages, or auth gating.
- Changes to the profile footer, Feedback item, or logo block.
