# Feature Check Report: `phone-view`

- **Reviewer:** Antigravity — Gemini Neon (High)
- **Builder:** Claude — Opus 5.6 (per `DESIGN.md` 2b row)
- **Feature folder:** `plans/features/phone-view`
- **Branch / Reviewed commit:** `20261224-phone-view` at `dab1573` (unmerged against day branch `20261223`)
- **Live URL walked:** `http://localhost:8124` (interactive walk & 60 Hz rAF); multi-viewport layout grids via `shots.mjs` on a fresh build of `dab1573` on Antigravity port `8129`
- **Date:** 2026-12-24

**Verdict: `PASS AFTER FIXES`** (4 small, clear Must-Fix findings: `M1`, `M2`, `M3`, `M4`; 3 Should-Fix: `S1`, `S2`, `S3`; 2 Nice-to-have: `N1`, `N2`; zero blocked core checks).

---

## Test & Check Status Summary

| ID | Test / Check | Req | Status | Evidence / Notes |
| :--- | :--- | :--- | :--- | :--- |
| T1 | Phone Story Panel default hidden, Kame badge, `B`/Settings toggle, no captions when hidden, separate phone vs desktop pref across turns (`390×844`, `844×390`, `1280×800`) | `[R1, R2, R5, R19]` | PASS | Live walk on `:8124`: `#app.story-panel-off` default, CC disabled (`Needs Story Panel`), toggle persisted across `390×844` ↔ `844×390`, desktop `1280×800` unaffected; `shots/R2-manta-legacy-pref-phone.jpg` confirms legacy `{"storyPanel":true}` still starts hidden on phone. 0 console/page/network errors. |
| T2 | Tablet (`768×1024`) & Desktop (`1280×800`) Story Panel & layout parity | `[R1, R2]` | PASS | Live walk on `:8124`: both `768×1024` and `1280×800` start with Story Panel ON and full desktop/tablet telemetry cards. |
| T3 | Manta upright (`390×844`, `360×740`): small numbers card, tap expand/shrink, parity, no fact-card bleed-through, ch 3 auto close-up → plankton icon, panel-swap, pause & reduced motion | `[R3, R4, R10, R19]` | PASS | Live walk on `:8124`: `#btn-scene-card` `124×66` at `(252, 112)` (`Speed`/`Caught`/`Clog`, matching full card), no `#fact-popup` bleed; Ch 3 auto-opens `#btn-scene-lens` `248×168` and hides `#btn-scene-card`; Ch 4 leaves `44×44` plankton icon at `(18, 112)` toggling exclusively; clean at `360×740`. |
| T4 | Keyboard, focus & history (`390×844`): `Space` on focused card, `Esc` precedence & focus, URL/Back, chapter jump reset + re-glow, re-entry vs new trip | `[R10, R11]` | PASS | Live walk on `:8124`: `Space` expanded card without pausing; `Esc` closed Settings first, then shrunk card keeping focus on `#btn-scene-card`; `2` shrunk open card; `r` & Atlas re-entry started small. |
| T5 | Sideways (`844×390`, `568×320`): top bar, shrunk Kame (`44×44`), hidden readouts/HR, no captions, X-Ray-gated number cards, heart label hidden + icon (Gannet/Cuttlefish), Gannet ch 1 bird visible at ~9 s | `[R5, R6, R8, R19]` | PASS | Live walk on `:8124` + `shots/R8-gannet-ch1-landscape.jpg`, `shots/R6-R19-gannet-airbags-landscape.jpg`: Kame `44×44`, readouts/HR/panel hidden, cards appear only on `X`, `♥ Heart` in card with heart pill hidden, Gannet bird visible in Ch 1 on `844×390` & `568×320`. (Discovered Manta/Kame corner overlap at `568×320` → `T15` / `M4`.) |
| T6 | Rotation (`390×844` ↔ `844×390`): Barreleye, Manta (spotlight), Orca wave-wash (land ice) refit running & paused; no card re-glow on turn | `[R7, R10, R19]` | PASS | Live walk on `:8124`: Barreleye centered cleanly running and paused with no depth jump; Manta `#btn-scene-card` kept `.scene-panel-btn` (no `.is-hinting`) after turning away & back; Orca Ch 2 land ice and pod refit cleanly. |
| T7 | Step 3 small side cards across all 12 stories (`390×844`, `360×740`): small fields, expand/shrink, glow, replay sign clearance | `[R9, R10, R12]` | FAIL | 11 stories clean (`shots/R9-dolphin-card-open-phone.jpg`, `shots/R9-larvacean-ch1-phone.jpg`, `shots/R12-cuttlefish-open-replay-phone.jpg`), **but** Sailfish Ch 1 (`390×844`, `360×740`) spotlight name tag `Yucatán Pack • 6 Hunters` covers `Small school • split off` (`M2`, `shots/M2-sailfish-phone.jpg`). |
| T8 | Dolphin new layout (`390×844`, `360×740`, `844×390`, `568×320`, `768×1024`, `1280×800`) | `[R14, R18]` | PASS | Thin sand, taller 0.6 m water, bigger animals, signs below small card upright & clear sideways, spotlight circles aligned (`shots/R14-dolphin-leap-phone.jpg`). (Should-Fix: `S2` minor `Heart • steady` corner touch on `CARBONATE MUD BANK · 0.6 M` at `1280×800`, `shots/S2-desktop.jpg`.) |
| T9 | Octopus new layout (`390×844`, `360×740`, `844×390`, `568×320`, `768×1024`, `1280×800`) | `[R15]` | PASS | Octopus fully in view on `568×320` and `844×390` (`shots/R15-octopus-568x320-landscape.jpg`), thin seafloor across all 6 viewports, bigger upright, zero label overlaps. |
| T10 | Cuttlefish new seabed, Ink clearance & 60 Hz rAF (`390×844`, `360×740`, `844×390`, `568×320`, `768×1024`, `1280×800`) | `[R12, R16]` | FAIL | Seabed natural & cached (`100.0%` smooth / `16.8 ms` max vs Atlas `100.0%` / `16.8 ms` at `1280×800`, `shots/R16-cuttlefish-seabed-phone.jpg`), `Ink • Ready` clear of replay signs, **but** at `568×320` Ch 3 14 s `SUCKER-PAD LOCK • 25 ms` covers `Cuttlebone • 78% Gas` (`M1`, `shots/M1-landscape.jpg`). |
| T11 | Coral Spawning upright (`390×844`, `360×740`) | `[R17, R18]` | FAIL | Lower placement and Ch 3 clean on `390×844` (`shots/R17-coral-upright-phone.jpg`), **but** at `360×740` Ch 1 4 s `475 nm Moonlight Cue` overlaps `Moonlight: 475 nm Blue` (`M2`, `shots/M2-coral-phone.jpg`). |
| T12 | Spotlight circles (Electric Ray, Humboldt Squid, Hammerhead) & name-tag card exclusions sideways X-Ray on (Cuttlefish, Iguana, Swordfish) | `[R18, R19]` | PASS | Spotlight circles align on targets (`shots/R18-hammerhead-spotlight-phone.jpg`); spotlight name tags stay clear of side cards on `844×390` and `667×375`. |
| T13 | Attached bug visuals: Gannet Airbags badge (`844×390`, `1280×800`), Orca scale bar (`1280×800`, `768×1024`, `844×390`), Depth view `"≈"` ruler (`390×844`, `360×740`) | `[R13, R19]` | PASS | `Airbags: Compressed` fits inside badge (`shots/R6-R19-gannet-airbags-landscape.jpg`); Orca scale bar sits above Story Panel (`shots/R19-orca-scalebar-desktop.jpg`); Depth `"≈"` sits on the vertical ruler line at both `390×844` and `360×740`. |
| T14 | Shared-code side-effect regression smoke pass: Whale diver & Thresher Shark (`1280×800`, `768×1024`, `390×844`) + Back to Atlas | `[Drift / Baseline]` | PASS | Live walk on `:8124`: Atlas, Whale, and Thresher Shark load cleanly across all three viewports with expected Story Panel defaults and clean Back navigation; 0 errors. |
| T15 (discovered during T5) | Tall landscape side cards vs Kame at `568×320` with X-Ray ON (Manta `HANIFARU TELEMETRY`, Electric Ray `BIOELECTRIC SCOPE`) | `[R5]` | FAIL | At `568×320` X-Ray ON, Manta `HANIFARU TELEMETRY` (`y = 52..276`) sits under Kame (`y = 260..304`), violating `canvas-callouts-spec.md` §2 (`M4`, `shots/M4-landscape.jpg`). |
| T16 (discovered during T7) | Sailfish Ch 3 `TOP VIEW` inset header on `844×390` landscape phone | `[R5, R9]` | PASS | (Should-Fix: `S1` — inset narrows to `110 px` and clips `"TOP VIEW • ±40° SLASH"` to `"TOP VIEW • ±40° SL"`, `shots/S1-landscape.jpg`.) |
| C1 | Compact detection, separate phone Story Panel preference, caption & sideways guards (`settings.ts`, `chatContext.ts`, `voiceDock.ts`, `controllers/hudLayout.ts`) | `[R1, R2, R5]` | PASS | `ts/app/settings.ts:38-52,172-291`, `ts/chatContext.ts:1731,1775`, `ts/voiceDock.ts:969-971`, `ts/ui/controllers/hudLayout.ts:10-16` match spec; corrupt `localStorage` falls back cleanly. |
| C2 | Manta & 12-story side-card system (`mantaPanels.ts`, `sideCards.ts`, `scenePanels.ts`, `hitTest.ts`) | `[R3, R4, R9, R10, R11]` | FAIL | Core 12-story parity, glow/reset, reduced motion, a11y overlays verified (`ts/render/sideCards.ts:41-252`, `ts/ui/scenePanels.ts:14-119`), **but** `ts/render/mantaPanels.ts:29` (`cardH = 224`) & `ts/render/episodesShared.ts:652` (`boxH = 222`) overlap Kame at `568×320` (`M4`). (Also `N1`: `shrinkMantaPanel` ignores auto-opened Ch 3 lens.) |
| C3 | Keyboard, focus, `Esc`/`Space`, history & re-entry (`keyboard.ts`, `bindings.ts`, `app.ts`, `tripState.ts`) | `[R11]` | PASS | `ts/app/keyboard.ts:223-225,302,348`, `ts/app/bindings.ts:109,114`, `ts/app.ts:298,963,2112` implement `Space` card exemption, `Esc` order, focus retention, and `episodeAnchorX`. |
| C4 | Rotation refit (`refitEpisode.ts`, `app.ts`, `simEngine.ts`) & Gannet ch 1 sideways clamp | `[R7, R8]` | PASS | `ts/sim/refitEpisode.ts:31-72` shifts world coords, spotlights, and recomputes full-width scenes cleanly; `ts/episodes/gannetPlungeDive.ts:411-423` keeps bird below top bar on `h <= 500`. |
| C5 | New layouts & perf (`dolphinMudRing.ts`, `octopusLongWatch.ts`, `cuttlefishHypnosis.ts`, `cuttlefishSeabed.ts`, `coralSpawning.ts`, `orcaWaveWash.ts`, `gannetPlungeDive.ts`, `depthColumn.ts`) | `[R12–R19]` | FAIL | Cuttlefish seabed properly cached once per viewport/DPR (`ts/render/episodes/sensoryReef/cuttlefishSeabed.ts:156-171`), Depth `"≈"` on ruler (`styles/10-depth-column.css:148-159`), Gannet badge & Orca scale bar clean; **but** Cuttlefish `SUCKER-PAD LOCK` ignores placed organ pills (`ts/render/episodes/sensoryReef/cuttlefishHypnosis.ts:1381-1433`, `M1`). (Should-Fix: `S1` Sailfish `sailfishTopViewLayout`, `S2` Dolphin Tier 2 pill exclusion.) |
| C6 | Live card exclusions, X-Ray heart-label hiding & spotlight name-tag exclusions (`canvasExclusions.ts`, `hudLayout.ts`, `episodesShared.ts`, `renderer.ts`) | `[R6, R12, R18]` | FAIL | Side-card exclusions & sideways heart-label hiding work (`ts/render/sideCards.ts:168-176`, `ts/render/episodes/sensoryReef/cuttlefishHypnosis.ts:221`, `ts/render/episodes/cetaceanPack/gannetPlungeDive.ts:1100`), **but** `ts/renderer.ts:1686-1691` omits Tier 2 environmental callout rects from `spotlightExclusions`, causing `M2`. |
| C7 | Audit every row of `DESIGN.md` `## Also fixed` against its commit and code | `[R1–R19]` | PASS | All 15 rows verified across commits `ffbdb14`, `9f27788`, `9dd3eba`, `0fe2327` (with residual edge cases captured in `M1`, `M2`, `S2`). |
| C8 | Docs, standards & test coverage audit (`README.md`, `REQUIREMENTS.md`, `rules/standards/*.md`, `DESIGN_TEMPLATE.md`, `tests/`) | `[R20, R21]` | FAIL | `rules/standards/*.md` and `DESIGN_TEMPLATE.md` updated cleanly and `758/758` unit tests pass, **but** `tests/ui/phoneViewContract.ts:81-86` has a resize race that failed `npm run test:ui` (`61/62`, `M3`), and `REQUIREMENTS.md:150,210,221` + `README.md:168` have stale/contradictory text (`S3`). |
| C9 | Later-commit (`0d369c1`) & shared-file side-effect drift hunt | `[Drift / Smoke / Baseline]` | PASS | `0d369c1` (`fix(faster-bug-fix-review): implemented`) is harmless; it introduced `settled(page)` and `{ concurrency: 3 }`, exposing the missing resize wait in `phoneViewContract.ts` (`M3`). |

