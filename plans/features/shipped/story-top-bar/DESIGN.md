# Feature Spec: Back icon and story icon in the top bar (`story-top-bar`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-24 | Vijay: *"Yes, spec approved"* |
| 2a — Build & Polish | Approved | 2026-12-24 | Vijay: *"Ready for review"*. Started on: *"once we merge quick fixes, we can start the implementation of the new title bar on episodes right after"* |
| 2b — Checkpoint & Review | PASS | 2026-12-24 | Built by Opus 5.6. Commit (`feat(story-top-bar): implemented`): `adc33fd`. Bug walk, captions at 2×: *"Just say Close captioning not available at 2X speed currently."* |
| Archived | Implemented | 2026-12-24 | Vijay: *"Verified, archive it"* |

- **Track:** `Track A — UI / Routing / State`
- **Source:** Vijay, 2026-12-24, while the quick fixes were being built
- **Build order:** after `quick-fixes-20261224` is merged. `phone-view` points here for the top bar

## 1. Problem
The top-left button shows "Living Ocean Atlas" and the silhouette of the last chosen diver, in stories too: a sperm whale beside "Hammerhead". It does not look like a way back to the map, and on a phone nothing names the animal or the story.

## 2. What changes

![Phone: a dive with its menu open, and a story with Replay](shots/story-top-bar-phone.webp)
*Mock-up, phone `390×844`: a dive with its menu open on the left, a story on the right.*

![Desktop: one box with back icon, story icon with its name and Replay; card open](shots/story-top-bar-desktop.webp)
*Mock-up, desktop `1280×800`: a story with its card open above, a dive below.*

1. **One see-through blue box** holds everything at the top left: back icon, icon with name, the pace buttons in dives (on phones: the dive menu, point 6), and Replay. The parts have no boxes of their own, all have the same height, and thin lines part them. The box starts level with the panel or readout bar below it.
2. **Back icon** (`←`) at the far left, in stories and dives: does what the old button did. It keeps the glow and its wording when an expedition is complete.
3. **Icon of the story or dive** next to it. Stories use their emoji (`EPISODE_CATALOG[id].emoji`), dives their silhouette.
   - Desktop: the name and the place stand beside it ("Hammerhead / Central Pacific Ocean", "Bull Sperm Whale / Southern Ocean") and are part of the button.
   - Phones: only the icon.
4. **Clicking it opens the card of the map pin**, without "Watch Story →" / "Launch Dive →". Same texts, filled by the same code. A second click, a click outside, or `Esc` closes it.
   - The story pauses while the card is open and goes on afterwards, unless it was already paused, as with the fact cards.
5. **No title that appears for a few seconds.** "Living Ocean Atlas" stays on the start screen and as the page title.
6. **Dive menu on phones**, upright and sideways. One button shows the current pace as a word (`Typical ▾`) and opens a small menu: Typical, Deep, Sleep (the current one ticked), a line, and **Start again** (text only, no icon), which starts the dive again in the same pace; the button keeps its word. It replaces the three pace buttons and Replay in dives. A choice, a tap outside or `Esc` closes it.
   - Sideways phones already have such a button and menu (`#btn-live-profile-chip`, `#live-profile-switcher`): use them, and add "Start again".
   - Stories have no pace, so Replay stays a button of its own. Big screens keep all buttons in the box.
   - It fits everywhere: at `320×568` the menu button ends at 138 px and Pause starts at 230 px. Today Replay overlaps Pause there.

**Files:** `index.html`, `styles/02-top-bar-popovers.css`, `styles/06-field-guide-responsive.css`, `styles/08-voice-landscape.css`, `ts/ui/hudText.ts` (`buildBrandText`), `ts/app/settings.ts` (`applyDiverUI`), `ts/app/bindings.ts`, `ts/app/routing.ts`, `ts/ui/controllers/expeditionAtlas.ts` (`_fillPreviewCard` becomes a shared function), `ts/ui/controllers/overlays.ts` (pause and `Esc`), `ts/app/keyboard.ts`, `ts/quickTour.ts` if a step names the old button, `README.md`, `REQUIREMENTS.md`, tests.

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** N/A — no new options or links.
- [x] **Idempotency & Re-Entry:** opening and closing the card keeps chapter, progress and speed. Switching to another story or dive closes it and changes icon and name.
- [x] **History & Focus Hygiene:** the card adds nothing to the browser history. Focus goes to the card and returns to the icon. All buttons have spoken names; the dive menu's name includes the current pace.
- [x] **Panel-Swap Consistency:** the card closes when Settings, the chat, a fact card or the dive menu opens.

