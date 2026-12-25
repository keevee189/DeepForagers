# Feature Spec: Phone view (`phone-view`)

**Small by default. Tap for more. Tap again to shrink.** On a phone the ocean gets the screen, and everything else is one tap away. Desktop and tablets stay as they are.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Feature Spec | Implemented | 2026-12-24 | Vijay: *"do not worry about the chapter thing. It is a follow up. we will do it next week. You can go ahead and fix based on your spec"* |
| 2a — Step 1: manta, upright phone | Built | 2026-12-24 | Started on the same words. Built. Vijay, before looking: *"pls implement what is in your spec"* |
| 2a — Step 2: sideways phone, turning | Built | 2026-12-24 | Built. Can ship without step 3 |
| 2a — Step 3: side cards of the other stories | Built | 2026-12-24 | Table agreed with Vijay. 749 unit and 62 browser tests pass. Vijay checked all three steps on his Pixel |
| 2b — Checkpoint & Review | PASS | 2026-12-24 | Commit (`feat(phone-view): implemented`): `94de14a`; built by Opus 5.6. `/check-code` and `/check-ui` PASS at `0fe2327`; one check on Vijay's phone is left (voice question, long press). **Agreed in the consultation:** 1. Dolphin: thin sand, taller water, richer colours, bigger animals, signs below the small card (*"yes please"*) · 2. Octopus back in view, thin floor (*"sure we can keep those floors really small"*) · 3. Cuttlefish scene lower, natural seabed (*"yes please. cuttle fish too"*) · 4. name tags off the side cards (*"Yes, add it"*) · 5. spotlight circles on target in Dolphin, Electric Ray, Coral, Humboldt Squid, Hammerhead · 6. Coral lower on upright phones · 7. Gannet airbags badge wider · 8. Orca scale bar above the Story Panel (5 to 8: *"Yes, 1 to 4 now"*). Not now: turning while zoomed (own card), X-Ray labels that hop (own card), five other thick floors, Swordfish chapter 3 sign, F1 to F3 |
| Archived | Implemented | 2026-12-24 | Vijay: *"Yes, archive it"* |

- **Track:** `Both`
- **Governing standards:** [`episode-platform-and-ux-spec.md`](../../../../rules/standards/episode-platform-and-ux-spec.md) §1.1, [`canvas-callouts-spec.md`](../../../../rules/standards/canvas-callouts-spec.md), [`x-ray-spec.md`](../../../../rules/standards/x-ray-spec.md) §4
- **Source:** triage of the layout bugs with Vijay, 2026-12-24
- **Build after:** `quick-fixes-20261224`, `depth-view-preview` and `map-card-button-cut-off-phone`, all merged
- **Next week, not here:** the chapter circle, the chapter name beside it and the Story Panel button beside X-Ray. The dots, "Ch 3/4" and the switch in Settings stay as they are until then

## 1. Why
A phone shows the same cards, labels, captions and panels as a desktop, so they cover each other and the animal. Fixing each overlap moves it somewhere else. Showing less by default removes most of them.

**What counts as a bug afterwards:** an overlap in the small view. Whatever overlaps after the player tapped something open was their choice, as long as its own text can be read.

**What a "phone" is here:** up to 640 px wide, or sideways and up to 500 px high. This is the app's own rule (`isCompactCanvas()`, `ts/render/hudLayout.ts`), and everything in this spec uses it, the saved Story Panel choice too. So turning a phone never switches to the desktop choice.
- Some styles start at 768 or 700 px. Between 641 and 768 px (upright tablets) nothing changes here.
- A very small tablet (`600×960`) counts as a phone upright and as a tablet sideways. Accepted.

## 2. Step 1: upright phone, manta as pilot
Item 1 applies to every story and dive, items 2 to 4 to the manta only.

![Manta today, manta with the Story Panel hidden, tuna with it hidden](shots/panel-hidden.webp)
*`390×844`. Left: today. Middle and right: Story Panel hidden, everything else unchanged.*

1. **The Story Panel starts hidden on phones.** Kame stays in the corner with the number for new messages. `B` and the switch in Settings work as before. No captions while the panel is hidden, as today.
   - The app saves all settings together, so an old saved "on" does not mean the player chose it. The phone therefore gets its **own saved choice**, empty until the switch is used on a phone. Desktop and tablet keep theirs.