---

## Brief, Footprint & Baseline Results

### Brief & Known Gaps
- **Acceptance scenes:** `390×844`, `360×740`, `844×390`, `568×320`, `768×1024`, `1280×800` (including new layouts for Dolphin, Octopus, Cuttlefish on desktop too, and Coral).
- **Post-spec `(chat)` decisions applied:** opened side card resets to small on a chapter jump and replays its glow; Step 3 small-card fields, glow & reduced-motion behavior; Depth `"≈"` on ruler line on phones; replay signs below small card (open Cuttlefish card keeps sign beside it); consultation layout/spotlight fixes; rotation moves the story itself; only heart label hidden sideways.
- **Known gaps excluded from findings:** `F1–F7` in `plans/fixes/findings/20261224-phone-view/findings.md`, `zoom-loses-animal-when-turning`, `xray-labels-tight-landscape`, `story-stepper-over-heading-tablet`, Vijay's real-phone check (voice question, long press), and next week's chapter-circle follow-up.

### Footprint Check (`20261223...HEAD`)
- **81 files** changed by `phone-view` commits; **19** of those were already named in `DESIGN.md` §6 (the other 62 cover Step 3 side cards across all 12 stories, rotation refit, consultation layout/spotlight fixes, tests, and findings).
- **Later non-`phone-view` commits touching the footprint (`9ebde0a..HEAD`):** `0d369c1 fix(faster-bug-fix-review): implemented` — **harmless** (touches `README.md`, `rules/skills/build.md`, `rules/skills/verify-build.md`, `tests/ui/smoke.ui.ts`).

