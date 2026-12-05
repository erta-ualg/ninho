# Contributing to meganinho

Thanks for contributing to the ERTA engineering dashboard! This guide covers how to get
set up, how changes flow, and the checks every change must pass.

## Quick start

Prerequisites: **Node 24** (use `nvm use` if you have nvm — see `.nvmrc`) and **npm**.

```bash
npm ci            # installs exact locked dependencies (use this, not npm install)
npm run dev       # start the dev server → http://localhost:5173
```

**Sign-in note:** to get past the login wall locally, your email needs a `users` document
in Firestore, and `localhost` must be an authorized domain for Google sign-in. See
[**Firebase Setup**](https://github.com/erta-ualg/ninho.wiki) → Firebase-Setup for details.

## How changes flow

1. **Create a branch** from `main`: `git checkout -b feature/<thing>` (or `fix/<thing>`).
2. **Make your change**, committing often with conventional-style messages:
   - `feat:` new functionality · `fix:` a bug · `docs:` documentation ·
     `chore:` tooling/maintenance
3. **Push** your branch and open a **pull request against `main`**.
4. **CI must be green** and at least one reviewer should approve before merging.
   `main` is protected: no direct pushes, every merge goes through a reviewed PR.

> **WIP on `dev`:** for in-progress scratch work that you don't want to run CI or
> deploy from yet, commit directly to the `dev` branch instead. Pushes to `dev`
> trigger nothing (no CI, no production deploy — only a Vercel preview). Open a PR
> `dev → main` when it's ready to release.

## Checks every change must pass

| Check              | When                      | What runs                                                                                             |
| ------------------ | ------------------------- | ----------------------------------------------------------------------------------------------------- |
| Pre-commit hook    | `git commit`              | `lint-staged` → `oxlint` on staged `*.{ts,tsx}` files (can be bypassed with `--no-verify`, but don't) |
| Local build + lint | before pushing            | `npm run build` + `npm run lint`                                                                      |
| CI                 | every PR + push to `main` | `npm ci` + `npm run build` + `npm run lint`                                                           |

`npm run build` is `tsc -b` (type-check) then `vite build`. `npm run lint` is `oxlint`.
There is **no test runner** in this project — verify behavior in the dev server.

> **Errors vs warnings:** oxlint treats style-level issues (e.g. unused variables,
> missing hook deps) as _warnings_ — they do not fail the hook or CI. Both gates block
> lint **errors** only. Keep the diff warning-free anyway: reviewers check for new
> warnings during review.

## Where things are

- **`src/lib/`** — the data layer (talks to Firestore). One file per domain.
- **`src/components/`** — reusable UI pieces.
- **`src/pages/`** — the screens, one folder per area.
- **`src/App.tsx`** — hash-based routing and the layout shell.
- **`firestore.rules`** — security rules (deployed separately, see below).
- **`meganinho.wiki/`** — a Git submodule; the full documentation lives there.

The wiki is the deep reference: [**Development**](https://github.com/erta-ualg/ninho.wiki) →
Development, Tech-Overview, Data-Model, Auth-and-Permissions, Security-Rules.

## Adding a new page

Routes are hash-based strings handled in `App.tsx` (e.g. `#/car`):

1. Create the page component, e.g. `src/pages/myarea/MyPage.tsx` (default-export a component).
2. In `App.tsx`: add the name to `isValidPage`, add a `pageToCrumbs` case, add a render
   line `{page === "myarea" && <MyPage />}`.
3. (Optional) add a link in `src/components/Sidebar.tsx`.

## Adding a new feature that stores data

1. Create a lib file in `src/lib/`, e.g. `src/lib/widgets.ts`, with `getWidgets()`,
   `addWidget()`, etc.
2. Build the page/component that calls it.
3. Add the matching security rule in `firestore.rules`.

## Deploying Firestore rules

Code changes **do not** deploy rules. When `firestore.rules` changes, paste the updated
file into the Firebase console (Firestore → Rules) and publish. See the wiki's
Firebase-Setup for the project details.

## Updating the wiki

Work inside `meganinho.wiki/`, then record the new submodule pointer in this repo:

```bash
git -C meganinho.wiki add .
git -C meganinho.wiki commit -m "Update documentation"
git -C meganinho.wiki push origin master
git add meganinho.wiki
git commit -m "chore: update wiki reference"
```

## Branch protection on `main` (recommended settings)

These are applied in GitHub → Settings → Branches. Recommended:

- Require a pull request before merging.
- Require status checks to pass before merging (the `CI` check).
- Require at least one approving review.

---

For everything else, see the wiki. Welcome aboard!
