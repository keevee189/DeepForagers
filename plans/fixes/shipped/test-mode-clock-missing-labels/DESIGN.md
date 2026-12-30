# Fix Spec: `?test=true&t=` opens paused without organ or spotlight labels (`test-mode-clock-missing-labels`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-30 | `"(Recommended) Approve 1440"` via `/bug-run --prepare 1440` (originally filed by `/check-daily` fixes check `d989f134`; goes in with `test-mode-clock`). |
| 2a — Build & Polish | Implemented | 2026-12-30 | Fixed by `bug-run --fix 1440` on `20261230-bugs-2-test-mode-clock-missing-labels`. |
| 2b — Checkpoint & Review | PASS (2026-12-30, plans/code_reviews/20261230_fixes_check/report.md) | 2026-12-30 | Commit (`fix(test-mode-clock-missing-labels): implemented`): `e60b4c10`. |
| Archived | Implemented | 2026-12-30 | Moved to `plans/fixes/shipped/test-mode-clock-missing-labels/`; merges into `20261230-feature`. |

- **Track:** `Track A — UI / Routing / State`
- **Source:** `/check-daily` fixes check 2026-12-29 (`plans/code_reviews/20261229_fixes_check/report.md`, `d989f134`)
- **Bug ID:** `G.261229201440`
- **Player impact:** `looks wrong` · `using a feature` · `clears itself` · `some players`
- **Size:** `M` · 3 files, label fade & xray snap on seek
- **Prepared:** 2026-12-30, antigravity, at `caa08d9f`
- **Suggestion:** approve, clear root cause and 3-file fix with fast unit proof covering both `xray=1` and `xray=0`
- **Proof:** unit test (`tests/exhaustive/test-mode-clock-missing-labels.test.ts`), fails at `caa08d9f`: `expected "Tropical Thermocline • 26 → 5°C" on paused frame` (hammerhead `xray=1`, all 4 labels missing) and `expected Eye Heater spotlight badge on paused frame` (swordfish `xray=0`, spotlight missing and 3 ghost X-Ray labels drawn)
- **Branch:** `daily_feature`

![Paused test-mode-clock missing organ and spotlight labels](../../../code_reviews/20261229_fixes_check/test-mode-clock-missing-labels.webp)
*1280×800 · `/?episode=hammerhead_breath_hold&chapter=2&xray=1&test=true&t=7.0` · paused initial frame · `f6203d13` · 2026-12-29*

## 1. Problem & Root Cause

Opening an episode with `?test=true&t=<sec>` opens paused with the splash word rendered (`GILLS SHUT!`), but all `SceneLabelManager`-managed organ and spotlight labels are missing while paused (`alpha = 0`), and on `xray=0` seeks ghost X-Ray organ labels can leak onto the paused frame at full opacity until unpaused.

- **Confirmed still happens at `caa08d9f` (2026-12-30):**
  1. `/?episode=hammerhead_breath_hold&chapter=2&xray=1&test=true&t=7.0` at `1280×800`: paused initial frame (`1 s`) shows `GILLS SHUT!` and the spotlight ring, but none of the 4 organ/spotlight labels (`Tropical Thermocline • 26 → 5°C`, `Gills: SEALED`, `Oily Liver (No Lungs)`, `Electro-Pores (<1 m)`). Pressing `Space` to unpause reveals all 4 labels by `3 s`.
  2. `/?episode=swordfish_bullet_time&chapter=2&xray=0&test=true&t=4.0` at `1280×800`: paused initial frame (`1 s`) omits the `Eye Heater • Press X` spotlight badge and displays 3 ghost X-Ray organ labels (`Warm Eye & Brain`, `Rete Mirabile • Traps Heat`, `Premaxilla Sword Bone`) that disappear once unpaused while `Eye Heater • Press X` fades in.
- **Caused by:** `test-mode-clock` (`371ce8a6`, `bcdad70c`).
- **Root cause (two linked effects on a frozen `state.time`):**
  1. `applyEpisodeMomentSeek()` (`ts/app/routing.ts:586-668`) advances simulation state via `seekEpisodeToMoment()` (`ts/app/routing.ts:513-584`) and immediately pauses (`host.setPaused(true)`). When `OceanRenderer.render()` draws the paused frame — including after the async `ensureEpisodeChunk()` load (`ts/renderer.ts:685`) resolves — `SceneLabelManager.update()` (`ts/render/sceneLabels.ts:380-787`) admits every active organ, scene, and spotlight label with `enterStartSec = nowSec` (`ts/render/sceneLabels.ts:597, 647`). Because `state.time` (`nowSec`) is frozen, `fadeIn = (nowSec - occ.enterStartSec) / LABEL_SWAP_FADE_SEC` (`ts/render/sceneLabels.ts:754`) stays `0`, so `drawPlacedSceneLabel()` (`ts/render/episodesShared.ts:807`) skips drawing every active label (`drawAlpha <= 0.01`).
  2. `OceanRenderer` initializes `private xrayAlpha = 1` (`ts/renderer.ts:172`) and eases it toward `state.xrayMode ? 1 : 0` across wall-clock `renderDt` frames (`ts/renderer.ts:678-681`). On an `xray=0` paused seek, those transitional frames run with `xrayAlpha > 0.05` while `state.time` is frozen, admitting X-Ray organ labels into `SceneLabelManager._active` and then withdrawing them into `_exiting` once `xrayAlpha <= 0.05` with `exitStartSec = nowSec`. Because `nowSec - exitStartSec === 0`, `_exiting` draws them at `alpha = 1 - 0 = 1` for as long as the page remains paused.
