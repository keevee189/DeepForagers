# Feature Check Report — `splash-animal-highlight`

- **Reviewer:** `Antigravity (Gemini Neon (Medium))`
- **Built by:** `Antigravity (Gemini Helium (Medium))` (`b4ca581f`, `8404cbd0`, `ba4e9a5d`)
- **Builder's checks:** `/check-code` by `Antigravity (Gemini Neon (Medium))` (`PASS` at `ba4e9a5d`); `/check-ui` on `http://localhost:35745` (`PASS` at `ba4e9a5d`, Must-Fix: `0`, listed: `S1`)
- **Spec:** `plans/features/shipped/splash-animal-highlight/DESIGN.md`
- **Branch / Commit reviewed:** `20261230-feature` at `6ce00d94` (feature commits `14e596b9..ba4e9a5d`; code commit `e3f2d91e`)
- **Live URL walked:** `http://localhost:40789` (own server, stopped at end)
- **Date:** 2026-12-30

## Test & Check Status Summary

| ID | Test / Check | Req | Status | Evidence / Notes |
| :--- | :--- | :--- | :--- | :--- |
| T1 | Open dives (`whale`, `seal`) on desktop (`1280×800`), phone (`390×844`), landscape (`844×390`) | R1, R2, R3, R4, R5, R8, R9, R11 | PASS | **tried** (`shots2/whale-dive/sheet-1..3.jpg`, `shots2/seal-dive/sheet-1..3.jpg`, `extra/whale-6s-active-desktop.png`): `Crabeater seals!`, `Sleeper shark!`, `Orca nearby!`, `Weddell seal!`, `Krill swarm` appear upright in `Chewy` above static dotted `#46c8f5` circles (max 1 active), no old green encounter ring. Observation: on `seal-dive/sheet-2.jpg` (`phone · 8 s`), locked-side `Krill swarm` briefly brushes the bottom border of `Myoglobin ~30% (Blood 65%)` as the diver descends — expected consequence of R9's sticky-side rule. |
| T2 | Click on animal keeps old green ring & opens fact card | R11 | N/A | **N/A — not walkable (traced in Phase 2)** (`ts/app.ts:1837` sets `creature.clickRingTimer = 1.0`, `ts/sim/wildlife.ts:125` decays it, `ts/render/creatures.ts:2585-2589` draws green ring only on `clickRingTimer > 0`). |
| T3 | X-Ray zoom hides animal names & keeps organ pills clear | R10 | N/A | **N/A — not walkable (traced in Phase 2)** (`shots-extra.mjs` pressed `x` which toggled surface skin instead of 2× inspect zoom; verified in code at `ts/render/animalNames.ts:113` `if (inspectZoomT > 0.05 || state.activeSpotlight !== null) return;` and `ts/renderer.ts:1229`). |
| T4 | Cinema mode & Pause/Restart lifecycle | R10, R15 | PASS | **tried** (`extra/whale-after-restart-desktop.png`, 0 errors) + traced (`ts/renderer.ts:604,1230` draws animal names in `_drawPopups` identically to splashes; `ts/app.ts:375,1308,2233`, `ts/simEngine.ts:130,300`, `ts/app/routing.ts:213`, `ts/app/screensaver.ts:279` clear `animalNames`, `highlightedSpecies`, and `animalNameCooldownSec`). |
| T5 | `brine_pool` ch 3 (`Salt shock!`) on desktop, phone, landscape (out-of-date builder shots) | R12 | PASS | **tried** (`shots2/brine-ch3/sheet-1..3.jpg`): `Salt shock!` stays in the splash cleanly on desktop (`4 s`) and phone (`4 s`) with wordless dotted circle target on the shocked eel (`ts/render/episodes/polarAbyssal/brinePool.ts:862-870`), zero overlap with `CH₄ + O₂ → Mussel Symbiosis`, `OCEAN`, `BRINE 165 PSU · 0% O₂`, or `Cutthroat Eel Brine Plunge`. |
| T6 | `cuttlefish_hypnosis` ch 2 & ch 4 (`HYPNOTIZED!`, `INK DECOY!`) on desktop, phone, landscape (out-of-date builder shots) | R12 | PASS | **tried** (`shots2/cuttlefish-ch2/sheet-1..3.jpg`, `shots2/cuttlefish-ch4/sheet-1..3.jpg`, `extra/cuttlefish-ch4-7.5s-desktop.png`, `extra/cuttlefish-ch4-7.5s-phone.png`) + traced (`ts/render/episodes/sensoryReef/cuttlefishHypnosis.ts:1424,1426`): all X-Ray pills (`Cuttlebone • 78% Gas`, `Brain & Nerves`, `Ink • Ready/Fired!`, `Coiled Tentacles`) and `Bottlenose Dolphin Ambush!` spotlight clear on all 3 viewports; both splash badges pass `targetCircle`. |
| T7 | Hero splash words (`SPLASH!`, `WHOOSH!`, `CLICK!`, `Closing in!`, `Ready!`) have no circle | R13 | PASS | **tried** (`shots2/whale-dive/sheet-1..3.jpg`, `extra/whale-xray-zoom-desktop.png`, `extra/whale-cinema-desktop.png`): all hero splashes render with no circle; also **covered by `tests/animal-names.test.ts` test 5**. |
| T8 | Fresh-eyes inspection of builder's sheets | R1–R13 | PASS | **tried**: inspected `.reports/shots/20261229-splash-animal-highlight-check-ui` (`seal-phone/sheet-1.jpg`, `brinicle-phone/sheet-1.jpg`, `whale-dive/sheet-1..3.jpg`, `cuttlefish-ch4/sheet-2.jpg`); all inspected labels/pills clear of feature elements. |
| T9 | Break-it stress test (phone rotation `390×844` ↔ `844×390`, rapid pause/restart) | R4, R8, R9, R10, R15 | PASS | **tried** (`extra/seal-rot-before-phone.png`, `extra/seal-rot-landscape.png`, `extra/whale-after-restart-desktop.png`): 0 console/page errors, no stuck circles, no clipped animal names, no duplicates. |
| T10 | Shared-code side-effect check (2 stories on phone: `brinicle` ch 2, `hydrothermal` ch 2) | Drift / Smoke | PASS | **tried** (`shots2/brinicle-phone/sheet-1.jpg`, `extra/hydrothermal-ch2-phone.png`): `Sea urchin!` and `Vent shrimp!` (both new names) render cleanly above dotted `#46c8f5` circles, clear of chapter circle `2/4` and scene labels. |
| C1 | All 29 animals have `shortName` & `wellKnown` matching spec table | R6 | PASS | **covered by `tests/animal-names.test.ts` test 1** (and sampled against `ts/sim/animalNames.ts:32-38` zone borders `200`/`1000`). |
| C2 | Pure simulation rules (`ts/sim/animalNames.ts`, `ts/sim/wildlife.ts`) | R1, R4, R5, R6, R7, R8, R10, R12, R14, R20 | PASS | **tried** (`ts/sim/animalNames.ts:18-339`, `ts/sim/wildlife.ts:242-400`) + **covered by `tests/animal-names.test.ts` tests 2–9**: max 1 active (`MAX_ACTIVE_ANIMAL_NAMES = 1`), 3 s cooldown (`ANIMAL_NAME_COOLDOWN_SEC`), 3.5 s lifetime (`0.2 s` in / `0.35 s` out), 8 s max wait, wider highlight range (`max(520, viewportWidth * 0.55)`), once per species per dive, spotlight suppression, `DANGER!` kept in `popups` with creature target. |
| C3 | Rendering & collision rules (`ts/render/animalNames.ts`, `ts/render/creatures.ts`, `ts/renderer.ts`, `ts/render/phoneSplash.ts`, `ts/render/episodesShared.ts`) | R1, R2, R3, R8, R9, R10, R11, R12, R13 | PASS | **tried**: `Chewy` 18/16 px (`animalNames.ts:36-38`), 3 px `#071a33` outline, upright static (`animalNames.ts:62-92`), dotted `#46c8f5` 50% opaque `1.6 px` `[1.5, 4]` (`animalNames.ts:30-33`), `computeAnimalCircleRadius >= 24` (`sim/animalNames.ts:41-43`), 2.5D projection (`animalNames.ts:174`), `_flushSceneLabels` precedes `_drawPopups` (`renderer.ts:602-604,1219-1230`), wordless circle synced to actual on-screen splash on desktop & phone (`phoneSplash.ts:264-267`, `episodesShared.ts:895-898`, `renderer.ts:1775-1778`). |
| C4 | All 6 story/danger target words pass `target` / `targetCircle`; hero words pass none | R12, R13 | PASS | **tried**: `DANGER!` (`ts/sim/wildlife.ts:157`), `HYPNOTIZED!` & `INK DECOY!` (`ts/render/episodes/sensoryReef/cuttlefishHypnosis.ts:1424,1426`), `Salt shock!` & `JOLT!` (`ts/render/episodes/polarAbyssal/brinePool.ts:767,855,865` + `ts/sim/episodeUpdate.ts:289,301`), `STOLEN COPEPOD! 🔮` (`ts/sim/episodeUpdate.ts:341`). Off-screen target skips circle while splash still draws (`phoneSplash.ts:264`, `renderer.ts:1777`, `episodesShared.ts:896`). |
| C5 | Lifecycle resets & PWA offline cache list | R15, R16 | PASS | **tried**: cleared in `ts/app.ts:375,1308,2233`, `ts/simEngine.ts:130,300`, `ts/sim/tripState.ts:184,717`, `ts/app/routing.ts:213`, `ts/app/screensaver.ts:279`; world target shifted on refit in `ts/sim/refitEpisode.ts:55-57`; `/dist/render/animalNames.js` & `/dist/sim/animalNames.js` listed in `ts/pwa.ts:116,176`. |
| C6 | Standards & docs sync (`canvas-callouts-spec.md`, `REQUIREMENTS.md`, unread standards) | R17 | PASS | **tried**: `rules/standards/canvas-callouts-spec.md` §1 and `REQUIREMENTS.md` updated cleanly; checked the 4 standards not read in builder's `/check-code` (`episode-pacing-and-continuity-spec.md`, `episode-platform-and-ux-spec.md`, `high-speed-replay-spec.md`, `episode-soundscape-spec.md`) — none touched or violated. |
| C7 | Unit test quality audit (`tests/animal-names.test.ts`) | R18 | PASS | **tried**: all 7 spec scenarios + 2 live-polish scenarios (9 tests total) exist and genuinely assert rarity, priority, no cut-off, off-screen wait/3.5 s/8 s drop, `popups` separation, spotlight suppression, placement/sticky side, wider range/once-per-species, and 3 s cooldown on removal. |
| C8 | Drift hunt on 6 later commits touching footprint | R20 / Drift | PASS | **tried**: all 6 later commits (`962a6ef3`, `c0f8caa0`, `c56c501d`, `5c6810be`, `cf398243`, `e60b4c10`) inspected; harmless or planned extension (`episode-animal-names` `(chat)`). |

