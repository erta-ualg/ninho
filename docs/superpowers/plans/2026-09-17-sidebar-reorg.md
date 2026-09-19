# Sidebar Reorganization Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reorganize the sidebar nav into 5 labeled sections (HOME & TEAM, ENGINEERING, DEPARTMENTS, OUTREACH, ADMIN) by reordering `Sidebar.tsx`, with no route, icon, component, or styling changes.

**Architecture:** In-place restructure of `src/components/Sidebar.tsx`. The existing `<ul className="menu">` keeps its classes; the whole nav body (current lines 45-525) is replaced with the reordered JSX that inserts 5 non-interactive `eyebrow-light` section headers and moves Users/Whiteboard out of their old "Team" group into flat HOME & TEAM items. Everything else (logo, icons, active-state logic, collapsibles, profile footer, Feedback) is preserved verbatim.

**Tech Stack:** React 19, TypeScript 6 (strict), Tailwind/DaisyUI, oxlint. No test runner.

## Global Constraints

- No test runner. Verify with `npm run build` and `npm run lint` (both exit 0). Pre-existing warnings (`gantt-view.tsx` exhaustive-deps, Rollup chunk size, `gantt-lib.tsx` only-export-components) are acceptable.
- Commit directly on the `dev` branch.
- `todo.md` is the user's WIP file — never stage or commit it.
- **No changes** to routes, breadcrumbs, pages, auth gating, icons, the profile footer, the Feedback item, or the logo block.
- `Sidebar.tsx` uses semicolons + double quotes. Do not reformat unrelated lines.
- All `<details>` groups keep their exact `open={...}` conditions and sub-items.

---

### Task 1: Reorganize the sidebar nav into 5 labeled sections

**Files:**
- Modify: `src/components/Sidebar.tsx` (the `<ul className="menu">` nav body, current lines 45-525)

**Interfaces:**
- Consumes: existing props `page`, `onNavigate`; existing `profile` from `useAuth`; existing icon components (`HomeIcon`, `TodoIcon`, `CarIcon`, `BoxIcon`, `UsersIcon`, `CommitIcon`, `TestRunIcon`, `TimelineIcon`, `DocumentIcon`, `ClockIcon`, `HandshakeIcon`, `InfoIcon`).
- Produces: reordered nav with 5 section headers; Users/Whiteboard as flat items; no new exports or props.

- [ ] **Step 1: Replace the nav body**

Replace everything from `<ul className="menu w-full grow px-2 pt-2">` (current line 45) through the closing `</ul>` that ends just before `{profile && (` (current line 525) with the following. Note this is the complete nav body — it contains every nav item, grouped into sections, with the header rows inserted.

