# Feature Check Report — `episode-animal-names`

- **Reviewer:** `Antigravity (Gemini Neon (Medium))`
- **Built by:** `Antigravity (Gemini Helium (Medium))` (`c56c501d`, `5c6810be`)
- **Builder's checks:** `/check-code` by `Antigravity (Gemini Neon (Medium))` (`PASS` at `5c6810be`); `/check-ui` on `http://localhost:38625` (`PASS` at `5c6810be`, Must-Fix: `0`)
- **Spec:** `plans/features/shipped/episode-animal-names/DESIGN.md`
- **Branch / Commit reviewed:** `20261230-feature` at `be9436a4` (feature commits `05d56bf4..5c6810be`; code commit `e3f2d91e`)
- **Live URL walked:** `http://localhost:37841` (own server, stopped at end)
- **Old-build reference:** not started (`old-build.mjs start` failed in sandbox on `mkdir '/data/agent-home/scratch/old-build'`; not needed because zero bugs were found).
- **Date:** 2026-12-30

## Test & Check Status Summary

| ID | Test / Check | Req | Status | Evidence / Notes |
| :--- | :--- | :--- | :--- | :--- |
| T1 | Desktop (`1280×800`) `dvm` Ch 1–3 walk: all 5 fixed names, circle framing, label clearance, no `Snoozing Top Predators` | R1, R2, R3, R5, R9, R10, R11 | PASS | **tried** (`shots1b/dvm-ch1-names/sheet-1.jpg`, `shots1b/dvm-ch2-desk-phone/sheet-1.jpg`, `shots1b/dvm-ch3-desk-tab/sheet-1.jpg`, `shots2/dvm-ch3-desk-no-snooze/sheet-1.jpg`): *Lanternfish* (`20.5 s`, above circle), *Sleeping sperm whale* (`21 s`, below circle on deeper whale), *Sleeping penguins* (`27.5 s`, below circle framing all 3 penguins), *Sleeping leopard seal* (`17 s`, below circle on right floe), *Sleeping orca* (`22.5 s`, above circle) all frame their drawn targets cleanly with zero overlap against HUD, `Time / Belly glow` card, or `Isolume • the light level they follow`; `Snoozing Top Predators` omitted at `18.5 s`; 0 app errors. Also **covered by `tests/episode-animal-names.test.ts` test 1**. |
| T2 | Upright phone (`390×844` + `360×640t`) `dvm` Ch 1–3 walk: *Lanternfish* + *Sleeping sperm whale* + `Snoozing Top Predators`, no other sleepers | R1, R2, R10, R11 | PASS | **tried** (`shots1b/dvm-ch1-names/sheet-2.jpg`, `shots1b/dvm-ch2-desk-phone/sheet-2.jpg`, `shots1b/dvm-ch3-phone/sheet-1.jpg`, `shots2/dvm-ch3-snoozing/sheet-1.jpg`, `shots2/dvm-ch1-smallest/sheet-1.jpg`, `shots2/dvm-ch2-smallest/sheet-1.jpg`): on `390×844`, *Lanternfish* (`20.5 s`) and *Sleeping sperm whale* (`21 s`) both show cleanly below/clear of `Time / Belly glow` card and `Isolume`; *Sleeping penguins* (`27.5 s`) and *Sleeping leopard seal* (`17 s`) omitted; `Snoozing Top Predators 💤` fires at `18 s` (`ch 3 · 17.6 s`) clear of all cards/labels. On `360×640t`, *Lanternfish* is clear and occluded *Sleeping sperm whale* behind top HUD is properly suppressed. Also **covered by `tests/episode-animal-names.test.ts` test 3**. |
| T3 | Landscape phone (`844×390`) `dvm` Ch 1–3 walk: *Lanternfish* + `Snoozing Top Predators`, no sleepers | R1, R10, R11 | PASS | **tried** (`shots1b/dvm-ch1-names/sheet-3.jpg`, `shots1b/dvm-ch2-land/sheet-1.jpg`, `shots1b/dvm-ch3-land/sheet-1.jpg`, `shots2/dvm-ch3-snoozing/sheet-2.jpg`): *Lanternfish* (`20.5 s`) clear above circle; *Sleeping sperm whale* (`21 s`) omitted; `Snoozing Top Predators` circle fires at `18 s` (`ch 3 · 17.6 s`). Also **covered by `tests/episode-animal-names.test.ts` test 4**. |
| T4 | Tablet (`768×1024`) `dvm` spot check: desktop list (*Sleeping penguins*, *Sleeping leopard seal*, *Sleeping orca*), no `Snoozing Top Predators` | R1, R10, R11 | PASS | **tried** (`shots1b/dvm-ch2-tab/sheet-1.jpg`, `shots1b/dvm-ch3-desk-tab/sheet-2.jpg`): *Sleeping penguins* (`27.5 s`, below), *Sleeping leopard seal* (`17 s`, above), and *Sleeping orca* (`22.5 s`, above) all clear of HUD and `Time / Belly glow` card; `Snoozing Top Predators` omitted. Also **covered by `tests/episode-animal-names.test.ts` test 2**. |
| T5 | X-Ray key (`X`) during active animal name in `dvm` (desktop) | R2, R5 | N/A | **tried** (`shots1b/dvm-xray/sheet-1.jpg`) + **N/A — not walkable (traced in Phase 2)**: `dvm` has no X-Ray inspect zoom (`inspectZoomT`), so *Sleeping leopard seal* stays legible; X-Ray zoom suppression guard verified in code at `ts/render/animalNames.ts:110` (`if (inspectZoomT > 0.05 || state.activeSpotlight !== null) return;`). |
| T6 | Break-it: chapter jump `3 → 1`, resize desktop → phone mid-story, pause (`Space`) | R4, R12 | PASS | **tried** (`shots1b/dvm-jump-3-1/sheet-1.jpg`, `shots1b/dvm-resize/sheet-1.jpg`, `shots2/dvm-ch1-pause/sheet-1.jpg`): jump `3 → 1` lets *Lanternfish* fire cleanly again at `ch 1 · 19.0 s`; resizing `1280×800 → 390×844` at `17 s` lets `Snoozing Top Predators 💤` activate at `17.5 s` (`ch 3 · 16.3 s`) while cleanly clearing *Sleeping leopard seal* with zero overlap; `Space` at `20.5 s` freezes *Lanternfish* cleanly (`ch 1 · 20.1 s`); 0 app errors. Also **covered by `tests/episode-animal-names.test.ts` tests 6 & 9**. |
| T7 | Break-it: `1.5×`/`2×` speed spotlight/name non-overlap & 0.5 s gap | R3, R4 | PASS | **covered by `tests/episode-animal-names.test.ts` test 9** (plus live resize spotlight takeover verified in T6 `shots1b/dvm-resize/sheet-1.jpg`). |
| T8 | Fresh-eyes inspection of builder's sheets | R1, R2, R5, R11 | PASS | **tried**: inspected `.reports/shots/20261230-episode-animal-names-check-ui/` (`dvm-ch1/sheet-1.jpg`, `dvm-ch3/sheet-1.jpg`, `dvm-ch3/sheet-5.jpg`) and `...-check-ui-2/` (`dvm-ch2-names/sheet-1.jpg`, `dvm-ch3-orca/sheet-1.jpg`). Out of date due to later commit `e60b4c10`, so all critical states were re-captured fresh on `be9436a4` (28 shots total, all via `shots.mjs --batch`). |
| T9 | Shared-code side-effect check (2 other screens on phone: `brinicle`, open `whale` dive) | R6, R7, Drift | PASS | **tried** (`shots1b/side-brinicle/sheet-1.jpg`, `shots1b/side-dive/sheet-1.jpg`): both render cleanly on phone with zero overlap and 0 app errors. 3 s cooldown in `brinicle` also **covered by `tests/episode-animal-names.test.ts` test 8**. |
| T10 | Screensaver `dvm` clip (`24–32 s`) non-overlap & cooldown reset | R12 | N/A | **N/A — not walkable (traced in Phase 2)**: `ts/screensaver.ts:62-65` defines `dvm` clip `startSec: 24, durationSec: 8` (`24–32 s`, between *Lanternfish* `18.1–18.5 s` and *Sleeping sperm whale* `41.2–41.7 s`, so no name falls in it); `ts/app/screensaver.ts:282` and `ts/app.ts:2233` both reset `animalNameSpotlightCooldownSec = 0`. |
| C1 | Fixed list, cooldowns, spotlight clearing, screen-size rules (`ts/sim/episodeAnimalNames.ts`, `ts/sim/animalNames.ts`, `ts/render/animalNames.ts`, `ts/types.ts`) | R1–R7, R11, R12 | PASS | **tried**: all 5 `dvm` beats match spec windows/targets/phones (`episodeAnimalNames.ts:36-86`); 3 s cooldown & 0.5 s spotlight gap (`data.ts`, `animalNames.ts:16,302`, `runtime.ts:386-398,516,527-528`); `render/animalNames.ts:110` skips drawing while `activeSpotlight !== null` or `inspectZoomT > 0.05`. |
| C2 | Shared pure sleeper positions & 2.5D lanternfish projection (`ts/episodes/dvm.ts`, `ts/render/episodes/polarAbyssal/dvm.ts`) | R9 | PASS | **tried**: `dvmSleepingPredatorPositions()` (`ts/episodes/dvm.ts:43-81`) is used identically by `drawDvmSleepingPredators()` (`ts/render/episodes/polarAbyssal/dvm.ts:81-208`) and `drawAnimalNames()` (`ts/render/animalNames.ts:127-169`); lanternfish uses `projectCreature25d()` (`ts/sim/episodeAnimalNames.ts:159`, `ts/render/animalNames.ts:168`). |
| C3 | Wildlife suppression, encounter spotlights off in `dvm`, `phonesOnly` spotlight, dead `'jellyfish'` removal, lifecycle resets | R7, R8, R10, R12, R13 | PASS | **tried**: `allowAutoNames` & `queueAutoName` (`ts/sim/wildlife.ts:118-121,386`); `lanternfish_counter_illum` & `burglar_alarm` gated to `s.episode === null` (`ts/sim/wildlife.ts:218,340,399,402`); `dvm_sleeping_predators` marked `phonesOnly: true` (`ts/sim/episodeSpotlights.ts:82,358-362`, `episodeUpdate.ts:541`); dead `'jellyfish'` removed (`ts/app/wildlife.ts:84-86`); resets in `simEngine.ts:133,182,303`, `routing.ts:216`, `screensaver.ts:282`, `app.ts:2233` (Nice-to-have `N1`: `ts/app.ts:1308` dive restart omits `animalNameSpotlightCooldownSec = 0`). |
| C4 | PWA offline cache list (`ts/pwa.ts`) | R14 | PASS | **tried**: `/dist/sim/episodeAnimalNames.js` added at `ts/pwa.ts:178`. |
| C5 | Standards & docs sync (`episode-platform-and-ux-spec.md`, `canvas-callouts-spec.md`, `REQUIREMENTS.md`, `README.md`, `runtime-text.catalog.txt`) | R15 | PASS | **tried**: `episode-platform-and-ux-spec.md` §1.8, `canvas-callouts-spec.md` Tier 3b, `REQUIREMENTS.md`, and `tests/fixtures/runtime-text.catalog.txt` updated cleanly; no new shortcuts/controls for `README.md`. |
| C6 | Unit test audit (`tests/episode-animal-names.test.ts`) | R16 | PASS | **tried**: all 8 spec tests + Test 9 (M1 + `1.5×`/`2×`) genuinely assert exact name lists, gaps, `phonesOnly` timing, hero spotlight latency, chapter seek forward/back with stepped verification (S1), catalog ID validation, and `brinicle` 3 s cooldown. |
| C7 | Standards compliance (including builder's unread standards) | R2, R9, R15 | PASS | **tried**: verified `canvas-callouts-spec.md`, `episode-platform-and-ux-spec.md` §1.8, `episode-pacing-and-continuity-spec.md`, `dimensional-rendering-spec.md`, `x-ray-spec.md`; the 2 standards not read in builder's `/check-code` (`high-speed-replay-spec.md`, `episode-soundscape-spec.md`) are untouched by this feature. |
| C8 | Drift hunt on later commit `e60b4c10` and unrequested changes | Drift | PASS | **tried**: `e60b4c10` (`fix(test-mode-clock-missing-labels)`) only adds `settleMomentSeek` / `settleAtTime` for paused `?test=true&t=` frames — harmless to `episode-animal-names`. No unrequested behavior in `c56c501d` or `5c6810be`. |

**Verdict:** PASS

## Brief, Surface Area & Footprint
- **Surface area:**
  - **Affected:** Vertical Migration (`dvm`) chapters 1–3 on desktop (`1280×800`), tablet (`768×1024`), upright phone (`390×844`, `360×640`), and landscape phone (`844×390`); sleeping predator positions & dotted circles; X-Ray zoom hiding names; pause/chapter jump/restart/resize; `dvm` screensaver clip.
  - **Affected (3 s cooldown only):** Open dives and wildlife stories without a fixed list (`brinicle`, `hydrothermal`, `whalefall`, `bubble_net`).
  - **Not affected:** Other 19 stories without wildlife/lists, soundscape/narration timing, rAF smoothness (at most one dotted circle and one word; no sound or smoothness measurement needed), routing/history/saved settings.
- **Browser shots taken:** 28 fresh full-size pictures across desktop, tablet, upright phone (`390×844` & `360×640t`), and landscape phone, all via `shots.mjs --batch` (no custom browser script needed).
- **Footprint check:** Feature commits (`c56c501d`, `5c6810be`) changed **22 files** (`REQUIREMENTS.md`, `rules/standards/canvas-callouts-spec.md`, `rules/standards/episode-platform-and-ux-spec.md`, `tests/episode-animal-names.test.ts`, `tests/fixtures/runtime-text.catalog.txt`, `ts/app.ts`, `ts/app/routing.ts`, `ts/app/screensaver.ts`, `ts/app/wildlife.ts`, `ts/data.ts`, `ts/episodes/dvm.ts`, `ts/pwa.ts`, `ts/render/animalNames.ts`, `ts/render/episodes/polarAbyssal/dvm.ts`, `ts/sim/animalNames.ts`, `ts/sim/episodeAnimalNames.ts`, `ts/sim/episodeSpotlights.ts`, `ts/sim/episodeUpdate.ts`, `ts/sim/runtime.ts`, `ts/sim/wildlife.ts`, `ts/simEngine.ts`, `ts/types.ts`). **13** of those were explicitly named in `DESIGN.md` (*Files Touched*); the other 9 are supporting constants, resets, wiring, and the runtime text catalog.
- **Later commits touching footprint (`c56c501d..be9436a4`):**
  - `e60b4c10 fix(test-mode-clock-missing-labels): implemented` — **harmless** (only settles scene labels for paused `?test=true&t=` frames).
- **Automated baseline (already run on `be9436a4`, code commit `e3f2d91e`):**
  - `npm run typecheck && npm run build && npm test`: **798/798 PASS**
  - `npm run test:ui:built`: **56/56 PASS**

## Requirement Trace (`R1..R16`)

| R# | Requirement (short) | Status | Evidence | Note |
| :--- | :--- | :--- | :--- | :--- |
| R1 | Fixed 5-name list for `dvm` with exact text, targets, windows, phones mode; no Ch 4 names | built | `ts/sim/episodeAnimalNames.ts:36-86` + `shots1b/dvm-ch1-names/sheet-1.jpg`, `shots1b/dvm-ch2-desk-phone/sheet-1.jpg`, `shots1b/dvm-ch3-desk-tab/sheet-1.jpg` | |
| R2 | Plain names, `splash-animal-highlight` visual look (Chewy 18/16 px, dotted `#46c8f5` circle, 3.5 s, fades, above/below, circle fits target) | built | `ts/render/animalNames.ts:31-91`, `ts/sim/animalNames.ts:17-54`, `ts/episodes/dvm.ts:75-80` + `shots1b/dvm-ch1..3` | |
| R3 | One highlight at a time; 3 s between names; no spotlight on; 0.5 s gap after spotlight ends; window `[earliest, latest]`, skipped after `latest` | built | `ts/sim/animalNames.ts:16,302`, `ts/sim/episodeAnimalNames.ts:127-143`, `ts/sim/runtime.ts:516,527-528`, `ts/data.ts` + `tests/episode-animal-names.test.ts` tests 1–4 | |
| R4 | Active name cleared on spotlight start (3 s cooldown) and skipped from drawing while `activeSpotlight !== null` (`Also fixed M1`) | built | `ts/sim/runtime.ts:386-398`, `ts/render/animalNames.ts:110` + `shots1b/dvm-resize/sheet-1.jpg` + test 9 | |
| R5 | Each animal once per story; off-screen suppressed; waits if blocked; hides during X-Ray zoom | built | `ts/sim/episodeAnimalNames.ts:141-143`, `ts/sim/animalNames.ts:307-328`, `ts/render/animalNames.ts:110,152-156,170-174` + `shots2/dvm-ch2-smallest/sheet-1.jpg` | |
| R6 | 3 s break holds everywhere (open dives & stories without a list) | built | `ts/sim/animalNames.ts:16,133,153,162,302` + `tests/episode-animal-names.test.ts` test 8 + `shots1b/side-brinicle/sheet-1.jpg`, `shots1b/side-dive/sheet-1.jpg` | |
| R7 | Fixed list replaces automatic names in `dvm`; encounters keep sound/sparkles/startle/log; other stories unchanged | built | `ts/sim/wildlife.ts:118-121,386` + `tests/episode-animal-names.test.ts` tests 1 & 8 | |
| R8 | Encounter spotlights (`lanternfish_counter_illum`, `burglar_alarm`) off in `dvm` on all screens; sound & sparkles stay; no spotlight > 0.5 s late | built | `ts/sim/wildlife.ts:218,340,399,402` + `tests/episode-animal-names.test.ts` tests 1 & 5 | |
| R9 | Shared pure `dvmSleepingPredatorPositions()` in `ts/episodes/dvm.ts` used by drawing & names; 2.5D lanternfish projection | built | `ts/episodes/dvm.ts:43-81`, `ts/render/episodes/polarAbyssal/dvm.ts:81-208`, `ts/render/animalNames.ts:127-169`, `ts/sim/episodeAnimalNames.ts:159` + `shots1b/dvm-ch1..3` | |
| R10 | `"Snoozing Top Predators"` fires only on phones (`isCompactCanvas`: ≤ 640 px or landscape phone), suppressed on desktop/tablet; key kept (12 keys) | built | `ts/sim/episodeSpotlights.ts:24-25,82,358-362`, `ts/sim/episodeUpdate.ts:541` + `shots2/dvm-ch3-snoozing/sheet-1..2.jpg`, `shots2/dvm-ch3-desk-no-snooze/sheet-1.jpg` | |
| R11 | Viewport matrix (`1280×800` & `768×1024`: 5 names; `390×844`: 2 names + spotlight; `844×390`: 1 name + spotlight) | built | `ts/sim/episodeAnimalNames.ts:100-108` + `shots1b` + `shots2` + tests 1–4 | |
| R12 | Pause, chapter jump forward/back, restart, resize keeps shown set, screensaver clip (`24–32 s`) has no name & resets cooldown (`Also fixed N1`) | built | `ts/sim/episodeAnimalNames.ts:212-229`, `ts/simEngine.ts:133,182,303`, `ts/app/routing.ts:216`, `ts/app/screensaver.ts:282`, `ts/app.ts:2233`, `ts/screensaver.ts:62-65` + `shots1b/dvm-jump-3-1`, `shots1b/dvm-resize`, `shots2/dvm-ch1-pause` | Minor Nice-to-have `N1` at `ts/app.ts:1308` |
| R13 | Dead `'jellyfish'` line removed from `spawnEpisodeWildlife()`; all requested IDs exist in `WILDLIFE_CATALOG` | built | `ts/app/wildlife.ts:84-86` + `tests/episode-animal-names.test.ts` test 7 | |
| R14 | `ts/pwa.ts` includes `/dist/sim/episodeAnimalNames.js` in offline cache list | built | `ts/pwa.ts:178` | |
| R15 | Standards & docs updated (`episode-platform-and-ux-spec.md` §1.8, `canvas-callouts-spec.md`, `REQUIREMENTS.md`, `runtime-text.catalog.txt`) | built | `rules/standards/episode-platform-and-ux-spec.md:43`, `rules/standards/canvas-callouts-spec.md:20`, `REQUIREMENTS.md:282`, `tests/fixtures/runtime-text.catalog.txt:2648` | |
| R16 | Automated tests (`tests/episode-animal-names.test.ts`) cover all 8 spec tests + `Also fixed` M1/S1/S2 | built | `tests/episode-animal-names.test.ts:1-435` (798/798 PASS on `be9436a4`) | |

## Findings

### Must-Fix
none

### Should-Fix
none

### Nice-to-have
- **N1 — Reset `animalNameSpotlightCooldownSec` on dive restart (`ts/app.ts:1308`)**
  - **File:** `ts/app.ts:1308`
  - **What is wrong:** When resetting a dive trip in `ts/app.ts:1308`, `s.animalNames`, `s.highlightedSpecies`, and `s.animalNameCooldownSec` are reset, but `s.animalNameSpotlightCooldownSec = 0` is omitted (unlike `ts/app/routing.ts:216`, `ts/app/screensaver.ts:282`, `ts/simEngine.ts:133,303`, and `ts/app.ts:2233`).
  - **Failure scenario:** Restarting a dive within 0.5 s of a spotlight ending leaves up to 0.5 s of stale spotlight cooldown at the start of the new dive (no practical player impact since wildlife is not encountered in the first 0.5 s at the surface).
  - **Fix:** Add `s.animalNameSpotlightCooldownSec = 0;` on `ts/app.ts:1308`.
  - **Escaped:** `/check-code` (caught `ts/app.ts:2233` as N1, missed `ts/app.ts:1308`).

## Not caused by this feature
none

## The Builder's Pictures
- **Looked through:** `.reports/shots/20261230-episode-animal-names-check-ui/` (`dvm-ch1/sheet-1.jpg`, `dvm-ch3/sheet-1.jpg`, `dvm-ch3/sheet-5.jpg`) and `.reports/shots/20261230-episode-animal-names-check-ui-2/` (`dvm-ch2-names/sheet-1.jpg`, `dvm-ch3-orca/sheet-1.jpg`).
- **Out of date:** All stories (`dvm`, `brinicle`, `hydrothermal`, `whalefall`, `bubble_net`) and non-story screens due to later shared-code commit `e60b4c10`; re-captured fresh on `be9436a4` (28 shots).
- **What we saw:** Builder's `results.md` T3 (`390×844`) had not explicitly confirmed *Sleeping sperm whale* visually on upright phone; our fresh capture (`shots1b/dvm-ch2-desk-phone/sheet-2.jpg` at `21 s`) directly confirmed *Sleeping sperm whale* renders cleanly on `390×844` without overlapping the `Time / Belly glow` card, and our fresh `360×640t` capture (`shots2/dvm-ch2-smallest/sheet-1.jpg`) confirmed it is cleanly suppressed when the deeper whale sits behind the top HUD bar.

## Test Candidates
- None required; `tests/episode-animal-names.test.ts` already covers all 8 spec tests plus spotlight preemption and `1.5×`/`2×` speed runs.

## Proposed Spec Corrections
- None required; `DESIGN.md` matches the shipped implementation accurately.

## Ready-to-Paste Review Row
`| \`/check-feature plans/features/shipped/episode-animal-names http://localhost:37841\` | PASS | 2026-12-30 | Reviewed be9436a4 on 20261230-feature, signed off at be9436a4; Must-Fix: 0; report: plans/code_reviews/20261230_episode-animal-names_feature_check/report.md; deferred: none |`

Signed off: Antigravity (Gemini Neon (Medium)), 2026-12-30, at be9436a4

**/check-feature** · episode-animal-names · Antigravity (Antigravity (Gemini Neon (Medium)))

| Task | Time |
| :--- | --: |
| Plan | 0:46 |
| Build and tests | – |
| Blind walk | 2:45 |
| Spec trace | 0:40 |
| Drift hunt | 0:36 |
| Report | 0:08 |
| **Antigravity in all** | **4:56** |
| Waiting for you | 0:00 |

Night: all good

Night: wrong, G.261230173055: "Vent shrimp!" animal highlight draws over "380°C • 241 atm (No Boil!)" pill in Hydrothermal Vents ch 2 at 844×390 15 s (plans/code_reviews/20261230_fixes_check/G.261230173055-landscape.webp), found with fixes check

## Answers

| Finding | Builder answer | Builder evidence | Vijay | Reviewer: sign-off |
| :--- | :--- | :--- | :--- | :--- |
| G.261230173055: "Vent shrimp!" animal highlight draws over "380°C • 241 atm (No Boil!)" pill in Hydrothermal Vents ch 2 at 844×390 15 s | fixed | `4c3d3951`: two root causes fixed — (1) `ts/renderer.ts:1787` now passes `this._pendingSceneExclusions` (which holds the `"380°C • 241 atm (No Boil!)"` badge from `ts/render/episodes/polarAbyssal/hydrothermal.ts:203`) into `drawAnimalNames()`; (2) `ts/sim/animalNames.ts:229` adds optional `preferredSide` to `pickAnimalNameSide()` and `ts/render/animalNames.ts:214` re-checks active names every frame (flipping to the free side or hiding cleanly if both sides are blocked). Covered by `tests/episode-animal-names.test.ts` test 10. Full tests at `4c3d3951`: `npm run typecheck && npm run build && npm test` **799/799 PASS**, `npm run test:exhaustive -- --unit-only` **158/158 PASS**; live `844×390` `/?episode=hydrothermal&chapter=2&xray=1&test=true` check at `13–17 s` shows zero overlap and 0 app errors. | | ok (`ts/renderer.ts:1787`, `ts/sim/animalNames.ts:229`, `ts/render/animalNames.ts:220-236`; `episode-animal-names.test.ts` 10/10 PASS; fresh `844×390` `hydrothermal` ch 2 `13–17 s` check clear, 0 app errors) |
| N1: Reset `animalNameSpotlightCooldownSec` on dive restart (`ts/app.ts:1308`) | fixed | `4c3d3951`: added `s.animalNameSpotlightCooldownSec = 0;` on `ts/app.ts:1308`. | | ok (`ts/app.ts:1308`) |

Signed off: Antigravity (Gemini Helium (Medium), per Vijay — builder model override), 2026-12-30, at b2af0bf5