**Verdict:** PASS

## Surface Area & Review Limits
- **Can affect:** All 8 open dives (wild animal highlight circles & names, click ring, X-Ray zoom hiding, Cinema mode, pause/restart), stories with target splash words (`cuttlefish_hypnosis`, `brine_pool`, `barreleye_thief`, `orca` `DANGER!`), stories with wild animals (`brinicle`, `hydrothermal`, `whalefall`, `bubble_net`, `dvm`), shared splash rendering (`phoneSplash.ts`, `episodesShared.ts`), and screensaver.
- **Cannot affect:** Audio/narration/soundscape timing, chapter lengths, Atlas routing/history/saved settings, and 60 Hz smoothness (at most 1 extra circle/label per frame).
- **Viewports & budget:** Desktop (`1280×800`) and phone (`390×844` upright, `844×390` sideways); 41 screenshots captured in scratch (32 via `shots.mjs --batch`, including 18 for out-of-date `brine_pool` & `cuttlefish_hypnosis`, plus 9 via `shots-extra.mjs`). **No sound or smoothness measurement** because the change does not touch audio, narration, timing, or heavy per-frame work.
- **Tooling notes:** `shots-extra.mjs` was used only for interactive keyboard/viewport-rotation checks (`x`, `c`, `Space`, `r`, and live `390×844` ↔ `844×390` resize) that `shots.mjs --batch` does not drive. `old-build.mjs start` failed in the sandbox (`ENOENT: mkdir '/data/agent-home/scratch/old-build'`); no unclear regressions needed old-build comparison.

