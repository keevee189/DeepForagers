# Weekly Whole-App Check Report — 2026-12-07 (Baseline Run #1)

- **Date:** `2026-12-07`
- **Commit:** `0625fd3-dirty` *(pre-commit Stage B dry run on `20261207-global-ui-audit-and-guards-imple`, explicit override noted)*
- **Live URL:** `http://127.0.0.1:8123`
- **Diff Anchor:** `Baseline run` (first row in `plans/weekly_checks/LEDGER.md`; `T = 0` for all experiences)
- **Active Time:** `9 min` total (`39.7 s` Phase 0 `test:ui` + `263.7 s` Phase 1 walk across 5 picks + comparison + shared hubs + ~4 min Phase 2/3 trace & recording; per-pick budget `6 min` target / `7 min` hard stop; max single pick `60.4 s`)

---

## Phase 0 — Local Mechanical Smoke & Circuit Breaker

```text
UI_SMOKE_SUMMARY={"passed":41,"failed":0,"counts":{"systemic":0,"crash":0,"interaction":0,"layout":0},"score":0,"threshold":5,"tripped":false}
```

| Category | Failing Check | Symptom | Weight | Subtotal |
| :--- | :--- | :--- | :---: | :---: |
| `[systemic]` | none | — | 5 | 0 |
| `[crash]` | none | — | 2 | 0 |
| `[interaction]` | none | — | 2 | 0 |
| `[layout]` | none | — | 1 | 0 |
| **Total Score** | | **`CIRCUIT_BREAKER: OPEN`** (`0 < 5`) | | **0 / 5** |

- **Global Churn Banner:** `none (Baseline run)`

---

## Phase 0 — Selected Picks (`min 1/group + 2 pooled + 1 rotating`)

| # | ID | Group | Slot | S | T | C | Score | Busiest Ch | Walk Time |
| :-: | :--- | :--- | :--- | :-: | :-: | :-: | :-: | :-: | :-: |
| 1 | `beaked_whale` | Heroes | Floor (`Heroes`) | 12 | 0 | 1 | **13** | 3 | `36.8 s` |
| 2 | `cuttlefish_hypnosis` | Deep Stories | Floor (`Deep Stories`) | 12 | 0 | 2 | **14** | 3 | `60.4 s` |
| 3 | `dolphin_mud_ring` | Deep Stories | Pooled (`score`) | 12 | 0 | 2 | **14** | 3 | `58.3 s` |
| 4 | `electric_ray_battery` | Deep Stories | Pooled (`score`) | 12 | 0 | 2 | **14** | 3 | `46.5 s` |
| 5 | `barreleye_thief` | Deep Stories | Rotating (`staleness`) | 12 | 0 | 0 | **12** | 3 | `35.0 s` |

---

## Phase 1 & Phase 2 — Findings

*(Findings recorded strictly for follow-up under `plans/fixes/`; no shipped files were modified during this weekly walk.)*

### Must-Fix
1. **`cuttlefish_hypnosis` — Mobile `390×844` Ch 3 replay pill clipped by `#mobile-telemetry-bar` & Ch 3 spotlight/pill overlap** *(New)*
   - **Repro:** Open `http://127.0.0.1:8123/?episode=cuttlefish_hypnosis&chapter=3&xray=1` at `390×844` (`~12 s` into Ch 3 Slow-Mo Replay).
   - **Expected:** `↺ SLOW-MO REPLAY • 50× SLOWER` pill sits inside `[topInset + 8, H - bottomInset - 8]` clear of `#mobile-telemetry-bar` (`y = 104`), and Tier 1/3 pills never collide (`canvas-callouts-spec.md §2`).
   - **Actual:** Top `~10 px` of `↺ SLOW-MO REPLAY • 50× SLOWER (27.0 ms)` is clipped beneath `#mobile-telemetry-bar`, `Replay: 25 ms Ballistic Tentacles!` spotlight badge sits over `Ballistic Tentacles • 25 ms`, and `Cuttlebone • 78% Gas` slightly overlaps neighboring pills. Additionally, Ch 2–4 top-center zone pill displays `Sunlit Surface • 0 m` when the reef is `5 m`.
   - **Root cause (`file:line`):** `ts/render/episodes/sensoryReef.ts:2898` hardcodes `const pillY = 94;` instead of clamping against `rctx.hudLayout?.topInset`; `ts/ui/hudText.ts:65-75` maps `getZoneForDepth(depthM)` `'surface'` zone to hardcoded `'0 m'`; `ts/renderer.ts:3486-3501` lacks live Tier 1/3 collision separation on narrow `390 px` width.
   - **Escaped:** `test:ui`, `/check-ui`.
