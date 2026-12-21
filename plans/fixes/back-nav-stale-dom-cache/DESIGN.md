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

## 2. Proposed Fix & Files Touched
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
