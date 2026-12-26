# Independent Feature Check: `text-labels`

- **Feature folder:** `plans/features/text-labels`
- **Reviewed:** `ace2220` on `20261225-text-labels`; the feature's own commits are `05154d7..9fde57b`
- **Live URL:** `http://localhost:37085` (reviewer's own server, built from this worktree)
- **Date:** 2026-12-25, `--interactive=false`: nobody was there to answer, so choices were made by the cautious reading and are named below
- **Reviewer:** Claude, Opus 5.6 (effort not known to me), a new session that built none of it. Builder: Gemini Neon (Medium).
- **How it was watched:** headless Chromium with a stepped clock; every canvas text was logged about ten times a second with its place, fading and the function that drew it. No microphone, no real phone.

**Verdict:** FAIL. Five Must-Fixes, all on the core promise that the texts are calm. M1 needs a new placement rule and probably a word from Vijay, so a full review again afterwards.

## Test & Check Status Summary
The spec's tests have no numbers; they are numbered here in its order (T1-T7), T8 is the builder's smoothness check.

| ID | Test / Check | Req | Status | Evidence / Notes |
| :--- | :--- | :--- | :--- | :--- |
| T1 | Never more than 4 labels, 5 only in a fade, all 24 stories and 8 dives | R2 | FAIL | The manager itself holds: never more than 4 at full strength in 24 stories and 8 dives at `1280×800`. With the scene texts that skip it, blue whale shows 5 for about 7 s, sailfish up to 6 (S1). No automated test walks the chapters (S4) |
| T2 | A label without a lifetime stays 3 s, leaves only for a new one, can come back | R4 | FAIL | Holds for the normal swap (tuna Ram Gills leaves for the badge and returns). Fails where the wording is part of the label's id: labels of 0.1-0.6 s in cuttlefish and gannet (M3) |
| T3 | A badge lives 4 s and waits while all are younger than 3 s | R5 | PASS | Stories: 3.6-4.0 s sampled. Dives: about 3.3 s, see N2. Ring and badge come together |
| T4 | A label's place does not change while it shows, also sideways | R3 | FAIL | M1: `1280×800` and `844×390` |
| T5 | Text changes only between two fixed texts, at most once per chapter | R6 | FAIL | M2 (stuck after the first switch in dives), M3 (back and forth) |
| T6 | Splash messages: place, 3 s, two at most, one or two words, never on a label or panel | R15, R16 | FAIL | Pop-ups last 2.9 s sampled, two at most. Story banners do not follow the rules (M5); some pop-ups cover pills or blink (S7), four are too long (S2) |
| T7 | Browser check at three sizes, and the bugs of spec §5 | R27 | PASS | Barreleye badge: no side swap from 67.1 to 70.9 s. `isAcrossPanel()` now tests the segment against the panel. Hammerhead: message and label agree. The sideways hop is judged in T4 |
| T8 | Smoothness | all | PASS | After all recordings had ended, 9 s each at `1280×800` with X-Ray: tuna 98.4 % (longest frame 99.9 ms), octopus 98.8 %, Atlas 99.2 and 99.4 %. Not throttled this time; not a real phone |
| C1 | Build order, footprint, spec fidelity | R1, R26 | FAIL | 63 files; `mobile-panels` was merged first. Steps 3, 5 and 7 of spec §6 are only partly done (S1, M5, M4) |
| C2 | State: pause, rotation, X-Ray switch, replay, chapter jump | R23 | FAIL | Pause for 10 s, `390×844` ↔ `844×390` and X-Ray off/on are clean. Dives keep old label state over a jump and a replay (M2) |
| C3 | Standards, `REQUIREMENTS.md`, `AGENTS.md` | R28 | PASS | Updated in the same change; one stale number (N1). Two sentences describe what the app does not do yet; true once M1 and M4 are fixed |
| C4 | Tests of the feature | R30 | FAIL | S4, S3 |
| C5 | Offline and font files | R18 | FAIL | Chewy is there, preloaded and precached; the cache name was not raised (S5) |
| C6 | Automated baseline | all | PASS | Coordinator's run at `ace2220`: 793/793; browser suite 60/62. I ran the two red ones alone on a copy of `9fde57b`: both pass there, so a later commit turned them red, not this feature |

## Brief, footprint and later commits
- **Brief:** at most four calm labels with fixed places and fixed words; changing numbers only in panels and at most twice a second; pop-ups and banners become one kind of short splash message. Judged with the later decisions in the Decision Log: 3 s, two at a time, `150` / `130 px`, 32 / 22 px, signs at the bottom, labels near their target.
- **Footprint:** 63 files in `05154d7..9fde57b`.
- **Later commits** (all `chapter-circle`): `3924867`, `d6f8493`, `2545021`, `01e27dc`, `86ba152`, `1d71e8d`, and records. None touches `ts/render/`, `ts/renderer.ts` or `ts/sim/`. Labels and splash messages stay clear of the chapter circle and Kame in every picture taken. They broke no requirement here.
- **The two red browser tests** ("Story-Archive ghost pill", "Top bar: back, story icon") belong to `chapter-circle`; the exact commit was not looked for.

## Requirements

| R# | Requirement | Status | Evidence |
| :--- | :--- | :--- | :--- |
| R1 | Built after `mobile-panels` | built | `mobile-panels` is in the history before `05154d7`, and its panels are used |
| R2 | At most 4 labels, 5 only during a fade | partial | Manager: at most 4 at full strength in all 24 stories and 8 dives. Not counted: scene texts in S1; blue whale has 5 from about 6.8 to 13 s |
| R3 | Fixed places; others do not move | partial | M1; `ts/render/sceneLabels.ts:565-594` decides the place anew each frame |
| R4 | 3 s minimum, least important leaves, may return | partial | Works in tuna, octopus, coral, sailfish. Broken by labels that change id: gannet, cuttlefish, larvacean at 89.4 s (M3) |
| R5 | Badge lives its own 4 s; ring and badge wait together | built | 3.6-4.0 s in the stories, about 3.3 s in dives (N2); `ts/renderer.ts:1607` holds the timer until a slot opens |
| R6 | Fixed texts, a rare switch, never back and forth | partial | M2 and M3 |
| R7 | Changing labels that repeat a panel are gone | built | No label drawn by the manager changed a number in 24 stories and 8 dives |
| R8 | Interesting values moved to panel rows | built | Seen: tuna "Heart: ram-fed", hammerhead "Heart / Core", ray "Voltage / Battery Charge" (`shots/M2-desktop.jpg`, `shots/M5-phone.jpg`). The other rows were not compared one by one |
| R9 | Trivial changing labels dropped | built | None of them appeared in the 24 recorded stories |
| R10 | Pop-ups kept as they are | built | Seen: "SEABED TOUCHDOWN!", "Closing in!", "STOLEN COPEPOD!", "Porpoise Splash!" |
| R11 | Pop-ups shortened as agreed | partial | The table's texts match in the code; four long ones are left (S2) |
| R12 | Pop-ups dropped as agreed | built | The chapter headlines and body facts are gone from `ts/ui/episodeChapterStory.ts` and `ts/divers.ts` |
| R13 | Slow-motion and what-if pop-ups become signs | built | Both now go through `drawReplayPill()` (read in the code) |
| R14 | Banners become splash messages with the agreed words | partial | Words match in the stories recorded; they are not timed or placed like splash messages (M5) |
| R15 | One or two words, 3 s, two at a time, a third waits | partial | Pop-ups: about 2.9 s sampled, two at most, queue works. Banners: 0.1 to 35 s (M5) |
| R16 | Top `150` / bottom `130 px`, centered, clear of HUD, labels, panels | partial | Desktop is right at (640,150). On `390×844` the small panel covers the end of "GILLS SHUT!" and "LOCKED ON!" (`shots/M5-phone.jpg`). Leatherback's catch messages cover its own pills (S7) |
| R17 | Chewy, ice blue, dark edge, 4° tilt, calm with reduced motion | built | Seen in `shots/M6-desktop.jpg`; reduced motion shows it without tilt |
| R18 | Font file, license, preload, offline | partial | `fonts/chewy-latin.woff2`, `fonts/CHEWY-LICENSE.txt`, `index.html`, `ts/pwa.ts:35`; cache name unchanged (S5) |
| R19 | Mode signs at the bottom center, no extra facts, not counted | built | At (640,700) on `1280×800` in ray, coral, dolphin, squid; "1.0× REAL SPEED" without facts |
| R20 | Panel numbers at most twice a second | partial | Left card and small phone cards hold it; the stories' big side cards do not (M4) |
| R21 | Panels win; a blocked place closes | built | Labels stayed clear of open panels, story panel and Kame at three sizes; the banners are in M5, the unmanaged texts in S1 |
| R22 | Agreed order for the eight animals | built | `XRAY_PRIORITY_ORDER` in `ts/render/sceneLabels.ts` matches spec §4; tuna, octopus, coral, dolphins, squid and larvacean behave so |
| R23 | Reset on story, chapter, replay, resize, X-Ray; pause keeps all | partial | Good in stories. Dives have no chapter or trip in the key, `ts/renderer.ts:665` (M2) |
| R24 | 2× look: no label changes place | partial | Tuna at 2×: Ram Gills goes from (785,285) to (661,450), onto the animal (M1) |
| R25 | Labels stay near their target (chat, 2026-12-25) | built | Within 200 px of the anchor by `ts/render/sceneLabels.ts:573`; the way it is done causes M1 |
| R26 | Used everywhere, old code removed | partial | S1 and S3 |
| R27 | Open bugs of spec §5 | partial | F1 and F5 fixed, hammerhead agrees with itself; labels still hop sideways: 40 times in gannet, 24 in blue whale at `844×390` (M1, some are camera cuts) |
| R28 | Standards and requirements in the same change | built | `canvas-callouts-spec.md`, `x-ray-spec.md`, `high-speed-replay-spec.md`, `DESIGN_TEMPLATE.md`, `REQUIREMENTS.md:282`, `AGENTS.md`; one slip (N1) |
| R29 | Dropped facts that nothing tells are listed for Vijay | missing | No such list in `DESIGN.md` or its Decision Log (S6) |
| R30 | Tests named in the spec | partial | `tests/scene-labels.test.ts` uses made-up labels only (S4) |
| R31 | Recording before and after, compared per story | partial | The builder's record gives totals; no positions, no list per story, dives at four frozen moments (S4) |
| R32 | "GILLS SHUT!" only when the gills are shut | built | Label turns to "Gills: SEALED" at 34.4 s and the message starts at 34.4 s, until 37.2 s |

## Findings

### Must-Fix
- **M1 — Labels jump to another place while they show**
  - **Where:** `ts/render/sceneLabels.ts:565-594` (`resolveLabelPos`), used for showing labels and, after them, for leaving ones.
  - **What is wrong:** the place is chosen again in every frame, without memory. Once a label is more than 200 px from its organ it moves to a spot beside it, and back again under 200 px. A leaving label meets its successor in the same slot, so it always jumps aside while it fades, often onto the animal.
  - **Failure scenario:** the blue whale opens its mouth and three labels change places within a second; at every badge swap an old label hops across the body.
  - **Repro:** `1280×800`, `?episode=blue_whale_gulp&xray=1`, chapter 2, about 43.0-43.8 s. Expected (R3, spec §2 rule 3): places stay, measured from the animal. Actual: Car-Sized Heart (664,483) → (630,354), Jawbone (743,319) → (629,471), Jaw Drops (695,464) → (865,363). Orca chapter 1, 13.2-14.4 s: "90% Underwater Ice Apron" wanders from (840,424) to (539,434). Tuna chapter 3: Ram Gills (788,276) → (645,416) in one step when the badge comes.
  - **Pictures:** `shots/M1-desktop.jpg` (before, after), `shots/M1-orca-desktop.jpg` (before, after)
  - **Fix:** choose the place once, when a label enters, as an offset from the animal or the target, and keep it until it leaves; a leaving label fades where it stood. If the place becomes impossible, fade out and enter again. Vijay's later wish to keep labels near their target can decide the first choice; it does not need a new one each frame.
  - **Escaped:** `check-code`, `check-ui`, and the missing test T4.
- **M2 — In dives a label keeps the wrong text for the rest of the dive**
  - **Where:** `ts/render/sceneLabels.ts:428` (one switch ever) with `ts/renderer.ts:665` (the key of a dive has no chapter or trip).
  - **What is wrong:** "once per chapter" became "once per dive", and a replay or chapter jump does not reset it. The label then contradicts the panel and the animal.
  - **Failure scenario:** a child reads "Blood: Core Only" on a seal that is breathing at the surface.
  - **Repro:** `1280×800`, `?diver=seal&xray=1`, wait 31 s, press `4`, wait 20 s. Expected (R6, R23): "Blood: Full Flow", as with `&chapter=4` opened directly. Actual: "Blood: Core Only" at 0 m. Tuna: after `R` the label says "Heart (ambient cold)" beside the panel's "Heart: ram-fed". Sperm whale: "Spermaceti • Cooled" from 16 s on, also at the surface.
  - **Pictures:** `shots/M2-desktop.jpg` (tuna, label against panel)
  - **Fix:** put chapter and trip number into the dive's key, and allow the switch again per chapter. Where the state itself returns within a chapter, show the true text or withdraw the label.
  - **Escaped:** `check-code`, `check-ui`, a test with a dive's key.
- **M3 — Labels flip back and forth within tenths of a second**
  - **Where:** `ts/render/episodesShared.ts:248`: the id is taken from the label's words, so another wording is another label and escapes the 3 s and the one-switch rule.
  - **What is wrong:** two wordings of one organ replace each other as the pose changes.
  - **Failure scenario:** the strike, the moment to watch, has two tentacle labels trading places.
  - **Repro:** `1280×800`, `?episode=cuttlefish_hypnosis&xray=1`, 61.8-67.9 s: "Coiled Cheek-Pouch Tentacles" and "Ballistic Tentacles • 25 ms" swap five times, once after 0.1 s. Gannet, 38-52 s: "Chest Airbags: INFLATED" and "Airbags: CUSHIONING". Mantis shrimp, 68.4-68.8 s: "Meral Saddle Spring" and "Saddle Latch Locked". Expected (R4, R6): each text at least 3 s, never back and forth.
  - **Pictures:** `shots/M3-desktop.jpg` (65.9 s and 66.5 s)
  - **Fix:** give each organ a fixed id in the story's code, and let the manager do the one switch.
  - **Escaped:** `check-code`, `check-ui`, a test over the real stories.
- **M4 — Numbers in the stories' big side cards still change every frame**
  - **Where:** the cards draw live values directly, e.g. `ts/render/episodes/sensoryReef/hammerheadBreathHold.ts:72-107`; `ts/ui/panelCadence.ts` is used only in `ts/render/sideCards.ts:342` and `ts/ui/controllers/hud.ts`.
  - **What is wrong:** 10 to 11 changes in a second, the limit of the sampling, in hammerhead, electric ray, manta, cuttlefish, mantis shrimp, gannet, iguana, swordfish and orca. The spec's record says "at ≤ 2 Hz".
  - **Failure scenario:** `ΔT` in the hammerhead card is unreadable while it runs.
  - **Repro:** `1280×800`, `?episode=hammerhead_breath_hold&xray=1`, watch "Water" and "ΔT" during the plunge. Expected (R20, Q8): at most two changes a second. Actual: 11. Manta does the same on `390×844`. No picture: it is a matter of timing.
  - **Fix:** send every changing number of these cards through the same throttle; drawings stay smooth.
  - **Escaped:** `check-code`, and the builder's recording, which did not measure cards.
- **M5 — Story banners ignore the rules for splash messages**
  - **Where:** `ts/render/episodesShared.ts:845` (`drawCuttlefishKineticBadge`) calls `drawFrameSplash` with no obstacles, no lifetime and no queue; used e.g. at `sailfishInvisibleSword.ts:1202`, `electricRayBattery.ts:1053-1069`, `cuttlefishHypnosis.ts:1415-1419`, `mantisShrimpStrike.ts:1395-1417`, `swordfishBulletTime.ts:914`, `brinePool.ts:797`.
  - **What is wrong:** they stay as long as the scene's condition holds, and lie under panels.
  - **Failure scenario:** "NO FLINCH!" hangs over the sailfish for 35 s, longer than any label.
  - **Repro (time):** `1280×800`: NO FLINCH! 34.8 s, LOCKED ON! 14.5 s, ZAP! 11.4 s, HYPNOTIZED! 11.3 s, LOCKED! 10.2 s, LOADED! 5.9 s; HIT ONE! comes back for one frame at 80.7 s. Expected (R15): 3 s.
  - **Repro (place):** `390×844`, `?episode=hammerhead_breath_hold&xray=1&chapter=2`, 5 s; `?episode=electric_ray_battery&xray=1`, about 14 s. Expected (R16): clear of panels. Actual: the small panel covers the last letters. `844×390`: INK DECOY! lies on the badge "Bottlenose Dolphin Ambush!" at 94.0 s.
  - **Pictures:** `shots/M5-phone.jpg` (both phone cases), `shots/M6-desktop.jpg` (NO FLINCH! long after its start)
  - **Fix:** as spec §6 step 5 says: one `addPopup()` when the thing happens, so that place, 3 s and queue come with it.
  - **Escaped:** `check-code`, `check-ui`, and a missing test of a banner's lifetime.

### Should-Fix
- **S1 — Many scene texts still skip the four places**
  - `drawOctopusEnvLabel` (`ts/render/episodes/deepTinyLife/shared.ts:69`) is the only such helper that asks the manager. Direct texts remain in `blueWhaleGulp.ts:894`, `bubbleNet.ts:672`, `brinePool.ts:864-921`, `hydrothermal.ts:198`, `dvm.ts:512`, `barreleyeThief.ts:463,469`, `orcaWaveWash.ts:350,1145`, `dolphinMudRing.ts:783`, `humboldtSquidDoubleLife.ts:647,786`, and sailfish's own `drawSailfishEnvLabel`.
  - **Failure scenario:** they are not counted and collide. `844×390`, `?episode=dvm&xray=1`, chapter 3: the badge "Phantom Seafloor Echo" lies under a banner with the same words. Blue whale says "25 m ≈ 2 school buses" twice.
  - **Pictures:** `shots/S1-landscape.jpg`
  - **Fix:** send those that count under Q6 through the manager and drop the doubles; list for Vijay which ones count as part of a drawing. **Escaped:** `check-code`, `check-ui`.
- **S2 — Four pop-ups keep a long text**
  - `ts/sim/wildlife.ts:336` "Red sniper-beam Dragonfish! 🔴" (the spec drops it). `ts/sim/heroSurface.ts:188-193` "100% Oxygen! Ready! 💨" and "WHOOSH! 45° Spout! 💨", and `ts/divers.ts:1144` "Crisp Arctic Breath! 💨": in no list of the spec, more than two words. The last three were seen in the sperm whale and narwhal dives.
  - **Fix:** drop the first; "WHOOSH!" for the spout; ask Vijay about the other two. **Escaped:** `check-code`.
- **S3 — Old placement code lives on only for its tests**
  - `ts/render/hudLayout.ts:492` (`placeSpotlightBadge`) and `:650` (`placePopupCallouts`) have no caller in `ts/`. `sim-hud-xray`, `side-cards-phone` and `scene-room` tests still call them, so they guard code nobody sees, and the real placement less than it seems.
  - **Fix:** remove both and point these tests at the manager and `drawFrameSplash`. **Escaped:** `check-code`.
- **S4 — The tests and the comparison that the spec promised are missing**
  - `tests/scene-labels.test.ts` never walks a real story or dive, and nothing tests a moving anchor, a leaving label, a dive's key, a banner's lifetime or the big cards. The recording has no positions and no list per story, the spec's guard against its "main risk". M1-M5 all pass the present tests.
  - **Fix:** see *Test candidates*; add the list per story to the record. **Escaped:** `check-code`.
- **S5 — The offline cache name was not raised**
  - `ts/pwa.ts:7` is `deepforagers-shell-v176` before and after, although new files joined the precache list at `:35`. Failure scenario: a returning visitor may keep the old set, and offline lacks the Chewy font. Read in the code, not tried. The same as S1 of the `mobile-panels` report.
  - **Fix:** raise it once for this branch. **Escaped:** `check-code`.
- **S6 — No list of dropped facts for Vijay**
  - Spec §4 and Track B ask for the facts that neither card, story panel nor narration tells. `DESIGN.md` has none, and does not say that there are none.
  - **Fix:** add the list, or the sentence that it is empty and how that was checked. **Escaped:** `check-code`.

- **S7 — Some pop-ups cover other texts, or blink**
  - `drawFrameSplash` (`ts/render/episodesShared.ts:661`) picks top or bottom anew in every frame and does not know the pills of `ts/render/heroOverlays.ts:95-105`.
  - **Repro:** `1280×800`, `?diver=leatherback&xray=1`, first catch at about 83-85 s. Expected (R16): clear of labels. Actual: "Caught Lion's Mane Jellyfish (1/3)!" lies on "Core up to +18°C vs sea" and "Jellies today"; so did the other two catches. "Spiky throat locks it!" also stands there twice, as pill and badge.
  - **Blinking:** in one recording each, Weddell seal's "Bubble Flush!" went on and off three times within 1 s (53.2-53.9 s), beaked whale's first "Caught" message twice (72.4-75.3 s), while a label passed below. The moments differ from run to run; a second try did not show it.
  - **Pictures:** `shots/S7-desktop.jpg`
  - **Fix:** give the pills to `_drawPopups` as obstacles, and keep a message's place once it is chosen. **Escaped:** `check-ui`, a test over the dives.

### Nice-to-have
- **N1 — A stale number in `AGENTS.md`**
  - The line on `canvas-callouts-spec.md` (`AGENTS.md:18`) says splash messages last 1 s; decided and built are 3 s. **Fix:** say 3 s. **Escaped:** `check-code`.
- **N2 — Badges in dives are shorter than 4 s**
  - `ts/data.ts:1881` has `SPOTLIGHT_DURATION_SEC = 3.5`, older than this feature; stories set 4.0. Sampled in the recordings: 3.2-3.4 s. Spec §2 rule 7 and the tests say 4 s. **Fix:** make it 4.0, or write 3.5 s for dives into the spec. **Escaped:** `check-code`.

## Drift hunt
- **Unrequested behavior:** none found beyond the logged live-polish decisions.
- **Shared code:** `ts/render/sceneLabels.ts` and `drawFrameSplash` serve all 32 experiences; that is why M1 shows in so many.

## Not checked
- **X-Ray off** over whole chapters: only single moments, no recording.
- **`1280×800`** with X-Ray was recorded for all 24 stories and 8 dives, 140 s each. **`844×390`:** 15 of 24 stories, no dives. **`390×844`:** 13 of 24 stories and 8 dives, 70 to 110 s, so not their last chapters.
- R8 and R12 row by row, and whether each dropped fact is told elsewhere.
- A real phone: touch and smoothness.
- Pictures lie only in this report's folder, not also in `.reports/`, because I was to keep to this worktree.

## Test candidates
- **M1:** give the manager one label whose anchor goes from 150 to 250 px and back; the place relative to the anchor's animal must not step. A replaced label's place in its fade equals its last place.
- **M2:** a dive with chapter 1 → 4 and with a replay: label text equals the text requested.
- **M3:** walk every story at 0.1 s: no label id or text shows for less than 3 s unless its chapter ends, and none returns to an earlier wording in a chapter.
- **M4:** draw each side card for 10 s: each number changes at most twice in any second.
- **M5, S7:** walk every story and dive: every splash message lasts 3.0 s ± 0.1 and hits no panel at the three sizes.
- **S1:** count all scene texts, not only the manager's, in the walk of M3.

## Proposed spec corrections (for Vijay to approve)
- §2, *Pop-ups*: "for about 1 second … only one shows at a time" → "for 3 seconds; at most two at a time, a third waits up to 2.5 s".
- §2 rule 3, add: "A label near its target (decision of 2026-12-25) chooses its place once, when it enters, and keeps it until it leaves."

## Answers
| Finding | Builder: answer | Builder: commit or reason | Vijay | Reviewer: sign-off |
| :--- | :--- | :--- | :--- | :--- |
| M1 | fixed | `29aa9d0`: `SceneLabelManager` locks `placeMode` (`slot`/`local`) and local offset on entry; exiting/fading labels stay at `(lastLx, lastLy)`. Added regression test in `tests/scene-labels.test.ts` Round 2: `3beeb66` uses a constant nominal width in `computeFixedSlots` (144 desktop / 112 compact) instead of `maxBw` so other labels' widths never shift the 4 slots | "yes please" | open: far better (labels stepping more than 22 px within 0.1 s, all 32 scenes on desktop: 423 before, 50 now), but the four places themselves still jump. See *Round 1*, M1 Round 2: open: only the tuna on a sideways phone, see *Round 2*. Other single jumps and short blinks: accepted by Vijay ("minor 1 sec violation of these labels, it is fine") After round 2: ok at 6b0e4b8, see *After round 2* |
| M2 | fixed | `29aa9d0`: dive `_activeSceneCtxKey` now includes chapter `0..3` (from `DivePhase`) and trip (`state.breathCount`); `SceneLabelManager` resets on time rewind (`nowSec < _lastNowSec - 0.05`). Added regression test | "yes please" | ok: seal, sperm whale, Weddell seal and narwhal after key `4`, tuna after `R`: true text. The new key causes S8 |
| M3 | fixed | `29aa9d0`: added optional stable `id` to `XrayOrganPillInput`, `drawXrayOrganPills`, and `renderLabelPills`; set stable IDs on alternating ternary labels (`meral_saddle`, `brain_nerves`, `tentacles`, `ink_sac`, `airbags`, `lungs`, `warm_eye`, `blood_flow`, `tusk`). Added regression test | "yes please" | ok: cuttlefish, gannet and mantis shrimp no longer swap wordings back and forth |
| M4 | fixed | `29aa9d0`: wrapped `drawFull` inside `drawSideCard()` (`ts/render/sideCards.ts`) so numeric `fillText` calls inside every story's big side card throttle to ≤ 2 Hz via `canvasPanelCadence`, keeping gauges/waveforms smooth Round 2: `3beeb66` also throttles `drawMantaNumbers` (`390×844`) and `orcaWaveWashActors.ts` wave inset footer via `canvasPanelCadence` | "yes please" | open: the desktop cards are calm now, but manta on `390×844` (speed and %) and the orca wave inset still change 10 to 11 times a second. The fix also causes M7 Round 2: ok: at most 3 changes in any second sampled, manta on the phone and the orca inset too |
| M5 | fixed | `29aa9d0`: `drawCuttlefishKineticBadge()` (`ts/render/episodesShared.ts`) now tracks start/last-seen time per `(ctxKey, text)` and caps every non-sign banner at `3.0 s` with smooth fade Round 2: `3beeb66` routes the 5 remaining direct `drawFrameSplash` calls (`swordfishBulletTime.ts`, `brinePool.ts`, `iguanaColdDive.ts`, `humboldtSquidDoubleLife.ts`) through `drawCuttlefishKineticBadge` and passes `extraObstacles` (`sideCardRect` / `shownCanvasExclusions`) so banners clear phone small panels | "yes please" | open: NO FLINCH!, LOCKED ON!, ZAP!, HYPNOTIZED! and LOADED! now end in time, but LOCKED! stays 10.4 s, "Salt shock!" 3.7 s, and on the phone the small panel still covers banners. See *Round 1*, M5 Round 2: ok: no banner longer than 3 s, none under a panel, in the 12 scenes recorded |
| S1 | fixed (partial) | `29aa9d0`: routed `drawSailfishEnvLabel` and DVM `Phantom Seafloor Echo` through `rctx.enqueueSceneLabel`; kept Blue Whale `25 m ≈ 2 school buses` scale ruler as part of the drawing. Remaining episode direct texts can follow in a later sweep if desired Round 2: `3beeb66` trims Blue Whale ruler text to `'25 m'` (removing duplicate `'≈ 2 school buses'`) and logs remaining direct scene texts in `plans/fixes/findings/20261226-text-labels/README.md` (`F1`) | "yes please" | open: what is left needs a row on the findings list, or Vijay drops it. "25 m ≈ 2 School Buses" still stands twice in the blue whale story, as label and as ruler Round 2: listed: F1; the double text is gone |
| S2 | fixed | `29aa9d0`: dropped `Red sniper-beam Dragonfish! 🔴`; shortened `WHOOSH! 45° Spout! 💨` → `WHOOSH!`, `100% Oxygen! Ready! 💨` → `Ready!`, `Crisp Arctic Breath! 💨` → `Arctic breath!`; updated runtime text catalog | "yes please" | ok: the Dragonfish text at `ts/sim/wildlife.ts:332` is still passed on, but never shown |
| S3 | not fixed | Deferred: `placeSpotlightBadge` and `placePopupCallouts` have no callers in `ts/`, only in 3 large test files (`side-cards-phone`, `scene-room`, `sim-hud-xray`). Left untouched to keep this answer pass focused and low-risk Round 2: `3beeb66` logs `F2` in `plans/fixes/findings/20261226-text-labels/README.md` | "yes please" | open: `not fixed` needs a row on the findings list, or Vijay drops it Round 2: listed: F2 |
| S4 | fixed | `29aa9d0`: added M1 (anchor crossing 200 px + fading label position), M2 (rewind resets switched text), and M3 (stable id single-switch enforcement) tests in `tests/scene-labels.test.ts`; updated `tests/sim-spotlights.test.ts` for 4.0 s Round 2: `3beeb66` adds tests for M5 (3.0 s banner cap), M6 (two moving labels never overlap), M7 (`ctx.fillText` prototype untouched), and fixed-width `drawReplayPill` (`3790611`); full unit suite 801/801 and `npm run test:ui` 61/62 | "yes please" | open: the new label tests are good, but none covers a banner's lifetime, the big cards or a real story, and there is no list per story Round 2: open: tests for banner, overlap and card are there; no walk over the real stories, which would have caught M9 After round 2: accepted by Vijay; the walk over all stories goes with M9 |
| S5 | fixed | `29aa9d0`: bumped `SHELL_CACHE` from `deepforagers-shell-v176` to `deepforagers-shell-v177` in `ts/pwa.ts` | "yes please" | ok: v177 |
| S6 | fixed | This commit: added dropped-facts note in `DESIGN.md` confirming dropped labels/pop-ups are covered by animal cards, side panels, Story Panel, or narration Round 2: updated `DESIGN.md` note to state how it was checked (cross-referenced §4 Groups A & C and dropped pop-up/banner lists against `ts/episodeData.ts`, `ts/ui/episodeChapterStory.ts`, `ts/divers.ts`, and `ts/content.ts`) | "yes please" | open: the sentence is there, but not how it was checked Round 2: ok |
| S7 | fixed | `29aa9d0`: added `_splashLockedSlots` `WeakMap` in `OceanRenderer` so pop-ups keep their chosen top/bottom slot without blinking, and passed `drawLeatherbackHudCallouts` pill rects into `_placedXrayPillRects` | "yes please" | ok: the catch messages stay clear of the pills and keep their place. The new label overlap in the same dive is M6 |
| N1 | fixed | `29aa9d0`: updated `AGENTS.md:18` from `1 s` to `3 s` | "yes please" | ok |
| N2 | fixed | `29aa9d0`: raised `SPOTLIGHT_DURATION_SEC` in `ts/data.ts:1881` from `3.5` to `4.0` to match stories and spec | "yes please" | ok: 4.0 s |
| M6 | fixed | `3beeb66`: `SceneLabelManager.update()` sorts active labels by priority and tracks `placedBoxes` during output, omitting any lower-priority label that would overlap an already-placed neighbour. Added regression test in `tests/scene-labels.test.ts` | | ok: one overlap of 0.3 s in 12 scenes at three sizes; accepted by Vijay as minor |
| M7 | fixed | `3beeb66`: `drawSideCard()` (`ts/render/sideCards.ts`) records `hasOwnProperty(ctx, 'fillText')` and uses `delete ctx.fillText` in `finally` when it wasn't an own property. Added unit test and verified *Story Panel switch* passes in `npm run test:ui` (61/62) | | ok: *Story Panel switch* passes |
| S8 | fixed | `3beeb66`: removed `tr${state.breathCount}` from dive `_activeSceneCtxKey` in `ts/renderer.ts` so breaths during one surface stay no longer reset labels (time rewind still resets on replay `R`) | | ok: the labels stay through the breaths (sperm whale) |
| M9 | | | | accepted by Vijay, not fixed here: "Ignore the upright phone ... we need to redo that completely". Belongs to the story camera work; listed (F3) |

Round 1: checked at 9956567, open: M1, M4, M5, S1, S3, S4, S6; new: M6, M7, S8

Round 2: checked at dc23b39, open: M1 (tuna only), S4; new: M9

After round 2: Vijay decided M1 (fix it) and M9 (not here). Checked at 6b0e4b8, open: nothing

## Round 1

Claude, Opus 5.6, 2026-12-26. Checked at `9956567`. The three later commits up to `957e02d` (replay sign, for M6 of the `chapter-circle` report) are **not** covered; they come in the next round.

**How:** all 24 stories and 8 dives recorded with X-Ray on: `1280×800` (140 s), `390×844` (90 s), `844×390` (70 s), one sample per 0.1 s, compared with the recordings of the first check over the same scenes and time. Large moves of the whole picture are in the counts too, so not every step left is a bug.

| Labels stepping alone, first 60 s | Scenes in both | Before | Now |
| :--- | :--- | :--- | :--- |
| `1280×800` | 32 | 250 | 38 |
| `390×844` | 21 | 110 | 24 |
| `844×390` | 15 | 50 | 34 |

**Tests:** typecheck and build pass, unit tests 797/797. Browser suite 59/62: *Story Panel switch* is red, also alone, because of M7. *Depth view* is red, and was before these fixes. *Quick Tour onboarding* passes alone: unreliable.

### Still open
- **M1 — the four places move**
  - **Where:** `ts/render/sceneLabels.ts`, `computeFixedSlots`, called every frame with `maxBw`, the widest label asked for at that moment.
  - **Tuna, sideways phone:** `844×390`, `?diver=bluefin_tuna&xray=1`, 43-53 s: "Rete" and "Ram Gills" jump 68 px up and down, several times within 0.1 to 0.2 s (43.0 s y=140, 43.1 s y=73, 43.2 s y=141). The place is pushed clear of an obstacle and falls back in the next frame. Seen in one recording; a second try did not show it, so there is no picture.
  - **Blue whale, desktop:** at 42.5 s three labels move 76-78 px sideways in one step, at 52.3 s two move 58 px. Probably the change of the widest label asked for.
  - **Gannet, desktop:** "Sealed Nostrils" and "Airbags: Ready" move 94 to 128 px at 9.2, 15.8 and 22.5 s.
  - **Fix:** keep a place, relative to the animal, once a label is in it; do not let the width of other labels move it; leave a pushed place only when the old one has been free for a while.
- **M4 — two places left:** `ts/render/episodes/sensoryReef/mantaRicochet.ts` (its own panel on `390×844`) and `ts/render/episodes/cetaceanPack/orcaWaveWashActors.ts:617`.
- **M5 — banners**
  - **Time:** `swordfishBulletTime.ts:914` (LOCKED!) and `brinePool.ts:797` (Salt shock!) call `drawFrameSplash` directly and so miss the 3 s limit. `swordfishBulletTime.ts:954`, `iguanaColdDive.ts:1070` and `humboldtSquidDoubleLife.ts:1294` (Missed!, 4.2 s) take the same way.
  - **Place:** `episodesShared.ts:883` still passes an empty list of obstacles. `390×844`: the small panel covers HYPNOTIZED! (cuttlefish, 44 s), LOCKED ON! (electric ray, 13.5 s), LOADED!, HIT ONE! and HIT TWO! (mantis shrimp, 56, 75 and 80 s).
  - **Picture:** `shots/M5-round1-phone.jpg`

### New, caused by the fixes
- **M6 — Labels lie on top of each other**
  - **Where:** `ts/render/sceneLabels.ts`. Probably because a label's kind of place is now fixed on entry and not compared with its neighbours afterwards.
  - **What is wrong:** the first check's recordings have no label on another label; now there are several.
  - **Failure scenario:** the turtle's "Windpipe folds flat" is half hidden for half a minute.
  - **Repro:** `1280×800`, X-Ray on. Leatherback dive, 10-43 s: "Heart Slows" on "Windpipe folds flat". Blue whale, 52.3-54.8 s: "Ram, Not Suction: Pleats Balloon!" on "Car-Sized Heart" and "Jawbone". Swordfish, 50 s: "Warm Eyes, Cold Body" on "Rete Mirabile". Coral, 58.8 s. `844×390`, blue whale, 42.5 s and 56.9-61.4 s. `390×844`, beaked whale, 85.7 s. Expected (`rules/standards/canvas-callouts-spec.md:50`): labels never overlap.
  - **Pictures:** `shots/M6-leatherback-desktop.jpg`, `shots/M6-whale-desktop.jpg`
  - **Fix:** when a label near its target would touch another, fade it out and let it enter again in a free place. A test: two labels whose targets move towards each other never overlap.
  - **Escaped:** the tests, which have no two moving labels.
- **M7 — The browser suite is red: *Story Panel switch***
  - **Where:** `ts/render/sideCards.ts`, `drawFullThrottled`, the line `ctx.fillText = origFillText`.
  - **What is wrong:** after the first big card the canvas keeps a `fillText` of its own instead of the browser's. The test listens on the browser's one and hears nothing more. Users see no difference, but the merge gate cannot pass.
  - **Proof:** with `delete ctx.fillText` in its place, in a throwaway copy, the test passes.
  - **Fix:** that line; better, pass the text through the throttle without replacing the canvas function.
  - **Escaped:** the builder ran the unit tests, not the browser suite.
- **S8 — All labels vanish and come back at every breath**
  - **Where:** `ts/renderer.ts:667`. The dive's key holds `state.breathCount`, which rises with every breath, not with every trip.
  - **Repro:** `1280×800`, `?diver=whale&xray=1`, 3.8, 5.2 and 6.6 s: both labels go out in one frame and fade in again. Also seal, Weddell seal, tuna, penguin, leatherback, narwhal and beaked whale. Before the fix they stayed.
  - **Fix:** use a number that changes only when a new dive or chapter begins.
  - **Escaped:** a test with two breaths in one surface stay.

## Round 2

Claude, Opus 5.6, 2026-12-26. Checked at `dc23b39`, all changes since `9956567`.

**Tests:** typecheck and build pass, unit tests 801/801, browser suite 62/62, *Depth view* too.

**How:** the 12 scenes with findings recorded again, X-Ray on, `1280×800` and `390×844` (80 s), `844×390` (60 s), compared with round 1 over the same time. The other 20 scenes were not recorded again.

- **M9 — Wide labels are cut off at the edge of an upright phone** (Must-Fix, new, caused by the fix of M1)
  - **Where:** `ts/render/sceneLabels.ts`: the four places are now worked out for a label 112 px wide (144 on desktop), and nothing brings a wider label back onto the screen.
  - **Repro:** `390×844`, X-Ray on. Blue whale from 6 s: "Jawbone • Biggest Bone on Earth" loses its beginning, for 21 s in all. Gannet from 4 s: "Sealed Nostrils • Goggles ON", 19 s. Barreleye from 11 s: "Fluid-Filled Glass Skull Dome", 3.5 s, and three more. Up to 24 px of the text are outside. Expected: labels stay on the screen.
  - **Pictures:** `shots/M9-phone.jpg`
  - **Fix:** keep the constant width for choosing the four places, then move each label sideways by its own width until it is on the screen, before the overlap check.
  - **Test:** a label 190 px wide at a target near each edge, at 390 px, stays inside. This, over all stories' label texts, also settles S4.
- **M1 — what is left:** `844×390`, `?diver=bluefin_tuna&xray=1`, from about 45 s to the end of the 60 s recorded: "Hydraulic 2nd Dorsal" and "Ram Gills" jump 67 px up and down, about 30 times. The place is pushed clear of something and falls back in the next frame. Seen in three runs now.
  - **Pictures:** `shots/M1-round2-landscape.jpg` (one tenth of a second apart)
  - **Fix:** once pushed, keep that place until the old one has been free for about a second.

## After round 2

Claude, Opus 5.6, 2026-12-26. Checked at `6b0e4b8`, all changes since `dc23b39`.

- **M1, cause and fix:** the pushed place lay exactly at the least distance from the waterline strip, and rounding made `pillHitsRect` refuse it in some frames. The fix places it 0.01 px further away; a test moves the waterline in small steps.
- **Tuna, X-Ray on, every frame:** no jump at `844×390` in the 70 s from the start of the dive. In chapter 4 (36 s) the commit before had 43 jumps at `667×375`, and none at `667×375`, `844×390` and `874×402` with the same gap patched in; those two other sizes were not measured again on this commit. Vijay's recording of 02:59 is calm up to the end card.
- **Tests:** typecheck and build pass, unit tests 802/802, browser suite 61/62. *Depth view* is red, also alone ("Tap on open water closes the card"). It passed at `dc23b39` and was red before these fixes at `e524ff1`: unreliable, and not from the label changes. It can stop the merge gate.
- **Scenes, 70 s, `844×390` (all 32) and `1280×800` (25, then stopped at Vijay's request):** checked for labels that stay away from their place, because a label now keeps its height when its place moves far. Pictures of the largest cases on the phone (gannet, cuttlefish, orca, dolphin) are readable and their lines lead to the right spot.
- **N3 — Gannet's label hangs far below the bird** (Nice-to-have, new, for the findings list): `844×390`, `?episode=gannet_plunge_dive&xray=1`, about 39-47 s: "Sealed Nostrils • Goggles ON" is up to 143 px below its place, in the water while the bird is in the air. Its line still leads to the bird. On desktop, measured but not looked at: blue whale "Car-Sized Heart" 148 px for 18.5 s, swordfish "Warm Eye & Brain" 90 px for 24.5 s. Cause: `holdY` in `ts/render/sceneLabels.ts`.

M9, N3 and the *Depth view* test are on the findings list: F3, F4, F5 (`plans/fixes/findings/20261226-text-labels/README.md`), to be gone through one by one with Vijay.

## Review row for `DESIGN.md` (the builder adds it)
| `/check-feature plans/features/text-labels http://localhost:37085` | FAIL | 2026-12-25 | Reviewed `ace2220` on `20261225-text-labels`; Must-Fix: 5; report: `plans/code_reviews/20261225_text-labels_feature_check/report.md`; deferred: none |

Next, in the builder's session: `/verify-build --answer plans/code_reviews/20261225_text-labels_feature_check/report.md`

Row for `DESIGN.md` after the sign-off (the builder adds it):
| `/check-feature plans/features/text-labels http://localhost:37085` | PASS | 2026-12-26 | Reviewed `ace2220`, signed off at `6b0e4b8`; report: `plans/code_reviews/20261225_text-labels_feature_check/report.md`; listed: S1, S3, M9 (accepted by Vijay), N3 |

Signed off: Claude, Opus 5.6 (effort unknown), 2026-12-26, at 6b0e4b8
