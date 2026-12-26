# Feature Spec: Chapter circle (`chapter-circle`)

One circle with two large arrows replaces the four small chapter dots, and the Story Panel gets its own button beside X-Ray.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Feature Spec | Implementation Ready | 2026-12-25 | Vijay: *"approve it. looks good"* |
| 2a — Build & Polish | Done | 2026-12-25 | Built on `20261225-text-labels` alongside `text-labels` for combined review |
| 2b — Checkpoint & Review | PASS | 2026-12-25 | Commit (`feat(chapter-circle): implemented`): `86ba152`; fixes at `1d71e8d`; built by Gemini Neon (Medium) |
| Archived | Implemented | 2026-12-26 | Signed off by Claude (Opus 5.6) at `6b0e4b8`; archived per Vijay |

- **Track:** `Track A — UI`
- **Governing standards:** [`episode-platform-and-ux-spec.md`](../../../rules/standards/episode-platform-and-ux-spec.md) §1.1 (it asks for a 4-step stepper, so it changes too), [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md) §2
- **Source:** Vijay's phone log, 2026-12-24: ideas 1, 5 and 6
- **Build after:** nothing left. `phone-view` is merged (`15fcf95`); it kept the white dots, "Ch 3/4" and the switch in Settings, so this spec replaces those directly
- **Also solves:** `story-stepper-over-heading-tablet`, and the chapter name part of `story-card-caption-overflow-phone`

## 1. Why
The dots are tiny and about a finger apart, so taps go wrong. Since `phone-view` the panel starts hidden on phones, and then there is no way to change the chapter by touch. The switch for the panel is buried in Settings.

## 2. The circle (all screens)
![Circle at the left of the Story Panel, arrows above and below](shots/circle-panel-on.webp)
*Mock-up, `448×893`, panel on*

1. **Look:** a ring with "2/4" inside, an arrow above (previous) and one below (next). One piece of the ring per chapter: blue is done, white is now, gray is still to come. It works for any number of chapters.
2. **Place:** at the left of the Story Panel. Ring 38 px, arrows 22 px wide and about 10 px from the panel's edge. The chapter icon moves beside the chapter name. On phones the panel stays 96 px high.
3. **Tap areas:** the whole upper half is "previous", the whole lower half "next", each about 52 × 48 px. With the panel hidden, a tap on the ring shows the name; each arrow still has a forgiving unobstructed tap zone (~44 × 56 px upright, ~39 × 56 px sideways). At the first and last chapter the arrow without a target is dimmed.
4. **The yellow line** shows only the chapter's name, without the animal and "Ch 3/4". On the narrowest phones a long name ends in "…".
5. **Dives** use it for Surface, Descent, Hunt or Sleep, and Ascent.
6. **What is lost:** a tap straight to any chapter, and the step names on desktop. The keys `1` to `4`, `[` and `]` still work.
7. **Screen readers:** two real buttons ("Next chapter: …"); the ring says "Chapter 2 of 4".

## 3. Panel hidden: circle left, Kame right
This is what a phone shows first, since the panel starts hidden there.

![Circle bottom left, chapter name beside it, Kame bottom right](shots/circle-panel-off.webp)
*Mock-up. Top: `448×893`. Bottom: `320×568`.*

1. The circle mirrors Kame: same height and distance from the edge; the ring stays 38 px. Kame moves up about 23 px, so that the lower arrow clears the timeline. Floating arrows use a two-stroke dark-navy-backed chevron with a subtle translucent dark-navy disc so both active and dimmed arrows stay readable on light backgrounds like sand.
2. A new chapter's name shows for a few seconds **to the right of the circle**, level with it, never above it. Up to two lines, always clear of Kame. This replaces the label beside Kame. Hovering the chapter circle (desktop/pointer) holds the current chapter's title open in that same spot until the pointer leaves; tapping/clicking the center ring peeks it there for 4 s.
3. **Sideways phones** have no panel, so this is how they always look, with a ring of 44 px like Kame there. The bottom left corner is free: the dive readouts are gone, and `tests/scene-room.test.ts` keeps the first 74 px clear of Sailfish's "TOP VIEW" box. That box starts at 212 px on the smallest screen, so the chapter name gets two lines there.
4. No captions while the panel is hidden, as today.
5. The circle is an obstacle for the scene's labels, like Kame. Two things to look at: the manta's close-up at `568×320`, which ends 100 px above the bottom edge, and the orca story's scale bar.

## 4. Story Panel button (all screens except sideways phones)
It sits right after X-Ray and works exactly like it: lit when the panel is on, dark when it is off. The switch leaves Settings; `B` stays. The Story Panel starts **hidden on all screens** by default (opt-in via the button or `B`), while still keeping the two saved choices of today: one for phones (`storyPanelPhone`) and one for everything else (`storyPanel`). The dot on the Settings gear no longer counts the panel, because the button shows it. Four buttons fit at 320 px.