- **What worked before:** Live playback advances `state.time` on every frame so `SceneLabelManager` fades entering labels up to `1` and exiting labels down to `0` over `0.5 s`.

## 2. Proposed Fix & Files Touched

1. **`ts/render/sceneLabels.ts` (`SceneLabelManager`):**
   - Add `private _settleTimeSec: number | null = null;` and `settleAtTime(targetSec: number | null): void` to `SceneLabelManager`.
   - In `SceneLabelManager.update(nowSec, ...)`, clear `this._settleTimeSec = null` as soon as `Math.abs(nowSec - this._settleTimeSec) > 1e-4` (i.e. once simulation time advances on unpause).
   - While `this._settleTimeSec !== null`, set `enterStartSec: nowSec - LABEL_SWAP_FADE_SEC` when admitting new active occupants (both the free-slot branch around line 597 and the eviction branch around line 647), so newly admitted labels render immediately with `fadeIn = 1` (`alpha = 1`).
   - Do **not** clear `_settleTimeSec` inside `reset(ctxKey)`, so the initial `'' → ctxKey` transition, the async `ensureEpisodeChunk()` re-render, and any paused resize at the same frozen `state.time` all admit labels at full opacity.
2. **`ts/renderer.ts` (`OceanRenderer`):**
   - Add `public settleMomentSeek(state: SimulationState): void` that snaps `this.xrayAlpha = state.xrayMode ? 1 : 0`, calls `this._sceneLabels.reset()`, and calls `this._sceneLabels.settleAtTime(state.time)`.
3. **`ts/app/routing.ts` (`applyEpisodeMomentSeek`):**
   - Call `host.renderer.settleMomentSeek?.(host.state)` right before `host.setPaused(true)` (optional chaining preserves compatibility with minimal `RoutingHost` stubs in unit tests).

- **Out of scope:** Changing `LABEL_SWAP_FADE_SEC` (`0.5 s`) during live playback, or changing how manual `X` key toggles behave while paused outside `?test=true&t=`.

## What this change can break
- **Stories:** All episodes opened with `?test=true&t=`. If `_settleTimeSec` were not cleared once `state.time` advances, labels entering during normal live playback after unpausing would pop in without their `0.5 s` fade-in. If `reset(ctxKey)` cleared `_settleTimeSec`, lazy-loaded episode chunks would still open without labels.
- **Elsewhere:** None — `settleMomentSeek()` is called only from `applyEpisodeMomentSeek()` (gated behind `test=true&t=`).
- **Sound and smoothness:** None (runs once on seek load; no extra per-frame work).

## Must-run tests
- Unit proof (`tests/exhaustive/test-mode-clock-missing-labels.test.ts`):
  - `/?episode=hammerhead_breath_hold&chapter=2&xray=1&test=true&t=7.0` renders `GILLS SHUT!` and all 4 organ/spotlight labels (`Tropical Thermocline • 26 → 5°C`, `Gills: SEALED`, `Oily Liver (No Lungs)`, `Electro-Pores (<1 m)`) on the initial paused frame.
  - `/?episode=swordfish_bullet_time&chapter=2&xray=0&test=true&t=4.0` renders the `Eye Heater • Press X` spotlight badge and zero X-Ray organ labels on the initial paused frame.
- Essential suite (`npm test`), specifically `tests/scene-labels.test.ts` and `tests/test-mode-clock.test.ts`, to confirm normal live fade-in and existing moment-seek invariants stay green.
- Live browser check (`1280×800`, `390×844`, `844×390`): both URLs above open paused with the expected labels visible and continue cleanly on unpause (`Space`).

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
- [ ] **Omitted vs. Explicit Inputs (Tri-State):** N/A — only affects `?test=true&t=` seek.
- [ ] **Idempotency & Re-Entry:** Repeated seeks call `settleMomentSeek(state)`, resetting `_sceneLabels`, snapping `xrayAlpha`, and arming `_settleTimeSec` for the new timestamp.
- [ ] **History & Focus Hygiene:** N/A — no overlay/history change.
- [ ] **Panel-Swap Consistency:** N/A — no panel swap.

### Track B — Visual, Simulation & Standards Retrofit
N/A — no visual/anatomical standard change.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-30 | Verified in `20261230-bugs-2` after archival (`bug-run --fix 1440`). |
| Live browser check (`1280×800` & `390×844`) | PASS | 2026-12-30 | Captured 6 post-fix shots (hammerhead `xray=1`, swordfish `xray=0`, desktop/phone/landscape). |
| Local checkpoint commit | `e60b4c10` | 2026-12-30 | `fix(test-mode-clock-missing-labels): implemented` |
| `/check-code` | PASS (2026-12-30, plans/code_reviews/20261230_fixes_check/report.md) | 2026-12-30 | Direct merge to `20261230-feature` via `bug-run --fix 1440`. |
| `/check-ui` | PASS (2026-12-30, plans/code_reviews/20261230_fixes_check/report.md) | 2026-12-30 | Direct merge to `20261230-feature` via `bug-run --fix 1440`. |