2. **Manta numbers card, small:** `Speed`, `Caught`, `Clog`, without bars, at the top right under the dive readouts. A tap opens today's full card, another tap shrinks it.
3. **Filter close-up:** opens by itself in chapter 3 as today, then shrinks into a **pulsing plankton icon** at the edge.
   - The icon pulses three or four times, then rests; it stays still with reduced motion. It appears only after the close-up has been shown.
   - A tap opens the close-up in any later chapter, another tap shrinks it.
   - While the close-up is open, the numbers card hides. Only one big card is open at a time.
4. **Real buttons.** The cards are painted on the canvas, so each gets an invisible button on top: that gives a tap area of at least 44 px, keyboard and screen reader access, and keeps a tap on the card from also opening the animal's fact card. A small corner mark shows that it opens.

**Then stop:** Vijay looks at the manta on a real phone before step 2 begins.

## 3. Step 2: sideways phone

1. **Sideways phone (height up to 500 px, as today):**
   - The top bar stays: its left side as in [`story-top-bar`](../story-top-bar/DESIGN.md), then pause, X-Ray, user icon.
   - Kame shrinks at the right edge, with a tap area of about 44 px.
   - The dive readouts are hidden, and so is the heart rate.
   - The story's side card shows only with X-Ray on.
   - No captions, as today: the Story Panel does not exist here.
2. **X-Ray labels:** on a sideways phone, labels for vitals that the side card shows (heart, lungs) are hidden. The special organs keep theirs, and the drawn heart keeps beating. A small heart and lung icon marks those rows in the side card. Update `x-ray-spec.md`, which asks for 3 to 5 labels.
3. **Turning the phone:** the story is placed as if it had been opened that way.
   - **Cause, measured 2026-12-24:** a story fixes its centre once, at `max(260, 56 % of the width)` (`ts/app.ts`, `anchorX`). Turning from 390 to 844 px leaves it 213 px too far left. The cards suspected `cameraX`, but that is always 0 in stories.
   - **Fix to try first:** on a resize, set `cameraX` to the old centre minus the new one. Check drawing, spotlights and taps, since a few stories may ignore `cameraX`.
   - Vijay has also seen the **depth** look change after turning. I could not see it in Barreleye, Electric Ray, Gannet or Tuna. Look for it in the other stories, also while paused.
4. **Gannet chapter 1:** on a sideways phone the bird is above the top edge (seen at about 9 s, also without turning). It has to be in view.

## 4. Step 3: side cards of the other stories
They follow the manta: a small numbers card, or a picture that becomes an icon. For each story, first write down which numbers stay and when a card opens, and show Vijay that table. Until then these cards stay as they are, apart from what step 2 does on sideways phones.

**Agreed with Vijay, 2026-12-24.** Every card starts small at the top right, a tap opens today's full card and another tap shrinks it, nothing opens by itself. The small card glows for about 4 s when the story starts, once per story and only until the first tap (reduced motion: a brighter edge, no pulse); the manta's small card too:

| Story | Stays in the small card | Only in the full card |
| :--- | :--- | :--- |
| Cape Gannet | Altitude or Depth, Speed, Impact | height gauge, Heart, Airbags |
| Cuttlefish | Cuttlebone, 3 Hearts; chapter 3: Harpoon, Club Speed | skin strip, 3D Papillae, status |
| Mantis Shrimp | Club Speed, Impact Force, Cavitation | strain curve, Saddle Load, replay status |
| Electric Ray | Voltage, Battery Charge | scope, Pulse Rate, Prey Bio-Signal |
| Marine Iguana | Body, Water | thermometer with "turn back" line |
| Swordfish | Eye, Water | both thermometers, vision, snapshots |
| Sailfish | the chapter's main number | second line, status, dots |
| Octopus | Meals and the chapter's first row | the other row |
| Humboldt Squid | Oxygen, Lanternfish | Depth Band (Depth is in the readouts) |
| Giant Larvacean | Flow; first chapter: title only (no value yet); while the house sinks: Sinks | Depth, Water (both are in the readouts), the other rows |
| Coral Spawning | Lunar window, phase | Spring water, Ascent speed |
| Dolphin | Mullet Caught, Ring Size | Bank Depth, Pod Role |

Not in the table: Hammerhead and Orca show no card on upright phones; Barreleye's lens already shows only with X-Ray on.