## 5. Files
`index.html`, `ts/app/domCache.ts`, `ts/app/bindings.ts`, `ts/app/settings.ts`, `ts/ui/controllers/domRefs.ts`, `ts/ui/controllers/hud.ts`, `ts/ui/controllers/hudLayout.ts`, `styles/02-top-bar-popovers.css`, `styles/04-story-dock-modals.css`, `styles/08-voice-landscape.css`; tests `story-panel-toggle`, `tests/ui/storyPanelContract.ts`, `tests/ui/topBarContract.ts`, `tests/ui/keyboardFocusContract.ts`; docs `REQUIREMENTS.md`, `README.md`, the two standards, `plans/episodes/DESIGN_TEMPLATE.md`, `plans/episodes/preview-base.html`.

After the build, close the card `plans/fixes/micro/story-stepper-over-heading-tablet`.

## 6. Track Checklists
### Track A — UI, Routing & State
- [x] **Omitted vs. Explicit Inputs:** the button writes the same saved choice as `B`; nothing else changes it.
- [x] **Idempotency & Re-Entry:** quick repeated taps never pass the first or last chapter; it works while paused and after the story has ended.
- [x] **History & Focus Hygiene:** switching the panel keeps the focus on the button; an arrow that gets dimmed does not lose it.
- [x] **Panel-Swap Consistency:** panel on and off never show two circles, also during voice questions, in Cinema Mode and during onboarding.

### Track B — N/A, except the label clearance in §3

## 7. Screens to check
Phone `390×844`, `360×640`, `320×568`; sideways `844×390`, `568×320`; tablet `768×1024`; desktop `1280×800`. Panel on and off, a story, a dive, first and last chapter, voice question open.

## 8. Settled questions
- **Q1. Desktop:** the look below. In the mock-up the panel grows from 125 to 131 px; the build keeps it at 125.

![Desktop with the panel on, then hidden](shots/desktop.webp)
*Mock-up, `1280×800`. Top: panel on. Bottom: panel hidden.*

- **Q2. Previous in the middle of a chapter:** always the chapter before, like the key `[`.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |
| `/check-feature M1` | New | `38d6db8` | Shortened 2× caption notice to `"No CC at 2x Speed"`; verified at `320×568` (single line, fits) and `tests/ui/topBarContract.ts` PASS |
| `/check-feature M2` | New | `38d6db8` | Added `storyPanel: true` to ghost-pill test in `tests/ui/smoke.ui.ts`; Story-Archive ghost pill browser test PASS |
| `/check-feature M3` | New | `38d6db8` | Dropped `"SLOW-MO"` from replay signs + obstacle-aware lift in `replayPillTopY`/`replayBadgeY`; verified via `tests/replay-pill-top.test.ts` and `390×844` / `320×568` Mantis Shrimp live screenshots |
| `/check-feature M5` | New | `38d6db8` | Added arrow-click, paused-step, ring-tap, focus-retention, single-circle, tap-height & phone-panel checks in `tests/ui/keyboardFocusContract.ts`; browser contract test PASS |
| `/check-feature S2` | New | `38d6db8` | Extended floating `#chapter-circle` tap zones (`44 × 56 px` upright, `39 × 56 px` sideways) while keeping `38 px` ring; verified in `tests/ui/keyboardFocusContract.ts` + live measurements |
| `/check-feature S3` | New | `38d6db8` | Removed leftover `40×40` `.story-icon` override in `styles/06-field-guide-responsive.css` (icon now `20 px`); verified in `tests/ui/keyboardFocusContract.ts` + `320×568`/`390×844` screenshots |
| `/check-feature S4` | New | `38d6db8` | Removed `min-height: 84px` when panel is on (`styles/04-story-dock-modals.css`); phone arrows symmetric `13 px / 13 px` (`<= 2 px` diff asserted in `tests/ui/keyboardFocusContract.ts`) |
| `/check-feature S5` | New | `38d6db8` | Two-stroke dark-navy-backed SVG chevrons + subtle `26 px` dark-navy translucent discs (`A2`) behind floating arrows; visually verified on Dolphin Mud Ring sand (`390×844`) and Manta (`667×375`) |
| `/check-feature N1` | New | `38d6db8` | Scoped panel-off `.chapter-circle` out of landscape media query, aligned sideways ring/toast/Kame centers (`314/314/314`), and hid `.chapter-toast` during voice Q&A; visually verified at `667×375` |
| `/check-feature N2` | New | `38d6db8` | Updated `AGENTS.md:20`, moved/updated `storyCardPhase` comment in `ts/ui/controllers/hud.ts`, removed unused `stepLines` in `tests/liveCaptions.test.ts`; `npm test` 795/795 PASS |

## Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-25 | 793/793 passed (0 failed) |
| Live browser check | PASS | 2026-12-25 | Playwright on `:8129` across `1280×800`, `768×1024`, `390×844`, `360×640`, `320×568`, `844×390`, `568×320`; hover hold/leave, ring-click peek, prev/next step, panel toggle, Hero Diver dive; 0 console/page errors |
| Real phone, by Vijay | | | |
| Local checkpoint commit (`feat(chapter-circle): implemented`) | Done | 2026-12-25 | `86ba152` on `20261225-text-labels` |
| `/check-code 20261225 plans/features/chapter-circle` | PASS | 2026-12-25 | Reviewed `86ba152`, fixes verified at `1d71e8d`; fixed: M1, M2, S1, S2; listed: none |
| `/check-ui plans/features/chapter-circle 20261225 http://localhost:8129/` | PASS | 2026-12-25 | Reviewed `e797c84` (built from `e797c84`), Antigravity's server `:8129`; Must-Fix: 0; fixed: none; listed: none; blocked: T9 (Atlas rig-throttled rAF; Whale 100%, max 16.8 ms) |
| `/check-feature plans/features/chapter-circle http://localhost:32979` | PASS | 2026-12-26 | signed off at `6b0e4b8`; report: `plans/code_reviews/20261225_chapter-circle_feature_check/report.md`; listed: M4; dropped by Vijay: S1, N3, S6 |

## Decision Log
- 2026-12-24 · Idea 1 · Circle with arrows above and below · rejected: `1 — 2 — 3 — 4` in a row, arrows left and right · Vijay: *"i definitey want it … they were tiny and sometimes just the finger length"*
- 2026-12-24 · Idea 5 · Button beside X-Ray · Vijay: *"exactly like x-ray, light up when on, and off when there is no story board"*
- 2026-12-24 · Idea 6 · Circle bottom left, mirroring Kame · rejected: same spot in both modes · Vijay: *"By moving it to the left, like we move kame to the right when the story board is off, we are creating symmetry"*
- 2026-12-24 · Mock-up · Smaller ring, more room around the arrows · Vijay: *"reduce the radius of the circle by a couple of point"*
- 2026-12-24 · Mock-up · Chapter name beside the circle, not above it · Vijay: *"that way will not encroach into the animation real estate"*, then *"love it"*
- 2026-12-24 · No captions while the panel is hidden · Vijay: *"we do not show captions if the story board is hidden"*
- 2026-12-24 · Straight from the white dots to the circle, no numbered dots in between · Vijay: *"that will be awesome"*
- 2026-12-24 · Moved out of `phone-view` to a follow-up (told to that session)
- 2026-12-25 · Spec approved · Desktop look, and "previous" always goes to the chapter before · rejected: restarting the chapter first, as in a music player · Vijay: *"approve it. looks good"*
- 2026-12-25 · Built directly on branch `20261225-text-labels` (same worktree) so both `text-labels` and `chapter-circle` can be reviewed together on `:8129`; pause behavior matches `[` / `]` · Vijay: *"1. same branch. we want to do check-features skill on multiple specs in a branch"* and *"behavior should be same as before"*
- 2026-12-25 · Hovering `#chapter-circle` or tapping/clicking its center ring displays the current chapter title in the same spot beside the circle as on chapter start · Vijay: *"Hover or tap/click on the chapter circle should display the title in the same place we show now when the chapter starts."*
- 2026-12-25 · Story Panel defaults to hidden (`false`) on all screens (desktop, tablet, and phone) as an opt-in feature via the top-bar button or `B` · Vijay: *"it will be switched off my default (story panel) and they can simply flip it up using that button"* and *"yes please"*
- 2026-12-26 · Feature-check answers (`38d6db8`) · Clear-cut fixes M2, M5, S3, S4, N2 approved (*"pls go ahead"*); M1 shortened to `"No CC at 2x Speed"` (*"or No CC at 2x Speed" / "even smaller"*); M3 dropped `"SLOW-MO"` + obstacle-aware lift (*"remove SLOW -MO is waht i meant" / "we can also lift it up by 15px"*); M4 dropped as below minimum phone size iPhone SE `375×667` / `667×375` (*"lets not worry about such small phones. the min dimension we should focus on is iphone SE (667x375)."*); S1 kept `38 px` ring (*"the ring will be smaller than kame... it looks ok and we can settle for tihs small divergence"*); S2 extended forgiving arrow tap zones (*"yes. a bit more forgiving zone around the arrows would be nice for the trembling hands."*); S5 two-stroke dark-navy chevron + subtle `26 px` dark-navy translucent disc (`A2`), fix N1, leave N3 (*"A2 looks better on lighter background, right?"* → *"go"*)