2. **`electric_ray_battery` — Mobile `390×844` Ch 3 replay pill clipped & spotlight overlaps Tier 4 `BIOELECTRIC SCOPE` card** *(New)*
   - **Repro:** Open `http://127.0.0.1:8123/?episode=electric_ray_battery&chapter=3&xray=1` at `390×844` (`~12 s` into Ch 3 `↺ 25× SLOWER` replay).
   - **Expected:** Top-center replay pill sits below `#mobile-telemetry-bar` (`y ≥ 112`), and spotlight badge clears `BIOELECTRIC SCOPE` card (`canvas-callouts-spec.md §2`).
   - **Actual:** `↺ SLOW-MO REPLAY • 25× SLOWER (78 ms)` is clipped under `#mobile-telemetry-bar`, and `Replay: Synchronous Nerve Firing` spotlight badge sits directly over `DISCHARGE VOLTAGE` on the `BIOELECTRIC SCOPE` card.
   - **Root cause (`file:line`):** `ts/render/episodes/sensoryReef.ts:6038` hardcodes `const pillY = 94;`; `ts/renderer.ts:3486-3501` (`placeSpotlightBadge`) cannot fit wide Ch 3 spotlight text beside the right-edge Tier 4 card at `390 px` width without wrapping or shifting left/below.
   - **Escaped:** `test:ui`, `/check-ui`.
3. **`barreleye_thief` — Desktop `1280×800` & Mobile `390×844` Ch 3 spotlight collides with `'FLUID SHIELD DOME'` & mobile Emerald Lens PiP** *(Pre-existing / legacy)*
   - **Repro:** Open `http://127.0.0.1:8123/?episode=barreleye_thief&chapter=3&xray=1` at `1280×800` and `390×844`.
   - **Expected:** `FLUID SHIELD DOME` label, `GIMBAL LOCK 90° → 0°!` spotlight badge, and `"THROUGH THE EMERALD LENS"` PiP inset never overlap.
   - **Actual:** On desktop and mobile, `GIMBAL LOCK 90° → 0°!` covers `FLUID SHIELD DOME`; on `390×844` mobile, the `r = 74` Emerald Lens PiP inset overlaps both `FLUID SHIELD DOME` and `GIMBAL LOCK 90° → 0°!`.
   - **Root cause (`file:line`):** `ts/render/episodes/sensoryReef.ts:429-439` draws `'FLUID SHIELD DOME'` without adding its bounding rect to `getEpisodeCanvasExclusions()`, and `ts/render/episodes/sensoryReef.ts:452-456` uses desktop PiP radius `r = 74` unconditionally on `390 px` mobile.
   - **Escaped:** `/check-ui` (legacy pre-mobile-exclusion episode).
4. **Shared Atlas (`/` at `1280×800`) — Stale legend counts `(5)` / `(12)` & `Gulf & Florida` / `Leatherback` label overlap** *(New)*
   - **Repro:** Open `http://127.0.0.1:8123/` at `1280×800`.
   - **Expected:** Header color key matches the actual inventory (`8` Heroes, `24` Deep Stories, `32` total), and world-map cluster/pin labels stay legible without colliding.
   - **Actual:** Top-right legend reads `Foraging Heroes (5)` and `Deep-Sea Stories (12)` while the bullets/button below say `32 interactive expeditions` / `All 32`; on the map, `Gulf & Florida` cluster orb overlaps the left letters of `Leatherback`.
   - **Root cause (`file:line`):** `index.html:484-485` hardcodes `(5)` and `(12)` (missed when `ts/ui/controllers.ts:2115-2122` added `_syncTotalCountLabels()` only for `#atlas-total-count` and `#atlas-list-count`); `ts/atlasMap.ts:279-354` places `gulf_florida` cluster adjacent to standalone `leatherback` at `43.5°N, 64.5°W`.
   - **Escaped:** `/check-code`, `/check-ui`, `test:ui`.

