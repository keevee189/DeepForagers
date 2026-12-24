# Feature Spec: Back icon and story icon in the top bar (`story-top-bar`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | | *"Spec approved"* → `Implementation Ready` + commit `spec(story-top-bar): approved` |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | Pending | | Commit (`feat(story-top-bar): implemented`): |
| Archived | Pending | | |

- **Track:** `Track A — UI / Routing / State`
- **Source:** Vijay, 2026-12-24, while the quick fixes were being built
- **Build order:** after `quick-fixes-20261224` is merged. `phone-view` says "the top bar stays as it is": on approval, that line there points here

## 1. Problem
The top-left button shows "Living Ocean Atlas" and the silhouette of the last chosen diver, in stories too: a sperm whale beside "Hammerhead". It does not look like a way back to the map, and on a phone nothing names the animal or the story.

## 2. What changes

![Phone: a dive with its menu open, and a story with Replay](shots/story-top-bar-phone.webp)
*Mock-up, phone `390×844`: a dive with its menu open on the left, a story on the right.*

![Desktop: one box with back icon, story icon with its name and Replay; card open](shots/story-top-bar-desktop.webp)
*Mock-up, desktop `1280×800`: a story with its card open above, a dive below.*

0. **One see-through blue box** holds everything at the top left: back icon, icon with name, the pace buttons in dives (on phones: the dive menu, point 5), and Replay. The parts have no boxes of their own, all have the same height, and thin lines part them. The box starts level with the panel or readout bar below it.
1. **Back icon** (`←`) at the far left, in stories and dives: does what the old button did. It keeps the glow and its wording when an expedition is complete.
2. **Icon of the story or dive** next to it. Stories use their emoji (`EPISODE_CATALOG[id].emoji`), dives their silhouette.
   - Desktop: the name and the place stand beside it ("Hammerhead / Central Pacific Ocean", "Bull Sperm Whale / Southern Ocean") and are part of the button.
   - Phones: only the icon.
3. **Clicking it opens the card of the map pin**, without "Watch Story →" / "Launch Dive →". Same texts, filled by the same code. A second click, a click outside, or `Esc` closes it.
   - The story pauses while the card is open and goes on afterwards, unless it was already paused, as with the fact cards.
4. **No title that appears for a few seconds.** "Living Ocean Atlas" stays on the start screen and as the page title.

5. **Dive menu on phones**, upright and sideways. One button shows the current pace as a word (`Typical ▾`) and opens a small menu: Typical, Deep, Sleep (the current one ticked), a line, and **Start again**, which does what Replay does. It replaces the three pace buttons and Replay in dives. A choice, a tap outside or `Esc` closes it.
   - Sideways phones already have such a button and menu (`#btn-live-profile-chip`, `#live-profile-switcher`): use them, and add "Start again".
   - Stories have no pace, so Replay stays a button of its own. Big screens keep all buttons in the box.
   - It fits everywhere: at `320×568` the menu button ends at 138 px and Pause starts at 230 px. Today Replay overlaps Pause there.

**Files:** `index.html`, `styles/02-top-bar-popovers.css`, `styles/06-field-guide-responsive.css`, `styles/08-voice-landscape.css`, `ts/ui/hudText.ts` (`buildBrandText`), `ts/app/settings.ts` (`applyDiverUI`), `ts/app/bindings.ts`, `ts/app/routing.ts`, `ts/ui/controllers/expeditionAtlas.ts` (`_fillPreviewCard` becomes a shared function), `ts/ui/controllers/overlays.ts` (pause and `Esc`), `ts/app/keyboard.ts`, `ts/quickTour.ts` if a step names the old button, `README.md`, `REQUIREMENTS.md`, tests.

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [ ] **Omitted vs. Explicit Inputs (Tri-State):** N/A — no new options or links.
- [ ] **Idempotency & Re-Entry:** opening and closing the card keeps chapter, progress and speed. Switching to another story or dive closes it and changes icon and name.
- [ ] **History & Focus Hygiene:** the card adds nothing to the browser history. Focus goes to the card and returns to the icon. All buttons have spoken names; the dive menu's name includes the current pace.
- [ ] **Panel-Swap Consistency:** the card closes when Settings, the chat, a fact card or the dive menu opens.

### Track B — N/A
No scene, standard or fact changes: the card's texts are the map's.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Live browser check (`1280×800`, `390×844`, `360×640`, `320×568`, `844×390`; `Esc`, Back) | | | No two buttons overlap, in a story and in a dive; the dive menu by touch and by keyboard |
| Local checkpoint commit (`feat(story-top-bar): implemented`) | | | |
| `/check-code <base-branch> plans/features/story-top-bar` | | | |
| `/check-ui plans/features/story-top-bar <base-branch> <url>` | | | |

## Decision Log
- 2026-12-24 · Ideation · Own icon and name instead of "Living Ocean Atlas" and the whale · Vijay: *"we can change living atlas to the name of the chapter and sperm whale icon with the icon of the episode"*
- 2026-12-24 · Ideation · Two buttons, back and info · rejected: a title that drops in for some seconds · Vijay: *"we do not even have to show the episode title in a transient pop over anymore"*
- 2026-12-24 · Ideation · The card is the one of the map pin · Vijay: *"yes the same ones we show when we click on the pin in the map view"*
- 2026-12-24 · Ideation · No start button in it · Vijay: *"yes we should hide the start story button inside the story"*
- 2026-12-24 · Ideation · One see-through box instead of three, all parts the same height · Vijay: *"can we make them all part of one transparent blue box? ... and the back icon should be the same height as the rest"*
- 2026-12-24 · Ideation · Phones: pace and Replay go into one menu; its button shows the word · rejected: an icon alone, which is hard to understand · Vijay: *"yes much better. love it. lets keep the word as we now have more space and would be hard to know what the icon means here"*
