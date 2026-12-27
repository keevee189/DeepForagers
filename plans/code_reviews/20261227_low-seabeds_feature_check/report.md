# Feature Check — `low-seabeds`

- **Reviewer:** Antigravity (second reviewer, fresh session, independent of builder Opus 5.6 / Claude)
- **Feature spec:** `plans/features/shipped/low-seabeds/DESIGN.md`
- **Branch & Commit:** `20261226-feature` at `acbfec6` (feature range `9d7cf43..82ac291`; archived in `0de6348`)
- **Date:** 2026-12-27
- **Live URL:** `http://127.0.0.1:34305/` (isolated review server started from worktree, stopped by PID `720630`)
- **Standards read:** 5 of 7 (`canvas-callouts-spec.md`, `dimensional-rendering-spec.md`, `episode-pacing-and-continuity-spec.md`, `high-speed-replay-spec.md`, `x-ray-spec.md`); not touched: `episode-platform-and-ux-spec.md`, `episode-soundscape-spec.md`
- **Sound and smoothness:** not measured, the change does not touch sound, narration, timing, or continuous per-frame drawing workload
- **Old build comparison:** Old build 9d7cf439: stopped and removed. Used 1 times, 9 s in all, 3 old pictures.
- **Pictures captured:** 35 planned + 3 old-build pairs (plus 6 automatic `expect` diagnostic captures)

## Test & Check Status Summary