## 5. Attached bugs
Built together with this feature. **Attached does not mean solved:** each one is checked in the finished app beside its old picture, with Vijay for the five on hold. Whatever is still there becomes a normal bug again.

| Card | Solved by | Step |
| :--- | :--- | :-: |
| `manta-telemetry-covers-head-other-chapters` | small numbers card | 1 |
| `manta-telemetry-under-story-card` | small numbers card, hidden panel | 1 |
| `story-card-caption-overflow-phone` | hidden panel; check it with the panel open too, the chapter name part belongs to the follow-up | 1 |
| `story-stepper-over-heading-tablet` | chapter circle | next week |
| `barreleye-off-centre-after-turning` | turning the phone | 2 |
| `manta-spotlight-stays-after-turning` | turning the phone | 2 |
| `xray-labels-tight-landscape` | fewer labels; count the hops again | 2 |
| `voice-panel-narrow-phone-readouts` *(on hold)* | no readouts sideways | 2 |
| `story-panel-off-landscape-guard` *(on hold)* | probably pointless afterwards | 2 |
| `spotlight-badge-covers-cards-other-episodes` *(on hold)* | side card only with X-Ray (step 2), small cards (step 3) | 3 |
| `gannet-airbags-badge-fit` *(on hold)* | small numbers card; check it after step 2 as well | 3 |
| `orca-scale-bar-dock` *(on hold)* | sideways part only; the desktop part remains | 2 |

## 6. Files
`ts/app/settings.ts`, `ts/chatContext.ts` (saved settings), `ts/ui/controllers/hud.ts`, `ts/ui/controllers/hudLayout.ts`, `ts/render/episodesShared.ts`, `ts/render/mantaPanels.ts` and `ts/ui/scenePanels.ts` (new), `ts/render/episodes/sensoryReef/mantaRicochet.ts`, `ts/render/hudLayout.ts`, `ts/app/bindings.ts`, `ts/app.ts`, `index.html`, `styles/04-story-dock-modals.css`, `styles/06-field-guide-responsive.css`, `styles/08-voice-landscape.css`; tests `story-panel-toggle`, `liveCaptions`, `sim-hud-xray`, `tests/ui/storyPanelContract.ts`; docs `REQUIREMENTS.md`, `README.md`, the two standards, `plans/episodes/DESIGN_TEMPLATE.md`, `plans/episodes/preview-base.html`.

## 7. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs:** no phone choice saved means hidden; a saved choice always wins; the desktop choice is never changed by a phone, and turning the phone keeps the phone choice.
- [x] **Idempotency & Re-Entry:** reopening the running story keeps open cards and chapter. A new trip starts small.
- [x] **History & Focus Hygiene:** opening a card adds no history entry; `Esc` shrinks an open card before it does anything else; focus stays on its button.
- [x] **Panel-Swap Consistency:** the numbers card and the close-up never show together.

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Applicable invariants:** label clearance uses the size a card has right now; animations run on `state.time`; pausing freezes the icon's pulse.
- [x] **Factual claims:** `Speed`, `Caught` and `Clog` show the same values as the full card.

## 8. Screens to check
Phone `390×844`, `360×640`, `320×568`; sideways `844×390`, `667×375`, `568×320`; tablet `768×1024`; desktop `1280×800`. Voice on and off, captions on and off, X-Ray on and off.
- **Captions:** shown with the panel on, gone with it off and on sideways phones.
- **Turning** `390×844` ↔ `844×390` with the Story Panel hidden and shown: the choice stays.