### Automated Baseline (`dab1573`)
- `npm run typecheck && npm run build`: **PASS** (0 errors).
- `npm test`: **PASS** (`758 / 758` passing, `0` failed, `125` suites).
- `npm run test:ui`: **FAIL** (`61 / 62` passing, `1` failed):
  - `✖ [interaction] Story Panel switch: off, hold Kame, reload, on; landscape phone panel clears the side card` — `AssertionError: false !== true` at `dist-test/tests/ui/phoneViewContract.js:70:16` (`tests/ui/phoneViewContract.ts:86`) → reported as **`M3`**.

### 60 Hz Smoothness Sample (`1280×800`, live app on `:8124`)
| Screen / State | Sample Length | Smooth Share | Longest Frame | Grade |
| :--- | :--- | :--- | :--- | :--- |
| Comparison baseline — Atlas (`/?test=true`) | 10.5 s (`62` samples) | `100.0%` | `16.8 ms` | Excellent |
| Cuttlefish (`/?episode=cuttlefish_hypnosis&test=true`) | 10.5 s (`62` samples) | `100.0%` | `16.8 ms` | Excellent |

---

## Requirement Trace (`R1..R21`)

| R# | Requirement (short) | Status | Evidence | Note |
| :--- | :--- | :--- | :--- | :--- |
| R1 | Phone/compact rule (`≤ 640` wide or sideways `≤ 500` high); desktop & tablet unchanged | built | `ts/render/hudLayout.ts:74-107`, `ts/app/settings.ts:38-52`; T1, T2 | Verified at `768×1024`, `1280×800`, `390×844`, `844×390` |
| R2 | Story Panel starts hidden on phones; Kame stays; `B`/Settings toggle; no captions hidden; separate phone pref persists across turns | built | `ts/app/settings.ts:43-52,172-280`, `ts/chatContext.ts:1731,1775`; `shots/R2-manta-legacy-pref-phone.jpg` | Legacy desktop `{"storyPanel":true}` still starts hidden on phone |
| R3 | Manta small numbers card (`Speed`/`Caught`/`Clog`, no bars) top-right `y=112`, tap expand/shrink, value parity, ≥44 px button, no fact-card bleed | built | `ts/render/mantaPanels.ts:55-68`, `ts/ui/scenePanels.ts:44-70`; T3 | `#btn-scene-card` `124×66`, values match full card |
| R4 | Manta ch 3 auto close-up → pulsing plankton icon (3–4 pulses, reduced motion still, pause freezes), exclusive panel swap | built | `ts/episodes/mantaRicochet.ts:185-212`, `ts/render/episodes/sensoryReef/mantaRicochet.ts:1043-1049`; T3 | `N1`: `Esc` does not shrink auto-opened Ch 3 lens |
| R5 | Sideways phone (`844×390`, `568×320`): top bar, `44 px` Kame, hidden readouts/HR, no captions, X-Ray-gated number cards | partial | `styles/08-voice-landscape.css:1185-1255`, `ts/render/hudLayout.ts:100-102`; `shots/M4-landscape.jpg` | **`M4`:** Manta (`224 px`) & Electric Ray (`222 px`) cards sit under Kame at `568×320`; `S1`: Sailfish `TOP VIEW` inset clipped on `844×390` |
| R6 | Sideways X-Ray heart label hidden where card shows heart (Gannet, Cuttlefish) + `♥` icon; `x-ray-spec.md` updated | built | `ts/render/episodes/cetaceanPack/gannetPlungeDive.ts:1100`, `ts/render/episodes/sensoryReef/cuttlefishHypnosis.ts:221`, `rules/standards/x-ray-spec.md:86`; `shots/R6-R19-gannet-airbags-landscape.jpg` | Drawn heart still beats; special organs keep labels |
| R7 | Turning refits story (centre, animals, particles, spotlights, wave-wash ice) running & paused; no depth shift | built | `ts/sim/refitEpisode.ts:31-72`, `ts/app/bindings.ts:109`, `tests/refit-episode.test.ts`; T6 | Verified across all 24 stories in unit test + live Barreleye/Manta/Orca |
| R8 | Cape Gannet ch 1 sideways: bird stays below top bar around ~9 s | built | `ts/episodes/gannetPlungeDive.ts:406-423`; `shots/R8-gannet-ch1-landscape.jpg` | Visible on `844×390` & `568×320` |
| R9 | Step 3 small side cards for all 12 stories (fields, tap expand/shrink, no auto-open, value parity; Hammerhead/Orca none upright, Barreleye X-Ray only) | built | `ts/render/sideCards.ts:41-252`, `tests/side-cards-phone.test.ts`; `shots/R9-dolphin-card-open-phone.jpg`, `shots/R9-larvacean-ch1-phone.jpg` | All 12 stories verified; `S1` affects Sailfish Ch 3 inset sideways |
| R10 `(chat)` | Small card ~4 s glow until first tap (reduced motion bright edge), no re-glow on turn/close-up, chapter jump resets & replays glow | built | `ts/ui/scenePanels.ts:18,47-50,84-94`, `styles/01-base-shell.css:113-133`; T4, T6 | Matches Decision Log `(chat)` |
| R11 | Keyboard, focus & history: no history bump, `Esc` precedence + focus retention, `Space` toggles focused card, re-entry vs new trip | built | `ts/app/keyboard.ts:200-232,302`, `ts/ui/scenePanels.ts:97-108`; T4 | `N1`: `Esc` leaves Ch 3 auto close-up alone |
| R12 `(chat)` | Live card size clearance; replay signs below small card upright (open Cuttlefish keeps sign beside); Cuttlefish Ink clear of replay signs | partial | `ts/render/sideCards.ts:161-165`, `ts/render/episodes/sensoryReef/cuttlefishHypnosis.ts:1381-1433`; `shots/R12-cuttlefish-open-replay-phone.jpg`, `shots/M1-landscape.jpg` | **`M1`:** `SUCKER-PAD LOCK • 25 ms` covers `Cuttlebone • 78% Gas` at `568×320` |
| R13 `(chat)` | Depth view `"≈"` break mark on ruler line on phones | built | `ts/ui/depthColumn.ts:360-361`, `styles/10-depth-column.css:148-159`; T13 | Directly on ruler line at `390×844` & `360×740` |
| R14 `(chat)` | Dolphin new layout (all screens incl. desktop): thin sand, taller 0.6 m water, sky, bigger animals, signs & pod placement | built | `ts/episodes/dolphinMudRing.ts:311-323`, `ts/render/episodes/cetaceanPack/dolphinMudRing.ts:757-810`, `ts/render/hitTest.ts:746-757`; `shots/R14-dolphin-leap-phone.jpg` | `S2`: minor `Heart • steady` corner clip on `CARBONATE MUD BANK · 0.6 M` at `1280×800` |
| R15 `(chat)` | Octopus new layout (all screens incl. desktop): visible short sideways, thin seafloor, bigger upright | built | `ts/episodes/octopusLongWatch.ts`, `ts/render/episodes/deepTinyLife/octopusLongWatch.ts:893,1144`; `shots/R15-octopus-568x320-landscape.jpg` | Clean on all 6 viewports |
| R16 `(chat)` | Cuttlefish new low natural seabed (all screens incl. desktop), cached without 60 Hz FPS drop | built | `ts/render/episodes/sensoryReef/cuttlefishSeabed.ts:1-171`, `ts/render/hudLayout.ts:125-129`; `shots/R16-cuttlefish-seabed-phone.jpg` | `100.0%` smooth / `16.8 ms` max at `1280×800` |
| R17 `(chat)` | Coral Spawning lower on upright phones (`390×844`, `360×740`), no label overlap | partial | `ts/episodes/coralSpawning.ts:176-180`, `ts/render/episodes/deepTinyLife/coralSpawning.ts:532-546`; `shots/R17-coral-upright-phone.jpg`, `shots/M2-coral-phone.jpg` | **`M2`:** `475 nm Moonlight Cue` overlaps `Moonlight: 475 nm Blue` at `360×740` Ch 1 |
| R18 `(chat)` | Spotlight circles aligned (5 stories); spotlight name tags clear side cards (12 stories) | partial | `ts/renderer.ts:1686-1691`, `ts/render/sideCards.ts:168-176`, `tests/scene-room.test.ts:65-94`; `shots/R18-hammerhead-spotlight-phone.jpg`, `shots/M2-sailfish-phone.jpg` | Circles & side-card avoidance work, **but `M2`:** Sailfish & Coral spotlight name tags land on Tier 2 callouts |
| R19 | Attached bugs solved (`gannet-airbags-badge-fit`, `orca-scale-bar-dock`, `manta-telemetry-*`, `barreleye-off-centre-*`, `manta-spotlight-*`, `voice-panel-narrow-*`, etc.) | built | `ts/render/episodes/cetaceanPack/gannetPlungeDive.ts:1127`, `ts/render/hudLayout.ts:162-165`; `shots/R6-R19-gannet-airbags-landscape.jpg`, `shots/R19-orca-scalebar-desktop.jpg` | All listed attached bugs verified solved |
| R20 | Docs & standards synced (`README.md`, `REQUIREMENTS.md`, standards, `DESIGN_TEMPLATE.md`) | partial | `rules/standards/*.md`, `plans/episodes/DESIGN_TEMPLATE.md:151`, `REQUIREMENTS.md:150,210,221`, `README.md:168` | `S3`: stale/contradictory lines in `REQUIREMENTS.md` and `README.md` |
| R21 | Automated unit & browser tests cover requirements and `## Also fixed` | partial | `tests/manta-phone-panels.test.ts`, `tests/side-cards-phone.test.ts`, `tests/refit-episode.test.ts`, `tests/scene-room.test.ts`, `tests/ui/phoneViewContract.ts` | **`M3`:** `tests/ui/phoneViewContract.ts:81-86` failed `npm run test:ui` (`61/62`) due to missing resize settle wait |

