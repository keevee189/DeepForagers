# Micro-Spec: Passport live-resize reflow (`passport-live-resize-reflow`)
- **Status:** Approved *(2026-12-18 — Vijay: "spec approved")*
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
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-19 | 548 pass, 0 fail; added `shouldReflowPassportOnResize` + resize listener |
| `/check-fixes <batch>` (or `/check-code <base-branch> plans/fixes/micro/passport-live-resize-reflow` if built by a big model) | | | Reviewed sha; verdict; deferred |
| `/check-ui` | | | Batch run if visible, else `N/A — nothing shipped changed` |
