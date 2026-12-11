# Fix Spec: Dismiss Atlas Preview Card on `Escape` (`atlas-preview-esc-dismiss`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/fixes/<id>/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-08 | "i have checked it. lets go ahead with 1" |
| Implemented | Done | 2026-12-08 | Commit (`fix(atlas-preview-esc-dismiss): implemented`): `5de4d87` |
| Archived | Done | 2026-12-08 | "yes please." (verified & archived) |

- **Track:** `Track A — UI / Routing / State`

## 1. Problem & Root Cause
- **Current behavior:** On the Expedition Atlas landing page (`welcomeOverlay` visible, `viewMode === 'atlas'`), pressing `ArrowLeft`/`ArrowRight`/`ArrowUp`/`ArrowDown` or hovering a marker opens `#atlas-preview-card`, but pressing `Escape` (`ts/app.ts:1242-1250`) only checks `isGuideOpen()` and `isZoomedIn()` — it does not dismiss `#atlas-preview-card`.
- **Desired behavior:** Pressing `Escape` while `#atlas-preview-card` is open in map mode dismisses `#atlas-preview-card` (keeping the `.is-focused` halo on the active marker) before stepping out of a zoomed cluster on a subsequent `Escape`. If focus was inside `#atlas-preview-card`, focus returns to the `.is-focused` marker button (`preventScroll: true`).

## 2. Proposed Fix & Files Touched
1. **`ts/ui/controllers.ts` (`ExpeditionAtlasController`):**
   - Add `public dismissPreview(): boolean`: returns `false` if `this.viewMode !== 'atlas'` or `#atlas-preview-card` is already `.hidden`; otherwise, if `document.activeElement` is inside `#atlas-preview-card`, moves focus to the active `.is-focused` marker (`preventScroll: true`), calls `this.hidePreview()`, and returns `true`.
2. **`ts/app.ts` (`welcomeOverlay` `Escape` handler):**
   - Check `else if (this.atlas.dismissPreview())` after `this.overlays.isGuideOpen()` and before `this.atlas.isZoomedIn()`, setting `this.escLockUntilMs = performance.now() + 380` so one `Escape` steps back one layer.
3. **`tests/ui/smoke.ui.ts`:**
   - Extend `[interaction] Atlas arrow navigation, cluster Enter/Esc focus restore, and list-view guard` to verify `Escape` dismisses `#atlas-preview-card` in World View (keeping `.is-focused`) and inside a zoomed cluster (first `Escape` dismisses card, second `Escape` steps out to World View).
4. **`README.md` & `REQUIREMENTS.md`:**
   - Note that `Esc` also dismisses an open Atlas marker preview card.

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** No route or optional flags altered.
- [x] **Idempotency & Re-Entry:** Pressing `Escape` when `#atlas-preview-card` is already hidden returns `false` and falls through to `stepOutCluster()` if zoomed in.
- [x] **History & Focus Hygiene:** No history entries added; if `document.activeElement` is inside `#atlas-preview-card`, focus moves back to the `.is-focused` marker before hiding the card.

### Track B — Visual, Simulation & Standards Retrofit
- `N/A — Track A keyboard/focus dismissal fix; no canvas rendering, X-Ray, or audio code is modified.`

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-08 | 383/383 tests pass (58 suites, 0 failed) |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | PASS | 2026-12-08 | `npm run test:ui`: 42/42 checks pass (`UI_SMOKE_SUMMARY` score 0, 0 failed), including `Esc` preview-card dismiss in World View & zoomed cluster |
| Local checkpoint commit (`fix(atlas-preview-esc-dismiss): implemented`) | PASS | 2026-12-08 | `5de4d87` (clean git tree before review) |
| `/check-code 20261208 plans/fixes/atlas-preview-esc-dismiss` | PASS | 2026-12-08 | Reviewed `5de4d87`; Must-Fix: 0; deferred: none |
| `/check-ui plans/fixes/atlas-preview-esc-dismiss 20261208 http://localhost:8123` | PASS | 2026-12-08 | Reviewed `5de4d87` (built from `5de4d87`); Must-Fix: 0 (`1280×800` & `390×844`, 0 console/network errors); deferred: none |
