# TD-Managed System Categories — Design

Date: 2026-11-17
Status: Approved (conversation with Bruno)

## Intent

Technical Directors and up can manage the list of systems each department
reports completion against, directly on the pages that show the completion
reports. The in-app `systems` collection becomes the single source of truth;
the Gantt import script is deleted.

## Decisions made

- **Where:** inline on `SoftwarePage` and `DepartmentPage` (the pages that
  render `SystemCompletionCard`), not a separate admin page. A manage card
  sits above the report list.
- **Who:** Technical Directors and up — client gate `isAdmin()` from
  `src/lib/auth.ts` (mechtechdir, electechdir, software, teamleader), which
  exactly matches the rules' `isAdminDept`. Gate is role-based, not
  page-based: a TD can manage any department's list by visiting its page.
- **Add:** label + optional planned start/end dates. Code is a unique slug
  generated from the label (numeric suffix on collision). Appended at the end
  of display order (`order` = max + 1). Warning in the modal: a system with
  no dates is invisible on the timeline until reported.
- **Edit:** label and planned window only. The code/slug is immutable (it is
  the document ID and the key linking filed reports).
- **Remove:** deletes only the `systems` doc. Filed `system_status` reports
  are intentionally left orphaned in Firestore (invisible in the app,
  recoverable by a developer). Confirm dialog states this.
- **Gantt script:** `scripts/import-systems.mjs` is deleted, not kept in sync.
- **No reordering UI** (add appends; order untouched on edit) — can be added
  later if it grates.
- **No cascade deletes, no archive/soft-delete schema.**
- **firestore.rules: no changes** — TDs already have `systems` write via
  `isAdminDept` (deployed 2026-11-17, commit 23880b6).

## Constraints

- The repo has no test framework; verification is `npm run build`
  (tsc + vite) and `npm run lint` (oxlint), plus manual checks.
- The app is behind Google sign-in, so automated browser checks cannot pass
  auth; live verification is done by a signed-in human.

## Approaches considered

1. **Inline manage card on report pages** (chosen) — matches where TDs
   already work; one component reused by all four pages.
2. Dedicated admin page — rejected: another route, another sidebar entry,
   and separates "define what gets reported" from where it is reported.
3. Soft-delete/archive flag — rejected: YAGNI; orphaned reports in Firestore
   already give recoverability.

## Left to the builder

- Component naming/structure details, exact modal field layout (follow
  `RepoFormModal` and `SystemCompletionCard` patterns).
- Wiki submodule pages (Code-Reference-Core.md, Data-Model.md) reference the
  deleted script — update the wiki in its own workflow, not in this change.
