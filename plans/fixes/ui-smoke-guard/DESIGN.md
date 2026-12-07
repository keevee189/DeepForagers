# Fix Spec: Automated UI Functionality Smoke Guard (`ui-smoke-guard`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/fixes/<id>/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixed/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | 2026-12-07 | Split out from [global-ui-audit-and-guards](../global-ui-audit-and-guards/DESIGN.md) after ideation with Vijay |
| Implemented | Pending | | Commit (`fix(ui-smoke-guard): implemented`): |
| Archived | Pending | | |

- **Track:** `Track A — UI / Routing / State` (test/tooling, `package.json`, and merge-gate docs only; no shipped app code changes unless a real bug surfaces during the dry run)
- **Governing standards (if Track B):** `N/A — Track A test/tooling guard only`

### Decision Log
| Date | Decision | Rejected alternatives | Why |
| :--- | :--- | :--- | :--- |
| 2026-12-07 | Run local Playwright + headless Chromium via `npm run test:ui`, separate from the Node-only `npm test` | Merging browser tests into `npm test`; relying solely on manual agent walks | Keeps `npm test` fast (~2 s) during tight coding loops while running full mechanical UI verification on local CPU with zero Antigravity/Claude tokens. |
| 2026-12-07 | Classify every UI smoke check into 4 weighted categories (`systemic: 5`, `crash: 2`, `interaction: 2`, `layout: 1`) with tag prefixes and a machine-readable JSON summary | Flat pass/fail count only | Lets `/check-weekly` Phase 0 apply a smart circuit breaker (e.g., 1 systemic or mixed `score ≥ 5` trips early) instead of wasting agent budget on a broken UI. |
| 2026-12-07 | Run `npm run test:ui` at the day-branch merge gate, at the start of `/check-weekly` (Phase 0), and optionally after shared-UI edits (`ts/app.ts`, `ts/ui/`, `styles.css`, `index.html`) | Running only manually or on every tiny commit | Catches mechanical rot before merging to `main` and acts as a local triage gate before any 45-minute weekly agent walk. |
| 2026-12-07 | Install `playwright` as a `devDependency` with a one-time `npx playwright install chromium` per machine (work + home) | Custom raw CDP client or bundling a browser in git | Standard API, reliable auto-waiting, works offline after the one-time Chromium download. |

## 1. Problem & Root Cause
Mechanical UI functionality rot — console/page errors, failed asset loads, broken keyboard shortcuts (`1–4`, `X`, `G`, `?`, `T`, `Esc`), overlay stacking, Tab focus traps, dead fact-card dialogs, broken deep links or Back/Forward history, Atlas/Ocean Reel/Story Archive regressions, horizontal overflow at `390×844`, blank canvas frames, and stale `SHELL_CACHE` — is currently unguarded by `npm test`, which runs strictly in Node without a browser DOM or canvas.

Relying on manual LLM browser walks (`/check-ui` or a weekly walk) catches these regressions late, samples only a subset of the 32 experiences (8 Hero Divers + 24 Rare Ocean Episodes), and spends Antigravity/Claude plan compute on deterministic checks that a headless browser on local CPU can verify in ~60–90 seconds.

## 2. Proposed Fix & Files Touched

### 2.1 TypeScript Playwright UI Smoke Suite (`tests/ui/smoke.ui.ts`)
- Placed in `tests/ui/smoke.ui.ts` so `tsconfig.test.json` (`tests/**/*.ts`) typechecks and compiles it to `dist-test/tests/ui/smoke.ui.js`, while `npm test` (`dist-test/tests/*.test.js`) stays untouched and fast.
- Executed against a freshly built local server (`dist/` + `dist-server/server.js` on an isolated/ephemeral port so it never collides with a running dev server) and torn down cleanly in `finally` hooks.
- Every test / subtest is tagged with one of four severity categories and emits a final machine-readable JSON line (`UI_SMOKE_SUMMARY={...}`) alongside human-readable triage output:

