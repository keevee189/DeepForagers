# Fix Spec: Deep-Sea Stories in 2.5D — Remaining 23 Episodes Rollout (`deep-sea-stories-2.5d-rollout`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/fixes/<id>/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/`).

**Status: Implemented** — archived 2026-12-10.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-10 | *"fix spec approved."* Drafted at Learn gate; incorporates Q4, Q5, Q9, and the Humboldt pilot's cameo-anatomy guardrail. |
| Wave 1 (`B1+B2`) | **Done** | 2026-12-10 | `a57f4b0` (`brinicle`, `whalefall`, `dvm`, `bubble_net`, `hydrothermal`) + `/check-code` & `/check-ui` `PASS`. |
| Wave 2 (`B3+B4`) | **Done** | 2026-12-10 | `c67c503` (7 episodes) + `/check-code` & `/check-ui` `PASS`. |
| Wave 3 (`B5+B6+B7`) | **Done** | 2026-12-10 | `6dc0ad4` (11 episodes + retired `EPISODE_25D_ENABLED`) + `/check-code` & `/check-ui` `PASS`. |
| Archived | **Done** | 2026-12-10 | *"archive the fix please."* (Vijay, 2026-12-10). Moved to `plans/fixes/shipped/deep-sea-stories-2.5d-rollout/`. |

- **Track:** `Track B — Visual / Simulation / Retrofit` (`Track A` is `N/A — no routes, URL parameters, localStorage keys, overlays, or history change`).
- **Governing standards:** [`dimensional-rendering-spec.md`](../../../../rules/standards/dimensional-rendering-spec.md) (§3.5 mandatory 2.5D & no placeholder cameo silhouettes), [`x-ray-spec.md`](../../../../rules/standards/x-ray-spec.md), [`canvas-callouts-spec.md`](../../../../rules/standards/canvas-callouts-spec.md), [`episode-pacing-and-continuity-spec.md`](../../../../rules/standards/episode-pacing-and-continuity-spec.md), [`high-speed-replay-spec.md`](../../../../rules/standards/high-speed-replay-spec.md), [`episode-platform-and-ux-spec.md`](../../../../rules/standards/episode-platform-and-ux-spec.md). [`episode-soundscape-spec.md`](../../../../rules/standards/episode-soundscape-spec.md) is N/A (no sound changes).
- **Part 1 (Foundation, Inventory & Pilot):** [`plans/fixes/deep-sea-stories-2.5d-pilot/DESIGN.md`](../../../fixes/deep-sea-stories-2.5d-pilot/DESIGN.md) (§2.3 holds the 24-episode inventory; §2.4 F0 helpers are already shipped).

---

## 1. Problem & Scope
The shared 2.5D episode foundation (`F0`) and `humboldt_squid_double_life` pilot are shipped and verified. The remaining **23 Deep-Sea Stories** are still outside `EPISODE_25D_ENABLED` and render in 2D. This spec migrates all 23 episodes in **3 review waves (decided Q5)** and retires `EPISODE_25D_ENABLED` once Wave 3 ships.

---

## 2. Rollout Plan (3 Review Waves) & Files Touched

### Learn-Gate Guardrails Applied to Every Wave
1. **No placeholder geometric silhouettes:** Audit every cameo/supporting actor in each drawer (whales, tuna, sharks, prey, companions) and upgrade any plain ovals, chopped rectangles, or flat pixel squares to real 2.5D biological anatomy with cached gradients (matching the Humboldt Ch 4 Sperm Whale & Tuna lesson).
2. **Hero & clickable targets on `z = 0` (Q2):** Only non-clickable supporting/background actors and particles take depth planes via `computeEpisodeActorDepth`.
3. **Depth-gated repulsion & deterministic replay:** Pass `z` to `computeBodyRepulsionOffset` wherever actors sit on depth planes; Beat A and Beat C share deterministic `z`.
4. **Optically truthful lighting & cameras:** Caustics (`drawDorsalCaustics`) only in shallow daylit water (`< 65 m`), `drawIceCeilingCaustics` only under ice, `drawBioBloomLayer` only on real light-makers, and zero fake sun in night/midnight scenes.