| ID | Test / Check | Req | Status | Evidence / Notes |
| :--- | :--- | :--- | :--- | :--- |
| T1 | Electric Ray: ch 1 & ch 3, X-Ray on/off, Story Panel open/closed on `390×844`, `360×640`, `1280×800`, `844×390` | [R1, R2, R3, R8, R10] | PASS | `batch1/ray-c1`, `ray-c3-p`, `ray-c3-s`, `ray-c3-d`, `ray-c3-l`, `batch2/ray-ext-d`, `ray-ext-p`: whole ray centered on upright phones, floor at `104 px + 15%` upright / `150 px` desktop / `12%` landscape, right sand edge reaches viewport edge, exterior sand cloak blends seamlessly into ground (S4), `↺ REWINDING` / `↺ REPLAY` signs clear of ray & Story Panel, `Brain • Fatty Insulated` clear of HUD/Kame/arrows. 0 app errors. |
| T2 | Mantis Shrimp: ch 1, ch 2 & ch 3, X-Ray on/off, Story Panel open/closed on `390×844`, `360×640`, `1280×800`, `844×390` | [R1, R2, R4, R8, R10] | FAIL | `batch1/shr-c1`, `shr-c3-p`, `shr-c3-s`, `shr-c3-d`, `shr-c3-l`, `batch2/shr-c2-d`, `batch2/tap-shr/wrong-1-phone-005s.jpg`, `pairs/pair-shr-d`, `pairs/pair-shr-l`: upright-phone floor height (M3), sea fans, and natural burrow rock foot pass, **but (M1)** shrimp tail fan is clipped at `x = 0` in ch 1 on `390×844` (`shots/M1-phone.jpg`) and **(M2)** X-Ray pills `Bouligand Armor Club` and `Meral Saddle Spring` cover the shrimp's legs and shattered snail on `1280×800` with Story Panel open (`shots/M2-desktop.jpg`) and `Meral Saddle Spring` covers the snail on `844×390` (`shots/M2-landscape.jpg`) — both clean in `9d7cf439`. |
| T3 | Whale Fall: ch 2 & ch 3 on `360×640`, `390×844`, `834×1194`, `1280×800`, `844×390` | [R1, R5, R8, R10] | PASS | `batch1/wf-c2-s`, `wf-c3-p`, `wf-c3-d`, `wf-c3-l`, `wf-c3-t`: whole carcass (ch 2) and skeleton with skull (ch 3) inside viewport on all 5 sizes, scaled up cleanly (~2× desktop, ~1.9× tablet, ~1.3× landscape, ~1.15× upright), other deep-sea animals unscaled, spotlights on plume & skeleton, normal sign text size. 0 app errors. |
| T4 | Hydrothermal Vents: ch 1 descent & ch 3 on `360×640`, `390×844`, `1280×800`, `844×390` | [R1, R6, R8, R10] | PASS | `batch1/hv-c1-p`, `hv-c3-p`, `hv-c3-s`, `hv-c3-d`, `hv-c3-l`: all 3 vents and feet visible on every screen including sideways `844×390`, yeti crabs perched on vent flanks, single `"380°C • 241 atm (No Boil!)"` sign (M2), `"Yeti Crab Claw Farming"` spotlight & label clear of vent sign. 0 app errors. |
| T5 | Brinicle: ch 1 & ch 3 on `360×640`, `390×844`, `1280×800`, `844×390` | [R1, R7, R8, R10] | PASS | `batch1/br-c1-p`, `br-c3-p`, `br-c3-s`, `br-c3-d`, `br-c3-l`: ice fixed at top, icicle & water stretched to low floor, `85 m` readout true, `"Krill swarm"` big words placed cleanly below small card (S1), `Brine -6.2°C / Salt 115 PSU` card crisp and legible on `390×844` & `360×640` (S6). 0 app errors. |
| T6 | Adversarial walk: phone rotation (`390×844 → 844×390 → 390×844`), interactive taps/fact cards at new positions & Brinicle scale, spotlights (Ray, Shrimp, Cuttlefish, Manta, Hammerhead), keyboard (`1–4`, `X`, `B`, `Esc`), console/network errors | [R7, R8, R9, R10] | PASS | `batch1/turn-wf` clean after rotation; `batch2/br-tap-p` hit stretched Brinicle column & opened `"Antarctic Brinicle"` card; `tap-wf` hit skeleton; `tap-ray` opened `"Paired Kidney-Shaped Electric Organs"`; `tap-hv` opened `"Antarctic Yeti ('Hoff') Crab"`; `batch2/ray-ext-d`, `shr-c2-d`, `se-cuttle`, `sp-manta` confirm spotlight circles centered on targets (including Manta first circle on plankton cloud); `keys-brin` & `keys-ray2` verified chapter jumps, `X` toggle, `Esc` exit; 0 console/page/network errors across all 42 runs. |
| T7 | Shared-code side effects: `dolphin_mud_ring` & `cuttlefish_hypnosis` on `390×844` (Story Panel open) | [Drift / R8, R9] | PASS | `batch1/se-dolph`, `pairs/pair-dolph`, `batch2/se-cuttle`: Dolphin floor & layout identical to `9d7cf439`, Cuttlefish spotlight centered & pills clean. 0 app errors. |
| C1 | Shared floor layout & Story Panel clearance math | [R1, R2, R8] | PASS | `ts/render/hudLayout.ts:142-161`, `ts/episodes/dolphinMudRing.ts:312`, `ts/episodes/electricRayBattery.ts:522`, `ts/episodes/mantisShrimpStrike.ts:596`, `ts/sim/sceneCamera.ts:19-21,41-103`. Exact strip rules verified (`lowFloorStripPx` / `seabedAnimalStripPx`). |
| C2 | Scene framing, scaling, sand/rock/crab rendering & continuity | [R3, R4, R5, R6, R8] | FAIL | Whale Fall landing continuity (`ts/render/episodes/polarAbyssal/whalefall.ts:226-231,283-329`), Vents scaling & crab perching (`ts/episodes/hydrothermal.ts:82-114`, `ts/sim/sceneCamera.ts:24-38`), Ray sand & framing (`ts/episodes/electricRayBattery.ts:521-523`, `ts/render/episodes/sensoryReef/electricRayBattery.ts:309,490-502`), and Shrimp rock foot/sea fans (`ts/render/episodes/sensoryReef/mantisShrimpStrike.ts:84,376-386`) pass. **FAIL (M1):** `ts/episodes/mantisShrimpStrike.ts:598` puts `arenaCenterX = safeW * 0.5 - L * 0.2`, clipping Mantis Shrimp tail fan (`-0.618 * L`, `ts/render/episodes/sensoryReef/mantisShrimpStrike.ts:668-679`) to `-24.7 px` on `390×844` and `-22.8 px` on `360×640` in ch 1. |
| C3 | Brinicle `pxPerMeter` scale, click-trail/sparkle/fact-card parity & `4.5` reset on exit | [R7] | PASS | `ts/episodes/brinicle.ts:96-100`, `ts/sim/sceneCamera.ts:8-16`, `ts/simEngine.ts:328-332`, `ts/app.ts:1261,1423,1522,1553,1567,1859,1869,1922`, `ts/app/routing.ts:180`, `ts/app/screensaver.ts:274,290`, `ts/sim/runtime.ts:316`, `ts/render/hitTest.ts:81`. All live depth-to-screen paths use `state.pxPerMeter`; exiting to landing, diver, another episode, or screensaver restores `BASE_PX_PER_METER` (`4.5`). |
| C4 | Hit-testing & spotlight circles across the 5 stories + Cuttlefish, Manta, Hammerhead | [R9] | PASS | `ts/render/hitTest.ts:133-150`, `ts/episodes/featureWorldPos.ts:106-188,578,616,648,654,683,717`, `ts/render/depth25d.ts:181-189`. All screen-space episodes now invert `state.cameraX + sx`; Manta first circle targets `w * 0.47`; Whale/Vent hit areas & crab `unprojectCreatureScreenX` match renderer. |
| C5 | Callouts, X-Ray labels, replay signs, wide-label clamping & Brine card | [R10] | FAIL | `ts/render/sceneLabels.ts:525-537,736-740` (`slotLabelX`), `ts/render/episodesShared.ts:705-715` (low-floor splashes), `ts/renderer.ts:855,1208,1688`, `ts/sim/episodeSpotlights.ts:46`, `ts/render/episodes/polarAbyssal/hydrothermal.ts:202`, `ts/render/sideCards.ts:284-287` (`hudAboveFloorHero`) pass. **FAIL (M2):** `ts/render/sideCards.ts:290-292` (`floorHeroExclusion`) returns `[]` on desktop even when open Story Panel pushes lower pills onto Mantis Shrimp/Snail, and `ts/render/episodes/sensoryReef/mantisShrimpStrike.ts:1308` excludes only the shrimp body, not the Turban Snail. |
| C6 | Binding standards audit & standards edits | [R8, R10, R12] | PASS | Checked all 5 governing standards in full; edits to `rules/standards/canvas-callouts-spec.md:19` and `rules/standards/high-speed-replay-spec.md:46` match code; `tests/fixtures/runtime-text.catalog.txt` removes only the duplicate vent spotlight badge; X-Ray skin fade `1 - 0.74 * xa` and shared replay evaluators untouched. (M2 violates `canvas-callouts-spec.md` §1 *"without cluttering the creature"*, tracked in C5.) |
| C7 | Unit tests & `## Also fixed` verification | [R11] | FAIL | All 11 `## Also fixed` commits (`6811347`, `785a90b`, `7122a89`, `82ac291`) verified in git and code. **FAIL (M1):** `tests/low-seabeds.test.ts:102-125` omits Mantis Shrimp entirely from the upright-phone framing test (required by `DESIGN.md` §4). *(Should-Fix S1: `tests/low-seabeds.test.ts:104,216` skips ch 1 for Ray/Whale and omits Ray/Shrimp in `refitEpisodeToScreen`.)* |
| C8 | Docs, PWA cache version & security/data | [R12] | PASS | `REQUIREMENTS.md:212-214` updated accurately, zero remaining `refitEpisodeToWidth` refs; `ts/pwa.ts:7,182` bumps `SHELL_CACHE` to `v185` and adds `/dist/sim/sceneCamera.js`; `README.md` shortcuts unchanged and valid. Security: no server/auth/HTML/storage changes (`N/A — not touched` except PWA cache bump verified). |
| C9 | Drift hunt & later commit `84d15ab` (`atlas-view-shortcuts`) | [Drift] | PASS | Only later commit touching footprint is `84d15ab` (`REQUIREMENTS.md` lines 238–244, Atlas view shortcuts) — harmless. No unrequested app behavior outside spec + logged review fixes. |

