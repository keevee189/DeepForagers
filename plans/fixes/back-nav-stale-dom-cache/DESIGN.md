# Fix Spec: Browser `Back` Crash — `#quick-tour-icon not found` (`back-nav-stale-dom-cache`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` (or `plans/features/<id>/DESIGN.md`) with `Status: Exploring`. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits the spec locally (`spec(<id>): approved`), then stops. Do not modify production code until *"Start implementation"* (Phase 2a). Keep in the active folder after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/` or `plans/features/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | 2026-12-21 | Carded from `/check-ui` T10 on `split-hotties-followup` (Vijay: *"Ok. lets raise them as 'fix' issues for investigation"*) |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(back-nav-stale-dom-cache): implemented`): |
| Archived | Pending | | |

- **Track:** `Track A — UI / Routing / State`
- **Discovered during:** `/check-ui plans/fixes/split-hotties-followup 20261221 http://localhost:8129` (Test `T10`, outside `split-hotties-followup` diff)

## 1. Problem & Root Cause
During `/check-ui` on `1280×800`, pressing browser `Back` from an Atlas deep link to a previously visited episode URL rendered a blank white page and threw an uncaught boot error:

- **Error:** `Uncaught Error: Required DOM element #quick-tour-icon not found.` (thrown from `/dist/app/domCache.js:5`, called by `ts/app/domCache.ts:154`).
- **Observed repro steps:**
  1. Load `http://localhost:8129/?episode=brinicle&test=true`.
  2. Navigate to `http://localhost:8129/?atlas=california_current`.
  3. Press browser `Back` to return to `http://localhost:8129/?episode=brinicle&test=true`.
  - **Expected:** Brinicle episode restores and renders cleanly with zero console errors.
  - **Actual:** Blank white page + uncaught error above.

### Root-Cause Hypothesis (to verify during investigation)
- `#quick-tour-icon` IS present in `index.html:328` (`<span class="btn-icon" id="quick-tour-icon"></span>`), and nothing in `ts/` ever removes it (`ts/app.ts:756` only sets `innerHTML`).
- `split-hotties-followup` did not modify `index.html` body, `ts/app/domCache.ts`, or `ts/app/routing.ts`.
- Leading hypothesis: the browser served a **stale cached `index.html`** (from before `quick-tour` landed on `2026-12-20`, via either HTTP cache on `Back` or Service Worker `handleNavigate` cache in `ts/sw.ts`) while loading the newer `dist/app/domCache.js`.
- Verify during investigation:
  1. Reproduce with and without Service Worker cache / DevTools "Disable cache".
  2. Inspect `Cache-Control` headers emitted by `ts/server.ts` for HTML navigations (`/` and `/?episode=...`).
  3. Inspect `handleNavigate` in `ts/sw.ts:57-72` (keying by full URL with query string vs `/index.html`, and fallback behavior when `fetch` fails or browser restores history).

### Reliable repro: first load after an update (added 2026-12-22)
- **Source:** `/check-ui --merge main` on `20261221` (`5ed31ac`), test T16. Vijay: *"it is pre-existing. Lets file it as a "fix" or a "micro""*. Filed here because this card covers the same error; not a micro card because the fix is still an open choice.
- **Steps:** load the old build with the service worker active, reload once, serve the new build at the same address, then load again (reload or a new tab).
- **Expected:** the app starts. **Actual:** uncaught `Required DOM element #… not found`; the Atlas has no markers and the app does not start. One more reload fixes it.

| Update | Runs failed | Missing element |
| :--- | :--- | :--- |
| `adb5480` → `main` (shell v154 → v155) | 2 of 2 | `#screensaver-pill` |
| `main` → `5ed31ac` (shell v155 → v162) | 2 of 2 | `#btn-voice-type-instead` |

- **Cause (this repro):** the old service worker fetches the new HTML from the network (`handleNavigate`, `ts/sw.ts`) but serves the old JS from its cache (`handleShell`). The old JS then requires an element the new HTML has removed. This is the reverse of the pairing suspected above (old HTML with new JS); whether the original `Back` report has this cause too is not confirmed.
- **When it hits:** any release that removes an element the previous release's JS requires.
- **Limit on any fix:** the old service worker is still in control during the update, so a change to `ts/sw.ts` only protects later updates. The update to `5ed31ac` itself needs the placeholder in option 1.

## 2. Proposed Fix & Files Touched

**Options after the 2026-12-22 repro (to be decided):**
1. **Placeholder for this update:** keep a hidden `#btn-voice-type-instead` in `index.html` for one release. Tested on a scratch copy: the first load after `main` → `5ed31ac` then starts normally (1 of 1 run).
2. **Lasting fix:** always serve HTML and JS from the same build (untested), e.g. versioned asset URLs or serving the cached HTML until the new worker takes over.
3. **Safety net:** if start-up fails on a missing element, reload once, guarded against reload loops (untested).
- **Regression test:** old build → new build at one address with the service worker active; the app must start on the first load.

**Earlier proposal (2026-12-21):**

To be confirmed after reproducing with clean vs. pre-existing SW cache:
- Ensure `index.html` is never paired with newer JS bundles across reloads or browser `Back`/`Forward` (e.g., `Cache-Control: no-cache` on HTML navigations in `ts/server.ts`, and/or normalizing `handleNavigate` cache keys in `ts/sw.ts`).
- Add a focused unit/server test covering the reproduced failure mode (`tests/pwa.test.ts` and/or `tests/chat.test.ts` for HTML `Cache-Control` headers and SW `handleNavigate` caching).
- **Update UI tests (`tests/ui/smoke.ui.ts`):** Add a `/?episode=…` → `/?atlas=…` → browser `Back` regression case if live-navigation hydration is implicated. *(Note: `tests/ui/smoke.ui.ts` is currently at its `1,741`-line override cap in `tests/fixtures/file-size-budget.json`, so split or trim it before adding if needed.)*

**Candidate files:**
- `ts/server.ts`
- `ts/sw.ts`
- `ts/pwa.ts`
- `tests/pwa.test.ts` / `tests/chat.test.ts` / `tests/ui/smoke.ui.ts`

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [ ] **Omitted vs. Explicit Inputs (Tri-State):** N/A or verify during Phase 1c.
- [ ] **Idempotency & Re-Entry:** Browser `Back`/`Forward` across `/?episode=...`, `/?atlas=...`, and `/` restores cleanly with zero uncaught errors.
- [ ] **History & Focus Hygiene:** `pushState` / `replaceState` / `popstate` transitions do not trigger stale HTML/JS mismatches or broken full-page reloads.
- [ ] **Panel-Swap Consistency:** N/A.

### Track B — Visual, Simulation & Standards Retrofit
`N/A — no simulation, canvas, X-Ray, narration, or soundscape changes.`

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | | | |
| Local checkpoint commit (`fix(back-nav-stale-dom-cache): implemented`) | | | Clean git tree before review |
| `/check-code <base-branch> plans/fixes/back-nav-stale-dom-cache` | | | Reviewed sha; Must-Fix resolved and re-checked to `PASS`; deferred items |
| `/check-ui plans/fixes/back-nav-stale-dom-cache <base-branch> <url>` (whenever shipped files changed; else `N/A — nothing shipped changed`) | | | Fresh build; Must-Fix resolved and re-checked to `PASS` |