### `## Also fixed` Audit
All 15 rows in `DESIGN.md`'s `## Also fixed` table were checked against their commits (`ffbdb14`, `9f27788`, `9dd3eba`, `0fe2327`):
- `ffbdb14` (`check-code` M1, M2, S1, S2, S3, S4, S6): commits present and implemented cleanly (`WeakSet` hint tracking, spotlight refit unit test, `.scene-panel-btn` Space exemption, `reducedMotion` on plankton icon, 12-story small-vs-full browser loop, template & comment cleanups).
- `9f27788` (Dolphin layout + S6): verified; minor desktop pill corner touch noted in `S2`.
- `9dd3eba` (Coral upright, Octopus/Cuttlefish thin seabeds, 5 spotlight heights, name tags off side cards, Gannet airbags badge, Orca scale bar): verified; side-card avoidance pushed spotlight badges onto Tier 2 callouts in Sailfish & Coral (`M2`).
- `0fe2327` (Cuttlefish cached seabed + Ink label clear of replay signs): verified (`100.0%` smooth at `1280×800`, Ink clear); `Cuttlebone` still covered by `SUCKER-PAD LOCK` at `568×320` (`M1`).

---

## Phase 3 — Drift Hunt
- **Unrequested behavior:** None beyond agreed `(chat)` decisions in `DESIGN.md` Decision Log.
- **Shared-code side effects:** Shared files touched (`ts/app.ts`, `ts/renderer.ts`, `ts/render/hudLayout.ts`, `ts/render/episodesShared.ts`, `ts/app/settings.ts`, `ts/app/keyboard.ts`, `styles/01-base-shell.css`, `styles/08-voice-landscape.css`). Spot-checked Hero Diver (`whale`) and untouched episode (`thresher_whip`) across `1280×800`, `768×1024`, and `390×844` in `T14`: zero regressions, Story Panel defaults & Back navigation work cleanly. However, `ts/render/hudLayout.ts:93-97` (`landscapePhoneRightCardY`) + `ts/renderer.ts:1686-1691` affect all landscape/spotlight episodes (`M2`, `M4`).
- **Later commits touching footprint:**
  - `0d369c1` (`fix(faster-bug-fix-review): implemented`): **harmless** — increased `smoke.ui.ts` concurrency and added `settled(page)` elsewhere, which surfaced the unguarded `setViewportSize` race in `phoneViewContract.ts` (`M3`).

