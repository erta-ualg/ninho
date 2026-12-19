# AGENTS.md

> **Last verified:** 2026-12-19. If you change a command, route, Firestore collection, or permission gate, update this file in the same change.

This file is the operating manual for AI coding agents working in this repository. It is tool-agnostic: OpenCode, Claude Code, Codex, and similar agents should all be able to follow it. Read it before editing. When it disagrees with code, `src/` and `firestore.rules` win — fix the stale document as part of your change.

## 1. What this project is

Meganinho is the **ERTA Formula Student team's management app** for the FSG car **FS26**. It is a single-page React app with no backend server:

- **Frontend:** React 19, TypeScript 6, Vite 8.
- **Styling:** Tailwind CSS 4 + daisyUI 5, with a custom `meganinho` theme in `src/App.css`.
- **Data and auth:** Firebase 12 — Google sign-in for auth, Firestore for data.
- **Other services:** `ntfy.sh` for feedback/support chat, Vercel for static hosting.
- **No router library, no global state library, no unit-test runner.**

Production: <https://ninho.fs-erta.com>. Dev preview: <https://dev.ninho.fs-erta.com>.

The app is used by a small student team. Correct permissions, clean data, and a working build matter more than architectural novelty.

## 2. Read these first

Before changing behavior, read:

1. `src/App.tsx` — hash routing, layout shell, breadcrumbs, page dispatch.
2. `src/lib/auth.ts` — departments, roles, permission gates, username migration.
3. `src/lib/tasks.ts` — the canonical small data-layer module.
4. `firestore.rules` — the real security boundary.

Supporting files when relevant: `src/lib/firebase.ts`, `src/lib/members.ts`, `src/lib/departments.ts`, `src/components/Sidebar.tsx`.

## 3. Commands

Requires **Node 24** (`.nvmrc`, `package.json#engines`) and npm.

```bash
npm ci            # install exact locked dependencies (preferred over npm install)
npm run dev       # Vite dev server, usually http://localhost:5173
npm run build     # tsc -b && vite build
npm run lint      # oxlint
npm run preview   # serve the production build
npm run format    # Prettier write
npm run format:check
npm run emulators # Firestore emulator + Emulator UI
npm run seed:emulator
```

**Windows/PowerShell:** npm scripts are the same. Set env vars with `$env:SEED_EMAIL="you@example.com"` instead of `SEED_EMAIL=... command`. Run commands from the repository root.

**Definition of done for agents:** `npm run build` and `npm run lint` exit 0. `npm run format:check` passes. A human does the manual interaction check. If `firestore.rules` changed, a human deploys it (see §10).

## 4. Local setup and sign-in

1. `npm ci`
2. `npm run dev`
3. Sign in with Google.

The app only admits users with a `users/{lowercase_email}` Firestore document whose `department` is one of the known values. On a fresh machine you may hit the **"Account not authorized"** wall. That is expected: an admin must create your user document, and `localhost` must be an authorized domain for Google sign-in in the Firebase console. Rejected users can submit an access request with a 6-digit code; an admin approves it from the Access Requests page.

The Firebase web config is hardcoded in `src/lib/firebase.ts`. It is public by design (browser config, not a secret). Never commit service-account keys, `.env` secrets, or `private/` contents.

## 5. Repository map

```text
.
├─ src/
│  ├─ App.tsx              hash routing + layout shell + breadcrumbs
│  ├─ App.css              theme tokens, fonts, global visual patterns
│  ├─ main.tsx             React entry point
│  ├─ lib/                 Firestore/auth/data layer, one domain per file
│  ├─ components/          reusable UI (cards, modals, sidebar)
│  ├─ components/ui/       vendored ReUI/shadcn primitives (avoid editing)
│  └─ pages/               one folder per screen area
├─ public/                 static assets
├─ scripts/                checked-in developer scripts (emulator seeding)
├─ docs/superpowers/       specs and implementation plans
├─ .github/                workflows, PR/issue templates, CODEOWNERS, dependabot
├─ firestore.rules         security rules (deployed by hand)
├─ firebase.json           emulator config
├─ package.json            scripts + dependencies + lint-staged
└─ vite.config.ts          Vite + Tailwind + `@` alias
```

Naming: components/pages are `PascalCase.tsx`; libraries are `camelCase.ts`. Functions read `getX()`, write `addX()` / `updateX()` / `deleteX()` / `saveX()`.

## 6. Architecture

### Routing

Routing is **hash-based**, not react-router. `App.tsx` keeps a `page` string derived from `window.location.hash`, listens for `popstate`, and writes the hash with `history.pushState`. `navigate()` wraps the state change in `startTransition` because some pages mount heavy trees.

