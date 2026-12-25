# Fix Spec: Phone fixes (`phone-fixes`)

Five bugs and one small idea from Vijay's phone, decided one by one on 2026-12-24. Built in this order, one commit per item.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-25 | Vijay: *"yes three are approved too"* |
| 2a — Build & Polish | Done | 2026-12-25 | Trigger: `bug-run --ready 2,3` (`da2668e`, repair `fb85560`) |
| 2b — Checkpoint & Review | PASS | 2026-12-25 | Commit (`fix(phone-fixes): implemented`): `da2668e`, repaired at `fb85560` |
| Archived | Archived | 2026-12-25 | Moved to `plans/fixes/shipped/phone-fixes/` |

- **Track:** `Both`
- **Governing standards:** [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md) §2, [`episode-platform-and-ux-spec.md`](../../../rules/standards/episode-platform-and-ux-spec.md)
- **Source:** Vijay's phone log, 2026-12-24: bugs 1, 2, 3, 7, 8 and idea 2
- **Player impact:** blocked · on opening · stays · some players
- **Build after:** nothing left. `phone-view` is merged (`15fcf95`), and every point below was checked against it

![Four parts: story panel under the bottom edge, squid card close to the readouts, passport button before and after, migration label before and after](shots/phone-fixes-phone.webp)
*Vijay's phone, `432×861`, 2026-12-24. From top to bottom: (A) Gannet, chapter 1, the story panel under the edge; (B) Humboldt squid after `phone-view`, the small card 8 px below the readouts; (C) passport, today and tried in the running app; (D) Vertical Migration, today and a mock-up.*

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
2. The canvas takes its size from `#app`. A `ResizeObserver` on `#app` runs what the `resize` event runs today (`ts/app/bindings.ts`), so a bar that comes or goes is noticed without that event too. A change of height only must not move the story sideways (`refitEpisodeToWidth`).
3. The pop-ups limit their height with `100vh` in 15 places (`styles/02`, `05`, `06`, `08`). They use one variable, `--app-h`, set from the same observer, with `100dvh` as the fallback.
4. Where Chrome draws the page under the navigation bar, the bottom controls keep `env(safe-area-inset-bottom)`. Kame has it already; the story panel and the timeline need checking.

## 3. Info panels start 16 px below the readouts
Picture B.

**Cause.** Since `phone-view`, all side cards on upright phones start at the same place: 112 px (`UPRIGHT_PHONE_PANEL_TOP_PX`, `ts/render/hudLayout.ts:736`), while the readouts end at 104. Only 8 px are left.

**Fix.** The constant becomes **120**. That moves the small and the opened cards of 13 stories, and the manta's close-up and icon. Barreleye's lens has its own 112 (`barreleyeLensGeometry`); it uses the constant too, and its circle moves with it.
- Labels, spotlight badges, taps and the invisible buttons read the same boxes, so they follow by themselves.
- Coral places its water surface 8 px below the card (`tests/scene-room.test.ts`). It must still do so.
- Humboldt Squid shifts its mobile `heroY` factor slightly from `0.80` to `0.82` (`ts/episodes/humboldtSquidDoubleLife.ts`) so the squid stays clear of the 8 px lower opened card on narrow upright phones.
- The manta stayed at 112 in `phone-view` (Vijay: *"Leave as is"*), so that the two sessions did not get in each other's way. Vijay then told this session: *"you can update that once it is done as per the new spec that you will be writing"*.
- **Not touched:** the tuna's card (it measures the readouts), sideways phones, tablets, desktop.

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
1. **Fixed card** at the top right with `Time`, `Belly glow` and the name of the time of day. It looks like the small cards of the other stories (`drawSmallCard()`, `ts/render/sideCards.ts`) and starts at the same height. It has nothing more to show, so it has no corner mark and does not open. On sideways phones it shows only with X-Ray on, like the others; on desktop it sits where the other cards sit (264 px). Its size never changes. Labels and spotlight badges keep clear of it.
2. **Static label** in the old place: "Isolume • the light level they follow".
3. The Isolume number goes away: it is always the top bar's Depth.
4. **`Belly glow` in words, not percent** (Q1): `Faint`, `Brighter`, `Bright`.

**Follow-up, asked for by Vijay:** the same problem exists in 6 of the 8 dives and at least 12 of the 24 stories, this one included. Bubble net is the clearest: its label even shows "Net Ø … px". They get one spec of their own, together with his two label rules, his limit of four tags on screen and the tap-to-learn cards. It starts with the exact list.