---

## Findings

### Must-Fix

- **M1 — Cuttlefish Ch 3 `"SUCKER-PAD LOCK • 25 ms"` badge covers `"Cuttlebone • 78% Gas"` on `568×320` landscape phone**
  - **Where:** `ts/render/episodes/sensoryReef/cuttlefishHypnosis.ts:1381-1433`, `ts/render/hudLayout.ts:145-157`
  - **What is wrong:** `drawXrayOrganPills()` only receives `[sideCardRect(ep, w, h)]` as `exclusions`, and `drawCuttlefishKineticBadge()` draws `"SUCKER-PAD LOCK • 25 ms"` at `replayBadgeY(signHud, w, h)` (`Math.max(138, ...)`) without avoiding placed organ pills. With `cuttlefishStageLift` on `568×320`, `"Cuttlebone • 78% Gas"` sits directly behind `"SUCKER-PAD LOCK • 25 ms"`, obscuring almost the entire X-Ray label. Violates `canvas-callouts-spec.md` §1 Tier 3 (*"never overlaps Tier 1 organ pills"*) and §2 Rule 1 (*"transient popups route clear of placed Tier 1 organ pill rects"*).
  - **Repro:** `568×320` · `/?episode=cuttlefish_hypnosis&chapter=3&xray=1&test=true` · 14 s into Ch 3 · `dab1573`.
  - **Expected:** `SUCKER-PAD LOCK • 25 ms` and `Cuttlebone • 78% Gas` do not overlap (`canvas-callouts-spec.md` §1–§2; `DESIGN.md` §1).
  - **Actual:** `SUCKER-PAD LOCK • 25 ms` sits directly on top of `Cuttlebone • 78% Gas`, leaving only `"as"` visible.
  - **Bug picture:** `shots/M1-landscape.jpg` (copied from `.reports/shots/20261224-phone-view-check-feature/M1-landscape.jpg`) — `568×320 · /?episode=cuttlefish_hypnosis&chapter=3&xray=1&test=true · 14 s · dab1573`.
  - **Fix:** Pass the active Ch 3 replay pill and kinetic badge rects in `drawXrayOrganPills()` `exclusions` (or allow `replayPillTopY`/`replayBadgeY` to sit higher on landscape phones where `topInset ≈ 52` instead of clamping to `94`/`138`, and exclude them from organ pill layout).
  - **Escaped:** `check-ui` (checked `Ink • Ready` in `0fe2327`, missed `Cuttlebone` at `568×320`) and unit tests (`tests/sim-hero-divers.test.ts` checks Cuttlefish pills at `390×844` only).