## Brief, Footprint & Later Commits
- **Post-spec decisions `(chat)`:** `plans/features/shipped/episode-animal-names/DESIGN.md` builds on `splash-animal-highlight` (replaces automatic names with fixed lists in stories that declare one such as `dvm`, keeps automatic names + 3 s break in stories without a list, suppresses names during any active spotlight with 0.5 s gap).
- **Known gaps / deferred (non-core):** Vijay's real-phone readability check (`16 px Chewy on bright scene`, Pending); `G.261230111946` (unused `AnimalNameHighlight.color`, N1 listed); `G.261230111947` (`Salt shock!` overlap at `360×640`, S1 listed → fixed in `cf398243`).
- **Footprint check:** Feature commits (`14e596b9..ba4e9a5d`) changed **24 files**; **21** were explicitly named in `DESIGN.md` "Files Touched" (the other 3 are `ts/content.ts` which `DESIGN.md` called `ts/data.ts`, `ts/render/creatures.ts` which `DESIGN.md` named in §1, and `DESIGN.md` itself).
- **Later commits touching footprint:**
  - `962a6ef3` (`docs(splash-animal-highlight): record 2b PASS review rows`): harmless.
  - `c0f8caa0` (`chore(splash-animal-highlight): archive`): harmless.
  - `c56c501d` (`feat(episode-animal-names): implemented`): planned `(chat)` extension for fixed story lists & spotlight suppression; harmless to R1–R18.
  - `5c6810be` (`fix(episode-animal-names): address M1, S1, S2, and N1`): clears active animal name when spotlight starts and skips drawing while `activeSpotlight !== null`; matches `(chat)` decision, harmless to R1–R18.
  - `cf398243` (`fix(brine-pool-small-screen-labels): implemented`): preserved `shockSplash.targetCircle` in `brinePool.ts` and resolved listed S1 `G.261230111947`; harmless.
  - `e60b4c10` (`fix(test-mode-clock-missing-labels): implemented`): test-mode clock label fix in `routing.ts`/`sceneLabels.ts`/`renderer.ts`; harmless.
