# Independent Feature Check: `chapter-circle`

- **Feature folder:** `plans/features/chapter-circle`
- **Reviewed:** `445349d` on `20261225-text-labels` (code as of `1d71e8d`); the feature's own changes are `e1f276f..1d71e8d`
- **Live URL:** `http://localhost:32979` (reviewer's own server, built from this worktree)
- **Date:** 2026-12-25, `--interactive=false`: nobody was there to answer, so choices were made by the cautious reading and are named below
- **Reviewer:** Claude, Opus 5.6 (effort not known to me), a new session that built none of it. Builder: Gemini Neon (Medium).
- **How it was watched:** headless Chromium with the graphics chip; clicks, touch taps and keys in the running app, boxes read from the page, pictures of the painted scene. No real phone, no real microphone.

**Verdict:** PASS AFTER FIXES. The circle, the arrows, the button and the saved choices work. Five Must-Fixes, all small: a cut line on the smallest phones, two things painted on the upper arrow, one red browser test, and no test that ever presses an arrow.

## Test & Check Status Summary

| ID | Test / Check | Req | Status | Evidence / Notes |
| :--- | :--- | :--- | :--- | :--- |
| T1 | Place and sizes, panel on and off, seven sizes | R1-R4, R8, R11, R17, R22 | FAIL | M1 at `320×568`. Boxes read at all seven sizes: panel 96 px on phones, 124.8 px on desktop; no sideways scrolling. Also S1, S3, S4 |
| T2 | Arrows: ends, eight fast clicks, paused, after the end | R3, R19, R23, R24 | PASS | `1280×800` sailfish and `390×844` seal: 8 clicks stop at 4/4 and 1/4; paused stays paused, as with `]`; after the end "previous" goes from 4/4 to 3/4 (Should-Fix: S2) |
| T3 | A dive | R5 | PASS | Seal: Surface, Descent, Hunt, Ascent, by arrow and by key |
| T4 | Keys, focus, names for screen readers | R6, R7, R20 | PASS | `1`-`4`, `[`, `]`, Enter work; focus stays on a dimmed arrow and on the panel button; names as in the spec (note: N3) |
| T5 | Chapter name beside the circle, hover, tap on the ring | R9, R10 | PASS | Hover holds for over 6 s and lets go on leaving; ring tap shows it for 4 s at `390×844`, `320×568`, `568×320`; all 96 chapter names clear of Kame, least gap 12 px at `320×568`; a click on the name opens the story log |
| T6 | Panel button, saved choices, captions, gear dot | R12, R14-R16, R18 | PASS | Fresh start: off at `1280×800` and `390×844`; each keeps its own choice over a resize and a reload; no switch in Settings; `B` does nothing sideways |
| T7 | Voice question, Cinema Mode, Kame's drawer, Atlas | R21 | PASS | Never more than one circle, four sizes, panel on and off, with `mockVoice=1`: a simulated conversation, no microphone (note: N1) |
| T8 | Scene against circle: 24 stories with four chapters each at `568×320` and `390×844`, X-Ray on | R11, R13 | FAIL | M3, M4; also S5. The orca scale bar and Sailfish's TOP VIEW box stay clear |
| T9 | Smoothness, 8 s each at `1280×800` | all | PASS | Atlas 99.6 % (longest frame 33.4 ms), brinicle, gannet and thresher 100 % (16.8 ms) |
| T10 | Console, Atlas, Back, other stories | all | PASS | No console or page error in any run; Back from a story returns to the Atlas |
| T11 | Real phone: finger on the arrows, smoothness | R3 | BLOCKED | No phone here. By hand: panel off, press the arrows ten times each, upright and sideways; see S2 |
| C1 | The change itself, read line by line | R1-R24 | PASS | `ts/app/bindings.ts:372` guards both ends; `ts/ui/controllers/hud.ts` draws any number of chapters; no work per frame without a change |
| C2 | Tests, and the two red ones | R26 | FAIL | M2, M5. Both red ones run again alone: red. The "Top bar" one is right, it shows M1 |
| C3 | README, REQUIREMENTS, standards, template | R25 | PASS | All changed with the code and match what the app does (note: N2) |
| C4 | Other changes on the branch, shared code | R13 | FAIL | `text-labels` had moved the replay signs to the bottom; with the circle raised beside them they meet: M3 |
| C5 | The old card | R27 | PASS | Moved to `plans/fixes/abandoned/story-stepper-over-heading-tablet`, with Vijay's words |
| C6 | Automated baseline | all | FAIL | Coordinator's run at `ace2220`: 793 of 793; browser suite 60 of 62 |

## Brief, footprint and later commits
- **Brief:** spec sections 1 to 8 with the later decisions in its Decision Log: ring tap and hover show the name; off by default on all screens; built on one branch with `text-labels`.
- **Known gaps:** a tap straight to any chapter and the step names on desktop are given up on purpose (spec §2.6), so they are no findings.
- **Footprint:** 30 files changed; about 20 are named in spec §5 or its closing line. The others are tests that follow the new default, `ts/app.ts`, `ts/chatContext.ts`, `styles/06-field-guide-responsive.css` and the spec. Named but not touched: `tests/ui/keyboardFocusContract.ts` (M5).
- **Later commits:** `e797c84`, `ab450d6`, `ace2220`, `445349d`: records only, harmless.

## Requirements

| R# | Requirement | Status | Evidence |
| :--- | :--- | :--- | :--- |
| R1 | Ring with "2/4", blue, white and gray pieces, any number of chapters | built | `shots/R1-desktop-on.jpg`; pieces read at each step (1 done, 1 now, 2 to come); unit test with 1, 4 and 5 chapters |
| R2 | Left of the panel, ring 38, arrows 22 wide and about 10 px from the edge, icon beside the name | partial | 38 and 22 px hold. On phones the lower arrow is 3 px from the edge (S4) and the icon stands apart (S3) |
| R3 | Upper half previous, lower half next, about 52 × 48 px; dimmed at the ends | partial | Panel on: 52 × 42 px on phones, 52 × 47 px on desktop. Panel off: the ring takes the middle (S2) |
| R4 | Yellow line with the chapter's name only; "…" on the narrowest phones | partial | Name alone in all 96 chapters; cut on far more than the narrowest phones (S3) |
| R5 | Dives: Surface, Descent, Hunt or Sleep, Ascent | built | Seal walked by arrow; "Sleep" read in `ts/ui/controllers/hud.ts`, not walked |
| R6 | Keys `1` to `4`, `[` and `]` | built | Pressed in a story and a dive; count, address and ring follow |
| R7 | Two real buttons with names; ring says "Chapter 2 of 4" | built | "Next chapter: Blink — Slash!", "Previous chapter: Raise the Sails", read from the page |
| R8 | Panel hidden: mirrors Kame in size, height and distance; clears the timeline | partial | Height and distance match at the upright sizes and desktop (centers 42 px from each edge at `1280×800`); size does not: 38 against 48 or 52 px (S1). Lower arrow ends 14 px above the timeline on phones, 37 px on desktop |
| R9 | New name for a few seconds right of the circle, up to two lines, clear of Kame | built | All 96 names at `320×568` and `568×320`: gap to Kame 12 px or more, none cut |
| R10 | Hover holds the name, ring tap shows it for 4 s (chat) | built | Mouse and touch, see T5 |
| R11 | Sideways phones: always this look, ring 44 px, clear of "TOP VIEW" | built | `shots/R11-landscape.jpg`; TOP VIEW box and circle apart at `568×320` in chapter 3 |
| R12 | No captions while the panel is hidden | built | Panel off: only the chapter name shows; Settings disables captions with "Needs Story Panel" (`tests/ui/liveCaptionsContract.ts`) |
| R13 | The circle is an obstacle for the scene's labels; look at the manta close-up and the orca scale bar | partial | Labels and scale bar stay clear; the replay signs (M3) and the manta close-up (M4) do not |
| R14 | Button right after X-Ray, lit or dark, not sideways; switch leaves Settings; `B` stays | built | Same colors as X-Ray in both states; hidden at `844×390` and `568×320`; Settings list read |
| R15 | Hidden by default everywhere, two saved choices (chat) | built | Fresh start, resize and reload at `1280×800` and `390×844` |
| R16 | Gear dot does not count the panel | built | `ts/app/settings.ts`, `syncSettingsBadge` no longer reads it; unit test asserts it |
| R17 | Four buttons fit at 320 px | built | 198 to 308 px of 320, 26 px each, no overlap |
| R18 | The button writes the same choice as `B`; nothing else changes it | built | Saved value read after button, `B`, resize and reload |
| R19 | Fast taps stop at the ends; works paused and after the end | built | T2 |
| R20 | Focus stays on the panel button and on a dimmed arrow | built | Read after click, `B`, Enter four times, and after eight clicks |
| R21 | Never two circles | built | T7. Onboarding: the circle is hidden on the Atlas; the Quick Tour itself was not opened over a story |
| R22 | Desktop panel stays at 125 px | built | 124.8 px in all 96 chapters |
| R23 | "Previous" always goes to the chapter before | built | From the middle of chapter 4 to 3; `ts/app/bindings.ts:372` |
| R24 | Pause behaves as with `[` and `]` (chat) | built | Paused stays paused with the arrow and with `]` |
| R25 | README, REQUIREMENTS, two standards, template, preview base | built | All in `e1f276f..1d71e8d`; one line in `AGENTS.md` is left (N2) |
| R26 | Tests of spec §5 | partial | M2, M5 |
| R27 | Card `story-stepper-over-heading-tablet` closed | built | In `plans/fixes/abandoned/`, status "Abandoned (superseded by `chapter-circle`)" |

## Findings

### Must-Fix
- **M1 — At 2× speed a line is cut off on the smallest phones**
  - **Where:** `styles/04-story-dock-modals.css:201-212` (the 52 px column of the circle beside the text), `styles/06-field-guide-responsive.css:391-400`.
  - **What is wrong:** the circle takes width from the text, which now needs three lines and has room for two.
  - **Failure scenario:** the message ends in "Closed captioning not available at 2×"; the word "speed" is gone.
  - **Repro:** `320×568`, panel on, `?episode=hammerhead_breath_hold&speed=2`. Expected (`REQUIREMENTS.md:215`, "Closed captioning not available at 2× speed"): the whole line. Actual: text 47 px high in a 32 px box. From 360 px on it fits, but touches the panel's lower edge.
  - **Picture:** `shots/M1-phone.jpg`
  - **Fix:** give the text its width back at 320 px (narrower gaps, or hide the title while this line shows, as captions do).
  - **Escaped:** `check-ui`. The browser test "Top bar: back, story icon with its card, dive menu on phones" catches it and is red; the spec's record does not mention the browser suite.
- **M2 — The browser test of the flying title is red**
  - **Where:** `tests/ui/smoke.ui.ts:1098`: the test saves only `storyPanelPhone: true`; on desktop the panel is now off by default, so no title flies and the test waits 30 s in vain.
  - **What is wrong:** the app does what was decided, the test was not adapted. "Story-Archive ghost pill WAAPI final keyframe lands inside #btn-story-archive" fails each time.
  - **Failure scenario:** the day branch's merge gate runs this suite and stops; until then nothing watches the flying title.
  - **Fix:** add `storyPanel: true` there, then run the whole browser suite once and record it. No picture: it is a test.
  - **Escaped:** `rules/skills/build.md` and `rules/skills/verify-build.md` ask for `npm run test:ui`; the record of `chapter-circle` has no such row.
- **M3 — Replay signs lie on the "previous" arrow on phones**
  - **Where:** `ts/render/episodesShared.ts:994-995` (`drawReplayPill`) and `ts/render/hudLayout.ts:152-161` (`replayPillTopY`): the sign's place knows neither the circle nor Kame. `text-labels` put the signs 100 px above the bottom, this feature put an arrow at that height.
  - **What is wrong:** sign and arrow cover each other; at 320 px the raised Kame also touches the sign.
  - **Failure scenario:** in the slow-motion part, the moment to go back and look again, the arrow reads as part of the sign.
  - **Repro:** panel off (as a phone starts), X-Ray on, chapter 3, about 6 to 14 s in. `320×568`: mantis shrimp, electric ray, swordfish, thresher. `390×844`: mantis shrimp. Expected (spec §3.5 and `canvas-callouts-spec.md:44`, the circle is an obstacle like Kame): clear of it. Actual: the arrow stands on "SLOW-MO REPLAY".
  - **Pictures:** `shots/M3-phone.jpg` (390, then twice 320)
  - **Fix:** with the panel off on upright phones, put the sign above the circle's top edge, from the measured obstacle and not from a fixed number; move what is stacked above it along.
  - **Escaped:** `check-ui`, a test of the sign against the circle's box.
- **M4 — The manta's close-up lies under the "previous" arrow on small sideways phones**
  - **Where:** the close-up is drawn in `ts/render/episodes/sensoryReef/mantaRicochet.ts:370`; the circle starts 111 px above the bottom edge, the close-up ends 100 px above it.
  - **What is wrong:** spec §3.5 names exactly this place to look at, and the standard changed with this feature says "Tier 4 cards must not sit under Kame or the chapter circle" (`rules/standards/canvas-callouts-spec.md:44`).
  - **Failure scenario:** the arrow stands on the card's edge, right under its last line of text.
  - **Repro:** `568×320`, `?episode=manta_ricochet&xray=1`, chapter 3, for example 104 and 114 s after the start (seen in two separate runs).
  - **Picture:** `shots/M4-landscape.jpg`
  - **Fix:** end the close-up about 20 px higher there, or start it right of the circle.
  - **Escaped:** `check-ui`; `tests/manta-phone-panels.test.ts` does not know the circle.
- **M5 — No test ever presses an arrow**
  - **Where:** no test in `tests/` names `#btn-chapter-prev`, `#btn-chapter-next` or the click on the ring; `stepByDelta` (`ts/app/bindings.ts:372`) is not covered. `tests/ui/keyboardFocusContract.ts`, named in spec §5, was not changed.
  - **What is wrong:** `rules/skills/build.md` asks for contract cases "for any new UI controls". The four promises of the spec's Track A list were ticked without a test. I found them kept today, by hand.
  - **Failure scenario:** someone removes the two click listeners, and all 855 tests give the same result as now.
  - **Fix:** see *Test candidates*. No picture: it is a gap.
  - **Escaped:** `check-code`.

### Should-Fix
- **S1 — With the panel hidden, the ring is smaller than Kame**
  - `styles/04-story-dock-modals.css:261-266` keeps 38 px. Spec §3.1: "The circle mirrors Kame: same size"; the approved mock-up shows about 49 px beside Kame's 48. Built: 38 beside 48 (phones) and 52 (tablet, desktop). No decision in the log covers it; only sideways it is 44 beside 44.
  - **Repro:** any story, panel off, `1280×800` or `390×844`. **Picture:** `shots/S1-desktop-phone.jpg`
  - **Fix:** `var(--kame-size)` in that state, with taller arrow areas (S2); or Vijay's word that 38 is right, written into the spec. **Escaped:** `check-ui`.
- **S2 — With the panel hidden, only a strip is left for each arrow**
  - The ring takes the taps in the middle (`styles/04-story-dock-modals.css:344`), so each arrow has a strip 52 px wide and about 27 px high, 24 px sideways, plus thin edges beside the ring. Spec §2.3 says about 48 px, and tiny targets are the reason for this feature; hidden is how every phone starts.
  - **Failure scenario:** a finger that lands a little too low shows the name again instead of changing the chapter.
  - **Fix:** make the whole circle taller there, or let only the number take the tap. Vijay's wish for the ring tap can stay. No picture: the areas are invisible; measured point by point. **Escaped:** `check-ui`.
- **S3 — Chapter names are cut on ordinary phones, while the icon wastes room**
  - `styles/06-field-guide-responsive.css:395-399` still gives the icon its old 40 px box around a 20 px picture. Cut names of 96: 84 to 91 at 320 px, 46 to 66 at 360, 30 to 48 at 390, 31 at 412 (the wave sign beside the name costs some). Spec §2.4 expects this "on the narrowest phones". With a 20 px box, tried in the page: 67, 32 and 24.
  - **Repro:** panel on, `?episode=gannet_plunge_dive&chapter=2`. **Picture:** `shots/S3-phone.jpg`
  - **Fix:** let the box fit the icon on phones too; a little less letter spacing would save more. **Escaped:** `check-ui`.
- **S4 — On phones the lower arrow almost touches the panel's edge**
  - `styles/04-story-dock-modals.css:210`: at least 84 px high in a panel with less room inside, so it hangs over. Measured from 320 to 412 px: 13 px above the upper arrow, 3 px below the lower one; spec §2.2 says about 10.
  - **Picture:** `shots/S3-phone.jpg` (both halves). **Fix:** no minimum height with the panel on, or less padding. **Escaped:** `check-ui`.
- **S5 — The arrows fade away on pale sand**
  - White lines without an edge or shadow (`styles/04-story-dock-modals.css:255`); the ring has a dark disc, the arrows have nothing. The dimmed one cannot be seen at all there.
  - **Repro:** panel off, `?episode=dolphin_mud_ring`, chapter 1, `390×844` and `568×320`. **Picture:** `shots/S5-phone.jpg`
  - **Fix:** a dark drop shadow or outline on the arrow. **Escaped:** `check-ui`.

### Nice-to-have
- **N1 — Small steps sideways**
  - With the panel off (the default) the ring's center is 4 px higher than Kame's at `844×390` and `568×320`, and the name sits 6 px lower than the ring; with the panel saved as on, ring and Kame match. If a voice question starts within 4 s of a new chapter, the name stays without its circle.
  - **Fix:** use the sideways rule for both states, and hide the name with the circle. **Escaped:** `check-ui`.
- **N2 — Leftovers in the words**
  - `AGENTS.md:20` still says "4-step chapter stepper". `ts/ui/controllers/hud.ts:140`: the comment on the chapter's name now stands above the ring's function and speaks of dots. `tests/liveCaptions.test.ts:262` still has `stepLines`. **Escaped:** `check-code`.
- **N3 — Space on a focused arrow pauses the story**
  - `ts/app/keyboard.ts:298` takes Space for Play/Pause also from a focused button; X-Ray does the same, so it is the app's habit and Enter works. The old dots had their own handler for Space, which this change removed.
  - **Fix:** leave it, or let the two arrows keep Space. **Escaped:** `check-code`.

### Found at sign-off (round 1, `c61031f`)
- **M6 — On ordinary phones the replay sign jumps up and down (Must-Fix, caused by the fix of M3)**
  - **Where:** `ts/render/hudLayout.ts:174-192` (`replayPillTopY`) with `ts/render/episodesShared.ts:993-995` (`drawReplayPill`): the sign's height now depends on its width, and the width changes with the running number in it.
  - **What is wrong:** when the sign is just wide enough to reach the 8 px margin beside the circle or Kame, a different digit decides whether it is lifted by 48 px or not.
  - **Failure scenario:** mantis shrimp on a `390×844` phone: 27 jumps of 48 px in about 9 s, the first after 0.4 s ("0.09 ms" high, "0.10 ms" low). At `393×852`: 5 jumps. Electric ray at `375×667`: 5 jumps. With and without X-Ray. None at 360, 412 and 430 px, none in cuttlefish.
  - **Repro:** `390×844`, panel off, `?episode=mantis_shrimp_strike&chapter=3`, wait for the slow part. Expected: the sign stays where it is (the same promise as M1 of the `text-labels` report). Actual: it jumps.
  - **Picture:** `shots/M6-phone.jpg` (the same replay, moments apart)
  - **Fix:** decide the height once per sign, from a width that does not change: measure the label with its digits replaced by the widest one, or its longest text. `replayBadgeY` takes the same rectangle, so it follows.
  - **Escaped:** `tests/replay-pill-top.test.ts` tries only three fixed widths.
- **S6 — Two wordings of the same sign, and the standard still asks for the old one (Should-Fix, caused by the fix of M3)**
  - **Where:** `ts/render/episodes/pelagicHunters/sailfishInvisibleSword.ts:1217` and `ts/render/episodes/cetaceanPack/dolphinMudRing.ts:815` still draw "SLOW-MO REPLAY"; the other stories now say "REPLAY". Old wording also in `rules/standards/high-speed-replay-spec.md:46,58,68`, `plans/episodes/DESIGN_TEMPLATE.md:168` and `plans/features/text-labels/DESIGN.md:242`.
  - **What is wrong:** Vijay's words were "remove SLOW -MO". The next episode, built by the standard, would bring the long sign back.
  - **Fix:** the short wording in both stories, the standard, the template and that spec line. No picture: it is a wording.
  - **Escaped:** `check-code`; no test compares the wordings.

## Drift hunt
- **Unrequested behavior:** none. The circle disappears during a voice question while the panel is hidden; that is how "never two circles" was solved, and Kame's bubble takes the place.
- **Shared code:** `ts/ui/controllers/hudLayout.ts` serves every story; the managed labels made room for the circle in every picture. One text that does not go through the label manager runs behind it: brinicle, chapter 1, `568×320`, "Clear Blood • 0% Hemoglobin", which follows a fish. That is the kind of text in S1 of the `text-labels` report, so it is not counted again here. The new default changes the first look of every experience on desktop, as decided.

## Not checked
- A real phone and a real microphone (T11).
- Dives other than the seal; a sleep dive; dives in the scene sweep of T8.
- T8 has one picture per chapter and size, and six more each for the seven stories with replay signs; short moments between them were not seen. `320×568` was seen only for those seven, `360×640` and `768×1024` only in the boxes of T1.
- The labels around the circle at `1280×800` in manta and orca: not looked at.
- Sound: this feature does not touch it.
- The two red tests were not run on the older commit by me; the `text-labels` report ran both at `9fde57b`, where they pass.
- Pictures lie only in this report's folder, not also in `.reports/`, because I was to keep to this worktree.

## Test candidates
- **M1:** exists already ("Top bar"); keep its 320 px check.
- **M3:** for each replay sign at 320, 360 and 390 px, with the panel off: its box and the boxes of circle and Kame do not meet.
- **M4:** the manta close-up's box at `568×320` ends above the circle's top edge.
- **M5:** in the browser: click "next" eight times → 4/4 and focus still on the button; "previous" eight times → 1/4; the same while paused, and it stays paused; tap on the ring shows the name; the panel button keeps the focus; one circle at most in Cinema Mode and during a voice question.
- **S3, S4:** at 390 px the distance of both arrows to the panel's edge differs by 2 px at most; the icon's box is no wider than 24 px.

## Proposed spec corrections (for Vijay to approve)
- §3.1, only if he prefers the small ring: "same size" → "same height and distance from the edge; the ring stays 38 px".
- §2.3, add: "With the panel hidden, a tap on the ring shows the name; each arrow still has at least 44 px of height for itself."

## Answers
| Finding | Builder: answer | Builder: commit or reason | Vijay | Reviewer: sign-off |
| :--- | :--- | :--- | :--- | :--- |
| M1 | fixed | `38d6db8` — shortened 2× caption notice to `"No CC at 2x Speed"` (`ts/ui/controllers/hud.ts`, `REQUIREMENTS.md`, `tests/ui/topBarContract.ts`); fits on 1 line at `320×568` | *"or No CC at 2x Speed"* / *"even smaller"* | ok: one line at 320, 360, 375 and 390 px, 21 px clear of the edge; "Top bar" test passes |
| M2 | fixed | `38d6db8` — added `storyPanel: true` in `tests/ui/smoke.ui.ts:1098`; flying-title browser test passes | *"pls go ahead"* | ok: the test passes |
| M3 | fixed | `38d6db8` — removed `"SLOW-MO"` from replay signs and added obstacle-aware lift in `replayPillTopY`/`replayBadgeY` (`ts/render/hudLayout.ts`, `ts/render/episodesShared.ts`, `tests/replay-pill-top.test.ts`); verified clear at `390×844` & `320×568` | *"remove SLOW -MO is waht i meant"* / *"we can also lift it up by 15px"* | ok for the overlap: no sign touches circle or Kame at 320, 375, 390 and 667 px in eight stories (measured), swordfish at 320 px (picture); but the lift makes the sign jump, see M6; wording, see S6 |
| M4 | not fixed | Below minimum supported phone size (`375×667` / `667×375`); clears circle by 30 px at `667×375` (`tests/manta-phone-panels.test.ts` + live screenshot); listed as `→ never` in `plans/fixes/findings/20261226-chapter-circle/findings.md` | *"lets not worry about such small phones. the min dimension we should focus on is iphone SE (667x375)."* | listed (F1, never), accepted by Vijay; clear of the arrow at 667×375 in four pictures of chapter 3 |
| M5 | fixed | `38d6db8` — added arrow-click, paused-step, ring-tap, focus-retention, single-circle, tap-height & phone-panel checks in `tests/ui/keyboardFocusContract.ts` | *"pls go ahead"* | ok: the cases are there, press the real buttons, and pass |
| S1 | not fixed | Right as built per Vijay; spec §3.1 updated (`ring stays 38 px`) | *"the ring will be smaller than kame... it looks ok and we can settle for tihs small divergence"* | dropped, accepted by Vijay; spec §3.1 says so now |
| S2 | fixed | `38d6db8` — extended floating `#chapter-circle` tap zones to `44 × 56 px` upright / `39 × 56 px` sideways while keeping `38 px` ring; asserted in `tests/ui/keyboardFocusContract.ts` | *"yes. a bit more forgiving zone around the arrows would be nice for the trembling hands."* | ok: 44 px free above and below the ring upright, 39 px sideways; measured at seven sizes |
| S3 | fixed | `38d6db8` — removed leftover `40×40` `.story-icon` override in `styles/06-field-guide-responsive.css` (icon now `20 px`); asserted in `tests/ui/keyboardFocusContract.ts` | *"pls go ahead"* | ok: 20 px box |
| S4 | fixed | `38d6db8` — removed `min-height: 84px` when panel is on (`styles/04-story-dock-modals.css`); phone arrows symmetric `13 px / 13 px` (`<= 2 px` diff asserted in `tests/ui/keyboardFocusContract.ts`) | *"pls go ahead"* | ok: 13 / 13 px on phones and tablet, 17 / 17 px on desktop |
| S5 | fixed | `38d6db8` — two-stroke dark-navy-backed SVG chevrons (`index.html`, `styles/04-story-dock-modals.css`) + subtle `26 px` dark-navy translucent discs (`A2`) behind floating arrows; verified on Dolphin Mud Ring sand | *"A. can we have a gray transparnet circle around the arrows... A2 looks better on lighter background, right?"* / *"go"* | ok: seen on the pale sand at 390×844 and 667×375 |
| N1 | fixed | `38d6db8` — scoped panel-off `.chapter-circle` out of landscape media query, aligned sideways ring/toast/Kame centers (`314/314/314`), and hid `.chapter-toast` during voice Q&A | *"go"* (fix N1) | ok: ring, name and Kame at the same height at seven sizes; the name hides during a voice question |
| N2 | fixed | `38d6db8` — updated `AGENTS.md:20`, moved/updated `storyCardPhase` comment in `ts/ui/controllers/hud.ts`, removed unused `stepLines` in `tests/liveCaptions.test.ts` | *"pls go ahead"* | ok |
| N3 | not fixed | Right as built (matches X-Ray and top-bar buttons; `Enter` activates focused arrows) | *"go"* (leave N3 as is) | dropped, Vijay leaves it |
| M6 | | | | ok at 6b0e4b8: Vijay had it fixed their own way (fixed width, one decimal). At `390×844` the mantis shrimp sign moves 0 times (46 before), electric ray and cuttlefish by 4 px at most |
| S6 | | | | dropped by Vijay: "lets not worry about your feedback to the chapter-circle". Sailfish and Dolphin keep "SLOW-MO REPLAY" |

Round 1: checked at c61031f, open: M6, S6

Round 2: checked at 6b0e4b8, open: nothing. Browser suite 61/62: *Depth view* is still unreliable (green at `dc23b39`, red at `6b0e4b8`); listed as F5 in `plans/fixes/findings/20261226-text-labels/README.md`

Round 1, tests on `c61031f`: typecheck, build and 795/795 unit tests pass. Browser suite 61/62: "Depth view: fit, hover, keyboard, …" is red, three times out of three, with "Tap on open water closes the card". It is red in the same way at `e524ff1`, before these fixes, so they did not cause it. The test taps 40 px below the card, and that point lies on the page's footer (`atlas-map-footer`), not on the depth map. It passed on 2026-12-25; why it changed is unknown. It would stop the merge gate.
Also seen, older than these fixes: at 667×375 Sailfish's sign "SLOW-MO REPLAY" is drawn at the same place as the title of its "TOP VIEW" box (chapter 3).

## Review row for `DESIGN.md` (the builder adds it)
| `/check-feature plans/features/chapter-circle http://localhost:32979` | PASS AFTER FIXES | 2026-12-25 | Reviewed `445349d` on `20261225-text-labels`; Must-Fix: 5; report: `plans/code_reviews/20261225_chapter-circle_feature_check/report.md`; deferred: none; blocked: T11 (real phone) |

Next, in the builder's session: `/verify-build --answer plans/code_reviews/20261225_chapter-circle_feature_check/report.md`

Row for `DESIGN.md` after the sign-off (the builder adds it):
| `/check-feature plans/features/chapter-circle http://localhost:32979` | PASS | 2026-12-26 | signed off at `6b0e4b8`; report: `plans/code_reviews/20261225_chapter-circle_feature_check/report.md`; listed: M4; dropped by Vijay: S1, N3, S6 |

Signed off: Claude, Opus 5.6 (effort unknown), 2026-12-26, at 6b0e4b8
