# Fix Spec: Phone fixes (`phone-fixes`)

Five bugs and one small idea from Vijay's phone, decided one by one on 2026-12-24. Built in this order, one commit per item.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | | *"Spec approved"* → `Implementation Ready` + commit `spec(phone-fixes): approved` |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(phone-fixes): implemented`): |
| Archived | Pending | | |

- **Track:** `Both`
- **Governing standards:** [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md) §2, [`episode-platform-and-ux-spec.md`](../../../rules/standards/episode-platform-and-ux-spec.md)
- **Source:** Vijay's phone log, 2026-12-24: bugs 1, 2, 3, 7, 8 and idea 2
- **Player impact:** blocked · on opening · stays · some players
- **Build after:** `phone-view` is merged. Both change `ts/render/episodesShared.ts`, `ts/app.ts` and `styles/08-voice-landscape.css`

![Four parts: story panel under the bottom edge, squid panel close to the readouts, passport button before and after, migration label before and after](shots/phone-fixes-phone.webp)
*Vijay's phone, `432×861`, 2026-12-24. From top to bottom: (A) Gannet, chapter 1, the story panel under the edge; (B) Humboldt squid, the Oxygen panel close to the readouts; (C) passport, today and tried in the running app; (D) Vertical Migration, today and a mock-up.*

## 1. The list

| # | Phone log | Fix |
| :-: | :--- | :--- |
| 1 | Bug 1 | The app is never taller than the visible screen |
| 2 | Bug 2 | Info panels start 16 px below the readouts |
| 3 | Bug 3 | Touch shows the depth in the Depth view |
| 4 | Idea 2 | A group of depth markers looks like a group |
| 5 | Bug 7 | The passport's close button is in the corner |
| 6 | Bug 8 | The migration story's label stops changing |

## 2. The app is never taller than the visible screen
**Cause.** `#app` is `100vh` high (`styles/01-base-shell.css:73`), while the timeline is `position: fixed; bottom: 0`. On a phone `100vh` can be the largest possible screen, with the system bars counted in. In picture A `#app` is about 56 px too tall, so the story panel slides under the edge, and the canvas is stretched, because it is drawn for `window.innerHeight`.
- Reproduced by making `#app` 56 px taller. **Not known:** why the phone does this only sometimes. Vijay sees the bottom bar "take a few 10s of pixels" at those moments.

**Fix.**
1. `#app` gets the same box as the timeline: `position: fixed; inset: 0`. No `vh`, and no `dvh` either: it may have the same flaw in an installed app.
2. The canvas takes its size from `#app`, and follows it with a `ResizeObserver`, so a bar that comes or goes is noticed even without a `resize` event (`ts/renderer.ts`, `ts/app/bindings.ts`).
3. The pop-ups limit their height with `100vh` in 15 places (`styles/02`, `05`, `06`, `08`). They use one variable, `--app-h`, set from the same observer, with `100dvh` as the fallback.
4. Where Chrome draws the page under the navigation bar, the bottom controls keep `env(safe-area-inset-bottom)`. Kame has it already; the story panel and the timeline need checking.

## 3. Info panels start 16 px below the readouts
Picture B.

**Cause.** On upright phones each panel has its own fixed top, while the readouts end at 104: swordfish and gannet 100, squid 106, cuttlefish and barreleye lens 112, coral, octopus, sailfish, larvacean and dolphin 116, iguana 118.

**Fix.** One helper beside `replayPillTopY()` in `ts/render/hudLayout.ts` gives the top for all of them: the measured bottom of the readouts plus 16 px, and 120 when nothing is measured yet. The panels stay on their side of the screen and only move down.
- A panel's box is also used for label clearance, spotlight badges and taps. All of them must get the same value.
- Six stories switch to the phone layout below 700 px, the others below 640 px. Check 680 px too.
- **Not touched:** panels that sit lower (electric ray, mantis shrimp), the tuna's card (it already measures), sideways phones, desktop. The manta's cards stay at 112, about 8 px below the readouts, as built in `phone-view` (Vijay to that session, 2026-12-24: *"Leave as is"*).
- After the move, no panel may cover its animal at the start of a chapter.

## 4. Touch shows the depth in the Depth view
**Cause.** `ts/ui/depthColumn.ts` skips touch in `pointermove` on purpose: the column is taller than the screen, so a drag has to scroll the page.

**Fix.**
1. **Tap on open water:** the blue depth label jumps there and stays until the next tap. The tap still closes an open card or group first, as today; then it shows the depth.
2. **Slide on the scale at the left** (52 px wide on phones): the label follows the finger and the page does not scroll (`touch-action: none` on the scale only).
3. **Drag anywhere else:** scrolls the page, as today. No label while scrolling.

The text is the same as with a mouse, "3,000 m+" included. No press-and-hold: nothing on the screen would tell people about it.

## 5. A group of depth markers looks like a group
One animal in front as today, and two plain circles with bright rims behind it, each about 5 px further out. The count stays. No other animals in the circles behind: too little of them would show. Only `.depth-marker.is-cluster .depth-marker-disc` in `styles/10-depth-column.css`; the tap area and the spacing to other icons stay.