### Wave 1 — World-Pass + Shared/Flagship (`B1 + B2`, 5 episodes)
- **Episodes:** `brinicle`, `whalefall`, `dvm`, `bubble_net`, `hydrothermal`.
- **Work:**
  - `brinicle` (`underIce`): wire `drawIceCeilingCaustics` + brine-filament layering + sea star/urchin Tier B parity.
  - `whalefall` (`pelagicSunlit` → `midnight`): Ch 1 surface pod caustics + 5 scavenger kinds Tier B + carcass hero plane.
  - `dvm` (`twilight` ↔ `midnight`): isolume shoal layering + `drawBioBloomLayer` on real light-makers (lanternfish, krill).
  - `bubble_net` (`pelagicSunlit`): **decided Q4** — keep its bespoke depth-sorted bubble curtain; add 2.5D water column + 3-whale pod depth planes + dorsal caustics.
  - `hydrothermal` (`midnight`): add `drawThermalPlume3D` in `ts/render/depth25d.ts` built on `computeTurbulentPlumePuffs` (thermal vent glow, **not** bio bloom), validated with an A/B `preview.html` lab.
- **Files:** `ts/renderer.ts` (`EPISODE_25D_ENABLED`), `ts/render/depth25d.ts` (`drawThermalPlume3D`), `ts/render/episodes/polarAbyssal.ts`, `ts/render/episodes/cetaceanPack.ts`, `ts/pwa.ts` (`SHELL_CACHE`).
- **Gate:** `typecheck && build && test` + `update:text-catalog` (0 diff) + perf check + live walk → checkpoint commit → `/check-code` + `/check-ui` to `PASS`.

### Wave 2 — World-Pass Local Cast + Vertical Takeovers (`B3 + B4`, 7 episodes)
- **Episodes:** `brine_pool`, `barreleye_thief`, `thresher_whip`, `blue_whale_gulp`, `swordfish_bullet_time`, `hammerhead_breath_hold`, `larvacean_mucus_palace`.
- **Work:**
  - `brine_pool` (`midnight`), `barreleye_thief` (`twilight`/`midnight`), `thresher_whip` (`pelagicSunlit`, replay), `blue_whale_gulp` (`pelagicSunlit`, cached krill sprites): `computeEpisodeActorDepth` for local casts + depth-gated repulsion + cameo anatomy audit.
  - `swordfish_bullet_time` (`pelagicSunlit` ↔ `midnight`, `drawBioBloomLayer` on firefly squid, time-warp determinism), `hammerhead_breath_hold` (`pelagicSunlit` ↔ `twilight`, school layering, inset clear of fg bokeh), `larvacean_mucus_palace` (`twilight` ↔ `midnight`, house membrane vs. bokeh): `drawEpisodeWaterColumn25d` + cameo anatomy audit.
- **Files:** `ts/renderer.ts`, `ts/render/episodes/polarAbyssal.ts`, `ts/render/episodes/sensoryReef.ts`, `ts/render/episodes/pelagicHunters.ts`, `ts/render/episodes/cetaceanPack.ts`, `ts/render/episodes/deepTinyLife.ts`, `ts/pwa.ts`.
- **Gate:** `typecheck && build && test` + `update:text-catalog` (0 diff) + perf check + live walk → checkpoint commit → `/check-code` + `/check-ui` to `PASS`.