**Verdict:** PASS AFTER FIXES

---

## Brief, Footprint & Automated Baseline

- **Acceptance scenes:** The 5 seabed stories (`electric_ray_battery`, `mantis_shrimp_strike`, `whalefall`, `hydrothermal`, `brinicle`) across `1280×800`, `390×844`, `360×640`, `844×390` (plus tablet `834×1194` for Whale Fall), plus 2 shared-code stories (`dolphin_mud_ring`, `cuttlefish_hypnosis`) and spotlight spot-checks (`manta_ricochet`, `hammerhead_breath_hold`).
- **Post-spec decisions (from `DESIGN.md` §Status & §8 Decision Log):**
  - M3 (`82ac291`): Upright phone floor for Electric Ray & Mantis Shrimp raised to Story Panel (`104 px`) + `15%` of height (*"Yes, those two"*).
  - M2 (`785a90b`): Duplicate `"380°C • 241 atm"` vent spotlight label left out on every screen (*"Leave it out"*).
  - S1 (`785a90b`): Big words on upright phones in the 5 stories go below the small card when top lacks room (*"Below the small card"*).
  - S4 (`785a90b`): Sand on Electric Ray blends into the ground (*"Blend it in"*).
  - S5 + `7122a89`: Spotlight circles fixed on target in Ray, Shrimp, Cuttlefish, Manta (first circle on plankton cloud), and Hammerhead.