```tsx
        <ul className="menu w-full grow px-2 pt-2">
          <li className="eyebrow-light px-2 pb-1 pt-4">HOME &amp; TEAM</li>

          <li
            className={"rounded-box " + (page === "home" ? "menu-active" : "")}
          >
            <button
              className="transition-all duration-200"
              onClick={() => onNavigate("home")}
            >
              <HomeIcon /> Home
            </button>
          </li>

          <li
            className={"rounded-box " + (page === "todo" ? "menu-active" : "")}
          >
            <button
              className="transition-all duration-200"
              onClick={() => onNavigate("todo")}
            >
              <TodoIcon /> TODO
            </button>
          </li>

          <li
            className={"rounded-box " + (page === "timeline" ? "menu-active" : "")}
          >
            <button
              className="transition-all duration-200"
              onClick={() => onNavigate("timeline")}
            >
              <TimelineIcon /> Timeline
            </button>
          </li>

          <li
            className={
              "rounded-box " + (page === "users-roster" ? "menu-active" : "")
            }
          >
            <button
              className="transition-all duration-200"
              onClick={() => onNavigate("users-roster")}
            >
              <UsersIcon /> Users
            </button>
          </li>

          <li
            className={
              "rounded-box " + (page === "whiteboard" ? "menu-active" : "")
            }
          >
            <button
              className="transition-all duration-200"
              onClick={() => onNavigate("whiteboard")}
            >
              <UsersIcon /> Whiteboard
            </button>
          </li>

          <li className="eyebrow-light px-2 pb-1 pt-4">ENGINEERING</li>

          <li
            className={"rounded-box " + (page === "car" ? "menu-active" : "")}
          >
            <button
              className="transition-all duration-200"
              onClick={() => onNavigate("car")}
            >
              <CarIcon /> Car
            </button>
          </li>

          <li className="rounded-box">
            <details open={page.startsWith("config-")}>
              <summary className="transition-all duration-200">
                <CarIcon /> Configs
              </summary>
              <ul>
                <li
                  className={
                    "rounded-box " +
                    (page === "config-theoretical" ? "menu-active" : "")
                  }
                >
                  <button
                    className="transition-all duration-200"
                    onClick={() => onNavigate("config-theoretical")}
                  >
                    Theoretical
                  </button>
                </li>
                <li
                  className={
                    "rounded-box " +
                    (page === "config-real" ? "menu-active" : "")
                  }
                >
                  <button
                    className="transition-all duration-200"
                    onClick={() => onNavigate("config-real")}
                  >
                    Real
                  </button>
                </li>
                <li
                  className={
                    "rounded-box " +
                    (page === "config-compare" ? "menu-active" : "")
                  }
                >
                  <button
                    className="transition-all duration-200"
                    onClick={() => onNavigate("config-compare")}
                  >
                    Compare
                  </button>
                </li>
              </ul>
            </details>
          </li>

          <li className="rounded-box">
            <details open={page.startsWith("parts-")}>
              <summary className="transition-all duration-200">
                <BoxIcon /> Parts
              </summary>
              <ul>
                <li
                  className={
                    "rounded-box " +
                    (page === "parts-active" ? "menu-active" : "")
                  }
                >
                  <button
                    className="transition-all duration-200"
                    onClick={() => onNavigate("parts-active")}
                  >
                    BOM
                  </button>
                </li>
                <li
                  className={
                    "rounded-box " +
                    (page === "parts-pending" ? "menu-active" : "")
                  }
                >
                  <button
                    className="transition-all duration-200"
                    onClick={() => onNavigate("parts-pending")}
                  >
                    Storage
                  </button>
                </li>
                <li
                  className={
                    "rounded-box " +
                    (page === "parts-retired" ? "menu-active" : "")
                  }
                >
                  <button
                    className="transition-all duration-200"
                    onClick={() => onNavigate("parts-retired")}
                  >
                    Decommissioned
                  </button>
                </li>
              </ul>
            </details>
          </li>

          <li
            className={"rounded-box " + (page === "tvsd" ? "menu-active" : "")}
          >
            <button
              className="transition-all duration-200"
              onClick={() => onNavigate("tvsd")}
            >
              <DocumentIcon /> TVSD
            </button>
          </li>

          <li
            className={
              "rounded-box " +
              (page === "test-runs" || page.startsWith("run/")
                ? "menu-active"
                : "")
            }
          >
            <button
              className="transition-all duration-200"
              onClick={() => onNavigate("test-runs")}
            >
              <TestRunIcon /> Test Runs
            </button>
          </li>

          <li
            className={
              "rounded-box " + (page === "history" ? "menu-active" : "")
            }
          >
            <button
              className="transition-all duration-200"
              onClick={() => onNavigate("history")}
            >
              <ClockIcon /> History
            </button>
          </li>

          <li className="eyebrow-light px-2 pb-1 pt-4">DEPARTMENTS</li>

          <li className="rounded-box">
            <details open={page.startsWith("deps-")}>
              <summary className="transition-all duration-200">
                <BoxIcon /> Departments
              </summary>
              <ul>
                <li
                  className={
                    "rounded-box " +
                    (page === "deps-cha6aero" ? "menu-active" : "")
                  }
                >
                  <button
                    className="transition-all duration-200"
                    onClick={() => onNavigate("deps-cha6aero")}
                  >
                    Chassis/Aero
                  </button>
                </li>
                <li
                  className={
                    "rounded-box " +
                    (page === "deps-powtelec" ? "menu-active" : "")
                  }
                >
                  <button
                    className="transition-all duration-200"
                    onClick={() => onNavigate("deps-powtelec")}
                  >
                    PowT/Elec
                  </button>
                </li>
                <li
                  className={
                    "rounded-box " +
                    (page === "deps-software" ? "menu-active" : "")
                  }
                >
                  <button
                    className="transition-all duration-200"
                    onClick={() => onNavigate("deps-software")}
                  >
                    Software
                  </button>
                </li>
                <li
                  className={
                    "rounded-box " +
                    (page === "deps-dynamics" ? "menu-active" : "")
                  }
                >
                  <button
                    className="transition-all duration-200"
                    onClick={() => onNavigate("deps-dynamics")}
                  >
                    Dynamics
                  </button>
                </li>
                <li
                  className={
                    "rounded-box " +
                    (page === "deps-marketing" ? "menu-active" : "")
                  }
                >
                  <button
                    className="transition-all duration-200"
                    onClick={() => onNavigate("deps-marketing")}
                  >
                    Marketing
                  </button>
                </li>
                <li
                  className={
                    "rounded-box " +
                    (page === "deps-management" ? "menu-active" : "")
                  }
                >
                  <button
                    className="transition-all duration-200"
                    onClick={() => onNavigate("deps-management")}
                  >
                    Management
                  </button>
                </li>
              </ul>
            </details>
          </li>

          <li className="eyebrow-light px-2 pb-1 pt-4">OUTREACH</li>

          <li className="rounded-box">
            <details open={page.startsWith("sponsors-")}>
              <summary className="transition-all duration-200">
                <HandshakeIcon /> Sponsors
              </summary>
              <ul>
                <li
                  className={
                    "rounded-box " +
                    (page === "sponsors-overview" ? "menu-active" : "")
                  }
                >
                  <button
                    className="transition-all duration-200"
                    onClick={() => onNavigate("sponsors-overview")}
                  >
                    Overview
                  </button>
                </li>
                <li
                  className={
                    "rounded-box " +
                    (page === "sponsors-roster" ? "menu-active" : "")
                  }
                >
                  <button
                    className="transition-all duration-200"
                    onClick={() => onNavigate("sponsors-roster")}
                  >
                    Roster
                  </button>
                </li>
              </ul>
            </details>
          </li>

          <li className="rounded-box">
            <details open={page.startsWith("mkt-")}>
              <summary className="transition-all duration-200">
                <HandshakeIcon /> Marketing Tools
              </summary>
              <ul>
                <li
                  className={
                    "rounded-box " +
                    (page === "mkt-outreach" ? "menu-active" : "")
                  }
                >
                  <button
                    className="transition-all duration-200"
                    onClick={() => onNavigate("mkt-outreach")}
                  >
                    Outreach
                  </button>
                </li>
                <li
                  className={
                    "rounded-box " +
                    (page === "mkt-content" ? "menu-active" : "")
                  }
                >
                  <button
                    className="transition-all duration-200"
                    onClick={() => onNavigate("mkt-content")}
                  >
                    Content
                  </button>
                </li>
                <li
                  className={
                    "rounded-box " +
                    (page === "mkt-events" ? "menu-active" : "")
                  }
                >
                  <button
                    className="transition-all duration-200"
                    onClick={() => onNavigate("mkt-events")}
                  >
                    Events
                  </button>
                </li>
                <li
                  className={
                    "rounded-box " +
                    (page === "mkt-applications" ? "menu-active" : "")
                  }
                >
                  <button
                    className="transition-all duration-200"
                    onClick={() => onNavigate("mkt-applications")}
                  >
                    Applications
                  </button>
                </li>
                <li
                  className={
                    "rounded-box " + (page === "mkt-media" ? "menu-active" : "")
                  }
                >
                  <button
                    className="transition-all duration-200"
                    onClick={() => onNavigate("mkt-media")}
                  >
                    Media
                  </button>
                </li>
              </ul>
            </details>
          </li>

          <li className="eyebrow-light px-2 pb-1 pt-4">ADMIN</li>

          <li
            className={
              "rounded-box " + (page === "commits" ? "menu-active" : "")
            }
          >
            <button
              className="transition-all duration-200"
              onClick={() => onNavigate("commits")}
            >
              <CommitIcon /> Commits
            </button>
          </li>

          <li
            className={"rounded-box " + (page === "about" ? "menu-active" : "")}
          >
            <button
              className="transition-all duration-200"
              onClick={() => onNavigate("about")}
            >
              <InfoIcon /> About
            </button>
          </li>

          {profile &&
            (profile.department === "software" ||
              profile.department === "teamleader") && (
              <li
                className={
                  "rounded-box " +
                  (page === "access-requests" ? "menu-active" : "")
                }
              >
                <button
                  className="transition-all duration-200"
                  onClick={() => onNavigate("access-requests")}
                >
                  Access Requests
                </button>
              </li>
            )}

          <li className="rounded-box">
            <button
              className="transition-all duration-200 text-error"
              onClick={() => setFeedbackOpen(true)}
              title="Send feedback or start a support chat"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-4"
              >
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
              Feedback
            </button>
          </li>
        </ul>
```