## 9. Settled question
- **Voice off and panel hidden:** no story text is on screen then. Accepted for now: the panel is one key or one switch away, and the button for it comes next week.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |
| M1 of `/check-code`: a small card nobody had tapped glowed again after turning the phone, the manta's also after its close-up | New | `ffbdb14` | Browser case; repeated by script on the manta and the Mantis Shrimp |
| M2 of `/check-code`: no test that a spotlight moves along when the phone is turned | New | `ffbdb14` | Unit case; fails without the code |
| S1 of `/check-code`: Space on a focused card paused the story instead of opening the card | New | `ffbdb14` | Browser case |
| S2 of `/check-code`: switching on reduced motion during a story did not stop the plankton icon's pulse | New | `ffbdb14` | By script: 54 rings drawn before, none after |
| S3 of `/check-code`: only 6 of 12 small cards were compared with the full card | New | `ffbdb14` | Browser case, all 12, some in a second chapter |
| S4 of `/check-code`: the episode template did not mention small cards | New | `ffbdb14` | Read |
| S6 of `/check-code`: comments above the wrong function, one empty import | New | `ffbdb14` | Read |
| M1 of `/check-ui`: Dolphin signs under the small card; new Dolphin layout as agreed | New | `9f27788` | Pictures of all chapters on 6 screens, the leap step by step, taps on the bigger animals; unit case |
| S2 of `/check-ui`: Coral labels over each other on small upright phones | Old | `9dd3eba` | Pictures on 3 upright phones, also with the Story Panel; unit case |
| S3 of `/check-ui`: Octopus out of view sideways; thin seabeds for Octopus and Cuttlefish | Old | `9dd3eba` | Pictures on 5 screens; unit case |
| S6 of `/check-ui`: spotlight circles beside their targets in five stories | Old | `9f27788`, `9dd3eba` | Measured: up to 187 px off before; the circle now uses the real screen height; unit case |
| `spotlight-badge-covers-cards-other-episodes`: name tags over side cards | Old | `9dd3eba` | Unit case on 7 screens; pictures of the Cuttlefish at `667×375` |
| `gannet-airbags-badge-fit`: text wider than its badge | Old | `9dd3eba` | Pictures at `844×390` and `1280×800` |
| `orca-scale-bar-dock`: scale bar label behind the Story Panel on desktop | Old | `9dd3eba` | Pictures on 4 screens; the card's own test cases |
| Found in the re-check: the new Cuttlefish seabed cost about 4 frames per second at `1280×800`, and a replay sign covered the Ink label sideways | New | `0fe2327` | Measured: 60.3 before, 56 with it, 60.3 after the repair; pictures |
| `/check-feature` M1: lock sign over the Cuttlebone label, sideways | old | `8f4b8de` | Pictures on 3 sideways sizes and upright; `tests/scene-room.test.ts` |
| `/check-feature` M2: four name tags over other labels on phones | old | `8f4b8de` | Pictures of Sailfish and Coral on 2 upright sizes, sideways and desktop; `tests/scene-room.test.ts` |
| `/check-feature` M3: browser test read the screen before it had changed size | new | `cb2f82d` | 0 of 120 checks too early (5 before); browser suite 62 of 62 |
| `/check-feature` M4: Manta and Electric Ray cards under Kame, smallest sideways phones | old | `8f4b8de` | Pictures at `568×320`; every side card on 5 sideways sizes in `tests/scene-room.test.ts` |
| `/check-feature` S1: Sailfish "TOP VIEW" box cut its title and lay over the fish, sideways | old | `8f4b8de` | Pictures on 5 sideways sizes with X-Ray on and off, upright, desktop, and during a voice question |
| `/check-feature` S2: mud bank label touched the Heart label | new | `8f4b8de` | Pictures on desktop (X-Ray on and off) and tablet; `tests/scene-room.test.ts` |
| `/check-feature` S3, N2: four outdated lines in the docs, one in a comment | new | `8f4b8de` | Compared with the code |

