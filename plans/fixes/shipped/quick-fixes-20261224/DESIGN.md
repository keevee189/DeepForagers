# Fix Spec: Quick fixes from the December triage (`quick-fixes-20261224`)

One list, built in this order, one commit per item. Everything here was decided with Vijay card by card on 2026-12-24.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-24 | Vijay: *"Spec approved"* |
| 2a — Build & Polish | Approved | 2026-12-24 | Vijay: *"start implementation"* |
| Vijay's look | OK | 2026-12-24 | Vijay: *"yes...look much better. clutter is gone"*. Was: **stop here** after 2b passes and before the merge into the day branch, because the captions change in every story. Goes on with his OK |
| 2b — Checkpoint & Review | PASS | 2026-12-24 | Built by Opus 5.6. Commit (`fix(quick-fixes-20261224): implemented`): 46c1fd8 |
| Archived | Implemented | 2026-12-24 | "start implementation" covers it; the 14 cards of §1 are in `shipped/` too |

- **Track:** `Both`
- **Governing standards:** [`canvas-callouts-spec.md`](../../../../rules/standards/canvas-callouts-spec.md), [`x-ray-spec.md`](../../../../rules/standards/x-ray-spec.md), [`episode-pacing-and-continuity-spec.md`](../../../../rules/standards/episode-pacing-and-continuity-spec.md)
- **Source:** triage of the open cards with Vijay, 2026-12-23 and 2026-12-24
- **Player impact:** blocked · on opening · stays · everyone
- **Build order:** before `phone-view`, which uses these captions. `depth-view-preview` is independent

## 1. The list

| # | Fix | What changes | Card it closes |
| :-: | :--- | :--- | :--- |
| 1 | **Bubble-net story is announced** | `lastChapterAnnounced: 0` → `-1` in `ts/episodes/bubbleNet.ts`, as in the other 23 stories | `bubble-net-ch1-announce` |
| 2 | **Captions in short pieces** | See §2 | new; answers the "words cut off" question of `story-card-caption-overflow-phone` |
| 3 | **`Esc` closes the top panel only** | In `ts/app/keyboard.ts`, check Shortcuts before Settings. The browser closes popovers on `Esc` too, so the handler must stop that when both are open. The rest of the card is dropped | `popover-stacking-esc-order` |
| 4 | **Barreleye: one message, whole label** | Remove the pop-up "NEMATOCYST STINGS DEFLECTED!" (`ts/sim/episodeUpdate.ts`); keep badge, sparkles and sound. Start `475nm` a few px further right (`ts/render/episodes/sensoryReef/barreleyeThief.ts`) | `barreleye-475nm-label-clipped` |
| 5 | **Tuna says each fact once** | See §3 | `tuna-spotlight-badge-jumps` |
| 6 | **Cuttlefish labels and the voice panel** | On sideways phones, hide a label that the open voice panel would push to its far side; it returns when the panel closes (`ts/render/hudLayout.ts`) | `xray-labels-across-voice-panel` |
| 7 | **Hammerhead tags clear the readouts** | All three tags use the measured bottom of the readout bar plus a gap, not a fixed 112 (`ts/render/episodes/pelagicHunters/hammerheadBreathHold.ts`). List other stories with a fixed height | `hammerhead-tag-touches-readouts-phone` |
| 8 | **Keyboard stays in the Quick Tour** | As in the card | `quick-tour-a11y-focus-trap` |
| 9 | **No old caption after a voice question** | As in the card; build after item 2 | `live-captions-voice-exit-sync` |
| 10 | **"Voice is off" card goes away on leaving** | As in the card | `voice-off-card-clear-on-cancel` |
| 11 | **Barreleye tests** | Take both from test commit `024e4d7` (clone `scratch/claude/20261223-fix-findings-now/trial/short`) | `barreleye-label-boxes-test`, `barreleye-lens-opacity-test` |
| 12 | **Depth test covers all 4 chapters** | Widen `tests/depth25d.test.ts`; Orca chapter 4 is a named known exception (13 px). No hunt for its cause | `depth25d-all-chapters-test` |
| 13 | **Docs** | Both cards in one edit | `episode-cycle-key-docs`, `hud-panels-preview-template-sync` |
| 14 | **List of duplicate facts** | Look through all 8 dives and 24 stories for facts shown twice (card, label, top bar, pop-up). **Only a list**, `duplicates.md` in this folder; no fixes | — |

