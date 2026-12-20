# Micro-Spec: Passport live-resize reflow (`passport-live-resize-reflow`)
- **Status:** Implemented *(2026-12-19 — `/check-fixes 20261219-micro-bench` PASS; approved 2026-12-18 — Vijay: "spec approved")*
- **Archived:** 2026-12-20 to `plans/fixes/shipped/` on `20261219` (Vijay: "lets archive and release")
- **Suitability:** local-ok — single controller resize listener + pure pagination test
- **Track:** A (UI / Routing / State)
- **Source:** `/ship-build merge-gate` on `20261218` (`f1b3fc1`), `/check-ui --merge main http://localhost:8129` T3 Should-Fix #2

## Goal
Re-render `PassportModalController` when `window.innerWidth` crosses the `640px` breakpoint while the passport modal is open, so live desktop ↔ phone resizing never leaves a stale 8-stamp desktop grid overflowing a phone viewport.

## Background & evidence (re-checked at `8374bfb` on 2026-12-19)
- `PassportModalController` (`ts/ui/passportModal.ts:50-510`, `getPassportPageSize` at `:41-43`) calls `getPassportPageSize(window.innerWidth)` only inside `goToPage()` (`:151`) and `render()` (`:160`, page size at `:163`; invoked by `open()`, `goToPage()`, tab/filter clicks).
- Its constructor (`:61-69`) registers no `window` `resize` listener. Resizing `1280×800` → `390×844` while open keeps 8 tiles rendered in the DOM and caused `bodyBox.width = 1068` overflow during the merge-gate UI walk; reloading at `390×844` rendered the 4-tile 2×2 mobile grid cleanly (`358px` dialog, `390px` body).
- CSS already has `.passport-stamp-grid` switching to 2 columns at `@media (max-width: 639px)` (`styles.css:9808-9826`, the grid rule at `:9820`) and `.passport-booklet { width: min(860px, 100%) }` (`styles.css:8949-8950`).

## Allowed files
- `ts/ui/passportModal.ts`
- `tests/passportStore.test.ts` (or a new tiny test inside an existing passport test file — check `tests/passportStore.test.ts` first)

## Failing test first
Add a unit test (or helper test) verifying that a pure `shouldReflowPassportOnResize(prevPageSize, nextWidth)` helper returns `true` when crossing `640px` (e.g. `8` at `1280px` → `390px`, or `4` at `390px` → `1280px`) and `false` when staying on the same side (`1280px` → `1024px`, `390px` → `360px`). In `PassportModalController`, track `private lastPageSize = 0;` (set in `render()`), listen to `window.addEventListener('resize', this.handleResize)`, and in `handleResize` return early unless `this.isOpen()` and `getPassportPageSize(window.innerWidth) !== this.lastPageSize` — then call `this.render()` (which already clamps `this.currentPage` via `:166-168`).

## Acceptance
- `npm run build:tests && node --test dist-test/tests/passportStore.test.js | tail -30`
- `npm run typecheck && npm run build && npm test | tail -30`

## Out of scope
- Changing `.passport-stamp-grid` CSS breakpoints (`styles.css:9820`).
- Changing `getPassportPageSize` threshold (`640px`).
- Adding a `"Clear passport"` button or touching `?test=true` seeding.

## Stop-and-ask triggers
- If live-resize overflow persists in the browser after the grid drops to 4 tiles (that would point to a CSS rule outside `passportModal.ts`).

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-19 | Builder ran typecheck + test (548); `npm run build` is denied to opencode, so check-fixes ran the full line on the batch tip: 550 pass, 0 fail |
| `/check-fixes 20261219-micro-bench` | PASS (check-fixes fixed: `handleResize` now calls the tested `shouldReflowPassportOnResize` helper instead of an inline copy) | 2026-12-19 | Reviewed 74e3cf8, fix 38300d8; scope OK; 0 flags / 0 false; test fails on base (helper missing) |
| `/check-ui --merge 20261219-micro-refresh-spec http://localhost:8124/?test=true` | PASS | 2026-12-19 | Claude :8124, batch built from 38300d8; Playwright Chromium 1280×800 + 390×844; live 1280→1024→390→360→1280: 8→8→4→4→8 tiles, page 8/8 clamps to 4/4, 0 overflow; Must-Fix: 0; deferred: none |