- **Automated baseline (already run on `6ce00d94`, code commit `e3f2d91e`):** `npm run typecheck && npm run build && npm test` (`798/798` PASS), `npm run test:ui:built` (`56/56` PASS).

## Spec Trace (`R1..R20`)

| R# | Requirement (short) | Status | Evidence | Note |
| :--- | :--- | :--- | :--- | :--- |
| R1 | Animal names leave splash; shown on dotted circle in Chewy | built | `ts/sim/wildlife.ts:242-375`, `ts/render/animalNames.ts:100-231`, `shots2/whale-dive/sheet-1.jpg` | |
| R2 | Font size 18 px desktop/tablet, 16 px phones, 3 px dark outline, upright static | built | `ts/render/animalNames.ts:36-38,62-92`, `shots2/whale-dive/sheet-1..3.jpg` | |
| R3 | Dotted circle: 1.6 px, `[1.5, 4]`, `#46c8f5`, 50% opaque, static, radius ≥ 24 px | built | `ts/render/animalNames.ts:30-33,41-59`, `ts/sim/animalNames.ts:41-43`, `shots2/whale-dive/sheet-2.jpg` | |
| R4 | Max 1 active animal name + 3 s cooldown after disappearing (Phase 2a live polish) | built | `ts/sim/animalNames.ts:18,120-164,299`, `tests/animal-names.test.ts` tests 2, 3, 9 | |
| R5 | Wider highlight range + once per species per dive (Phase 2a live polish) | built | `ts/sim/wildlife.ts:381-399`, `ts/sim/animalNames.ts:99,307,331`, `tests/animal-names.test.ts` test 8 | |
| R6 | All 29 animals have `shortName`, `wellKnown`, and rarity 1–6 (200 m / 1,000 m borders) | built | `ts/content.ts`, `ts/sim/animalNames.ts:32-38`, `tests/animal-names.test.ts` test 1 | |
| R7 | Queueing: ≥ 24 px on screen, rarest/nearest first, never cut off, 8 s drop, no dup text | built | `ts/sim/animalNames.ts:21-22,57-88,165-177,262-338`, `tests/animal-names.test.ts` tests 2–4 | |
| R8 | 3.5 s display (0.2 s in / 0.35 s out), 2.5D tracking, disappears if off-screen | built | `ts/sim/animalNames.ts:19-21,45-55`, `ts/render/animalNames.ts:174-182,216-231` | |
| R9 | Placement above (8 px), else below, else wait; sticky side; horizontal edge clamp | built | `ts/sim/animalNames.ts:191-255`, `ts/renderer.ts:1769,1787`, `tests/animal-names.test.ts` test 7 | Locked side can briefly brush moving hero pills as diver moves (`seal-dive/sheet-2.jpg`) — matches spec |
| R10 | No name on spotlight / X-Ray zoom; no 4-label/splash queue count; Cinema parity | built | `ts/render/animalNames.ts:113,199-200`, `ts/sim/wildlife.ts:396-400`, `ts/renderer.ts:604,1230` | Extended by `episode-animal-names` `(chat)` to also hide during any active spotlight |
| R11 | Old green ring removed on encounter; kept on animal click | built | `ts/render/creatures.ts:2585-2589`, `ts/app.ts:1837`, `ts/sim/wildlife.ts:125` | |
| R12 | Story words & `DANGER!` keep splash + wordless circle (word still shows if target off-screen) | built | `ts/sim/wildlife.ts:157`, `ts/sim/episodeUpdate.ts:289,301,341`, `ts/render/episodes/polarAbyssal/brinePool.ts:767,855,865`, `ts/render/episodes/sensoryReef/cuttlefishHypnosis.ts:1424,1426`, `ts/render/phoneSplash.ts:264-267`, `ts/render/episodesShared.ts:895-898`, `ts/renderer.ts:1775-1778` | |
| R13 | Hero words stay splash-only without circle | built | `shots2/whale-dive/sheet-1..3.jpg`, `tests/animal-names.test.ts` test 5 | |
| R14 | Encounter side effects unchanged (distance, once-per-animal, sound, sparkles, log, startle) | built | `ts/sim/wildlife.ts:125-400` | |
| R15 | Lifecycle sync (pause, chapter jump, new dive, screensaver, refit) | built | `ts/app.ts:375,1308,2233`, `ts/simEngine.ts:130,300`, `ts/sim/tripState.ts:184,717`, `ts/app/routing.ts:213`, `ts/app/screensaver.ts:279`, `ts/sim/refitEpisode.ts:55-57` | |
| R16 | PWA offline cache list includes new compiled modules | built | `ts/pwa.ts:116,176` | |
| R17 | Standards & docs synced (`canvas-callouts-spec.md` §1, `REQUIREMENTS.md`) | built | `rules/standards/canvas-callouts-spec.md`, `REQUIREMENTS.md` | |
| R18 | Unit test suite (`tests/animal-names.test.ts`) proves all 7 spec cases | built | `tests/animal-names.test.ts:1-363` (9 passing tests) | |
| R19 | Real-phone 16 px readability & listed N1/S1 (non-core) | blocked | `DESIGN.md` §4 (`Vijay's real phone: Pending`); `plans/fixes/findings/20261230-splash-animal-highlight/findings.md` | Non-core / real-phone only; S1 already fixed in `cf398243` |
| R20 | Post-spec `(chat)` integration with `episode-animal-names` | built | `ts/sim/wildlife.ts`, `ts/render/animalNames.ts:113,130-165`, `shots2/brinicle-phone/sheet-1.jpg`, `extra/hydrothermal-ch2-phone.png` | |