## 8. Settled question
- **Q1. Belly glow.** Three words instead of a percentage. The number was the drawing's own brightness value, not a measurement, so it looked more exact than it is.

## Must-run tests
- `tests/app-height.test.ts` *(new)*: no `100vh` is left in `styles/`, and `#app` has no `vh` height. Fails today.
- `tests/sim-hud-xray.test.ts`: at `390×844`, `432×861` and `320×568` every side card, small and opened, and both lenses start at least 16 px below the readouts. Fails today.
- `tests/ui/smoke.ui.ts`, phone `390×844`: story panel, Kame and timeline end inside the screen; still true after the height changes from 844 to 790 and back.
- `tests/ui/depthColumnContract.ts`, touch, `390×844`: a tap on open water shows the depth; sliding on the scale moves the label and does not scroll; a drag on the water scrolls; a tap on an icon opens its card.
- Passport, `390×844` and `320×568`: the button is level with the title and does not cover it.
- Migration story, `390×844`, `844×390`, `1280×800`: the label text is the same at 5, 30, 60 and 90 s; panel and labels do not overlap.
- **Vijay's phone:** the app opened from the home screen and in Chrome, a story with the panel on, for a few minutes.

## Track Checklists
### Track A — UI, Routing & State
- [x] **Omitted vs. Explicit Inputs:** N/A, no setting changes.
- [x] **Idempotency & Re-Entry:** a new height never restarts a story or changes its chapter.
- [x] **History & Focus Hygiene:** the depth label adds no history entry; the passport's focus order stays.
- [x] **Panel-Swap Consistency:** N/A.

### Track B — Visual, Simulation & Standards
- [x] **Applicable invariants:** label clearance uses the moved boxes; the new card is a Tier 4 card with an exclusion box. Update `canvas-callouts-spec.md` §2 (16 px) and `plans/episodes/preview-base.html`.
- [x] **Factual claims:** check "Isolume • the light level they follow" against the story's sources and its fact card.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-25 | 768/768 passing (including new `tests/app-height.test.ts` and updated upright-phone/DVM assertions) |
| Live browser check | PASS | 2026-12-25 | Antigravity `:8129` (Playwright headless Chromium): mobile resize `844→790→844` (Story Panel on), real touch tap/scale-slide/open-water scroll, cluster shadows, passport button at `390×844` & `320×568`, DVM fixed card & static label at `390×844`, `844×390`, `1280×800` |
| Real phone, by Vijay (§2 and §4) | Pending | | Manual check on Vijay's phone (`Only you can check`) |
| Local checkpoint commit (`fix(phone-fixes): implemented`) | PASS | 2026-12-25 | `da2668e` (repaired at `fb85560`) |
| `/check-code 20261225-bugs-1 plans/fixes/phone-fixes` | PASS | 2026-12-25 | Reviewed da2668e, fixes verified at fb85560; fixed: M1, M2, M3, S1; listed: F1 |
| `/check-ui plans/fixes/phone-fixes 20261225-bugs-1 http://localhost:8129` | PASS | 2026-12-25 | Reviewed da2668e, fixes verified at fb85560 (Antigravity :8129, short check); fixed: M1, M2; open: S1 (was there before, listed: F1); blocked: T7 (real phone manual check) |

## Decision Log
- 2026-12-24 · Bug 1 · Only the space that is really there · Vijay: *"Lets only use what is actually available. sometimes the bottom panel takes a few 10s of pixels"*
- 2026-12-24 · Bug 2 · Panels stay on their side and move down · rejected: bottom right (covers something in 5 of 13 stories), top right for all · Vijay: *"16px below the top bar"*
- 2026-12-24 · Bug 2 after `phone-view` · One number instead of a new helper; the squid's card is at the top right now, like the others, and the manta's cards move too
- 2026-12-24 · Bug 3 · Tap for the depth, glide to scroll; the scale works as a slider · rejected: press and hold · Vijay: *"tap and get the depth info, glide your fingers and scroll down or up"*
- 2026-12-24 · Idea 2 · Plain circles behind, about 5 px apart · rejected: three real animals (hardly visible) · Vijay: *"I suggested it to make it look like it is a group and not a single icon"*
- 2026-12-24 · Bug 7 · Vijay: *"we can float it on top. so that it gets pinned exactly there"*
- 2026-12-24 · Bug 8 · Fixed panel and static label, the rest as a follow-up · Vijay: *"lets also note in the bug that there will be a followup with the rest of the episodes"*
- 2026-12-25 · Spec approved, with the belly glow in words · rejected: a percentage · Vijay: *"yes three are approved too"*