| Tag | Weight | Checks covered |
| :--- | :---: | :--- |
| `[systemic]` | **5** | App boots cleanly at `1280×800`; landing page and shared hubs (Atlas map, Ocean Reel screensaver, Story Archive) load with zero console/page errors; global shortcuts (`1–4`, `X`, `G`, `Esc`) respond. |
| `[crash]` | **2** | Full sweep across all 8 `DiverSpecies` + all 24 `RareEpisodeId` experiences: zero `console.error`, zero uncaught `pageerror`, zero failed network/asset requests (`status >= 400`), and non-blank canvas (valid non-zero dimensions + rendered pixels). |
| `[interaction]` | **2** | Overlay stacking & `Esc` unwinding (`?` → `G` → `Esc`, Field Guide + `G`); Tab order from page load (first stop is visible, open Gemini drawer does not trap Tab); fact-card click opens `role="dialog"` with focus moving inside and `Esc` restoring focus; Atlas pin click launches the matching experience; Ocean Reel enter/cycle/exit; deep links (`?diver=`, `?episode=`, invalid param fallback) + browser Back/Forward state preservation. |
| `[layout]` | **1** | At `1280×800` and `390×844`, zero horizontal page overflow (`documentElement.scrollWidth <= window.innerWidth`), visible HUD/Story Dock/cards stay within viewport bounds, and service worker registers reporting the expected `SHELL_CACHE`. |

### 2.2 Machine-Readable Triage Output
At the end of the run, `tests/ui/smoke.ui.ts` prints a compact summary block and one single-line JSON payload:
```text
UI_SMOKE_SUMMARY={"passed":...,"failed":...,"counts":{"systemic":0,"crash":0,"interaction":0,"layout":0},"score":0,"threshold":5,"tripped":false}
```
This lets `/check-weekly` Phase 0 parse the score and failing checks directly without re-running or guessing.

### 2.3 `package.json`
- Add `"playwright"` to `devDependencies`.
- Add `"test:ui": "npm run build && npm run build:tests && node --test dist-test/tests/ui/smoke.ui.js"` (starts and tears down its own server inside the test harness so one command works everywhere).

### 2.4 Documentation (`AGENTS.md`, `README.md`)
- Document the one-time setup (`npx playwright install chromium`), `npm run test:ui` usage, the 4 failure categories, and when to run it:
  - Day-branch merge gate (alongside `npm run typecheck && npm run build && npm test`, before `/check-ui --merge`).
  - Phase 0 of `/check-weekly` (local triage + circuit breaker before the visual walk).
  - Recommended after changes to shared UI/routing (`ts/app.ts`, `ts/ui/`, `styles.css`, `index.html`).

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
- [ ] **Omitted vs. Explicit Inputs (Tri-State):** `N/A — no shipped app code changes`; the smoke suite explicitly guards deep-link/Back state preservation across omitted vs. explicit URL params.
- [ ] **Idempotency & Re-Entry:** `N/A — no shipped app code changes`; the smoke suite checks Back/Forward and re-entry state preservation.
- [ ] **History & Focus Hygiene:** `N/A — no shipped app code changes`; the smoke suite directly tests `?` → `G` → `Esc` unwinding, Tab focus visibility, non-trapped Gemini drawer Tab navigation, and fact-card dialog focus open/restore.

### Track B — Visual, Simulation & Standards Retrofit
`N/A — no shipped visual, simulation, or narration changes (tests, package.json, and docs only).`

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | `npm test` remains fast and Node-only; `tests/ui/smoke.ui.ts` typechecks cleanly |
| `npm run test:ui` (full run, timed) | | | Target ≤ ~90 s on local CPU; 0 failures across all 8 divers + 24 episodes + shared UI; prints valid `UI_SMOKE_SUMMARY` |
| Dry run: injected failure test | | | Verify `[systemic]`/`[crash]`/`[interaction]`/`[layout]` tags and `UI_SMOKE_SUMMARY` score/tripped calculation (reverted before commit) |
| Local checkpoint commit (`fix(ui-smoke-guard): implemented`) | | | Clean git tree before review |
| `/check-code <base-branch> plans/fixes/ui-smoke-guard` | | | Reviewed sha; Must-Fix resolved and re-checked to `PASS`; deferred items |
| `/check-ui plans/fixes/ui-smoke-guard <base-branch> <url>` | | | `N/A — nothing shipped changed` (unless a real bug was fixed in shipped code during dry run) |
