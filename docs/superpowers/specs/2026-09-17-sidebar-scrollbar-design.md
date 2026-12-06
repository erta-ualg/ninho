# Sidebar Scrollbar Styling Design

Date: 2026-09-17
Status: approved
Scope: `src/App.css`

## Problem

The sidebar is a dark steel-navy panel (`--color-panel`) that scrolls
independently via the `.drawer-side` container when the 5-section menu exceeds
the viewport height. The default browser scrollbar (thick, white/gray) clashes
with the dark panel and feels out of place next to the industrial azure theme.

## Decisions

- **Style only the sidebar's scrollbar**, scoped to `.drawer-side`. The page
  body and table scrollbars are intentionally untouched.
- **Slim, azure thumb** (the user's chosen look): nearly invisible until hover/
  scroll, then a rounded translucent-azure thumb over a transparent track.
- **Approach A**: global CSS rules appended to `src/App.css` (no component
  markup change). This is the only sensible approach — Tailwind v4 has no
  built-in scrollbar utilities without a plugin, and a wrapper component is
  overkill for a scrollbar.

## Changes to `src/App.css`

Append after the `.hazard-stripes` block (near line 180), keeping the file's
tab indentation:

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

Behavior by engine:

- **Firefox**: `scrollbar-width: thin` + `scrollbar-color` → a thin bar with a
  translucent azure thumb over a transparent track. Firefox ignores
  `::-webkit-scrollbar`.
- **WebKit (Chrome, Edge, Safari)**: 6px-wide scrollbar, transparent track,
  rounded translucent-azure thumb (45% `--color-primary`), solid azure on hover.
- Uses `color-mix(in oklab, ...)` — consistent with the existing
  `menu-active` and `.eyebrow` styling patterns.

## Verification

- `npm run build` exits 0 (CSS-only change; no TS impact).
- `npm run lint` exits 0.
- Dev server: shrink the window so the sidebar overflows; the sidebar shows a
  slim azure scrollbar on scroll; the page body scrollbar is unchanged.

## Out of scope

- Styling any other scrollbar (page body, tables, modal textareas).
- Changing sidebar markup, layout, or behavior.