## 10. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-24 | At 0fe2327: 758 tests; browser suite 62 of 62 |
| Live browser check (screens in §8) | PASS | 2026-12-24 | At 0fe2327, Claude's server (`:8124`): all agreed fixes looked at on phones, sideways, tablet and desktop; no errors |
| Real phone, by Vijay (after each step) | PASS | 2026-12-24 | All three steps on his Pixel: *"checked all of them on my pixel. they look good."* |
| Attached bugs checked against their pictures | Done | 2026-12-24 | Solved: `manta-telemetry-covers-head-other-chapters`, `manta-telemetry-under-story-card`, `story-card-caption-overflow-phone`, `barreleye-off-centre-after-turning`, `manta-spotlight-stays-after-turning`, `voice-panel-narrow-phone-readouts`, `spotlight-badge-covers-cards-other-episodes`, `gannet-airbags-badge-fit`, `orca-scale-bar-dock`. Nothing left to see: `story-panel-off-landscape-guard`. Still there: `xray-labels-tight-landscape` (later); `story-stepper-over-heading-tablet` (chapter follow-up, next week) |
| Local checkpoint commit (`feat(phone-view): implemented`) | Done | 2026-12-24 | `94de14a` |
| `/check-code 20261223 plans/features/phone-view` | PASS | 2026-12-24 | Reviewed 94de14a, fixes verified at ffbdb14, agreed fixes reviewed at 0fe2327; fixed: M1, M2, S1, S2, S3, S4, S6; S5 (turning while zoomed in): own card `zoom-loses-animal-when-turning`; listed: N1, N2, N3 (`plans/fixes/findings/20261224-phone-view`); fixes for the feature check verified at 8f4b8de |
| `/check-ui plans/features/phone-view 20261223 http://localhost:8124` | PASS | 2026-12-24 | Reviewed 09f166a, fixes verified at 0fe2327, Claude's server (`:8124`); fixed: M1, S2, S3, S6; right as it is: S1; own card: S5; listed: F4 to F7 (`plans/fixes/findings/20261224-phone-view`); blocked: microphone and long press on a real phone (T16), for Vijay; fixes for the feature check verified at 8f4b8de |
| `/check-feature plans/features/phone-view http://localhost:8124` | PASS | 2026-12-24 | Reviewed dab1573, signed off at 143024b; report: plans/code_reviews/20261224_phone-view_feature_check/report.md; fixed: M1–M4, S1–S3, N2; right as built: N1; listed: F8 (seen in the reviewer's first browser run) |

## Decision Log
- 2026-12-24 · Ideation · Sideways phones keep the top bar and lose most other things · rejected: full Cinema Mode · Vijay: *"or we an just keep the top panel with x-ray , pause and the user icon"*
- 2026-12-24 · Ideation · Kame stays, small, at the right · Vijay: *"lets shrink kame to the right and keep him there"*
- 2026-12-24 · Ideation · Story Panel hidden at the start on phones · Vijay: *"Can we by default start kame with the story board hidden on mobile"*
- 2026-12-24 · Ideation · Crowding after opening the panel is accepted · Vijay: *"if someone brings up the story panel, they can expect things to get a bit crowded"*
- 2026-12-24 · Ideation · Small manta card, numbers only, tap to expand · Vijay: *"just the essentials … only show the numbers in the mobile view"*
- 2026-12-24 · Ideation · Close-up becomes an icon · Vijay: *"we can shrink the pin to a pulsating plankton icon or something"*
- 2026-12-24 · Ideation · Numbers instead of dots and "Ch 3/4" · Vijay: *"blue for done, white for active and gray hollow circle for future chapters"*
- 2026-12-24 · Spec review · "Phone" defined, 500 px for both sideways limits, one-line captions cut again, other stories' side cards moved to step 3 · Vijay: *"there were some valid points"*
- 2026-12-24 · Ideation · Bugs are attached to the feature · Vijay: *"attach these bugs to those features so that they can be resolved when those features are fully built"*
- 2026-12-24 · Ideation · No captions while the Story Panel is hidden · rejected: captions beside Kame, one-line captions on sideways phones · Vijay: *"we do not show captions if the story board is hidden"*
- 2026-12-24 · Before the build · Everything about chapters moves to next week, replacing "Numbers instead of dots" above; the newer draft with the circle is adjusted to this build afterwards · Vijay: *"It is a follow up. we will do it next week … I will change that spec based on your final form"*
- 2026-12-24 · Build, step 1 · The full manta card opens at the top right, where the small one is, not at its old place lower down: it no longer has to leave room for the close-up, since only one of them is open
- 2026-12-24 · Build, step 1 · The manta stays in the middle in chapter 3 on upright phones; it moved left only to make room for the big card
- 2026-12-24 · Build, step 1 · `Esc` first closes a menu or window lying on top, then shrinks an open card, then ends a talk or leaves the story
- 2026-12-24 · Build, step 1 · Today's chapter name beside Kame stays: it already shows for 4 s when the panel is hidden
- 2026-12-24 · Build, step 1 · The manta cards and the plankton icon stay at `y = 112` on upright phones, about 8 px below the readouts, not at the 16 px planned for the other info panels. Vijay: "Leave as is"
- 2026-12-24 · Build · Step 2 starts without waiting for the look at step 1; stop at the end of 2a, before 2b · Vijay: *"pls implement what is in your spec … otherwise it gets confusing changing things mid implementation"*, *"can you stop at the end of 2a"*
- 2026-12-24 · Build, step 2 · Turning moves the story itself (centre, animals, particles, spotlights) instead of setting `cameraX` · rejected: `cameraX`, because parts of the background and several stories do not follow it; compared for all 24 stories with the same story opened sideways
- 2026-12-24 · Build, step 2 · The land ice in the wave scene is worked out again too; on phones it stays 290 px right of the centre, about 10 % of a screen 844 px wide
- 2026-12-24 · Build, step 2 · "Side card" means the cards with numbers. Picture cards (orca side view, barreleye and manta close-ups, sailfish and hammerhead views from above) stay without X-Ray, as does the Bluefin Tuna's card, which phones hide while X-Ray is on
- 2026-12-24 · Build, step 2 · Only the heart label is hidden (Cape Gannet, Cuttlefish): no side card shows the lungs, so no lung icon
- 2026-12-24 · Build, step 2 · Checked: turned and opened pictures match in all 24 stories; `barreleye-off-centre-after-turning`, `manta-spotlight-stays-after-turning` and `voice-panel-narrow-phone-readouts` look solved, `story-panel-off-landscape-guard` is built. `xray-labels-tight-landscape` is better, not solved: 13 label jumps in 20 s at `844×390` (16 before), 9 at `667×375` (17 before)
- 2026-12-24 · Step 3 · Table agreed, with the Larvacean and Coral Spawning changes · Vijay: *"i am good with your rec. they seem reasonable"*
- 2026-12-24 · Step 3 · No card opens by itself; a short glow shows that it can be tapped · Vijay: *"we can make them have a glowing animation to indicate that they are clickable for a few seconds. But tap they grow and tap they shrink"*. Length, once per story, reduced motion and the manta card are the builder's details, told to Vijay before building
- 2026-12-24 · Step 3 · Extra: the "≈" in the Depth view moves onto the ruler line on phones too · Vijay: *"that is where it should clearly indicating a break in the height ruler"*
- 2026-12-24 · Step 3 · Built: small cards (`ts/render/sideCards.ts`), taps, glow, "≈" on the ruler line on phones. Full cards open at the top right (`112 px` down, `14 px` from the edge) on upright phones, so the Humboldt Squid's moved over from the left, and Mantis Shrimp and Electric Ray up from the middle. The Sailfish keeps its full wording (`6 Hunters`)
- 2026-12-24 · Step 3 · Paused before "run all tests" (compute slot) · Vijay: *"may be before the tests"*. Left to do: (1) `sim-episodes-late` P.ui2: the open Squid card at the right touches the hero's X-Ray circle in chapter 4; (2) done; (3) a unit test that every small value also stands in the full card; (4) full unit and browser suites; (5) look at all twelve cards at `360×640` and `390×844`, and at the ruler. Then 2a ends; do not start 2b
- 2026-12-24 · Step 3 · Finished the list above. Also: the replay signs of Cuttlefish, Mantis Shrimp, Electric Ray and Cape Gannet go below the side card on upright phones (`hudBelowSideCard`), because they ran under it; the open Cuttlefish card keeps its sign beside it, as before. Merged `20261223` for the faster browser suite, which now runs whole (62 tests; before, parts picked by name had left tests out)
- 2026-12-24 · 2a stops here. 2b starts only when Vijay says so, after reading the `verify-build` skill again (its rules changed)
- 2026-12-24 · 2a · Real-phone check of all three steps (hidden panel, small cards, glow, replay signs, ruler, sideways, turning) · Vijay: *"checked all of them on my pixel. they look good."*
- 2026-12-24 · 2b · Started · Vijay: *"start 2b now"*
- 2026-12-24 · 2b · `/check-ui` test plan (F1 to F8, T1 to T15) approved, on Claude's server · Vijay: *"Go"*
- 2026-12-24 · 2b · Consultation, stop 1 (M1): the Mud-Ring Dolphin gets a new layout on every screen, desktop too: sand about the bottom 20 %, a taller water band still labelled 0.6 m, more sky, richer colours, bigger dolphins; signs below the small card; spotlight circles on their targets (S6). Built with the other agreed fixes, in its own commit · rejected: moving the scene only 30 px or 100 px lower · Vijay: *"i would prefer more sky to 50 feet of white sand"*, *"we can make the sand bottom 20%. we can make the water a little taller and still call it the same height"*, *"yes please"*
- 2026-12-24 · 2b · Consultation, stop 2 (S3): the Octopus comes back into view on short sideways phones, and thin seafloors on every screen for the Octopus and the Dolphin (replaces the 20 % above): about 10 to 12 % on phones, about 16 % on small ones, 15 to 19 % on desktop, so that the animals stay clear of the Story Panel; the Octopus is bigger on upright phones · Vijay: *"lets keep the sand to < 20% or even ideally 10% as it serves no purpose being this thick"*, *"sure we can keep those floors really small"*
- 2026-12-24 · 2b · Consultation, extra: the Cuttlefish gets a low, natural seabed on every screen: the scene moves down instead of up (`cuttlefishStageLift`), so the rock is no longer cut off on phones; ripples, pebbles and a sloping, textured rock. Five other thick floors (Electric Ray, Mantis Shrimp, Whale Fall, Hydrothermal Vents, Brinicle) suggested as a follow-up after Phone view, not decided · Vijay: *"sea floor is so weird looking and artificial here"*, *"yes please. cuttle fish too"*
- 2026-12-24 · 2b · Consultation, stop 3 (`spotlight-badge-covers-cards-other-episodes`): spotlight name tags keep clear of the side card on every screen, in all twelve stories that have one (`shownCanvasExclusions`) · tried on a copy at `667×375` with X-Ray on: Cuttlefish 68 % of the time covered, Iguana 25 %, Swordfish 20 %, then 0 % · Vijay: *"Yes, add it"*
- 2026-12-24 · 2b · Consultation, stop 4 (S5, turning while zoomed in): not in this build, it becomes its own fix, `plans/fixes/zoom-loses-animal-when-turning` · Vijay: *"lets take this offline , i think this should be treated as a big "fix" that needs to be addressed."*
- 2026-12-24 · 2b · Consultation, stop 5 (S1): right as it is. A jump to another chapter resets the small card: an opened card is small again, and its glow plays again, so "once per story" above means once per start or jump · Vijay: *"we can keep this behavior. we manually triggered a change and it reset itself. It does not bother me"*
- 2026-12-24 · 2b · Consultation, short list: fix now the spotlight circles of five stories (they assumed a screen 800 px high), Coral lower on upright phones, the Gannet airbags badge, the Orca scale bar on desktop. Later: hopping X-Ray labels, five other thick floors (right after Phone view), Swordfish chapter 3 sign, F1 to F3 · Vijay: *"Yes, 1 to 4 now"*
- 2026-12-24 · 2b · Built as agreed. Small differences from the pictures shown: the Dolphin pod sits in the middle on upright phones (its tail was cut off), its two signs sideways moved off the action, the Cuttlefish scene a little higher so that the crab clears the Story Panel, and its X-Ray labels go above the animal while it rests on the rock
- 2026-12-24 · Feature check S1 · Sailfish chapter 3, sideways phones: the "TOP VIEW" box goes to the bottom centre, under the fish, with its full label where it fits · rejected: label above the box; bottom left (the chapter circle will be there); beside Kame · Vijay: *"you can put it in the center bottom here"*, *"aligns with the side view on the top. so it improves the understanding"*
- 2026-12-24 · Feature check M2 · Four spotlight name tags are left out on phones: Sailfish "Yucatán Pack • 6 Hunters", "Small School Split Off" and "Bill Tip ~6 m/s" (with X-Ray off "Rostrum Teeth • Press X"), Coral "475 nm Moonlight Cue". The circles stay; tablets and desktop keep the tags · rejected: moving them aside · Vijay: *"too many tags, leave them out. I already have a feature request to limit tags to no more than 4 at any time"*
- 2026-12-24 · Feature check M1, M4, S2 · Leave out what is on screen twice: the "SUCKER-PAD LOCK" sign on sideways phones, the last line of the Manta and Electric Ray cards on the smallest ones, and the mud bank label while X-Ray is on · Vijay: *"ok"*
- 2026-12-24 · Feature check N1 · Right as it is: `Esc` does not shrink the Manta close-up that chapter 3 opens by itself, a tap does · Vijay: *"ok"*
- 2026-12-24 · Archived · Ten attached cards closed as solved; `xray-labels-tight-landscape` and `story-stepper-over-heading-tablet` are normal bugs again; findings F5, F6 and F8 are not answered yet · Vijay: *"Yes, archive it"*