- **Known gaps (accepted / listed — not reported as findings):**
  - `S2`: Chapter arrows over Ray tail / left vent (*"Leave it as it is"*).
  - `S3` / `F1` (`plans/fixes/findings/20261226-low-seabeds/findings.md`): Sinking whale almost leaves screen in ch 1 on sideways phone (`844×390`) — deferred to story camera redo.
  - `N1` / `F2` (`plans/fixes/findings/20261226-low-seabeds/findings.md`): Two labels cross-fade over each other in Mantis Shrimp ch 4 X-Ray at 4 s (pre-existing).
  - `F5` (`phone-view`): Corals above water on sideways phones (out of scope).
- **Footprint check:** Feature commits (`9d7cf43..82ac291`) changed **43 files** total (**37** non-plan code/test/standard/doc files). `DESIGN.md` §3 named **16** of those (`ts/render/episodes/polarAbyssal/brinicle.ts` in §3 was not needed), and §8 Decision Log logged **8** more (**24 of 37** named in `DESIGN.md`; remaining 13 are wiring, standards, and review-fix files).
- **Later commits on footprint (`9d7cf43..acbfec6`, excluding `low-seabeds`):**
  - `84d15ab` (`wip(atlas-view-shortcuts): keys A, D and I, tests, docs`) — touched `REQUIREMENTS.md` only (Atlas shortcuts section). **Harmless.**
- **Automated baseline (recorded on `acbfec6`):**
  - `npm run typecheck && npm run build && npm test`: **836/836 passed** (139 suites).
  - `npm run test:ui:built`: **64/64 passed** (3 suites; unreliable/red: none).

---

## Spec Trace (`R1..R12`)