### Wave 3 — Macro Reef + Night/Turbid + Special Cameras (`B5 + B6 + B7`, 11 episodes)
- **Episodes:** `cuttlefish_hypnosis`, `mantis_shrimp_strike`, `electric_ray_battery`, `manta_ricochet`, `octopus_long_watch`, `coral_spawning`, `dolphin_mud_ring`, `orca_wave_wash`, `gannet_plunge_dive`, `iguana_cold_dive`, `sailfish_invisible_sword`.
- **Work:**
  - `B5` (`reefMacro`, caustics, kelp/seagrass back/front, replay shards/debris keep depth): `cuttlefish_hypnosis`, `mantis_shrimp_strike`, `electric_ray_battery`.
  - `B6` (night without caustics, `turbidShallow`, Micro Lens exclusion, no bio bloom on coral spawning): `manta_ricochet`, `octopus_long_watch`, `coral_spawning`, `dolphin_mud_ring`.
  - `B7` (**decided Q9 — optically truthful 2.5D**):
    - `orca_wave_wash`: aerial ~75° camera uses depth attenuation/haze below the surface, not hero-style horizontal parallax.
    - `gannet_plunge_dive` & `iguana_cold_dive`: split-frame clipping so underwater bokeh/planes stay strictly below the waterline.
    - `sailfish_invisible_sword`: surface baitball cached sprites, pack Z-order, replay parity, Top-View PiP excluded from fg bokeh.
  - **Cleanup:** Remove `EPISODE_25D_ENABLED` allow-list in `ts/renderer.ts` so `is25dScene` is unconditionally `true`, update `REQUIREMENTS.md` and `plans/2.5d-migration-blueprint.md` §5, and keep `tests/standards-sync.test.ts` green.
- **Files:** `ts/renderer.ts`, `ts/render/episodes/{sensoryReef,deepTinyLife,cetaceanPack,pelagicHunters}.ts`, `ts/pwa.ts`, `REQUIREMENTS.md`, `plans/2.5d-migration-blueprint.md`.
- **Gate:** `typecheck && build && test` + `update:text-catalog` (0 diff) + `test:ui` + perf check + live walk → checkpoint commit → `/check-code` + `/check-ui` to `PASS`.

---

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
`N/A — no routes, URL parameters, localStorage keys, overlays, or history change.`

### Track B — Visual, Simulation & Standards Retrofit
- [x] **`dimensional-rendering-spec.md`:** Tier A/B/C audit + real 2.5D cameo anatomy (zero placeholder geometric silhouettes), zero `ctx.filter`, cached sprites for crowds (`> ~20`), mobile throttle, one light source, ecosystem parity, synced hit-testing.
- [x] **`x-ray-spec.md`:** `1 − 0.74·xa` shading fade, `1 − 0.85·xa` bokeh fade, `1 − 0.45·xa` fg critter fade.
- [x] **`canvas-callouts-spec.md`:** fg bokeh/critters never cover pills, Tier 4 cards, insets, or PiPs.
- [x] **`episode-pacing-and-continuity-spec.md`:** `state.time`-driven motion, $C^0$ seam continuity, narration timing untouched.
- [x] **`high-speed-replay-spec.md`:** Beat A and Beat C show identical deterministic depth layouts.
- [x] **`episode-platform-and-ux-spec.md`:** all 12 spotlights and 3–4 targets per episode remain reachable and aligned.
- [x] **Factual claims & telemetry:** zero new copy or numbers (`npm run update:text-catalog` produces 0 diff).

