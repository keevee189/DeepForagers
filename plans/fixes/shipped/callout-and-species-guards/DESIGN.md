# Fix Spec: Pure Callout Layout Helpers & Automated UI/Species Regression Guards (`callout-and-species-guards`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/fixes/<id>/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | 2026-12-05 | Created from post-Dive-D `/check-ui` retrospective |
| Implemented | Done | 2026-12-05 | Commit (`fix(callout-and-species-guards): implemented`): `606197c`, review fixes `401b1d0` |
| Archived | Done | 2026-12-05 | User: "verified archive the fix" |

- **Track:** `Track B — Visual / Simulation / Retrofit`
- **Governing standards (if Track B):** [`canvas-callouts-spec.md`](../../../../rules/standards/canvas-callouts-spec.md), [`episode-pacing-and-continuity-spec.md`](../../../../rules/standards/episode-pacing-and-continuity-spec.md)

## 1. Problem & Root Cause
During Hero Diver D (`bluefin_tuna`) verification, multiple `/check-ui` re-runs were needed to catch issues that are cheap and deterministic to verify in unit tests:
1. **Inline spotlight & popup placement math in `ts/renderer.ts`:** `_drawPhenomenonSpotlight` and `_drawPopups` computed bounding boxes, HUD safe insets, and exclusion-rect avoidance inline against `CanvasRenderingContext2D` (using non-standard `88`/`124` fallbacks and `6 px` padding rather than `HUD_FALLBACK_TOP_INSET`, `hudFallbackBottomInset`, and `HUD_PILL_PAD`), so `npm test` could not assert zero overlap against HUD cards, FABs, or Tier 4 canvas cards at desktop (`1280×800`) and mobile (`390×844`).
2. **Single-frame `HUNTING` capture stall in `ts/simEngine.ts`:** On the exact transition frame where `prey.caught` flips `true` in `updateHunting`, `w.x` was not advanced (`w.x += 75 * dt` only ran on subsequent frames), causing a 1-frame velocity drop to `0` for obligate ram-swimmers (`bluefin_tuna`).
3. **Unchecked species-copy & motion-invariant regressions:** Wrong-species terminology (e.g., marine-mammal breathing/fluking copy in a gill-breathing diver's UI/fact-card/narration text) and obligate-ram swimming invariants (never stationary, never breaching above `0 m`) were only caught visually during `/check-ui` instead of by `tests/simulation.test.ts`.

## 2. Proposed Fix & Files Touched
1. **Extract pure layout helpers in `ts/render/hudLayout.ts`:**
   - `placeSpotlightBadge(input)` — pure, DOM-free quadrant selection, safe-inset clamping (`HUD_FALLBACK_TOP_INSET` / `hudFallbackBottomInset`), and `hud.obstacles` + `exclusions` avoidance (`HUD_PILL_PAD = 8 px`) returning `{ badgeCx, badgeCy, startX, startY, elbowX, elbowY, badgeEdgeX, rect }`.
   - `placePopupCallouts(popups, viewport, opts)` — pure, DOM-free HUD inset clamping (`HUD_FALLBACK_TOP_INSET` / `hudFallbackBottomInset`), `hud.obstacles` + `exclusions` avoidance (`HUD_PILL_PAD = 8 px`, shortest in-band move), and sibling anti-overlap stacking returning placed `HudRect`s + screen coordinates (or `null` if the vertical band collapses).
2. **Wire `ts/renderer.ts` to the pure helpers:**
   - Replace inline geometry in `_drawPhenomenonSpotlight` and `_drawPopups` with calls to `placeSpotlightBadge` and `placePopupCallouts` (passing `hud.obstacles` alongside `exclusions` and `this._lastSpotlightRect` for popups).
3. **Fix single-frame `HUNTING` capture stall in `ts/simEngine.ts`:**
   - Advance `w.x += 75 * dt` and `s.cameraX` on the `!prey.caught` capture-completion transition frame in `updateHunting` so obligate ram-swimmers never drop to zero speed.
4. **Add deterministic unit-test guards in `tests/simulation.test.ts`:**
   - **Layout clearance tests:** Assert `placeSpotlightBadge` and `placePopupCallouts` produce rects inside safe HUD bounds and with zero overlap against `hud.obstacles`, `exclusions` (including `bluefinEngineCardRect`), and sibling popups at `1280×800` and `390×844` (including `hud: null` fallback).
   - **Obligate-ram & subsurface invariants:** Assert `bluefin_tuna` maintains non-zero forward velocity (`horizSpeed > 5` and `swimFreq > 0.5`) across all dive, sleep, and surface phases, and stays subsurface (`depth >= 2 m`).
   - **Species-copy hygiene guard:** Assert gill-breathing `bluefin_tuna` does not contain marine-mammal breath/fluking/blowhole strings in `DIVER_SPECS` (`bioCard`, `story`, `modeLabels`, `descentMilestones`), `WHALE_ADAPTATIONS`, or `NARRATION_CUES` (`launchCue`, `sleepCue`, `returnCue`, `huntCue`, `milestoneCues`).

## 3. Track Checklists
Complete the active track(s) before coding; mark an unused track `N/A — <reason>`.

### Track A — UI, Routing & State Edge Cases
`N/A — Pure canvas layout helper extraction and unit-test guards; no routing, DOM state, or history changes.`

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Applicable `rules/standards/*.md` invariants:** Live-HUD pill/callout clearance via `HudLayout` + `exclusions` verified for spotlights and popups (`canvas-callouts-spec.md` §2); continuous `bluefin_tuna` forward motion & subsurface depth bounds verified (`episode-pacing-and-continuity-spec.md`).
- [x] **Factual claims & telemetry:** No new scientific claims or telemetry numbers added; existing `bluefin_tuna` subsurface/ram-ventilation invariants enforced by tests.

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS (`351/351`) | 2026-12-05 | All 52 suites / 351 tests pass |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | PASS | 2026-12-05 | Verified `bluefin_tuna` deep/typical & Atlas smoke pass; `0` console/network errors |
| Local checkpoint commit (`fix(callout-and-species-guards): implemented`) | PASS | 2026-12-05 | `606197c` (initial), `401b1d0` (review fixes) |
| `/check-code <base-branch> plans/fixes/callout-and-species-guards` | PASS | 2026-12-06 | Reviewed `606197c`, fixes verified at `401b1d0`; deferred: none |
| `/check-ui plans/fixes/callout-and-species-guards <base-branch> <url>` (whenever shipped files changed; else `N/A — nothing shipped changed`) | PASS | 2026-12-06 | Reviewed `606197c`, fixes verified at `401b1d0` (`390×844` Story Dock clearance fixed); deferred: mobile popup vs. X-ray label touch & Archive button vs. Story Dock corner/FAB |