## 6. The passport's close button is in the corner
Picture C.

**Cause.** Below 640 px the header becomes a column (`styles/09-passport-quiz.css:1073`), and the button shares a group with the "Expeditions" pill.

**Fix.** Below 640 px the button floats in the top right corner, level with the title, and the title keeps 44 px free for it. Its tap area grows from 30 to 44 px without looking bigger. The header keeps its height at 432 px and gets 16 px taller at 320 px. The `Tab` order does not change.

## 7. The migration story's label stops changing
Picture D.

**Cause.** One label under the migrating animals holds the time of day, the clock, the depth and the glow, and moves with them (`ts/render/episodes/polarAbyssal/dvm.ts:531`).

**Fix.**
1. **Fixed panel** at the top right: `Time`, `Belly glow`, and the name of the time of day. The mock-up's title "Nightfall" would be wrong at dawn, so the title is "Day and night". On phones it uses the helper of §3; on desktop it sits where the other stories' panels sit (264 px). Its size never changes. Labels and spotlight badges keep clear of it.
2. **Static label** in the old place: "Isolume • the light level they follow".
3. The Isolume number goes away: it is always the top bar's Depth.
4. **`Belly glow` in words, not percent** (Q1): `Faint`, `Brighter`, `Bright`.

**Follow-up, asked for by Vijay:** the same problem exists in 6 of the 8 dives and at least 12 of the 24 stories, this one included. Bubble net is the clearest: its label even shows "Net Ø … px". They get one spec of their own, together with his two label rules and the tap-to-learn cards. It starts with the exact list.

## 8. Open question
- **Q1. Belly glow.** The mock-up shows "8%", like the label today. That number is the drawing's own brightness value, not a measurement, so it looks more exact than it is. *Suggestion: three words. They also change less often, which was the point of the bug.*

## Must-run tests
- `tests/app-height.test.ts` *(new)*: no `100vh` is left in `styles/`, and `#app` has no `vh` height. Fails today.
- `tests/sim-hud-xray.test.ts`: at `390×844`, `432×861` and `680×900` every panel of §3 starts at least 16 px below the readouts; the same box is used for labels. Fails today.
- `tests/ui/smoke.ui.ts`, phone `390×844`: story panel, Kame and timeline end inside the screen; still true after the height changes from 844 to 790 and back.
- `tests/ui/depthColumnContract.ts`, touch, `390×844`: a tap on open water shows the depth; sliding on the scale moves the label and does not scroll; a drag on the water scrolls; a tap on an icon opens its card.
- Passport, `390×844` and `320×568`: the button is level with the title and does not cover it.
- Migration story, `390×844`, `844×390`, `1280×800`: the label text is the same at 5, 30, 60 and 90 s; panel and labels do not overlap.
- **Vijay's phone:** the app opened from the home screen and in Chrome, a story with the panel on, for a few minutes.

## Track Checklists
### Track A — UI, Routing & State
- [ ] **Omitted vs. Explicit Inputs:** N/A, no setting changes.
- [ ] **Idempotency & Re-Entry:** a new height never restarts a story or changes its chapter.
- [ ] **History & Focus Hygiene:** the depth label adds no history entry; the passport's focus order stays.
- [ ] **Panel-Swap Consistency:** N/A.

### Track B — Visual, Simulation & Standards
- [ ] **Applicable invariants:** label clearance uses the moved boxes; the new panel is a Tier 4 card with an exclusion box. Update `canvas-callouts-spec.md` §2 (16 px) and `plans/episodes/preview-base.html`.
- [ ] **Factual claims:** check "Isolume • the light level they follow" against the story's sources and its fact card.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Live browser check | | | |
| Real phone, by Vijay (§2 and §4) | | | |
| Local checkpoint commit (`fix(phone-fixes): implemented`) | | | |
| `/check-code <base-branch> plans/fixes/phone-fixes` | | | |
| `/check-ui plans/fixes/phone-fixes <base-branch> <url>` | | | |

## Decision Log
- 2026-12-24 · Bug 1 · Only the space that is really there · Vijay: *"Lets only use what is actually available. sometimes the bottom panel takes a few 10s of pixels"*
- 2026-12-24 · Bug 2 · Panels stay on their side and move down · rejected: bottom right (covers something in 5 of 13 stories), top right for all · Vijay: *"16px below the top bar"*
- 2026-12-24 · Bug 3 · Tap for the depth, glide to scroll; the scale works as a slider · rejected: press and hold · Vijay: *"tap and get the depth info, glide your fingers and scroll down or up"*
- 2026-12-24 · Idea 2 · Plain circles behind, about 5 px apart · rejected: three real animals (hardly visible) · Vijay: *"I suggested it to make it look like it is a group and not a single icon"*
- 2026-12-24 · Bug 7 · Vijay: *"we can float it on top. so that it gets pinned exactly there"*
- 2026-12-24 · Bug 8 · Fixed panel and static label, the rest as a follow-up · Vijay: *"lets also note in the bug that there will be a followup with the rest of the episodes"*