- **M2 — Spotlight name tags cover Tier 2 environmental callouts on upright phones (Sailfish Ch 1 & Coral Spawning Ch 1)**
  - **Where:** `ts/renderer.ts:1686-1691` (with `ts/render/episodes/pelagicHunters/sailfishInvisibleSword.ts:1195-1200`, `ts/render/episodes/deepTinyLife/coralSpawning.ts:532-546`)
  - **What is wrong:** `OceanRenderer` passes `shownCanvasExclusions` (side cards) and `_placedXrayPillRects` (Tier 1 organ pills) to `placeSpotlightBadge()`, but does not pass Tier 2 environmental callout rects. When `shownCanvasExclusions` pushes a spotlight name tag away from the small side card on upright phones, it lands directly on top of the Tier 2 callout:
    1. Sailfish Ch 1 (`390×844` & `360×740`): `"Yucatán Pack • 6 Hunters"` covers `"Small school • split off"` (only `"Sm"` peeks out).
    2. Coral Spawning Ch 1 (`360×740`): `"475 nm Moonlight Cue"` overlaps the bottom of `"Moonlight: 475 nm Blue"`.
  - **Repro:**
    - `390×844` · `/?episode=sailfish_invisible_sword&test=true` · 4 s · `dab1573`.
    - `360×740` · `/?episode=coral_spawning&test=true` · 4 s · `dab1573`.
  - **Expected:** Zero label overlaps in the default small view (`DESIGN.md` §1; `canvas-callouts-spec.md` §2 Rule 1).
  - **Actual:** Spotlight name tags obscure Tier 2 callout pills on both stories.
  - **Bug pictures:**
    - `shots/M2-sailfish-phone.jpg` (copied from `.reports/shots/20261224-phone-view-check-feature/M2-sailfish-phone.jpg`) — `390×844 · /?episode=sailfish_invisible_sword&test=true · 4 s · dab1573`.
    - `shots/M2-coral-phone.jpg` (copied from `.reports/shots/20261224-phone-view-check-feature/M2-coral-phone.jpg`) — `360×740 · /?episode=coral_spawning&test=true · 4 s · dab1573`.
  - **Fix:** Record drawn Tier 2 callout rects on `rctx` per frame (alongside `_placedXrayPillRects`) and include them in `spotlightExclusions` in `ts/renderer.ts:1686-1691`.
  - **Escaped:** `check-ui` (checked side-card overlap, missed collision with Tier 2 callouts after moving the badge) and `tests/scene-room.test.ts` (asserts `shownCanvasExclusions` only).

- **M3 — Unsynchronized `setViewportSize()` race in `tests/ui/phoneViewContract.ts:81-86` fails `npm run test:ui`**
  - **Where:** `tests/ui/phoneViewContract.ts:81-86`
  - **What is wrong:** After `await page.setViewportSize({ width: 390, height: 844 })` (lines 81 & 85), the test immediately presses `'b'` (line 82) and asserts `assert.equal(await isOff(), true)` (line 86) without waiting for the async `window.resize` listener (`syncStoryPanelToScreen`) to settle. Under `npm run test:ui`'s parallel run (`--test-concurrency=2` + `{ concurrency: 3 }`), `phoneViewContract.js:70:16` failed with `AssertionError: false !== true` on our clean baseline run (`61/62`).
  - **Failure scenario:** Running `npm run test:ui` on `dab1573` fails `[interaction] Story Panel switch: off, hold Kame, reload, on; landscape phone panel clears the side card`.
  - **Fix:** Wait for resize settlement (`await settled(page)` from `depthColumnContract.ts`, or `await page.waitForFunction(...)` checking `#app.story-panel-off` / `window.innerWidth`) after `setViewportSize` at lines 76, 81, 83, and 85.
  - **Escaped:** `check-code` (did not flag unawaited viewport resize before key/assertion) and `0d369c1`'s `settled(page)` pattern was not applied to `phoneViewContract.ts`.

- **M4 — Tall landscape side cards (`HANIFARU TELEMETRY`, `BIOELECTRIC SCOPE`) sit under Kame on `568×320` with X-Ray ON**
  - **Where:** `ts/render/mantaPanels.ts:29` (`cardH = 224`), `ts/render/episodesShared.ts:652` (`boxH = 222`), `ts/render/hudLayout.ts:93-97` (`landscapePhoneRightCardY`)
  - **What is wrong:** At `568×320`, `safeTop = 52` and Kame (`44×44`, bottom-right `16 px` margin) occupies `y = 260..304`, leaving `208 px` above Kame. Because `mantaTelemetryCardRect` (`224 px`) and `electricRayTelemetryCardRect` (`222 px`) exceed `208 px`, `landscapePhoneRightCardY()` clamps `safeBottom = Math.max(safeTop + cardHeight, h - 82)` and places the card at `y = 52..276` / `52..274`, putting its bottom-right corner directly underneath Kame. Violates `canvas-callouts-spec.md` §2: *"Tier 4 cards must not sit under Kame."*
  - **Repro:** `568×320` · `/?episode=manta_ricochet&xray=1&test=true` · 4 s · `dab1573`.
  - **Expected:** Side card clears Kame completely (`card.y + card.h <= 260 - 8`).
  - **Actual:** Kame sits over the bottom-right corner of `HANIFARU TELEMETRY` (and `STOMACH FILL` bar).
  - **Bug picture:** `shots/M4-landscape.jpg` (copied from `.reports/shots/20261224-phone-view-check-feature/M4-landscape.jpg`) — `568×320 · /?episode=manta_ricochet&xray=1&test=true · 4 s · dab1573`.
  - **Fix:** Use a compact height (`≤ 200 px`) on short landscape phones (`isLandscapePhone(w, h) && h <= 360`) for Manta and Electric Ray cards (tighter row step or hiding one secondary bar), and update `landscapePhoneRightCardY` to reserve the actual shrunk Kame clearance (`h - 68`).
  - **Escaped:** `check-ui` (missed `568×320` with X-Ray ON on Manta/Electric Ray) and `tests/manta-phone-panels.test.ts` (does not assert Kame clearance at `568×320`).

### Should-Fix

