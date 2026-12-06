# Contributing to meganinho

Thanks for contributing to the ERTA engineering dashboard! This guide covers setup, how
changes flow, and the checks every change must pass. For agent-facing rules and the
architecture contract, read [`AGENTS.md`](AGENTS.md).

## Quick start

Prerequisites: **Node 24** (use `nvm use` if you have nvm — see `.nvmrc`) and **npm**.

```bash
npm ci            # installs exact locked dependencies (use this, not npm install)
npm run dev       # start the dev server → http://localhost:5173
```

**Sign-in note:** to get past the login wall locally, your email needs a `users` document
in Firestore, and `localhost` must be an authorized domain for Google sign-in. If you do
not have a user document yet, the app shows an access-request code that an admin can
approve from the Access Requests page.

**Live URLs:** production is <https://ninho.fs-erta.com>; the `dev` preview is
<https://dev.ninho.fs-erta.com>.

## How changes flow

1. **Create a branch from `dev`:** `git checkout -b feat/<thing>` (or `fix/<thing>`,
   `docs/<thing>`, `chore/<thing>`).
2. **Make your change**, committing often with conventional messages:
   `feat:` new functionality · `fix:` a bug · `docs:` documentation ·
   `refactor:` restructuring · `chore:` tooling/maintenance · `ci:` workflows.
3. **Push** your branch and open a **draft pull request against `dev`** as soon as it is
   pushed. Custom-branch pushes do not run CI; PRs do.
4. **CI must be green** and a human admin reviews and merges. Agents and contributors do
   not merge their own PRs.
5. **Release** by opening a PR `dev → main` when the work is ready for production.

`main` is the release branch and should only receive reviewed PRs. The repository is
currently on GitHub Free, so branch protection is **not enforceable**; reviewers must
enforce this by process until the org is upgraded. Pushes to `dev` run CI and deploy a
Vercel preview; pushes to `main` run CI and deploy production.

## Checks every change must pass

| Check              | When                        | What runs                                                 |
| ------------------ | --------------------------- | --------------------------------------------------------- |
| Pre-commit hook    | `git commit`                | Husky → `lint-staged` → Prettier + oxlint on staged files |
| Local build + lint | before pushing              | `npm run build` + `npm run lint`                          |
| Formatting         | before pushing              | `npm run format:check`                                    |
| CI                 | every PR + push to main/dev | `npm ci` + `npm run build` + `npm run lint`               |

`npm run build` is `tsc -b` (type-check) then `vite build`. `npm run lint` is `oxlint`.
Prettier runs in the pre-commit hook; CI does not check formatting.

There is **no test runner** in this project. Verify behavior in the dev server. For data
and Firestore-rules changes, use the local emulator (see below).

> **Errors vs warnings:** oxlint treats style-level issues (e.g. unused variables,
> missing hook deps) as _warnings_ — they do not fail the hook or CI. Both gates block
> lint **errors** only. Keep the diff warning-free anyway: reviewers check for new
> warnings during review.

## Dependency updates

Dependabot opens weekly PRs for npm and GitHub Actions updates. Review the release notes,
run the normal checks, and merge deliberately. Do not batch unrelated dependency changes
into a feature PR.

## Where things are

- **`src/lib/`** — the data layer (talks to Firestore). One file per domain.
- **`src/components/`** — reusable UI pieces.
- **`src/pages/`** — the screens, one folder per area.
- **`src/App.tsx`** — hash-based routing and the layout shell.
- **`firestore.rules`** — security rules (deployed separately, see below).
- **`scripts/`** — checked-in developer scripts (emulator seeding).
- **`docs/superpowers/`** — specs and implementation plans.
- **`AGENTS.md`** — the architecture and permission contract for agents.

## Adding a new page

Routes are hash-based strings handled in `App.tsx` (e.g. `#/car`):

1. Create the page component, e.g. `src/pages/myarea/MyPage.tsx` (default-export a component).
2. In `App.tsx`: add the name to `isValidPage` (or the dynamic prefix to `hashToPage`),
   add a `pageToCrumbs` case, and add a render line
   `{page === "myarea" && <MyPage />}`.
3. (Optional) add a link in `src/components/Sidebar.tsx`.

## Adding a new feature that stores data

1. Create a lib file in `src/lib/`, e.g. `src/lib/widgets.ts`, with `getWidgets()`,
   `addWidget()`, etc.
2. Build the page/component that calls it.
3. Add the matching security rule in `firestore.rules`.

## Deploying Firestore rules

Code changes **do not** deploy rules. When `firestore.rules` changes, paste the updated
file into the Firebase console (Firestore → Rules) and publish.

## Local Firestore emulator

Auth stays on the real Firebase project; only Firestore is emulated. This lets you test
rules and data without touching production.

```bash
# 1. Enable the emulator hook (the copy is ignored)
#    PowerShell: Copy-Item .env.example .env.local
#    bash:       cp .env.example .env.local

# 2. Start Firestore + the Emulator UI
npm run emulators

# 3. Seed your account and sample data
#    PowerShell: $env:SEED_EMAIL="you@example.com"; npm run seed:emulator
#    bash:       SEED_EMAIL=you@example.com npm run seed:emulator

# 4. Sign in with that Google account
npm run dev
```

Firestore runs on `8090`; the Emulator UI runs on `4000`. Change
`users/{your-email}.department` in the Emulator UI to test another role. The emulator CLI is
run via pinned `npx` and is not a project dependency. See `AGENTS.md` for the full emulator
notes and port caveats.

## Documentation

Put new technical documentation in `AGENTS.md` or `docs/`. The old wiki submodule has been
removed; do not recreate it or add new wiki links.

## Repository settings status

The repo is **public**. Branch protection is active via rulesets:

- **`main`:** PR required, 1 approval, stale reviews dismissed, conversation resolution, `CI`
  required with strict/up-to-date checks. Repository admins can bypass the PR/checks rules.
- **`dev`:** same as `main`.
- **`branch safety`:** force-push and branch deletion are blocked on `main`/`dev` for everyone,
  including admins.
- **Merge strategy:** squash-only.
- **Release merges:** `dev → main` with squash; auto-delete is **off** so `dev` survives.
  Delete feature branches manually after merge.
- **`Production` environment:** required reviewer `@brnfrnds`; only `main` may deploy.
- **`Preview` environment:** only `dev` may deploy; no reviewer.
- **Auto-merge:** off.
- **Dependabot alerts:** enabled; automated security fixes off (manual fixes off `dev`).
- **Secret scanning + push protection:** enabled.
- **CodeQL default setup:** enabled.
- **Actions token:** read-only by default; all actions are currently allowed.
- **`erta-team`:** write access.

Because `main` and `dev` both require one approval, a PR author cannot self-approve. Repository
admins (`@brnfrnds`, `@ertaualg`) can push directly to `main`/`dev` or bypass the PR/checks
rules. Force-push and deletion remain blocked by the `branch safety` ruleset. Other authors must
ask another admin or a write collaborator to review before merging.

---

Welcome aboard!
