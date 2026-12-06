# Sidebar Scrollbar Styling Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Style the sidebar's scrollbar (scoped to `.drawer-side`) as a slim, translucent-azure thumb over a transparent track, with a solid azure hover state.

**Architecture:** Append a single CSS block to `src/App.css`. WebKit `::-webkit-scrollbar` rules handle Chrome/Edge/Safari; `scrollbar-width` + `scrollbar-color` handle Firefox. Both use `color-mix(in oklab, var(--color-primary) 45%, transparent)` so the thumb matches the theme's primary azure.

**Tech Stack:** CSS (App.css), Tailwind v4 / DaisyUI theme variables. No test runner.

## Global Constraints

- No test runner. Verify with `npm run build` and `npm run lint` (both exit 0).
- Commit directly on the `dev` branch.
- `todo.md` is the user's WIP file — never stage or commit it.
- `App.css` uses tab indentation; the file's existing style must be preserved. Do not reformat unrelated lines.
- Only `.drawer-side` scrollbars are styled — page body and table scrollbars must remain untouched.

---

### Task 1: Append the sidebar scrollbar CSS

**Files:**

- Modify: `src/App.css`

**Interfaces:**

- Consumes: the theme variable `--color-primary` (defined in the `@plugin "daisyui/theme"` block).
- Produces: `.drawer-side` scrollbar styling; no new classes used elsewhere.

- [ ] **Step 1: Append the CSS block**

Open `src/App.css`, go to the end of the `/* Blueprint-blue safety stripes */` block (the `.hazard-stripes` rule), and append after it:

```css
/* Sidebar scrollbar: slim, blends into the dark panel, azure thumb on hover */
.drawer-side {
  scrollbar-width: thin;
  scrollbar-color: color-mix(in oklab, var(--color-primary) 45%, transparent)
    transparent;
}

.drawer-side::-webkit-scrollbar {
  width: 6px;
}

.drawer-side::-webkit-scrollbar-track {
  background: transparent;
}

.drawer-side::-webkit-scrollbar-thumb {
  background: color-mix(in oklab, var(--color-primary) 45%, transparent);
  border-radius: 9999px;
}

.drawer-side::-webkit-scrollbar-thumb:hover {
  background: var(--color-primary);
}
```

- [ ] **Step 2: Verify build and lint**

Run: `npm run build`
Expected: exit 0 (CSS-only change).

Run: `npm run lint`
Expected: exit 0.

- [ ] **Step 3: Verify the rule is present and scoped**

Run:
`Select-String -Path src/App.css -Pattern '.drawer-side::-webkit-scrollbar'`
Expected: at least one match.

Run:
`Select-String -Path src/App.css -Pattern 'scrollbar-width: thin'`
Expected: exactly one match.

- [ ] **Step 4: Commit**

```bash
git add src/App.css
git commit -m "style: add slim azure scrollbar to the sidebar"
```

## Full-branch verification

1. `npm run build` → exit 0.
2. `npm run lint` → exit 0.
3. Dev server: shrink the window until the sidebar overflows; confirm a slim azure scrollbar appears on the dark panel and the page body scrollbar is unchanged.

## Self-Review

- **Spec coverage:** slim azure thumb, transparent track, hover state, Firefox `scrollbar-width`/`scrollbar-color`, WebKit rules, scope to `.drawer-side` — all in Task 1. Out-of-scope (other scrollbars, markup changes) untouched.
- **Placeholder scan:** no TBD/TODO; full CSS provided.
- **Type consistency:** n/a (no TS). Variable `--color-primary` matches the theme definition.