### Track B — N/A
No scene, standard or fact changes: the card's texts are the map's.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |
| M1 (`/check-code`): no unit test for the card's pausing | New | `1caaa62` | `tests/experience-card.test.ts`, 6 tests |
| S1 (`/check-code`): Back within the same story left the card open | New | `1caaa62` | Browser test `tests/ui/topBarContract.ts` |
| S2 (`/check-code`): the rule that hides the word Replay on tablets was there twice | New | `1caaa62` | Browser tests; same rule stays in `styles/07-atlas.css` |
| S1 (`/check-ui`): the icon opened the card on top of an open fact card | New | `0542a21` | Unit and browser test; sideways and upright phone in the app |
| S2 (`/check-ui`): dark strip behind the Story card on touch screens | Old | `82b3962` | Browser test; phone and tablet compared with the day branch |
| N1 (`/check-ui`): no words beside the "CC" sign at 2× speed | Old | `b32010c` | Unit and browser test; five screen sizes, chapter jump, back to 1×, reopened at 2× |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-24 | 687 of 687 at `b32010c`; browser tests 62 of 62 |
| Live browser check (`1280×800`, `390×844`, `360×640`, `320×568`, `844×390`; `Esc`, Back) | PASS | 2026-12-24 | No two buttons overlap, in a story and in a dive; the dive menu by touch and by keyboard |
| Local checkpoint commit (`feat(story-top-bar): implemented`) | Done | 2026-12-24 | `adc33fd` |
| `/check-code 20261223` | PASS | 2026-12-24 | Reviewed adc33fd, fixes verified at b32010c; fixed: M1, S1, S2; listed: none |
| `/check-ui plans/features/story-top-bar 20261223 http://localhost:8124` | PASS | 2026-12-24 | Reviewed 236a4d4, fixes verified at b32010c; test plan: Vijay *"Go"*; fixed: S1, S2, N1; listed: none; simulated touch; blocked: T7 on a real phone (manual check) |

## Decision Log
- 2026-12-24 · Ideation · Own icon and name instead of "Living Ocean Atlas" and the whale · Vijay: *"we can change living atlas to the name of the chapter and sperm whale icon with the icon of the episode"*
- 2026-12-24 · Ideation · Two buttons, back and info · rejected: a title that drops in for some seconds · Vijay: *"we do not even have to show the episode title in a transient pop over anymore"*
- 2026-12-24 · Ideation · The card is the one of the map pin · Vijay: *"yes the same ones we show when we click on the pin in the map view"*
- 2026-12-24 · Ideation · No start button in it · Vijay: *"yes we should hide the start story button inside the story"*
- 2026-12-24 · Ideation · One see-through box instead of three, all parts the same height · Vijay: *"can we make them all part of one transparent blue box? ... and the back icon should be the same height as the rest"*
- 2026-12-24 · Ideation · Phones: pace and Replay go into one menu; its button shows the word · rejected: an icon alone, which is hard to understand · Vijay: *"yes much better. love it. lets keep the word as we now have more space and would be hard to know what the icon means here"*
- 2026-12-24 · Fix Spec · Approved · Vijay: *"Yes, spec approved"*
- 2026-12-24 · Build · On phones "Start again" has no redo icon, restarts in the current pace and keeps the word on the button; big screens stay as they are · Vijay: *"this should not show the redo icon in the new icon layout. It should just restart the episode in whatever mode it was (typical or deep or sleep) and keep the label so"*, *"in the big layout no changes. only in the phone layouts"*
- 2026-12-24 · Build · "Phones" are screens up to 640 px wide and sideways phones, as in the rest of the app; the map card keeps its last line (chapters or oxygen)
- 2026-12-24 · Review · At 2× speed the Story card says "Closed captioning not available at 2× speed" · without "currently", which did not fit on phones up to 360 px wide · Vijay: *"Just say Close captioning not available at 2X speed currently."*