A new page touches **three places** in `App.tsx`:

1. Add the key to `isValidPage` (static routes) or to `hashToPage` (dynamic prefixes such as `run/`, `task/`, `chat/`).
2. Add a `pageToCrumbs` case (label + optional `navigate` target).
3. Add a render line in `<main>`: `{page === "my-page" && <MyPage ... />}`.

Dynamic routes use a prefix and `page.slice(prefix.length)`, e.g. `run/{id}`, `task/{id}`, `chat/{topic}`. Deep links must work on first load and with browser back/forward.

The foundation workstream (#19) also registers these static route keys: `calendar`, `deadlines`, `notes`, `polls`, `members`, `penalty-points`, `feedback`, `requests`, `storage`. They currently render `src/pages/shared/PlaceholderPage.tsx` until #20–#22 supply their page components. Replace the placeholder in `App.tsx` when the real page lands; do not remove the route key.

Optionally add a link in `src/components/Sidebar.tsx`; use the existing `menu-active` pattern. (#22 owns the sidebar reorg.)

### Data layer

All Firestore access lives in `src/lib/*.ts`. Components call typed async functions from `useEffect` or event handlers; they do not call the Firestore SDK directly.

- One file per domain (`tasks.ts`, `parts.ts`, `members.ts`, …).
- Export a TypeScript interface for the row/document.
- Map documents defensively: read `Record<string, unknown>`, coerce every field to a safe primitive, and never trust the stored shape. `mapDoc` is the standard pattern.
- Convert Firestore timestamps with a local `toDate()` helper; use `new Date(0)` for missing values.
- Reads sort deterministically (date desc or id asc).
- Writes use `serverTimestamp()` for server-owned times and `updateDoc` when a missing document should fail loudly rather than be resurrected.
- Components own local `loading` / `error` state. Use cancellation flags (`let cancelled = false`) in effects. No global state manager.

### Auth and permissions

`AuthProvider` (`src/lib/authContext.tsx`) subscribes to Firebase auth once; `AuthGate` renders loading, sign-in, rejected, or the app. Components read status with `useAuth()` and the full value with `useAuthValue()`.

- User documents are keyed by **lowercase email**: `users/{lowercase_email}`. This is required by the security rules.
- `members/{username}` is a safe, email-free mirror used by assignment pickers. Keep it in sync on user writes.
- `users.leadership` is an optional array of `teamleader`, `departmentleader`, and `technicaldirector`. `loadProfile` normalizes it and folds in legacy `department` values (`teamleader`, `mechtechdir`, `electechdir`). Leadership fields are admin-only; never infer a role from client input.
- Permission gates live in `src/lib/auth.ts`: `isAdmin`, `isTeamLeader`, `isDepartmentLeader`, `isTechnicalDirector`, `isLeader`, `canManageTasksOnPage`, `canWriteSystem`, `canWriteSoftware`, `canWriteSystems`, `canEditMarketing`, `canEditManagement` (and private helpers such as `hasAllAccess`). Leadership helpers live in `src/lib/leadership.ts` and are re-exported from `auth.ts`.
- **Leadership gates are enforced by rules.** `calendar_events`, `competitions`, and feedback triage/deletion call `isLeader()` in `firestore.rules`. `isDepartmentLeader(dept)` remains defined for future department-scoped rules but is not called by an `allow` rule yet. TDs keep admin access; DLs lead their primary `department` (multiple DLs per department remains out of scope). Non-leaders get `permission-denied` on leader-only writes.
- Department values and page mappings live in `src/lib/auth.ts` and `src/lib/departments.ts`. Do not duplicate the full table elsewhere; read those files.
- **Client gates are UX only.** `firestore.rules` is the security boundary. Every client gate must mirror a rule, and every rule change needs the matching client change. A `permission-denied` error usually means they disagree.
- `firestore.rules` is deployed manually in the Firebase console. Code deploys never publish rules.

### Shared contracts (Home, calendar, feedback)

- `src/lib/homeSummary.ts` defines `HomeSummary`, `getHomeSummary(profile)`, and the pure `buildHomeSummary(...)` builder. Home fetches tasks and visible events in one `Promise.all` and renders KPIs/widgets from that one typed object via `src/components/HomeOverview.tsx`. `pollsToAnswer`, `myRequests`, `pendingRequests`, and `pendingSponsorships` are empty placeholders until #20–#22 land.
- `calendar_events` (`src/lib/calendarEvents.ts`) is the single event/deadline model shared by Calendar and Deadlines. Visibility is encoded in the `audience` array (`public`, department keys, usernames, `leadership`) and queried with `array-contains-any`; rules mirror the same visibility. Writes are leader-only. `competitions` (`src/lib/competitions.ts`) holds deadline metadata.
- `feedback` (`src/lib/feedback.ts`) allocates global `FB-###` display ids from `counters/feedback` in a transaction. `tasks.feedbackId` stores the display id so task cards render `[FB-###]`. `linkFeedbackToTask`, `unlinkFeedbackFromTask`, and `createTaskFromFeedback` update both sides; deleting a task never deletes feedback.

### UI system

The visual identity is a custom daisyUI theme named `meganinho` in `src/App.css`:

- Light "blueprint" background, dark steel sidebar, industrial azure primary.
- Display font **Barlow Condensed**, body **IBM Plex Sans**, data/labels **IBM Plex Mono**.
- `data-theme="meganinho"` is on `<html>` and must be repeated on portalled modals.
- Cards: `card bg-base-100 border border-base-300 rounded-box`.
- Section markers: `eyebrow` / `eyebrow-light`; accents: `hazard-stripes`, `corner-frame`.
- Tables: daisyUI `table table-zebra table-sm`, with `SortableTh` + `useSort` for sortable headers.
- Icons: inline SVG components; there is no icon library.
- Modals: `createPortal` into `document.body`, `modal modal-open`, `modal-box`, `data-theme="meganinho"`; include a backdrop/close path.
- Destructive actions use `window.confirm`.
- Errors use `alert alert-error`; loading uses daisyUI spinners or short text.
- Keep `:focus-visible`, `aria-*`, and `prefers-reduced-motion` behavior intact.

`src/components/ui/` is vendored (ReUI Gantt + shadcn-style primitives). Avoid editing it unless the task is specifically about that component; Prettier ignores it.

## 7. Data and identifiers

**Dates**

- Form/storage dates are `YYYY-MM-DD` strings (e.g. `startDate`, `endDate`, `nextFollowUp`).
- Server timestamps (`createdAt`, `updatedAt`, `completedAt`) are Firestore `Timestamp`s written with `serverTimestamp()`.
- Read timestamps through `toDate()`; never assume a `Date` instance.
- Firestore rejects `serverTimestamp()` inside an array. For timestamps inside array elements (e.g. sponsor notes), use a real `new Date()`.

**Tasks**

- `status`: `backlog` / `open` / `in_progress` / `validation` / `completed`.
- `priority`: `high` / `medium` / `low`.
- `cancelled` and `feedbackId` are always present on new writes. `feedbackId` holds a feedback display id such as `FB-123`.
- `completed` is kept in sync for older task views. New code reads `status`; update both fields until every task view migrates.

**Identifiers**

| Thing            | Key                                                           |
| ---------------- | ------------------------------------------------------------- |
| User             | `users/{lowercase_email}`                                     |
| Member mirror    | `members/{username}`                                          |
| Part             | `parts/{FS26-SYSTEM-NNN}` (e.g. `FS26-SUS-001`)               |
| Curated system   | `systems/{slug}`; the same slug is the `system_status` doc id |
| Scratchpad       | `scratchpads/{pageKey}` (e.g. `deps-dynamics`)                |
| Task / test run  | Firestore auto-id                                             |
| Car config       | `configs/{slug}`                                              |
| TVSD document    | `tvsd/{docId}`                                                |
| Calendar event   | `calendar_events/{auto-id}` (visibility in `audience[]`)      |
| Competition      | `competitions/{auto-id}`                                      |
| Feedback         | `feedback/{auto-id}` with display id `FB-###`                 |
| Feedback counter | `counters/feedback` (`{ count }`, updated in a transaction)   |

Money is stored as plain EUR numbers, never formatted strings. Completion is an integer 0–100. Usernames are PascalCase with no spaces (`BrunoFernandes`); validate with the existing helper.

## 8. Security invariants

- **Never put emails in `members`.** It is a safe mirror of `username`, `department`, and `photoURL` only.
- **Stored URLs are untrusted free text.** Use `safeHref()` from `src/lib/url.ts` for `<a href>` and `safePhotoUrl()` from `src/lib/accessRequests.ts` for image sources. Do not render raw `javascript:` / `data:` URLs.
- **Access codes use a CSPRNG.** Use `crypto.getRandomValues`, never `Math.random()`.
- **Attribution is caller-owned.** `tasks.createdBy`, `calendar_events.createdBy`, `competitions.createdBy`, sponsor-note `by`, and `feedback.author`/`department` are enforced by rules; do not let the client spoof another member's identity.
- **Calendar visibility lives in the audience array.** Query and rules both rely on `audience` (`public`, department keys, usernames, `leadership`); never filter only on the client.
- **No secrets in the repo.** The Firebase web config is public; service-account keys, `.env` files, and `private/` are not. Secret scanning + push protection and CodeQL are enabled; do not bypass them.
- **Rules change = deploy step.** Update `firestore.rules`, test with the emulator, and have a human publish the rules in the Firebase console.

## 9. Recipes

### Add a page or route

1. Create `src/pages/<area>/<Name>Page.tsx` with a default-exported component.
2. In `src/App.tsx`: add the key to `isValidPage` (or the dynamic prefix to `hashToPage`), add a `pageToCrumbs` case, and add the render line.
3. Optionally add a Sidebar entry.
4. Verify first load, deep link, back/forward, and breadcrumbs.

### Add a Firestore-backed feature

1. Create `src/lib/<domain>.ts` with the row interface, a defensive `mapDoc`, and `getX` / `addX` / `updateX` / `deleteX` functions.
2. Build the page/component using local loading and error state.
3. Add the matching block to `firestore.rules`, with the narrowest readable/writable gate.
4. If a query needs a composite index, add it in the Firebase console (and note it for the team).
5. Run the emulator + seeder and exercise both allowed and denied paths.

### Add or change a permission

1. Add or adjust the gate in `src/lib/auth.ts`.
2. Mirror it in `firestore.rules` (keep function names and semantics aligned).
3. Use the gate in the UI to hide/disable controls.
4. Verify the allowed role and the denied role. The UI must not rely on the rule alone, and the rule must not rely on the UI.
5. Update this file if the permission model changed.

### Add a data migration

1. Write a small, idempotent script (Node/Admin SDK or console) that reads the old shape, writes the new shape, and removes the legacy field with `deleteField()`.
2. Never write the same document twice in one Firestore batch — combine updates per document.
3. Run it against the emulator first; dry-run or log counts.
4. Do not run destructive migrations against production without explicit human approval.

## 10. Workflow

### Branches and commits

- Branch from **`dev`**, never edit `dev` or `main` directly.
- Name branches `type/short-slug`, e.g. `feat/task-detail`, `fix/ci-dev-deploy`, `docs/agents-md`.
- Use conventional commits: `feat:`, `fix:`, `docs:`, `refactor:`, `chore:`, `ci:`, `style:`. Imperative summary, one logical change per commit.
- Push your branch freely. Never force-push a shared branch; force-push only your own unshared branch.

### Pull requests and CI

- Open a **draft PR** against `dev` as soon as the branch is pushed. Custom-branch pushes do not trigger CI; PRs do.
- CI runs `npm ci`, `npm run build`, and `npm run lint` on every PR and on pushes to `main`/`dev`.
- A human admin reviews and merges to `dev`. Agents do not merge. Merges are **squash-only**. PR authors cannot self-approve; ask another reviewer. Repository admins (`@brnfrnds`, `@ertaualg`) can push directly or bypass the PR/checks rules.
- `main` and `dev` are protected by rulesets: PR + 1 approval + `CI` + conversation resolution; stale reviews dismissed. A separate `branch safety` ruleset blocks force-push/deletion for everyone, including admins. Releases are `dev → main` PRs. Auto-merge is off. Pushes to `main` deploy <https://ninho.fs-erta.com>; pushes to `dev` deploy <https://dev.ninho.fs-erta.com>.
- Pre-commit runs Husky → lint-staged → Prettier + oxlint. Do not use `--no-verify`.

### Dependencies

Add a package only when there is no small in-repo solution. Ask first, explain what it replaces, and prefer existing utilities. Commit `package.json` and `package-lock.json` together, and keep new packages out of the browser bundle when they are tooling-only (e.g. `prettier`, `firebase-tools`, `firebase-admin`).

Dependabot is enabled for npm and GitHub Actions (`.github/dependabot.yml`); version updates target `dev`. Automated security fixes are disabled because GitHub targets the default branch, so handle security advisories in a normal branch off `dev`. Treat Dependabot PRs like any other change: review the release notes, run the normal checks, and do not merge blindly.

### Specs and plans

For non-trivial work (a new collection, page, permission, or a change spanning 3+ files):

1. Write `docs/superpowers/specs/YYYY-MM-DD-<topic>-design.md`.
2. Write `docs/superpowers/plans/YYYY-MM-DD-<topic>.md`.
3. Implement task-by-task and commit often.

Small fixes can go straight to code. Use the Superpowers process skills when available.

### Definition of done

- `npm run build` exits 0.
- `npm run lint` exits 0 (warnings are allowed, but do not add new ones).
- `npm run format:check` passes.
- A human has done the manual interaction check (see §11).
- If `firestore.rules` changed: a human has deployed it.
- If commands, routes, collections, or permissions changed: this file is updated.

## 11. Testing and verification

There is **no unit-test runner**. Do not add one without explicit approval. Agents may start the dev server to catch startup errors, but should not interact with the signed-in app; a human does the interaction and Firestore checks.

### Firestore emulator (real Google Auth)

Use this to test data and rules without touching production data. Auth is **not** emulated: you sign in with your real Google account, and the emulator supplies the Firestore data.

```bash
# 1. Copy the env template (ignored) and enable the emulator hook
#    PowerShell: Copy-Item .env.example .env.local
#    bash:       cp .env.example .env.local

# 2. Start Firestore + the Emulator UI
npm run emulators

# 3. In another terminal, seed your account + sample data
#    PowerShell: $env:SEED_EMAIL="you@example.com"; npm run seed:emulator
#    bash:       SEED_EMAIL=you@example.com npm run seed:emulator

# 4. Sign in with that Google account and open the app
npm run dev
```

- Firestore runs on `8090`; the Emulator UI runs on `4000`.
- Change `users/{your-email}.department` in the Emulator UI and reload to test another role.
- `VITE_USE_EMULATORS=true` only redirects Firestore. Never enable it in a production build.
- If a port is taken, change it in `firebase.json` **and** in `src/lib/firebase.ts` and `scripts/seed-firestore-emulator.mjs`.
- `firebase-tools` is run via pinned `npx` (`14.27.0`) because its emulator supports Java 17; v15 requires Java 21+. It is not a project dependency, which keeps its dev-only advisories out of `npm audit`.

### Manual verification

A human should check:

- The changed page renders, deep links work, and back/forward behave.
- Allowed and denied roles both behave correctly (including new leader-only calendar/competition writes and feedback triage/deletion, and calendar audience visibility).
- New static routes (`calendar`, `deadlines`, `notes`, `polls`, `members`, `penalty-points`, `feedback`, `requests`, `storage`) deep-link and show the placeholder until their workstream lands.
- Firestore reads/writes succeed and the rules do not reject the intended path.
- No console errors beyond the existing `[auth]` diagnostics.

## 12. Do not

- Do not add react-router or any router library; routing is hash-based in `App.tsx`.
- Do not add a global state library (Redux, Zustand, Jotai, …); use local state + context.
- Do not add a component library; use daisyUI and the existing primitives.
- Do not call Firestore directly from components; put it in `src/lib/`.
- Do not store emails in `members`.
- Do not use `serverTimestamp()` inside an array.
- Do not use `Math.random()` for access codes or tokens.
- Do not render raw stored URLs; use `safeHref` / `safePhotoUrl`.
- Do not edit `dev` or `main` directly, and do not force-push shared branches.
- Do not use `--no-verify`.
- Do not commit `private/`, `.worktrees/`, `.superpowers/`, `dist/`, `emulator-data/`, `.env.local`, or logs.
- Do not add or update wiki content; docs live in `AGENTS.md` and `docs/`.
- Do not reformat `src/components/ui/` or unrelated vendored code.
- Do not add a test framework without approval.

## 13. Gotchas

- **Login wall:** missing `users/{lowercase_email}` doc or `localhost` not authorized for Google sign-in.
- **`permission-denied`:** the client gate and `firestore.rules` disagree, or rules were changed in code but not deployed.
- **`@` alias:** configured in `vite.config.ts` / `tsconfig`, but the code uses relative imports. Follow the existing relative style.
- **Large bundle warning:** `npm run build` warns about a >500 kB chunk because of the Gantt code. That is expected; do not treat it as a failure.
- **oxlint warnings in `src/components/ui/`:** pre-existing and vendored. Do not fix unrelated warnings.
- **Emulator ports:** 8080 is often taken by other software (e.g. Steam). This repo uses 8090 for Firestore and 4000 for the UI.
- **`firebase-tools` Java:** v14 works with Java 17; v15 needs Java 21+. If you upgrade, install a newer JDK and update this file.

## 14. Maintenance

Update this file whenever you:

- add or rename an npm script,
- add or change a route or dynamic prefix,
- add or change a Firestore collection or its write gate,
- change a permission helper or its rules counterpart,
- change the emulator, formatting, or testing setup.

Bump the **Last verified** date at the top. Keep the file short enough to read in one sitting and specific enough that an agent can act without guessing.
