# MEGANINHO

Meganinho is a Vite + React app for tracking the ERTA Formula Student team's engineering
workflow. It presents commits, test runs, timelines, parts, tasks, and car configs in a
single dashboard-style interface.

**Production:** <https://ninho.fs-erta.com>  
**Dev preview:** <https://dev.ninho.fs-erta.com>

## Stack

- React 19
- TypeScript
- Vite
- Tailwind CSS 4
- daisyUI
- Firebase (Google Auth + Firestore)
- Prettier + oxlint

## Scripts

- `npm run dev` — start the local dev server
- `npm run build` — typecheck and build the app
- `npm run lint` — run oxlint
- `npm run preview` — preview the production build locally
- `npm run format` — format with Prettier
- `npm run format:check` — verify formatting
- `npm run emulators` — start the Firestore emulator + Emulator UI
- `npm run seed:emulator` — seed the emulator with a user and sample data

## Local Setup

Requires Node 24 (see `.nvmrc`).

1. `npm ci` — install exact locked dependencies.
2. `npm run dev` — start the dev server.
3. Open the local URL printed by Vite.

> You'll need a Firestore `users` document for your email and `localhost` in the
> Google sign-in authorized domains to get past the login wall. See
> [**AGENTS.md**](AGENTS.md) for the local emulator workflow.

## Contributing

New to the team? Read [**CONTRIBUTING.md**](CONTRIBUTING.md) for setup, the branch/PR
workflow, and the checks every change must pass. Architecture and agent rules live in
[**AGENTS.md**](AGENTS.md); deeper design notes live in `docs/`.

## Deployment

This app is built as a static React site and can be deployed to Vercel.

## Project Layout

- `src/pages` — page-level views
- `src/components` — shared UI and layout pieces
- `src/lib` — data layer and helpers
- `src/components/ui` — vendored ReUI/shadcn primitives
- `scripts` — checked-in developer scripts
- `docs` — specs and implementation plans
- `public` — static assets
- `firestore.rules` — security rules (deployed separately)
- `firebase.json` — emulator configuration
