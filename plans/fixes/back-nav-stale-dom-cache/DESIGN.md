# Fix Spec: Start-up crash when HTML and JS come from different builds (`back-nav-stale-dom-cache`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` (or `plans/features/<id>/DESIGN.md`) with `Status: Exploring`. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits the spec locally (`spec(<id>): approved`), then stops. Do not modify production code until *"Start implementation"* (Phase 2a). Keep in the active folder after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/` or `plans/features/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-22 | Vijay: *"Spec approved"*. Carded 2026-12-21 from `/check-ui` T10 on `split-hotties-followup` (Vijay: *"Ok. lets raise them as 'fix' issues for investigation"*); drafted 2026-12-22 after both causes were reproduced (Vijay: *"Write the spec"*) |
| 2a — Build & Polish | Approved | 2026-12-22 | Vijay: *"Ready for review"*. Trigger: Vijay ran `/build` right after approving the spec; *"lets build in a worktree"* |
| 2b — Checkpoint & Review | PASS | 2026-12-22 | Commit (`fix(back-nav-stale-dom-cache): implemented`): |
| Archived | Pending | | |

- **Track:** `Track A — UI / Routing / State`
- **Discovered during:** `/check-ui` T10 on `split-hotties-followup` (`Back`, 2026-12-21) and `/check-ui --merge main` T16 on `20261221` (first load after an update; Vijay: *"it is pre-existing. Lets file it as a "fix" or a "micro""*).

## Decision Log
| Date | Decision | Rejected | Why |
| :--- | :--- | :--- | :--- |
| 2026-12-22 | Service worker serves HTML and JS from its own saved build (cache-first) | Network-first for everything | Network-first passed the same update, `Back` and offline scenarios and is simpler, but every start would wait on about 4 MB of uncompressed JS |
| 2026-12-22 | Server stamps a build ID into `/sw.js` | Relying on the manual `SHELL_CACHE` bump | With cache-first, a forgotten bump would leave people on the old build |
| 2026-12-22 | One-time recovery script in `index.html` | Hidden `#btn-voice-type-instead` placeholder for one release | Covers any removed element, not just one. The build that removed that button is already on `main` |
| 2026-12-22 | Build detail: only `/` and `/index.html` get the saved HTML; any other address opened directly (an icon, an audio file) goes to the network | Saved HTML for every navigation | Those addresses are files, not app pages |
| 2026-12-22 | Build detail: `test:ui` runs its two files one after the other; `SHELL_CACHE` moves to v163 and `app.js` to `?v=84` | Both at once | Keeps the smoke suite's timing checks steady |

## 1. Problem & Root Cause
The app stops at start-up with `Uncaught Error: Required DOM element #… not found.` (`requireElement`, `ts/app/domCache.ts`) whenever the browser pairs HTML from one build with JS from another. This happens in two independent ways. Both were reproduced on 2026-12-22 in headless Chromium.

### Cause 1 — `Back` after an update (browser HTTP cache)
- **Steps:** open `/?episode=brinicle&test=true` on the old build → serve the new build at the same address → open `/?atlas=california_current` → press `Back`.
- **Actual:** old HTML with new JS; `#depth-ruler-card not found`. A reload fixes it.
- **Why:** `ts/server.ts` sends HTML with `Cache-Control: no-cache`, which still lets the browser store it and reuse it on `Back`. The JS comes from the new build.
- **Evidence:** fails with the service worker on and with it blocked. Does not fail when both visits use the same build.
- The original T10 report (`#quick-tour-icon not found`) fits this pairing: HTML from before quick-tour, JS from after it.

### Cause 2 — first load after an update (service worker)
- **Steps:** load the old build and reload once → serve the new build at the same address → load any page.
- **Actual:** new HTML with old JS; the Atlas has no markers.
- **Why:** `handleNavigate` (`ts/sw.ts`) takes HTML from the network, while `handleShell` answers from the cache.
- **When it hits:** any release that removes or renames an element the previous JS requires.
- **Without a `SHELL_CACHE` bump:** the page does not recover by itself, and an offline reload also crashed. `handleShell` writes new files into the old cache in the background, so one cache ends up holding two builds.

| Update tested | Missing element |
| :--- | :--- |
| `adb5480` → `main` of 2026-12-21 (shell v154 → v155), 2 of 2 runs | `#screensaver-pill` |
| `main` of 2026-12-21 → `5ed31ac` (v155 → v162), 2 of 2 runs | `#btn-voice-type-instead` |
| `5ed31ac` → same code with one element renamed, no bump, 1 run | the renamed element |

## 2. Proposed Fix & Files Touched

### 2.1 One build at a time — `ts/sw.ts`, `ts/pwa.ts`
- **Cache name:** the shell cache is named `<SHELL_CACHE>-<build ID>`. `activate` deletes every other shell cache, including today's unsuffixed one, and keeps the audio and stamp caches.
- **HTML (`handleNavigate`):** answer with this worker's saved `/index.html` for every app URL, whatever its query. If it is missing, fetch with `cache: 'no-store'`.
- **JS, CSS, fonts and icons (`handleShell`):** answer from this worker's cache; use the network only for files not in it. Remove the background refresh, so a cache never changes after install.
- **Install:** all or nothing. If any file on the list fails, the install fails and the old worker keeps serving its complete build.
- Keep the `canIgnoreShellSearch` rule for `?v=` URLs.

