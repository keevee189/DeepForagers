# Micro-Spec: Settings popover locator visibility (`settings-popover-locator-visibility`)
- **Status:** Abandoned — 2026-12-24, Vijay: *"Rest you can "let them go""*. Only a testing tool was confused; players see nothing.
- **Suitability:** needs bigger model — requires inspecting native popover top-layer/ARIA visibility behavior across browsers
- **Track:** A (UI / Routing / State)
- **Source:** `plans/features/expressive-routes/DESIGN.md` `/check-ui 2026-12-20`
- **Player impact:** no visible effect · using a feature · stays · everyone

## Goal
Investigate and fix why `.speed-seg-btn` and controls inside the visually open `#settings-popover` reported `isVisible() === false` / `boundingBox() === null` to Playwright/accessibility locators in the built-in browser.

## Background & evidence
- Observed during `/check-ui` `T3` on `http://localhost:8129`: when `#app.settings-open` was active and the Settings & Controls popover rendered visually in screenshots, Playwright locators for `.speed-seg-btn` reported `isVisible() === false` (keyboard `S` worked cleanly).
- Candidate areas: native `popover` top-layer CSS, `aria-hidden`, `visibility`, or container sizing.

## Allowed files
- `styles/02-top-bar-popovers.css`, `styles/07-atlas.css` (only the `.settings-popover` and `.speed-seg-btn` rules)
- `index.html`
- `ts/app/settings.ts` (only if ARIA/toggle state is involved)

## Failing test first
Playwright check opening `#btn-settings` and asserting `.speed-seg-btn[data-speed="1.5"]` is visible and clickable via locator (not just keyboard `S`).

## Acceptance
- `npm run typecheck && npm run build && npm test && npm run test:ui` (all green).

## Out of scope
- Do not redesign the Settings popover layout or styling.

## Stop-and-ask triggers
- If the behavior is purely an Electron webview limitation rather than an app CSS/ARIA issue, document evidence and close as won't-fix / environmental.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| `/check-code <base-branch> plans/fixes/micro/settings-popover-locator-visibility` | | | Reviewed sha; verdict; deferred |
| `/check-ui` | | | Verify locator click in browser |
