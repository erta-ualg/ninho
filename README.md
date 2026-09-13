# MEGANINHO

Meganinho is a Vite + React app for tracking the ERTA engineering workflow. It presents commits, test runs, timelines, parts, and car configs in a single dashboard-style interface.

## Stack

- React 19
- TypeScript
- Vite
- Tailwind CSS 4
- daisyUI

## Scripts

- `npm run dev` - start the local dev server
- `npm run build` - typecheck and build the app
- `npm run lint` - run oxlint
- `npm run preview` - preview the production build locally

## Local Setup

Requires Node 24 (see `.nvmrc`).

1. `npm ci` — install exact locked dependencies.
2. `npm run dev` — start the dev server.
3. Open the local URL printed by Vite.

> You'll need a Firestore `users` document for your email and `localhost` in the
> Google sign-in authorized domains to get past the login wall. See the wiki.

## Contributing

New to the team? Read [**CONTRIBUTING.md**](CONTRIBUTING.md) for setup, the branch/PR
workflow, and the checks every change must pass. The full technical docs live in the
[**wiki**](https://github.com/brnfrnds/meganinho.wiki).

## Deployment

This app is built as a static React site and can be deployed to Vercel.

## Project Layout

- `src/pages` - page-level views
- `src/components` - shared UI and layout pieces
- `src/lib` - helper utilities
- `public` - static assets