### 2.2 Automatic build ID and HTML header — `ts/server.ts`
- When serving `/sw.js`, replace a placeholder in the file with `computeBuildVersion(resolvedRoot)`, worked out per request so that a rebuild without a server restart is noticed.
- Send `index.html` with `Cache-Control: no-store`. This fixes Cause 1 for browsers without an active service worker. `manifest.webmanifest`, `/sw.js` and `/pwa.js` keep `no-cache`.

### 2.3 One-time recovery — `index.html`
- A small inline script before `dist/app.js`. If start-up throws `Required DOM element` **and** a new service worker takes over, in either order, reload once.
- **Loop guard:** a `sessionStorage` flag allows one recovery reload. `ts/app.ts` clears it after a successful start, so a later update in the same tab is covered too.
- **Why it is needed:** during the first update from today's version the old worker is still in charge, so 2.1 cannot help yet. The old worker does fetch the new HTML, so this script runs. The user sees a brief broken page, then the app.

### 2.4 Tests
- **`tests/ui/update.ui.ts` (new; `smoke.ui.ts` is at its 1,743-line cap).** Serves two builds in turn at one address, the second with one required element renamed in both HTML and JS:
  1. First load after the update starts with zero page errors and settles on the new build.
  2. `Back` after the update, with the service worker on and with it blocked.
  3. Offline reload after the update.
  4. Recovery: a start-up failure followed by a new worker reloads exactly once; a failure that persists does not loop.
- **`package.json`:** `test:ui` also runs the new file, so the day-branch merge gate covers it.
- **`tests/pwa.test.ts`:** every `SHELL_PRECACHE_URLS` entry is served with `200` (today's parity test covers only `dist/`); the `?v=` values in `index.html` match the list; the build ID is stamped into `/sw.js` and changes after a rebuild; HTML is `no-store`; cache-name rules.
- **`tests/ui/smoke.ui.ts`:** the cache check matches the `SHELL_CACHE` prefix, with no added lines.

### 2.5 Docs
- `REQUIREMENTS.md`: correct the PWA section (lines 218–221), which still names old cache versions, and add the same-build rule.

### Risks & limits
- **A missing file blocks updates.** With all-or-nothing install, one bad entry on the list keeps people on the old build. The `200` test above guards against this.
- **An update shows on the second paint.** The first load after a release starts the old build, then reloads into the new one through the existing `controllerchange` handler. That reload still waits for an open chat to close.
- **Possible extra reload.** If `/api/health` reports the new build before the new worker is ready, the page may reload into the old build once more before moving to the new one.
- **Not covered:** old HTML that a browser already stored under `no-cache`, when no service worker is active. It can still fail once on `Back`.

### Prototype results (2026-12-22, scratch copies, headless Chromium)
| Scenario | Today | With fix |
| :--- | :--- | :--- |
| First load after an update | Crashes | Starts, then moves to the new build |
| `Back` after an update, service worker on / blocked | Crashes / crashes | Works / works |
| Offline reload after an update without a version bump | Crashes | Works |
| First update from today's version (needs 2.3) | Crashes | Recovers by itself (2 of 2 runs) |

One run each unless noted. Safari, Firefox and real phones were not tested. The prototype did not include clearing the recovery flag (2.3).

**Files:** `ts/sw.ts`, `ts/pwa.ts`, `ts/server.ts`, `ts/app.ts` (2,516 of 2,520 lines used, so keep the change to a line or two), `index.html`, `package.json`, `tests/ui/update.ui.ts`, `tests/ui/smoke.ui.ts`, `tests/pwa.test.ts`, `REQUIREMENTS.md`.

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** The saved `/index.html` is the same file for every query, and the page reads its own URL, so `?episode=`, `?atlas=` and `?test=` behave as before. No stored settings change.
- [x] **Idempotency & Re-Entry:** Recovery reloads at most once per failed start and keeps the current URL.
- [x] **History & Focus Hygiene:** No new `pushState` or `replaceState`; `location.reload()` adds no history entry. `Back` always gets HTML and JS from one build.
- [x] **Panel-Swap Consistency:** N/A — no panels change.

### Track B — Visual, Simulation & Standards Retrofit
`N/A — no simulation, canvas, X-Ray, narration, or soundscape changes.`

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-22 | 625 of 625 |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | PASS | 2026-12-22 | Claude `:8124`, built-in browser: `Back` at both sizes and `Esc` at 1280 work with no page errors. That browser cannot install any Service Worker (the old build's fails the same way), so worker behavior was checked in standalone Chromium: real v162 build → this build, 3 of 3 runs, no page errors |
| Local checkpoint commit (`fix(back-nav-stale-dom-cache): implemented`) | | | Clean git tree before review |
| `npm run test:ui` (includes the new update test) | PASS | 2026-12-22 | Smoke 51 of 51; update test 4 of 4, in 4 of 4 runs (all 4 fail on the unfixed code); 5 of 5 in 3 of 3 runs after `/check-code` added the failed-install test. The two files were run separately on one build |
| Real-phone update check (old build → new build) | | | Vijay |
| `/check-code 20261222` | PASS | 2026-12-22 | Reviewed b1e1525, fixes verified at 082e4f1 (added a test for a failed install); deferred: S1, the recovery script only recognises `Required DOM element` errors, not a `SyntaxError` from mixed modules (not reproduced in 82 timed tries) |
| `/check-ui plans/fixes/back-nav-stale-dom-cache 20261222 http://localhost:8124` | PASS | 2026-12-22 | Reviewed f9165f5 (built from f9165f5) on Claude `:8124`, by the builder (not a blind review); Must-Fix: 0; deferred: none; blocked: T8 (rig-throttled rAF: comparison samples 6.5 % and 0 % smooth), T12 (real-phone update check, Vijay) |