## Findings
- **Must-Fix:** none
- **Should-Fix:** none
- **Nice-to-have:** none

## Not caused by this feature
none

## The Builder's Pictures
- **Looked through:** `.reports/shots/20261229-splash-animal-highlight-check-ui` — `seal-phone/sheet-1.jpg`, `brinicle-phone/sheet-1.jpg`, `whale-dive/sheet-1..3.jpg`, `cuttlefish-ch4/sheet-2.jpg`.
- **Out of date:** `brine-ch3`, `cuttlefish-ch2`, `cuttlefish-ch4`, `whale-dive`, `seal-phone` (re-captured fresh on `6ce00d94` in scratch).
- **What we saw:** Builder's `seal-phone/sheet-1.jpg` and `whale-dive/sheet-1..3.jpg` matched our fresh captures; our fresh `seal-dive/sheet-2.jpg` (`phone · 8 s`) additionally showed `Krill swarm` brushing the bottom edge of `Myoglobin ~30% (Blood 65%)` due to R9's locked-side rule, and our fresh `brinicle-phone/sheet-1.jpg` and `hydrothermal-ch2-phone.png` confirmed the new species names `Sea urchin!` and `Vent shrimp!` render cleanly.

## Test Candidates
- None required; `tests/animal-names.test.ts` already covers all 7 spec scenarios plus the 3 s cooldown and wider-range / once-per-species live-polish rules.

## Proposed Spec Corrections
- In `plans/features/shipped/splash-animal-highlight/DESIGN.md` under **Files Touched**, update `ts/data.ts` to `ts/content.ts` and include `ts/render/creatures.ts` (already named in §1) for accuracy.

## Ready-to-Paste Review Row
`| \`/check-feature plans/features/shipped/splash-animal-highlight http://localhost:40789\` | PASS | 2026-12-30 | Reviewed 6ce00d94 on 20261230-feature, signed off at 6ce00d94; Must-Fix: 0; report: plans/code_reviews/20261230_splash-animal-highlight_feature_check/report.md; deferred: none; blocked: R19 (real phone) |`

Signed off: Antigravity (Gemini Neon (Medium)), 2026-12-30, at 6ce00d94

**/check-feature** · splash-animal-highlight · Antigravity (Antigravity (Gemini Neon (Medium)))

| Task | Time |
| :--- | --: |
| Plan | 0:49 |
| Build and tests | – |
| Blind walk | 3:52 |
| Spec trace | 0:44 |
| Drift hunt | 0:29 |
| Report | 0:00 |
| **Antigravity in all** | **5:54** |
| Waiting for you | 0:00 |

Night: all good