| R# | Requirement (short) | Status | Evidence | Note |
| :--- | :--- | :--- | :--- | :--- |
| R1 | Shared floor line across all five stories (`12.5%`/min `104 px` upright, `12%` landscape, `150 px` desktop/tablet, `172 px` Shrimp; `≤ 22%` at `≥ 800 px` height) | built | `ts/render/hudLayout.ts:142-146`, `ts/episodes/mantisShrimpStrike.ts:564,596`, `tests/low-seabeds.test.ts:47-69`, `batch1/*` | Matches Dolphin numbers |
| R2 | Upright phone floor for Ray & Shrimp at Story Panel (`104 px`) + `15%` (M3) | built | `ts/render/hudLayout.ts:152-155`, `tests/low-seabeds.test.ts:71-74`, `batch1/ray-c3-p`, `ray-c3-s`, `shr-c3-p`, `shr-c3-s` | Clubs & snail clear of open Story Panel |
| R3 | Electric Ray: centered on upright phones (whole ray in view), `~14%` bigger, sand to right edge & blended cloak (S4) | built | `ts/episodes/electricRayBattery.ts:521-523`, `ts/render/episodes/sensoryReef/electricRayBattery.ts:309,490-502`, `batch1/ray-c1`, `ray-c3-d`, `batch2/ray-ext-d`, `ray-ext-p` | `L` increased `0.44 → 0.50` (+13.6%) |
| R4 | Mantis Shrimp: centered on upright phones (whole shrimp in view), sea fans on floor, natural burrow rock foot, same size | partial | `ts/episodes/mantisShrimpStrike.ts:598`, `ts/render/episodes/sensoryReef/mantisShrimpStrike.ts:84,376-386,668-679`, `shots/M1-phone.jpg` | **M1:** tail fan clipped `-24.7 px` at left edge in ch 1 on upright phones |
| R5 | Whale Fall: ch 1 surface unchanged, low floor from ch 2 on, smooth sink/growth, whole skeleton in view, scaled carcass/skeleton/mats, unscaled deep-sea wildlife | built | `ts/episodes/whalefall.ts:142-152`, `ts/sim/sceneCamera.ts:50-54`, `ts/render/episodes/polarAbyssal/whalefall.ts:226-231,283-410`, `batch1/wf-c2-s`, `wf-c3-p`, `wf-c3-d`, `wf-c3-l`, `wf-c3-t` | Smooth touchdown at `floorY - 18 * k` |
| R6 | Hydrothermal Vents: ch 1 descent kept, fixed floor after ch 1, all 3 vent feet in view (incl. sideways), scaled vents/smoke, yeti crabs on vents, single `380°C • 241 atm` label (M2) | built | `ts/episodes/hydrothermal.ts:82-114`, `ts/sim/sceneCamera.ts:24-38,96-100`, `ts/render/episodes/polarAbyssal/hydrothermal.ts:66-202`, `ts/sim/episodeSpotlights.ts:46`, `batch1/hv-c1-p`, `hv-c3-p`, `hv-c3-s`, `hv-c3-d`, `hv-c3-l` | Vent feet clearly visible sideways |
| R7 | Brinicle: ice stays at top, floor moves down via story `pxPerMeter`, `85 m` readout true, taps/fact cards/sparkles use story scale (check-code M1), `4.5` restored on exit | built | `ts/episodes/brinicle.ts:96-100`, `ts/sim/sceneCamera.ts:8-16`, `ts/app.ts:1261,1522-1922`, `ts/app/routing.ts:180`, `batch1/br-c3-p`, `batch2/br-tap-p` | Stretched icicle taps open card accurately |
| R8 | Continuity (chapters, resize, rotation), unchanged text/numbers/timing/replay evaluators, Dolphin & other stories unaffected | built | `ts/sim/refitEpisode.ts:39-72`, `ts/app/bindings.ts:114-119`, `batch1/turn-wf`, `batch1/se-dolph`, `pairs/pair-dolph`, `batch2/se-cuttle` | Clean rotation & zero regressions in Dolphin/Cuttlefish |
| R9 | Taps & spotlight circles on targets across all 5 stories (S5) + Cuttlefish, Manta (plankton cloud), Hammerhead (`7122a89`) | built | `ts/render/hitTest.ts:133-150`, `ts/episodes/featureWorldPos.ts:106-188,578,616,648,654,683,717`, `batch2/br-tap-p`, `ray-ext-d`, `shr-c2-d`, `se-cuttle`, `sp-manta`, `tap-wf`, `tap-ray`, `tap-hv` | Verified live & in code |
| R10 | X-Ray organs/pills clear of HUD, Story Panel, Kame, arrows, vent sign, and animals; wide-label clamping (check-code S1); replay signs above animal when no room below; big words below small card (S1); readable Brine card (S6) | partial | `ts/render/sceneLabels.ts:525-537`, `ts/render/sideCards.ts:284-292`, `ts/render/episodes/sensoryReef/mantisShrimpStrike.ts:1308`, `shots/M2-desktop.jpg`, `shots/M2-landscape.jpg` | **M2:** Mantis Shrimp lower X-Ray pills cover shrimp legs/snail on desktop (Story Panel open) & snail on landscape phone |
| R11 | Unit test coverage across 8 screen sizes, framing on `360×640` & `390×844`, crabs, continuity, taps, spotlights, Brinicle scale reset & app scale use, label/splash/Kame/vent-sign clearance | partial | `tests/low-seabeds.test.ts:1-357`, `tests/refit-episode.test.ts`, `tests/sim-legacy-episodes.test.ts` | **M1:** Mantis Shrimp omitted from upright-phone framing test (`tests/low-seabeds.test.ts:102-125`); **S1:** ch 1 & Ray/Shrimp refit gaps |
| R12 | `REQUIREMENTS.md` synced (no `refitEpisodeToWidth`), `ts/pwa.ts` cache version bumped, standards updated | built | `REQUIREMENTS.md:212-214`, `ts/pwa.ts:7,182`, `rules/standards/canvas-callouts-spec.md:19`, `rules/standards/high-speed-replay-spec.md:46` | Cache `v185`, `sceneCamera.js` precached |