### Should-Fix
1. **`dolphin_mud_ring` (`390×844` mobile Ch 3):** `#mob-depth` reads `0.5` without unit `m` (`ts/episodes.ts:12142` sets `depthText: '0.5'` and `ts/ui/controllers.ts:783` renders `depthText` verbatim without appending `' m'` unlike `ts/ui/hudText.ts:74`), and `Blowhole Nasal Plug` slightly grazes the spotlight ring.
2. **All 5 picks (`identity check`):** Passed cleanly — brand subtitles, HUD zone pills, Gemini headers/starter chips, and Fact Cards all match their species and habitats with zero cross-species leaks (`beaked_whale`, `cuttlefish_hypnosis`, `dolphin_mud_ring`, `electric_ray_battery`, `barreleye_thief`).

### Nice-to-have
- `beaked_whale`: Smooth, crisp X-Ray layout on both desktop and mobile Ch 3 with generous margin separation (`Collapsing Lungs`, `Heart (bradycardia)`, `Piston Tongue`, `Flipper Pocket`, `V-Throat Grooves`).
- **`SHELL_CACHE`:** Verified `deepforagers-shell-v102` active on `/` with 4 Atlas clusters.

---

## Smoothness (`10 s` solo rAF on `busiest_ch`) & Metered Audio (`~15 s` on `busiest_ch`)

| ID | Ch | Smooth Share | Longest Frame | Desktop Grade | Audio Peak | Clipping | Audio Notes |
| :--- | :-: | :-: | :-: | :--- | :-: | :---: | :--- |
| `beaked_whale` | 3 | `2.0 %` | `83.4 ms` | Not measurable here* | `0.0341` | No | Bed + cue active; pause check OK (`0` console errors) |
| `cuttlefish_hypnosis` | 3 | `0.0 %` | `83.4 ms` | Not measurable here* | `0.0017` | No | Soft bed/cues (`50× Slow-Mo` beat), no clipping |
| `dolphin_mud_ring` | 3 | `13.8 %` | `83.4 ms` | Not measurable here* | `0.0337` | No | Bed + cues active, no clipping |
| `electric_ray_battery` | 3 | `7.6 %` | `99.9 ms` | Not measurable here* | `0.0824` | No | Discharge + bed active, no clipping |
| `barreleye_thief` | 3 | `22.8 %` | `50.1 ms` | Not measurable here* | `0.0070` | No | Ethereal twilight bed + cues, no clipping |
| `whale` *(comparison)* | 1 | `4.0 %` | `83.3 ms` | Comparison baseline* | — | — | Confirms container SwiftShader CPU ~30 fps cap |

*\*Note per `check-ui` Rule 3 ("Rule out the test rig"): the unrelated comparison sample (`whale` Ch 1) also scored `4.0 %` / `83.3 ms` (~28.8 fps), confirming headless software SwiftShader throttling in this Linux container rather than a regression; zero stalls `> 100 ms` occurred across all 6 samples.*

---

## Recommended `tests/ui/smoke.ui.ts` Guard Candidates (Feed-Back)
1. Assert `.atlas-legend` counts match `Object.keys(DIVER_SPECS).length` and `Object.keys(EPISODE_CATALOG).length` so header counts never drift from the live registry.
2. Assert `#mob-depth` text ends with ` m` (or `%`/`/`) when rendered as a depth number in mobile episode mode.
3. On `cuttlefish_hypnosis` / `electric_ray_battery` Ch 3 at `390×844`, verify canvas Tier 3/4 safe clearance stays below `#mobile-telemetry-bar` (`y >= topInset + 8`).

## Listen Checks for You
- **`electric_ray_battery` Ch 3 (`~70–85 s`):** Confirm the `200 V` `25× Slow-Mo` sub-bass pulse train sounds crisp and well below clipping (`0.0824` peak metered).
- **`cuttlefish_hypnosis` Ch 3 (`~54–66 s`):** Confirm soft slow-mo bed + hydrodynamic snap transition stays natural with headphone volume.
- **`barreleye_thief` Ch 3 (`~56–66 s`):** Confirm dome-deflection spark crackle stands out clearly over the twilight bed.