**Closed as "let go"** (moved to `abandoned/`, with Vijay's words): `autoplay-unlock-skip-mute-click`, `settings-popover-locator-visibility`, `chapter-toast-instant-hide-on-voice`, `quick-tour-overlay-guards`, `live-captions-edge-unit-tests`, `manta-spotlight-badge-smoke-test`, `hud-panels-frame-dialog-query`, `atlas-moved-marker-dot-hidden`.

## 2. Captions in short pieces (item 2)

![One line cuts the sentence; two lines without the headline fit](shots/quick-fixes-20261224-phone.webp)
*Mock-up, phone. Top: one line. Middle and bottom: two lines, headline hidden.*

**Problem.** A caption holds a chapter's whole narration, and the Story card scrolls to its end at once (`_syncStoryBodyText`, `ts/ui/controllers/hud.ts`). Only the last words are ever seen.
- 155 of the 156 passages are longer than two lines on a phone (median 180 characters, longest 304).
- **With the voice off it can be worse:** if the clip was never loaded, a caption stays at most 9 s (`SILENT_CAPTION_MAX_SEC`), while 155 of 156 clips are longer than that (median 17.6 s).

**Fix.**
1. A pure function splits a passage into pieces that fit the space it is given (number of lines and width; two lines here): at sentence ends first, then at commas and dashes, then between words. No word is lost or cut. The narration text itself does not change.
2. The piece on screen follows the voice, by the share of the clip already played. Each piece's share is its length. By my count that gives 3.3 to 5.9 s per piece.
3. With the voice off, the same pieces run on the reading timer. Its length comes from the text, without the 9 s limit, unless the clip's length is known. Chapters already wait for the narrator for at most 8 s (`EPISODE_BOUNDARY_HOLD_MAX_SEC`): check that no last piece is cut off.
4. On phones the bold headline hides while a caption runs and returns afterwards. The chapter's name takes one line.
5. Screen readers get the whole passage once, not every piece.

**Learned from the two trial fixes** (`ef4661e`, `aa8cebc`; both scrolled the long text). These cases must work:
- **Pause and resume:** the caption stays at its piece.
- **The browser's own voice**, which reports no position: use an estimate, never stay on the first piece.
- **Turning the phone:** split again for the new width and stay at the same place in the text.

**Files:** `ts/narrator.ts`, `ts/ui/controllers/hud.ts`, `ts/app.ts`, `styles/06-field-guide-responsive.css`, `tests/liveCaptions.test.ts`, `REQUIREMENTS.md` ("2-line rolling cap").

## 3. Tuna (item 5)

- **Phones:** with X-Ray on, the Thermal Engine card hides, because the labels say the same. With X-Ray off it shows.
- **Phones:** at a catch, only the "Caught …" pop-up. Drop "Hydraulic 2nd Dorsal Lock!" and "Diving to / Rising to … m".
- **Phones:** no "Prey Capture Struggle" badge; its ring stays. The badge is shared with other dives, so only the tuna changes.
- **Heart.** The top bar shows the heart's **rate** ("slowing"), while card and label show its **temperature** ("steady", "ambient"). So these are two facts, not one:
  - Card and label use one shared function and the words from `REQUIREMENTS.md`: `ambient cold`, `rewarming`, `ram-fed`. The trial weekly check already built this (`6ed6099` in `scratch/claude/20261223-fix-findings-now/trial/weekly`): take it over, then change the card to the same words, since it still says "chilling" and "steady" there.
  - The card's line must not read as the rate. *First try:* `Heart: ram-fed`; if it does not fit, shorten the label, not the words.
  - **The heart label stays.** With the card hidden, it is the only place in the X-Ray view that shows the heart's temperature, and that is the point of this dive.

**Files:** `ts/render/heroOverlays.ts`, `ts/render/divers.ts`, `ts/sim/heroForaging.ts`, `tests/sim-hero-divers.test.ts`.

## Must-run tests
- `tests/sim-episode-telemetry.test.ts`: every story starts with its first chapter unannounced (fails today for bubble-net).
- `tests/liveCaptions.test.ts`: the pieces of all 156 passages join up to the original text and each fits two phone lines; the first piece shows at the start, the last at the end; pause, browser voice and voice off.
- `tests/ui/smoke.ui.ts` (or its own contract file, as that one is at its size limit): with Settings and Shortcuts open, `Esc` closes Shortcuts, a second `Esc` closes Settings.
- `tests/sim-hero-divers.test.ts`: tuna card and label agree in the descent, at depth and in the ascent.
- Phone `390×844` and `360×640`, manta chapter 3, voice on and voice off: the caption starts with "How does it filter" and ends with "zero percent clog!".
- Desktop `1280×800` and tablet `768×1024`, manta chapter 3: the same.
- `tests/quick-tour.test.ts` (item 8): `Tab` on the last control goes to the first, `Shift+Tab` on the first goes to the last. In the browser at `1280×800`: focus never leaves the tour.
- `tests/liveCaptions.test.ts` (item 9): captions switched off during a voice question; when it ends, the card already holds the chapter summary, not the old caption.
- `tests/story-panel-toggle.test.ts` (item 10): the "Voice is off" card and its timer are gone after leaving the screen and after a new trip.
- Phone `390×844`, tuna, X-Ray on and off: no fact twice, one message per catch.
- Phone `390×844`, hammerhead chapter 2: a gap between tag and readouts.
- Sideways phone `844×390`, cuttlefish chapter 1 with X-Ray, `?test=true&mockVoice=1`, hold `K`: no label right of the voice panel; both are back afterwards.
- Desktop `1280×800` and sideways `844×390`, barreleye chapter 3: watch the whole chapter. If the badge still jumps sides, one line on the findings list.

## 4. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs:** N/A — no new options or links.
- [x] **Idempotency & Re-Entry:** a chapter jump during a caption starts the new passage at its first piece.
- [x] **History & Focus Hygiene:** after closing Shortcuts with `Esc`, focus is on its button in Settings.
- [x] **Panel-Swap Consistency:** N/A — no panel is swapped.

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Applicable invariants:** label clearance (`canvas-callouts-spec.md` §2), narration headroom unchanged.
- [x] **Factual claims:** the tuna's three heart states match its Science Claims.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |
| M1 of `/check-code`: caption stuck when the voice is switched during a line | new | bf1741a | Tests in `liveCaptions.test.ts`; browser at `390×844`, both directions |
| M2, M3, S2, S3 of `/check-code`: missing tests | new | 0e2e103 | Each fails without its fix |
| S1 of `/check-code`, `/check-ui` M1: tuna says "24/7" and "chilling" twice on phones | old | bf1741a, 5ab6b8e | `sim-hero-divers.test.ts`, all three kinds of dive |
| S4 of `/check-code`, `/check-ui` S5: caption starts over when the voice is switched off during a pause | new | 5ab6b8e | `liveCaptions.test.ts` |

## 5. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-24 | 680 of 680 |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back) | PASS | 2026-12-24 | Playwright, own files, no shared server: `smoke.ui` 53 of 53 (again at 5ab6b8e), `update.ui` 8 of 8; the must-run pictures. Barreleye chapter 3: the badge does jump sides with X-Ray on, as before this change (found by `/check-ui`): listed as F1 |
| Local checkpoint commit (`fix(quick-fixes-20261224): implemented`) | 46c1fd8 | 2026-12-24 | |
| `/check-code 20261223` | PASS | 2026-12-24 | Reviewed 46c1fd8, fixes verified at 54fe401; fixed: M1, M2, M3, S1, S2, S3, S4; listed: N1, N2, N3, N4 (F5 to F8) |
| `/check-ui plans/fixes/quick-fixes-20261224 20261223 http://localhost:8124` | PASS | 2026-12-24 | short check; Reviewed 46c1fd8, fixes verified at 0cd5a8c; fixed: M1, S2, S5; listed: S1, N1, N2, N3 (F1, F3, F4, F9); already carded: S3 (`spotlight-badge-covers-cards-other-episodes`), S4 (`manta-telemetry-under-story-card`); simulated input; real phone and microphone (T21): for Vijay |

## Decision Log
- 2026-12-24 · Triage · Captions: two lines, headline hidden · rejected: one line, because it cuts sentences · Vijay: *"caption is important. two lines would be my preference. so hide the title then"*
- 2026-12-24 · Triage · `Esc` order only · Vijay: *"no need for any other complex fixes"*
- 2026-12-24 · Triage · Tuna: remove duplicates · Vijay: *"we just need to clean up those dups"*
- 2026-12-24 · Triage · 16 small cards settled, 7 let go · Vijay: *"your recommendations work"*
- 2026-12-24 · Fix Spec · Approved with the tuna's heart label kept · rejected: dropping it, which would lose the heart's temperature · Vijay: *"Spec approved"*
- 2026-12-24 · After approval, from the review of the specs · Tests added for items 8, 9 and 10; one stop for Vijay before the merge; pieces are cut for any number of lines; build order written down · Vijay: *"there were some valid points"*
- 2026-12-24 · After approval, found while checking the review · The tuna's heart words follow `REQUIREMENTS.md` (`ambient cold`, `rewarming`, `ram-fed`) instead of the new ones first written here, and the weekly trial's fix is reused
- 2026-12-24 · Build · The cuttlefish card named the wrong cause: on sideways phones both labels always sit at the far right, about 450 px from the animal, also without the voice panel. As agreed, they hide only while the panel is open
- 2026-12-24 · Build · On phones the chapter's name is cut with "…" to keep one line; the headline comes back when the voice finishes, while the last piece stays
- 2026-12-24 · Build · Caption styles are in `styles/04-story-dock-modals.css` and `styles/08-voice-landscape.css`, not in the 06 file named in §2
- 2026-12-24 · Build · Items are bundled in WIP commits instead of one commit each
- 2026-12-24 · Added during the build · The Story card shows only the chapter's name in every story and on every screen; the log keeps the full line. In stories the name beside the dots goes, because it would now stand there twice · Vijay: *"why can't we universally just show the chapter title. Everyone knows the title name already. and dots will let people know what chapter they are on"*
- 2026-12-24 · Set apart for its own spec · Top bar: a back icon to the map and the episode's icon, which opens the card of the map pin without its start button · rejected: a title that drops in for some seconds · Vijay: *"yes the same ones we show when we click on the pin in the map view"*, *"we should hide the start story button inside the story"*
- 2026-12-24 · Vijay's look · OK for the merge, on the before and after pictures · Vijay: *"yes...look much better. clutter is gone"*