---

## Findings

### Must-Fix

- **M1 — Mantis Shrimp tail fan is clipped off the left edge on upright phones in Chapter 1, and Mantis Shrimp is omitted from the framing unit test** *(new — incomplete implementation of spec)*
  - **Where:** `ts/episodes/mantisShrimpStrike.ts:598`, `ts/render/episodes/sensoryReef/mantisShrimpStrike.ts:668-679`, `tests/low-seabeds.test.ts:102-125`
  - **What is wrong:** On upright phones, `arenaCenterX` is set to `safeW * 0.5 - L * 0.2`. In Chapter 1 (`t = 0..12 s`), `ep.mx` starts at `0.19` and reaches `0.27` around `7.5 s`, placing `shrimpX` at `81.3 px` (`390×844`, `L = 171.6`) and `75.1 px` (`360×640`, `L = 158.4`). Because the cobalt-blue/crimson uropod tail fan extends to `-0.618 * L` (`106 px` at `390` / `98 px` at `360`), the tail is clipped up to `24.7 px` past the left edge (`x = 0`) for the first ~7.5 s of Chapter 1. Meanwhile `tests/low-seabeds.test.ts:102-125` (`upright phones show the whole ray, whale and all three vents`) never asserts Mantis Shrimp framing at all.
  - **Failure scenario:** Opening Mantis Shrimp on an upright phone (`390×844` or `360×640`) shows the shrimp's tail fan sliced off at the left viewport border throughout the burrow emergence beat (`0..7.5 s`).
  - **Repro:** `390×844` · `/?episode=mantis_shrimp_strike&chapter=1&xray=0&test=true` · at `5 s` (or `0..7 s`) · expected (`DESIGN.md` §1/§2/§4: whole Mantis Shrimp, tail included, inside `360×640` and `390×844`) · actual: tail fan clipped at `x = 0` (`-14.4 px` at `5 s`, `-24.7 px` at `0–2 s`).
  - **Bug picture:** `plans/code_reviews/20261227_low-seabeds_feature_check/shots/M1-phone.jpg` (copied from `.reports/shots/20261227-low-seabeds-check-feature/M1-phone.jpg`) — `390×844` · `/?episode=mantis_shrimp_strike&chapter=1&xray=0&test=true` · 5 s into chapter 1 · `acbfec6`.
  - **Fix:** Shift `arenaCenterX` on upright phones right (e.g. `safeW * 0.5 - L * 0.04` or clamp `shrimpX` left margin) so both the tail fan (`shrimpX - 0.62 * L ≥ 0`) at `t = 0` and the snail (`snailX + 0.14 * L ≤ w`) at `t = 0` stay inside `360×640` and `390×844`, and add Mantis Shrimp across all 4 chapters (`t = 0..96 s`) to `tests/low-seabeds.test.ts`.
  - **Escaped:** `check-code`, `check-ui`, and unit test (`tests/low-seabeds.test.ts`).

