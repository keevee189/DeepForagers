# Fix Spec: `?test=true&t=` opens paused without organ or spotlight labels (`test-mode-clock-missing-labels`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | 2026-12-29 | Leftover card filed by `/check-daily` fixes check (`d989f134`). Goes in with `test-mode-clock`. |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(test-mode-clock-missing-labels): implemented`): |
| Archived | Pending | | |

- **Track:** `Track A — UI / Routing / State`
- **Source:** `/check-daily` fixes check 2026-12-29 (`plans/code_reviews/20261229_fixes_check/report.md`, `d989f134`)
- **Bug ID:** `G.261229201440`
- **Player impact:** `looks wrong` · `using a feature` · `clears itself` · `some players` *(test-mode clock `?test=true&t=` only)*
- **Size:** `S` · single warm-up / alpha initialization in `seekEpisodeToMoment`
- **Branch:** `daily_feature`

![Paused test-mode-clock missing organ and spotlight labels](../../code_reviews/20261229_fixes_check/test-mode-clock-missing-labels.webp)
*1280×800 · `/?episode=hammerhead_breath_hold&chapter=2&xray=1&test=true&t=7.0` · paused initial frame · `f6203d13` · 2026-12-29*

## 1. Problem & Root Cause

Opening an episode with `?test=true&t=<sec>` opens paused with the splash word rendered (`GILLS SHUT!`), but organ and spotlight labels (`Gills: SEALED`, `Tropical Thermocline • 26 → 5°C`, `Oily Liver (No Lungs)`, `Electro-Pores (<1 m)`) are missing until the user unpauses.

- **Reproduction (as a player/tester):**
  1. Open `/?episode=hammerhead_breath_hold&chapter=2&xray=1&test=true&t=7.0` at `1280×800` (paused) and compare with `/?episode=hammerhead_breath_hold&chapter=2&xray=1&test=true` played live to `7.0 s`.
  2. All 4 organ/spotlight labels are missing while paused and appear once unpaused.
  3. Same on `/?episode=swordfish_bullet_time&chapter=2&xray=0&test=true&t=4.0` (spotlight badge missing while paused).
- **Caused by:** `test-mode-clock` (`371ce8a6`, `bcdad70c`).
- **Likely cause:** `seekEpisodeToMoment()` (`ts/app/routing.ts:570-578`) pre-plays the last 5 s via `stepSimulation()` + `stepSpotlight()` without warming up `OceanRenderer` / `SceneLabelManager` fade-in, then `applyEpisodeMomentSeek()` immediately pauses (`host.setPaused(true)`). On the single paused render frame (`dt = 0`), newly enqueued scene labels stay at initial fade-in `alpha ≈ 0`.
- **What worked before:** Live playback advances `dt > 0` frames so `SceneLabelManager` fades labels in to full opacity.

## 2. Proposed Fix & Files Touched
To be confirmed in `--prepare` / ideation: warm up or settle `SceneLabelManager` / renderer label alpha during `seekEpisodeToMoment()` (or force `alpha = 1` for active labels on the seeked paused frame) so paused `?test=true&t=` frames match live playback at the same timestamp.

## What this change can break
- **Stories:** all episodes opened with `?test=true&t=`
- **Elsewhere:** no (gated behind `test=true&t=`)
- **Sound and smoothness:** no (seek path only, runs once on load)

## Must-run tests
- Unit/browser check: `/?episode=hammerhead_breath_hold&chapter=2&xray=1&test=true&t=7.0` renders all active organ and spotlight labels on the initial paused frame.
- Browser check: `/?episode=swordfish_bullet_time&chapter=2&xray=0&test=true&t=4.0` renders its spotlight badge on the initial paused frame.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
- [ ] **Omitted vs. Explicit Inputs (Tri-State):** N/A — only affects `?test=true&t=` seek.
- [ ] **Idempotency & Re-Entry:** Repeated seeks produce the same settled labels.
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
| `npm run typecheck && npm run build && npm test` | | | |
| Live browser check (`1280×800` & `390×844`) | | | |
| Local checkpoint commit | | | |
| `/check-code` | | | |
| `/check-ui` | | | |
