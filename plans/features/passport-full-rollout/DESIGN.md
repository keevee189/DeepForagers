# Feature Spec: Ocean Field Passport & Quiz Full Rollout (`passport-full-rollout`)

> **How to use:** `Status: Implementation Ready`. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits the spec locally (`spec(passport-full-rollout): approved`), then stops. Do not modify production code until *"Start implementation"* (Phase 2a). Keep in the active folder after implementation until verified and explicitly archived (*"Verified, archive it"* → move to `plans/features/shipped/passport-full-rollout/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-18 | *"spec approved"* — 3-wave rollout (`31` masters → `124` PNGs, `310` episode Qs, target quizzes, lazy `STAMP_CACHE`) |
| 2a — Build & Polish | Approved | 2026-12-18 | *"2a approved"* — `32/32` stamps (`130` PNGs), `537/537` unit tests, `46/46` UI smoke guard |
| 2b — Checkpoint & Review | PASS | 2026-12-18 | Commit `feat(passport-full-rollout): implemented` (`160c253`): `/check-code` PASS, `/check-ui` PASS |
| Archived | Pending | | |

- **Track:** `Track A — UI / Routing / State` *(Track B: `N/A — static quiz banks, duotone PNG stamp assets, and Service Worker lazy-caching only; zero changes to episode canvas rendering, physics, narration WAVs, or soundscape`)*

## Decision Log
- `2026-12-18` (Ideation): **Lazy-cache `/icons/stamps/*.png` in `sw.ts` instead of precaching all 128 PNGs (~8.8 MB).** Keep `kame-medallion.png` and `certified-by-kame.png` in `SHELL_PRECACHE_URLS`; cache individual `<id>-<tier>.png` stamps on first view in `sw.ts` (`STAMP_CACHE`) so first-load PWA install stays fast.
- `2026-12-18` (Ideation): **1 ink master per animal/phenomenon (`31` Nano Banana generations) + deterministic 4-tier composite.** Generate 1 tightly cropped duotone ink emblem per remaining experience (`31` total) and deterministically composite/tint it into `watched` (teal ink), `bronze` (copper ink), `silver` (slate-silver ink), and `gold` (golden foil) `256×256` PNGs (`124` outputs) so pose and line craft stay identical across tiers.
- `2026-12-18` (Ideation): **Single spec, wave-by-wave build (`Wave 1` divers → `Waves 2–3` episodes) & modular quiz banks.** Split `ts/quizData.ts` into domain modules under `ts/quizzes/` re-exported from `ts/quizData.ts` so every wave stays reviewable and no single file balloons.
- `2026-12-18` (Ideation): **Full clickable-target coverage (`#btn-fact-quiz` + `SPECIES_STICKER_META`).** Every clickable creature and phenomenon target in `ts/episodeFeatureFacts.ts` and `ts/data.ts` gets `2–3` science-verified learning questions and `SPECIES_STICKER_META` ecosystem cross-links, alongside `10` questions per episode (`310` new episode questions total).
- `2026-12-18` (Phase 2a): **Split `pelagicReef.ts` into `ts/quizzes/pelagicHunters.ts` & `ts/quizzes/sensoryReef.ts`.** Keeps every TypeScript file under the 1,600-line `file-size-budget.test.ts` cap (`1,031` and `1,312` lines) while matching the `ts/render/episodes/` domain split.
- `2026-12-18` (Phase 2a): **Partial stamp PNG rollout (`11/32` experiences = `44` PNGs) due to `gemini-nano-banana-3` quota exhaustion.** Completed all `7` Wave 1 Hero Divers (`whale`, `seal`, `weddell`, `narwhal`, `leatherback`, `beaked_whale`, `bluefin_tuna`) plus `brinicle`, `whalefall`, and `blue_whale_gulp` (`10` new masters → `40` new `256×256` PNGs alongside `penguin`); remaining `21` episodes retain `stampArt.ts` SVG fallback until image-generation quota resets (~5 h).
- `2026-12-18` (Phase 2a, Batch 2): **Advanced stamp PNG rollout to `24/32` experiences (`96` PNGs) before hitting next HTTP 429 quota reset (~4h59m).** Generated `13` more vintage woodcut masters and deterministically composited `52` `256×256` transparent PNGs via `rsvg-convert` + ImageMagick (`hydrothermal`, `dvm`, `brine_pool`, `bubble_net`, `orca_wave_wash`, `gannet_plunge_dive`, `dolphin_mud_ring`, `thresher_whip`, `swordfish_bullet_time`, `hammerhead_breath_hold`, `iguana_cold_dive`, `mantis_shrimp_strike`, `manta_ricochet`); wired all `24/32` into `PREGENERATED_STAMP_IDS`. Remaining `8`: `sailfish_invisible_sword`, `cuttlefish_hypnosis`, `electric_ray_battery`, `barreleye_thief`, `octopus_long_watch`, `humboldt_squid_double_life`, `larvacean_mucus_palace`, `coral_spawning`.
- `2026-12-18` (Phase 2a, Batch 3): **Completed `32/32` stamp PNG rollout (`128` experience PNGs + `kame-medallion.png` + `certified-by-kame.png` = `130` files).** Generated the final `8` masters (`sailfish_invisible_sword`, `cuttlefish_hypnosis`, `electric_ray_battery`, `barreleye_thief`, `octopus_long_watch`, `humboldt_squid_double_life`, `larvacean_mucus_palace`, `coral_spawning`) via `@google/genai` `gemini-nano-banana-3` (`apiVersion: 'v1beta'`), composited all `32` `256×256` PNGs, wired `32/32` in `PREGENERATED_STAMP_IDS`, and added the `PREGENERATED_STAMP_IDS.size === 32` assertion in `tests/quizData.test.ts`.
- `2026-12-18` (Phase 2b, Adversarial Must-Fix pass): **Fixed all 3 adversarial review Must-Fix items.** (1) Added Fisher–Yates `shuffleQuizQuestionOptions()` in `ts/ui/quizModal.ts` on `open()` and retake, remapping `correctIndex` without mutating source questions. (2) Removed automatic `seedTestModeIfEmpty()` on `?test=true` load in `ts/ui/passportWiring.ts` (keeping the explicit `#btn-seed-test-stamps` button) and restored `?test=true` in `tests/ui/smoke.ui.ts`. (3) Added the 22 missing clickable-target learning quizzes & `SPECIES_STICKER_META` entries (`ts/quizzes/diverTargets.ts` for 6 heroes + 11 prey + 4 wildlife, plus `swordfish_heater` in `ts/quizzes/pelagicHunters.ts`), bumped `SHELL_CACHE` to `v154`, and upgraded `tests/quizData.test.ts` to assert exhaustive coverage against `DIVER_ORDER`, `PREY_CATALOG`, `WILDLIFE_CATALOG`, and `EPISODE_SUB_FEATURE_FACTS`.

## 1. Problem & Root Cause
The `ocean-field-passport` pilot shipped end-to-end for `penguin` (Emperor Penguin), but the remaining **31 experiences** (`7` Hero Divers + `24` Rare Ocean Episodes) still:
1. Fall back to generic placeholder SVGs in `ts/ui/stampArt.ts` instead of the bespoke monochromatic duotone ink/foil passport stamps (`icons/stamps/<id>-<tier>.png`).
2. Have no 10-question end-of-episode quiz in `EPISODE_QUIZZES` (hiding **Take Episode Quiz** on completion and **Take Quiz** on Passport coin flip).
3. Lack `#btn-fact-quiz` animal/phenomenon learning quizzes and `SPECIES_STICKER_META` ecosystem links for their clickable `#fact-popup` targets in `ts/episodeFeatureFacts.ts` and `ts/data.ts`.

## 2. Proposed Fix & Files Touched

### A. Monochromatic Duotone Stamp Pipeline (`icons/stamps/` & `ts/ui/stampArt.ts`)
- Generate **1 master ink illustration** per remaining experience (`31` masters: `whale`, `seal`, `weddell`, `narwhal`, `leatherback`, `beaked_whale`, `bluefin_tuna`, plus all `24` Rare Ocean Episodes) matching the `penguin` stamp proportions, curved top species title, double-ring ink seal, and bottom tier ribbon.
- Deterministically composite/tint each master into `4` `256×256` transparent-alpha PNGs (`<id>-watched.png`, `<id>-bronze.png`, `<id>-silver.png`, `<id>-gold.png` — `124` new PNGs), quantized/compressed to keep each file lean (`~20–40 KB`).
- Update `PREGENERATED_STAMP_IDS` in `ts/ui/stampArt.ts` as each wave lands (eventually covering all `32` `ALL_EXPERIENCE_IDS`, retaining the SVG renderer as a defensive fallback).

### B. Service Worker Lazy Caching (`ts/pwa.ts`, `ts/sw.ts`)
- Keep `kame-medallion.png` and `certified-by-kame.png` in `SHELL_PRECACHE_URLS`, plus `penguin-*` (or move all `/icons/stamps/<id>-<tier>.png` to lazy runtime caching in `STAMP_CACHE = 'deepforagers-stamps-v1'`, mirroring `AUDIO_CACHE` for `/audio/narration/*.wav`).
- Bump `SHELL_CACHE` on each wave release so updated `dist/quizzes/*.js` and `dist/ui/stampArt.js` load immediately.

### C. Modular Science-Verified Quiz Banks (`ts/quizzes/*.ts` & `ts/quizData.ts`)
- Split quiz data into clean domain modules re-exported by `ts/quizData.ts`:
  - `ts/quizzes/divers.ts` — `10`-question episode quizzes + prey/neighbor learning quizzes for `whale`, `seal`, `weddell`, `narwhal`, `leatherback`, `beaked_whale`, `bluefin_tuna` (preserving `penguin`).
  - `ts/quizzes/polarAbyssal.ts` — `brinicle`, `hydrothermal`, `whalefall`, `dvm`, `brine_pool` + their `#fact-popup` targets (`ANIMAL_LEARNING_QUIZZES` + `SPECIES_STICKER_META`).
  - `ts/quizzes/cetacean.ts` — `bubble_net`, `orca_wave_wash`, `blue_whale_gulp`, `gannet_plunge_dive`, `dolphin_mud_ring` + targets.
  - `ts/quizzes/pelagicReef.ts` — `thresher_whip`, `iguana_cold_dive`, `swordfish_bullet_time`, `cuttlefish_hypnosis`, `mantis_shrimp_strike`, `manta_ricochet`, `electric_ray_battery`, `hammerhead_breath_hold`, `sailfish_invisible_sword` + targets.
  - `ts/quizzes/deepLife.ts` — `barreleye_thief`, `octopus_long_watch`, `humboldt_squid_double_life`, `larvacean_mucus_palace`, `coral_spawning` + targets.
- **Science-Truthfulness Rule:** Every question prompt, option, `explanation`, and `kameContext` must be grounded strictly in existing verified copy/numbers from `ts/divers.ts`, `ts/episodeData.ts`, `ts/episodeFeatureFacts.ts`, and `ts/data.ts` (zero invented depths, speeds, temperatures, or behaviors).

### D. Wave Execution Plan (Phase 2a)
1. **Wave 1 (`7` Hero Divers):** `whale`, `seal`, `weddell`, `narwhal`, `leatherback`, `beaked_whale`, `bluefin_tuna` — `28` stamp PNGs, `70` episode questions, diver prey/neighbor learning quizzes, `STAMP_CACHE` in `ts/pwa.ts`/`ts/sw.ts`.
2. **Wave 2 (`10` Episodes — Polar/Abyssal + Cetacean):** `40` stamp PNGs, `100` episode questions, all clickable target learning quizzes & `SPECIES_STICKER_META`.
3. **Wave 3 (`14` Episodes — Pelagic/Reef + Deep Tiny Life):** `56` stamp PNGs, `140` episode questions, all clickable target learning quizzes & `SPECIES_STICKER_META`.

### E. Tests (`tests/quizData.test.ts`, `tests/pwa.test.ts`)
- Expand `tests/quizData.test.ts` per wave (and finally assert `ALL_EXPERIENCE_IDS.every((id) => getEpisodeQuiz(id)?.length === 10)` and `PREGENERATED_STAMP_IDS.size === 32`).
- Verify `STAMP_CACHE` routing in `ts/pwa.ts` unit tests.

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** `passportStore` merges existing `localStorage` state; adding new `EPISODE_QUIZZES` and `PREGENERATED_STAMP_IDS` upgrades previously `visited` episodes seamlessly without resetting scores or medals.
- [x] **Idempotency & Re-Entry:** Clicking any `#fact-popup` target with an existing `SPECIES_STICKER_META` entry deduplicates in `spottedSpecies` and launches `#quiz-modal` without altering dive chapter state.
- [x] **History & Focus Hygiene:** Reuses `QuizModalController`, `PassportModalController`, and `passportWiring.ts` unchanged (`×`-only quiz close, `Esc` unwinding, zero history pushes).
- [x] **Panel-Swap Consistency:** All 32 episodes share identical `#quiz-modal`, `#passport-modal`, and `#gemini-drawer` handoff layout.

### Track B — Visual, Simulation & Standards Retrofit
- `N/A — No changes to episode canvas rendering, physics, narration WAVs, or soundscape.`

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS (`537/537`) | 2026-12-18 | Includes `PREGENERATED_STAMP_IDS.size === 32` |
| `npm run test:ui` (Beat 1 UI smoke guard) | PASS (`46/46`) | 2026-12-18 | Fixed `smoke.ui.ts` empty-passport test to omit `?test=true` |
| Local checkpoint commit (`feat(passport-full-rollout): implemented`) | `160c253` | 2026-12-18 | Clean tree (`icons/stamps/` 130 PNGs, `stampArt.ts`, `quizData.test.ts`, `smoke.ui.ts`, `DESIGN.md`) |
| `/check-code 20261218 plans/features/passport-full-rollout` | PASS | 2026-12-18 | Reviewed `160c253`; Must-Fix: 0; deferred: visual check to `/check-ui` |
| `/check-ui plans/features/passport-full-rollout 20261218 http://localhost:8129` | PASS | 2026-12-18 | Reviewed `160c253` (built from `160c253`); 32/32 stamps rendered across 4 desktop + 8 mobile pages, 0 console/network errors, `?test=true` swatch controls shown/hidden correctly |
| Claude re-check of adversarial Must-Fix (shuffle, test seed, 22 target quizzes) | PASS | 2026-12-18 | Reviewed 2b77e40, fixes verified at ebe1e9e; 539/539 unit, 46/46 UI smoke; open: phone quiz title clipped by 1/10 pill |