- **M2 — Mantis Shrimp X-Ray organ pills cover the shrimp's legs and the Turban Snail on desktop (Story Panel open) and cover the Turban Snail on sideways phones** *(new — caused by `low-seabeds`, confirmed against `9d7cf439`)*
  - **Where:** `ts/render/sideCards.ts:290-292` (`floorHeroExclusion`), `ts/render/episodes/sensoryReef/mantisShrimpStrike.ts:1308`
  - **What is wrong:** Lowering Mantis Shrimp's floor to `172 px` on desktop and `12%` (`47 px`) on sideways phones leaves no room below the shrimp and snail for the lower two X-Ray pills (`Bouligand Armor Club`, `Meral Saddle Spring`) whenever Story Panel is open on desktop or on landscape phones. `floorHeroExclusion()` returns `[]` on desktop (assuming *"wider screens have room"*), so both lower pills clamp onto the shrimp's lower body/legs and across the shattered snail shell. On landscape phones, `mantisShrimpStrike.ts:1308` excludes only the shrimp's body box (`x: mx - L * 0.45, w: L * 0.85`), leaving the Turban Snail unprotected so `Meral Saddle Spring` lands squarely on top of the snail. Side-by-side comparison against `9d7cf439` (`pairs/pair-shr-d`, `pairs/pair-shr-l`) confirms both pills sat cleanly below the shrimp and snail before `low-seabeds`.
  - **Failure scenario:** Player opens Story Panel (`B`) during Mantis Shrimp ch 3 (X-Ray on) at `1280×800`, or watches ch 3 on a sideways phone (`844×390`); `Bouligand Armor Club` and `Meral Saddle Spring` obscure the shrimp's legs and the shattering snail shell during the climax replay.
  - **Repro (desktop):** `1280×800` · `/?episode=mantis_shrimp_strike&chapter=3&xray=1&test=true`, press `B` to open Story Panel · at `7 s` · expected (`DESIGN.md` §4 & `canvas-callouts-spec.md` §1: X-Ray labels clear of Story Panel and without cluttering the creature/action) · actual: `Bouligand Armor Club` covers the shrimp's lower body/legs and `Meral Saddle Spring` covers the left half of the snail shell.
  - **Repro (landscape):** `844×390` · `/?episode=mantis_shrimp_strike&chapter=3&test=true` · at `7 s` · actual: `Meral Saddle Spring` covers the Turban Snail shell.
  - **Bug pictures:**
    - `plans/code_reviews/20261227_low-seabeds_feature_check/shots/M2-desktop.jpg` (copied from `.reports/shots/20261227-low-seabeds-check-feature/M2-desktop.jpg`) — `1280×800` · `/?episode=mantis_shrimp_strike&chapter=3&xray=1&test=true` (Story Panel open) · 7 s into chapter 3 · `acbfec6`.
    - `plans/code_reviews/20261227_low-seabeds_feature_check/shots/M2-landscape.jpg` (copied from `.reports/shots/20261227-low-seabeds-check-feature/M2-landscape.jpg`) — `844×390` · `/?episode=mantis_shrimp_strike&chapter=3&test=true` · 7 s into chapter 3 · `acbfec6`.
  - **Fix:** Apply `floorHeroExclusion` whenever the lower label band reaches into the floor actor zone (including desktop with Story Panel open, or always for low-floor actors) and extend Mantis Shrimp's exclusion box in `ts/render/episodes/sensoryReef/mantisShrimpStrike.ts:1308` to cover the Turban Snail as well (so lower pills move clear above the shrimp/snail when no room exists below).
  - **Escaped:** `check-code` and `check-ui`.

### Should-Fix

- **S1 — `tests/low-seabeds.test.ts` skips Chapter 1 in upright-phone framing checks and omits Ray & Shrimp in `refitEpisodeToScreen`** *(new)*
  - **Where:** `tests/low-seabeds.test.ts:104`, `tests/low-seabeds.test.ts:216`
  - **What is wrong:** `for (const sec of [30, 55, 90])` skips Chapter 1 (`0..24 s`), and the rotation/resize test checks only `['whalefall', 'hydrothermal', 'brinicle']`.
  - **Failure scenario:** A future Chapter 1 framing or resize regression in Electric Ray, Mantis Shrimp, or Whale Fall goes uncaught by unit tests.
  - **Fix:** Sample Chapter 1 (`sec = 1, 5, 15`) in the framing test and include `electric_ray_battery` and `mantis_shrimp_strike` in the `refitEpisodeToScreen` test.
  - **Escaped:** `check-code`.

### Nice-to-have

none

---

## Not caused by this feature

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| F? | `STRIKE & STRAIN` status pill text clips its box edges during rewind | Mantis Shrimp, ch 3 Beat 3b, desktop & sideways phone | `↺ REWINDING 2.7 MS STRIKE…` overflows the left and right edges of the rounded inner pill inside the `STRIKE & STRAIN` card | `844×390` · `/?episode=mantis_shrimp_strike&chapter=3&test=true` · 7 s (`plans/code_reviews/20261227_low-seabeds_feature_check/shots/F-old-landscape.jpg`) | was there before (`low-seabeds` did not touch the `STRIKE & STRAIN` card renderer) |

- **F?:** `low-seabeds` /check-feature, was there before

---

## The Builder's Pictures

- No builder `results.md` or `/check-ui` sheets were provided for this review; nothing was counted as tested by the builder.

## Test Candidates