- **S1 — Sailfish Ch 3 `TOP VIEW • ±40° SLASH` inset title clips off the right edge at `844×390`**
  - **Where:** `ts/episodes/sailfishInvisibleSword.ts:324-367`, `ts/render/episodes/pelagicHunters/sailfishInvisibleSword.ts:649`
  - **What is wrong:** Both `sailfishTopViewLayout()` and `drawSailfishTopViewInset()` check `w < 700` instead of `isCompactCanvas(w, h)` / `isLandscapePhone(w, h)`. At `844×390`, `STORY_RESERVE = 172` and `TOP_Y = 258` make `fitH` negative (`-64.7`), shrinking the inset to `FLOOR_W = 110 px` while still painting the wide desktop header `'TOP VIEW • ±40° SLASH'`, clipping the text to `"TOP VIEW • ±40° SL"`.
  - **Repro:** `844×390` · `/?episode=sailfish_invisible_sword&chapter=3&test=true` · 4 s · `dab1573`.
  - **Expected:** Inset header fits inside its box with zero text clipping (`canvas-callouts-spec.md` §2).
  - **Actual:** `"TOP VIEW • ±40° SLASH"` is clipped to `"TOP VIEW • ±40° SL"`.
  - **Bug picture:** `shots/S1-landscape.jpg` (copied from `.reports/shots/20261224-phone-view-check-feature/S1-landscape.jpg`) — `844×390 · /?episode=sailfish_invisible_sword&chapter=3&test=true · 4 s · dab1573`.
  - **Fix:** Use `'TOP VIEW'` whenever `rect.w < 160` (or `isCompactCanvas(w, h)`), and give `sailfishTopViewLayout` a proper landscape-phone branch (using `topInset = 52`, `bottomInset = 24` instead of desktop `TOP_Y = 258`, `STORY_RESERVE = 172`).
  - **Escaped:** `check-ui` (Sailfish Ch 3 landscape not inspected up close) and unit tests.

- **S2 — Dolphin Ch 1 `"Heart • steady"` pill slightly clips `"CARBONATE MUD BANK · 0.6 M"` on `1280×800` desktop**
  - **Where:** `ts/render/episodes/cetaceanPack/dolphinMudRing.ts:762-793`
  - **What is wrong:** In the new desktop Dolphin layout, `drawXrayOrganPills()` runs before `"CARBONATE MUD BANK · 0.6 M"` is drawn and does not exclude its rect; `"Heart • steady"` drops low enough on `1280×800` to clip the top-left corner of `"CARBONATE MUD BANK · 0.6 M"`.
  - **Repro:** `1280×800` · `/?episode=dolphin_mud_ring&test=true` · 4 s · `dab1573`.
  - **Expected:** Tier 1 organ pills and Tier 2 environmental callouts stay clear of each other (`canvas-callouts-spec.md` §2).
  - **Actual:** Red border of `"Heart • steady"` clips `"CA"` of `"CARBONATE MUD BANK · 0.6 M"`.
  - **Bug picture:** `shots/S2-desktop.jpg` (copied from `.reports/shots/20261224-phone-view-check-feature/S2-desktop.jpg`) — `1280×800 · /?episode=dolphin_mud_ring&test=true · 4 s · dab1573`.
  - **Fix:** Compute the Tier 2 `"CARBONATE MUD BANK · 0.6 M"` rect before `drawXrayOrganPills()` and include it in `exclusions` (or shift `lx` slightly right).
  - **Escaped:** `check-ui` (new desktop Dolphin layout in `9f27788`).

- **S3 — Stale/contradictory user-facing docs in `REQUIREMENTS.md` and `README.md`**
  - **Where:** `REQUIREMENTS.md:150, 210, 221` and `README.md:168`
  - **What is wrong:**
    1. `REQUIREMENTS.md:150` still states `"(on upright phones the manta moves left of it in Chapter 3)"`, which `phone-view` removed (`ts/episodes/mantaRicochet.ts`, Decision Log).
    2. `REQUIREMENTS.md:221` still states *"There the conversation panel opens between the dive readouts and the story's side card (176 px from the right edge), so both stay readable"*, but sideways phones now hide dive readouts (`styles/08-voice-landscape.css:1186`).
    3. `REQUIREMENTS.md:210` says *"glows for about 4 s when the story starts, once per story and only until the first tap"*, omitting the agreed chapter-jump reset & re-glow behavior.
    4. `README.md:168` (`Esc` row) omits shrinking an open phone side card/close-up and lists cancelling voice Q&A ahead of closing modals/cards (code order in `ts/app/keyboard.ts:200-226`: menus/modals → shrink open scene panel → cancel active voice Q&A).
  - **Failure scenario:** Readers or future agents relying on `REQUIREMENTS.md` / `README.md` get wrong specs for Manta Ch 3 framing, sideways readouts, card glow resets, and `Esc` precedence.
  - **Fix:** Update those four lines to match shipped behavior (see Proposed Spec Corrections below).
  - **Escaped:** `check-code`.

### Nice-to-have

- **N1 — `Esc` does not shrink Manta's auto-opened Ch 3 filter close-up**
  - **Where:** `ts/episodes/mantaRicochet.ts:198-202`
  - **What is wrong:** When Chapter 3 auto-opens the close-up on an upright phone, `#btn-scene-lens` has `aria-expanded="true"`, yet `shrinkMantaPanel()` returns `false` because `ep.phonePanel` is `null` (intentional per `tests/manta-phone-panels.test.ts:63`), so pressing `Esc` exits the story instead of shrinking the open close-up.
  - **Fix:** Either let `shrinkMantaPanel()` also shrink an auto-opened close-up (`mantaLensShown(ep) >= 0.5`), or note explicitly in `DESIGN.md` that `Esc` leaves the story's own close-up open.
  - **Escaped:** `check-code`.

- **N2 — Outdated comment on `landscapePhoneRightCardY`**
  - **Where:** `ts/render/hudLayout.ts:91`
  - **What is wrong:** Comment cites `h - 82 px` for the old `56 px` Kame button (`44 px` now after `phone-view`).
  - **Fix:** Update alongside `M4`.
  - **Escaped:** `check-code`.

---