- [ ] **Step 2: Verify build and lint**

Run: `npm run build`
Expected: exit 0.

Run: `npm run lint`
Expected: exit 0.

- [ ] **Step 3: Verify all 5 sections and 23 nav targets exist**

Run:
`Select-String -Path src/components/Sidebar.tsx -Pattern 'eyebrow-light px-2 pb-1 pt-4' | Measure-Object`
Expected: Count = 5 (HOME & TEAM, ENGINEERING, DEPARTMENTS, OUTREACH, ADMIN).

Run:
`Select-String -Path src/components/Sidebar.tsx -Pattern 'onNavigate\("' | ForEach-Object { $_.Matches.Value }`
Expected: every one of the 23 route strings appears: home, todo, timeline, users-roster, whiteboard, car, config-theoretical, config-real, config-compare, parts-active, parts-pending, parts-retired, tvsd, test-runs, history, deps-cha6aero, deps-powtelec, deps-software, deps-dynamics, deps-marketing, deps-management, sponsors-overview, sponsors-roster, mkt-outreach, mkt-content, mkt-events, mkt-applications, mkt-media, commits, about, access-requests.

- [ ] **Step 4: Verify no old "Team" group remains**

Run: `Select-String -Path src/components/Sidebar.tsx -Pattern '<UsersIcon /> Team'`
Expected: no match (the old group summary is gone).

- [ ] **Step 5: Commit**

```bash
git add src/components/Sidebar.tsx
git commit -m "refactor: organize sidebar into domain sections"
```

## Full-branch verification

1. `npm run build` → exit 0.
2. `npm run lint` → exit 0.
3. Dev server: open the app; the sidebar shows 5 labeled sections in order; every item navigates; active pages highlight; collapsibles (Departments, Configs, Parts, Sponsors, Marketing Tools) still auto-open on their pages.

## Self-Review

- **Spec coverage:** 5 sections with headers → Step 1 block; Users/Whiteboard flat in HOME & TEAM → Step 1 block; Departments collapsible preserved → Step 1 block; other collapsibles preserved → Step 1 block; Access Requests conditional under ADMIN → Step 1 block; no route/icon/footer changes → Step 1 preserves everything outside the nav body. All spec requirements mapped.
- **Placeholder scan:** no TBD/TODO; the single JSX block is complete.
- **Type consistency:** no new types or functions; `onNavigate`, `page`, `profile`, `setFeedbackOpen`, and all icons are used with their existing names.