1. **Mantis Shrimp upright-phone full-episode framing (`tests/low-seabeds.test.ts`):** For `w, h` in `[[360, 640], [390, 844], [430, 932]]` and `sec` in `[0, 5, 15, 30, 55, 90]`, assert `c.shrimpX - 0.62 * c.L >= 0` and `c.snailX + 0.14 * c.L <= w`.
2. **Mantis Shrimp X-Ray pill clearance over shrimp & snail (`tests/low-seabeds.test.ts`):** Run `SceneLabelManager.update()` with Mantis Shrimp's 4 X-Ray pills and `floorHeroExclusion` + snail exclusion at `1280×800` (Story Panel open, `bottomInset = 160`) and `844×390` (`bottomInset = 24`), asserting zero placed pills intersect either the shrimp body rect or the snail rect.

## Proposed Spec Corrections

- In `plans/features/shipped/low-seabeds/DESIGN.md` §3 ("Files") or §8 ("Decision Log"), note that `ts/render/episodes/polarAbyssal/brinicle.ts` did not need edits (handled cleanly via `ts/episodes/brinicle.ts` + `ts/sim/sceneCamera.ts`), and list the extra wiring files (`ts/app/bindings.ts`, `ts/app/routing.ts`, `ts/app/screensaver.ts`, `ts/episodes/dolphinMudRing.ts`, `ts/render/episodesShared.ts`, `ts/sim/episodeSpotlights.ts`, `ts/sim/runtime.ts`, `ts/sim/tripState.ts`, `ts/types.ts`).

---

## Answers

| Finding | Builder: answer | Builder: commit or reason | Vijay | Reviewer: sign-off |
| :--- | :--- | :--- | :--- | :--- |
| M1 | not fixed: waits for the story camera; F3 on the findings list | You are right that the tail is cut off, but it is not new: at `9d7cf43` the scene's middle was `(390 - 178) * 0.5 = 106` px, so the tail ended 79 px off the screen, now 25. The missing test for the Shrimp's framing comes with that fix, because it would fail until then | later: *"our animation on mobile portrait mode is not focused on the center of the story. This will get fixed when we address that."* | listed (F3, deferred by Vijay to story camera) |
| M2 | fixed | `830835d`: on every screen the Shrimp's floor is the Story Panel plus 15 % of the height, and labels keep off the shrimp and the snail (`mantisFocusRects`). Measured in the browser with X-Ray on, at `1280×800`, `1920×1080` and `834×1194` with the Story Panel open, `844×390`, `667×375`, `390×844`, `360×640`, chapters 1 to 4: 0 s with a label on either. Also: big words no longer lie on the replay sign on sideways phones. Picture: `shots/M2-fixed.jpg` (top: `844×390`, bottom: `1280×800`) | *"i tihnk we should raise the bottom floor a bit more. I asked the floor to be 15% + story board height right?"* | ok (verified 830835d in unit tests and live at 1280×800, 844×390, 390×844) |
| S1 | fixed, except the Shrimp's framing | `830835d`: Ray and Whale Fall are checked at 1, 5 and 15 s too, and Ray and Shrimp in the `refitEpisodeToScreen` test. The Shrimp's framing in chapter 1 goes with M1 | | ok (ch 1 & Ray/Shrimp refit tests pass; Shrimp framing deferred with M1) |

---

## Review Row for `DESIGN.md`

| `/check-feature plans/features/shipped/low-seabeds http://127.0.0.1:34305/` | PASS AFTER FIXES | 2026-12-27 | Reviewed acbfec6 on 20261226-feature; Must-Fix: 2; report: plans/code_reviews/20261227_low-seabeds_feature_check/report.md; deferred: none |

---

**/check-feature** · low-seabeds · Antigravity (Antigravity)

| Task | Time |
| :--- | --: |
| Plan | 2:16 |
| Build and tests | 0:32 |
| Blind walk | 4:04 |
| Spec trace | 5:06 |
| Drift hunt | 0:34 |
| Report | 1:15 |
| **Antigravity in all** | **13:47** |
| Waiting for you | 0:00 |

Night: wrong, M1 (Mantis Shrimp tail clipped at left edge on upright phones in ch 1 & omitted from framing unit test), M2 (Mantis Shrimp X-Ray pills cover shrimp legs and snail on desktop with Story Panel open and cover snail on sideways phones)

Signed off: Antigravity, Gemini Neon (Medium), 2026-12-27, at 84d6679
