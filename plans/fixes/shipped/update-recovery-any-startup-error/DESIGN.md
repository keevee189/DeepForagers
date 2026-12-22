# Micro-Spec: Update recovery for any start-up error (`update-recovery-any-startup-error`)
- **Status:** Implemented (archived 2026-12-22)
- **Suitability:** needs bigger model — the tests need two real builds and a Service Worker
- **Track:** A (UI / Routing / State)
- **Source:** `back-nav-stale-dom-cache` `/check-code` 2026-12-22 (Should-Fix S1)

## Goal
The one-time recovery reload covers every failed start during an update, not only `Required DOM element`.

## Background & evidence
- `index.html`, inline script before `dist/app.js`: the `error` listener ignores every message that does not match `/Required DOM element/`.
- **Cause, no timing needed:** the worker still on `main` (cache `v162`) takes HTML from the network and looks up `?v=` URLs exactly. After a version bump, `app.js?v=<new>` comes from the network, but its unversioned imports come from the old cache. If the new `app.js` imports a name the old file lacks (an added export is enough), it fails with a `SyntaxError` and never starts.
- **Reproduced 2026-12-22** in headless Chromium with real builds of `main` (`v=83`) and day branch `e162bf5` (`v=84`):

| Update | Result |
| :--- | :--- |
| `main` → day branch | starts, no errors |
| `main` → day branch with `cacheDOM` renamed in all JS | broken until a manual reload |
| Same, message filter removed | one recovery reload, then starts |
| Day branch → renamed export and `v=85` | starts, no errors |

- **Who is affected:** people whose browser still has the old worker when a later release adds or renames an export.
- **Missing files:** a module import that returns 404 fires `error` on the `<script>` element only. A plain `window` listener never sees it; a capture listener does.
- The earlier theory (a worker takeover part-way through loading) was not reproduced in 82 timed tries. The same fix would cover it.

## Design
1. **`index.html` recovery script:** listen for `error` with `capture: true`. A failed start is a script error (`ErrorEvent`) or a failed load of a `<script>` element. Ignore failed images, styles and other elements.
2. **Started marker:** after `new DeepForagersApp()` succeeds, `ts/app.ts` sets `document.documentElement.dataset.appStarted = '1'`, next to where it clears `deepforagers.bootReload`. Once it is set, the recovery script does nothing, for new errors and for later worker takeovers. `_scheduleAppReload()` then owns reloads and still waits for an open Gemini chat.
3. **Unchanged:** a worker takeover is still required, and `deepforagers.bootReload` still limits recovery to one reload.

## Allowed files
`index.html`, `ts/app.ts` (2,517 of 2,520 lines used), `tests/ui/update.ui.ts`

## Failing tests first
In `tests/ui/update.ui.ts`, updating from the legacy worker. Each new build bumps `app.js?v=` in `index.html`; today's fixtures share one version, so they miss this bug.
1. **Renamed export:** the page reloads exactly once, starts, and clears the loop guard. Fails on the current code.
2. **Missing module:** the new `app.js` fails to load an import on the first load only. The page reloads exactly once and starts. Fails on the current code.
3. **Error after a good start** (guard): dispatch an `ErrorEvent`, then a worker takeover with the Gemini chat open. No reload while it is open. Passes on the current code; check that it fails when the started marker is ignored.

## Acceptance
`npm run typecheck && npm run build && npm test && npm run test:ui`

## Out of scope
The service worker's caching rules, the server's build ID, and errors after a successful start (including lazy episode chunks).

## Stop-and-ask triggers
- Test 1 or 2 passes on the unfixed code.
- `ts/app.ts` would go over 2,520 lines.

## Decision log
- 2026-12-22, card update: fix rather than abandon, and accept any script failure before start, with a started marker. Rejected: matching more error messages (browser wording varies, and failed loads have none). Vijay: "Update the card".
- 2026-12-22, spec gate: approved as written. Vijay: "Spec approved".
- 2026-12-22, archive gate: archived; no open Should-Fixes. Vijay: "Verified, archive the fix".

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-22 | 625 unit tests; `test:ui` suites also green (update 8, smoke 51) |
| `/check-code 20261222 plans/fixes/micro/update-recovery-any-startup-error` | PASS | 2026-12-22 | Reviewed 5cab844; Must-Fix: 0; deferred: none |
| `/check-ui plans/fixes/micro/update-recovery-any-startup-error 20261222 http://localhost:8124` | PASS | 2026-12-22 | Reviewed 5cab844 (built from 5cab844) on Claude's server `:8124`, by the agent that built it; Must-Fix: 0; deferred: none; blocked: T9 (rig-throttled rAF), T10b (headless browser allows sound before a click) |