## Test Candidates
1. **Cuttlefish `568×320` Ch 3 replay pill vs organ pills (`M1`):** In `tests/sim-hero-divers.test.ts`, assert `layoutXrayOrganPills(cuttlefishXrayPillInputs(...), 568, 320, ...)` has zero overlap with the Ch 3 replay pill and `SUCKER-PAD LOCK • 25 ms` badge rect.
2. **Spotlight badge vs Tier 2 callouts (`M2`):** In `tests/scene-room.test.ts`, assert `placeSpotlightBadge()` given Sailfish Ch 1 `Small school • split off` (`390×844`) and Coral Ch 1 `Moonlight: 475 nm Blue` (`360×740`) rects as exclusions produces zero overlap.
3. **Landscape side-card Kame clearance (`M4`):** In `tests/side-cards-phone.test.ts` and `tests/manta-phone-panels.test.ts`, assert every Tier 4 side card rect at `568×320` satisfies `rect.y >= 52 && rect.y + rect.h <= 320 - 16 - 44 - 8` (never overlaps Kame).
4. **Sailfish `TOP VIEW` inset landscape sizing (`S1`):** In `tests/sim-episodes-late.test.ts`, assert `sailfishTopViewLayout(844, 390)` has `w >= 140` (or matches short-header threshold) and stays inside `[12, 832] × [52, 330]`.
5. **Dolphin desktop Tier 1 vs Tier 2 clearance (`S2`):** In `tests/sim-episodes-late.test.ts`, assert `Heart • steady` pill does not intersect the `CARBONATE MUD BANK · 0.6 M` rect at `1280×800`.

---

## Proposed Spec & Doc Corrections
For Vijay to approve:
1. **`REQUIREMENTS.md:150`:** Remove `(on upright phones the manta moves left of it in Chapter 3)` (stays centred on upright phones per `phone-view` Decision Log).
2. **`REQUIREMENTS.md:210`:** Change `once per story and only until the first tap` → `once per start or chapter jump and only until the first tap (a chapter jump also shrinks an opened card)`.
3. **`REQUIREMENTS.md:221`:** Change `opens between the dive readouts and the story's side card (176 px from the right edge), so both stay readable` → `opens left of the story's side card (176 px from the right edge) with dive readouts hidden`.
4. **`README.md:168`:** Update the `Esc` row to reflect actual precedence: `close any open menu/modal/drawer/fact card/Atlas preview card, shrink an open phone side card or close-up, stop an active voice Q&A answer, exit Cinema Mode, return from a live dive/episode to the Global Expedition Atlas, or zoom out from a regional Atlas cluster to World View`.

---

## Answers

| Finding | Builder: answer | Builder: commit or reason | Vijay | Reviewer: sign-off |
| :--- | :--- | :--- | :--- | :--- |
| M1 | fixed | `8f4b8de`: the "SUCKER-PAD LOCK" sign is left out on sideways phones; the Tentacles label shows the 25 ms. Chosen over moving it: fewer labels. Test: `tests/scene-room.test.ts`, drawn texts | "ok" | ok (8f4b8de; verified 568×320 & 844×390, unit test) |
| M2 | fixed | `8f4b8de`: the name tag is left out on phones (`hideBadgeOnPhones`) for these two, and for "Small School Split Off" and the Sailfish ch 3 tag, which covered the "SLOW-MO REPLAY" sign. The circles stay. Not done as proposed (avoiding every callout): the tags repeat what is on screen | "too many tags, leave them out. I already have a feature request to limit tags to no more than 4 at any time" | ok (8f4b8de; verified 390×844 & 360×740, Decision Log + unit test) |
| M3 | fixed | `cb2f82d`: every size change in this test waits with `settled(page)`. Measured: 5 of 120 checks came too early without it, 0 of 120 with it | no question: test only | ok (cb2f82d; npm run test:ui 62/62 PASS) |
| M4 | fixed | `8f4b8de`: below 344 px of height both cards leave out their last line (188 px high, end at y 240, Kame starts at 260); the Stomach and Lorenzini labels show the same value. Test: every side card on five sideways sizes | "ok" | ok (8f4b8de; verified Manta & Electric Ray at 568×320, unit test) |
| S1 | fixed | `8f4b8de`: on sideways phones the box sits at the bottom center, under the fish, larger, with the full title (short title when narrower than 160 px). This also uncovers the fish on `667×375` and `568×320`, where the box lay over its tail (not in the report). Test: `tests/scene-room.test.ts` | "you can put it in the center bottom here"; "aligns with the side view on the top. so it improves the understanding" | ok (8f4b8de; verified 844×390 & 568×320, Decision Log + unit test) |
| S2 | fixed | `8f4b8de`: "CARBONATE MUD BANK" is left out while X-Ray is on, as upright phones already did; sideways it stands in the sand, clear of the labels. Test: drawn texts | "ok" | ok (8f4b8de; verified X-Ray ON & OFF at 1280×800, unit test) |
| S3 | fixed | `8f4b8de`: the four lines corrected as proposed; the new behavior of M2, M4 and S1 added to `REQUIREMENTS.md` | "ok" | ok (8f4b8de; verified README.md & REQUIREMENTS.md) |
| N1 | disagree | Right as built: `DESIGN.md` Track A says "`Esc` shrinks an open card", meaning what the player opened, and `tests/manta-phone-panels.test.ts` checks it. The story opens this close-up itself; a tap shrinks it. It needs a keyboard on an upright phone to notice | "ok" (to leaving it as it is) | ok, reason holds (DESIGN.md Track A + test + Vijay ok) |
| N2 | fixed | `8f4b8de`: the comment names the 44 px button and the gap. The number stays, because changing it would move every card | no question: comment only | ok (8f4b8de; verified ts/render/hudLayout.ts:91) |

---

## Ready-to-Paste `DESIGN.md` Review Row

`| \`/check-feature plans/features/phone-view http://localhost:8124\` | PASS AFTER FIXES | 2026-12-24 | Reviewed dab1573 on 20261224-phone-view; Must-Fix: 4; report: plans/code_reviews/20261224_phone-view_feature_check/report.md; deferred: none |`

Signed off: Antigravity, Gemini Neon (Medium), 2026-12-24, at 143024b