---

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| Wave 1 (`B1+B2`) `typecheck && build && test` + perf + live walk | **PASS** | 2026-12-10 | 414/414 unit tests + 8/8 text-catalog (0 diff); walked `brinicle`, `whalefall`, `dvm`, `bubble_net`, `hydrothermal` Ch 1–4 Nat+XRay `1280×800` & Ch 2 `390×844` (0 errors, 97.3–100% smooth, max 33.4ms). |
| Wave 1 `/check-code` | **PASS** | 2026-12-10 | Reviewed `a57f4b0` (`e81518a..a57f4b0`) against `20261209`; Must-Fix: 0; deferred: none |
| Wave 1 `/check-ui` | **PASS** | 2026-12-10 | Reviewed `a57f4b0` on `http://127.0.0.1:8124` across all 5 episodes Ch 1–4 Nat+XRay `1280×800` & Ch 2 `390×844`; 97.3–100% smooth, 0 errors; Must-Fix: 0; deferred: none |
| Wave 2 (`B3+B4`) `typecheck && build && test` + perf + live walk | **PASS** | 2026-12-10 | 414/414 unit tests + 8/8 text-catalog (0 diff); walked all 7 episodes (`brine_pool`, `barreleye_thief`, `thresher_whip`, `blue_whale_gulp`, `swordfish_bullet_time`, `hammerhead_breath_hold`, `larvacean_mucus_palace`) Ch 1–4 Nat+XRay `1280×800` & Ch 3 `390×844` (0 errors, 98.3–100% smooth, max 33.4ms). |
| Wave 2 `/check-code` | **PASS** | 2026-12-10 | Reviewed `c67c503` (`7e0add3..c67c503`) against `20261209`; Must-Fix: 0; deferred: none |
| Wave 2 `/check-ui` | **PASS** | 2026-12-10 | Reviewed `c67c503` on `http://127.0.0.1:8124` across all 7 episodes Ch 1–4 Nat+XRay `1280×800` & Ch 3 `390×844`; 98.3–100% smooth, 0 errors; Must-Fix: 0; deferred: none |
| Wave 3 (`B5+B6+B7`) `typecheck && build && test` + `test:ui` + perf + live walk | **PASS** | 2026-12-10 | 414/414 unit tests + 8/8 text-catalog (0 diff) + 43/43 `test:ui` (`score: 0`); walked all 11 episodes (`iguana_cold_dive`, `cuttlefish_hypnosis`, `mantis_shrimp_strike`, `manta_ricochet`, `electric_ray_battery`, `octopus_long_watch`, `coral_spawning`, `orca_wave_wash`, `gannet_plunge_dive`, `dolphin_mud_ring`, `sailfish_invisible_sword`) Ch 1–4 Nat+XRay `1280×800` & Ch 3 `390×844` (0 errors, 96.3–100% smooth, `mobOverflow: false`). |
| Wave 3 `/check-code` | **PASS** | 2026-12-10 | Reviewed `6dc0ad4` (`610d1e0..6dc0ad4`) against `20261209`; Must-Fix: 0; deferred: none |
| Wave 3 `/check-ui` | **PASS** | 2026-12-10 | Reviewed `6dc0ad4` on `http://127.0.0.1:8124` across all 11 Wave 3 episodes + `brinicle` comparison; 0 errors, 0 failed requests, 0 mobile overflow, 93.9–100% smooth (max 33.4 ms); Must-Fix: 0; deferred: none |
| `/check-feature plans/fixes/deep-sea-stories-2.5d-rollout http://127.0.0.1:8124` | PASS AFTER FIXES | 2026-12-10 | Reviewed `7c3118a`; Must-Fix: 1 (M1 Wave 3 gaps); report: `plans/code_reviews/20261210_deep-sea-stories-2.5d-rollout_feature_check/report.md` |
| `/check-code 20261210` | **PASS** | 2026-12-10 | Wave 3b re-check: reviewed `549a807` (caught Rainbow Wrasse gradient bounds), fixes verified at `88d9686`; 415/415 tests; Must-Fix: 0; deferred: none |
| `/check-ui plans/fixes/deep-sea-stories-2.5d-rollout 20261210 http://localhost:8125` | **PASS** | 2026-12-10 | Wave 3b re-check: reviewed `88d9686` across Atlas, `orca_wave_wash`, `cuttlefish_hypnosis`, `mantis_shrimp_strike`, `electric_ray_battery`, `bubble_net`, `octopus_long_watch`, `sailfish_invisible_sword` (`1280×800` + `390×844`); 0 errors, 0 failed requests, 0 mobile overflow; Must-Fix: 0; deferred: none |
