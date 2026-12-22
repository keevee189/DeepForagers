# Micro-Spec: Update recovery for any start-up error (`update-recovery-any-startup-error`)
- **Status:** Exploring
- **Suitability:** needs bigger model — open decision, and the test needs two real builds and a Service Worker
- **Track:** A (UI / Routing / State)
- **Source:** `back-nav-stale-dom-cache` `/check-code` 2026-12-22 (Should-Fix S1)

## Goal
The one-time recovery reload also covers start-up failures other than `Required DOM element`.

## Background & evidence
- `index.html`, inline script before `dist/app.js`: the `error` listener ignores every message that does not match `/Required DOM element/`.
- **Scenario:** a new Service Worker takes over while a page from the old build is still loading its modules. If the new build renamed an export, the page mixes modules and fails with a `SyntaxError`. The script ignores it, and `ts/app.ts` never starts, so its own `controllerchange` reload is not set up either. The page stays broken until a manual reload.
- **Not reproduced:** 82 timed tries on 2026-12-22 (31 in 50 ms steps, 51 in 12 ms steps with a 6× slowed CPU) in headless Chromium. It is not certain that they hit the exact window.

## Open decision
Suggested: treat any `error` event before the app has started as a failed start, still requiring a worker takeover and the `deepforagers.bootReload` guard. Or abandon the card if the window is judged too small to matter.

## Allowed files
`index.html`, `ts/app.ts` (2,517 of 2,520 lines used), `tests/ui/update.ui.ts`

## Failing test first
In `tests/ui/update.ui.ts`: update from the legacy worker to a build whose old JS and new modules disagree on an export name. The page must reload exactly once and start.

## Acceptance
`npm run typecheck && npm run build && npm test && npm run test:ui`

## Out of scope
The service worker's caching rules and the server's build ID.

## Stop-and-ask triggers
- The new test passes on the unfixed code.
- An error after a successful start would also trigger the reload.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| `/check-code <base-branch> plans/fixes/micro/update-recovery-any-startup-error` | | | Reviewed sha; verdict; deferred |
| `/check-ui` | | | |
