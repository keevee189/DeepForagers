# Feature Spec: Low seabeds (`low-seabeds`)

**Less sand, more story.** Five stories fill up to 42 % of the screen with bare ground. Their floors move down, as in the Dolphin, Octopus and Cuttlefish stories, and the water above gets the space.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Feature Spec | Implemented | 2026-12-24 | Vijay: *"Spec approved"* |
| 2a — Build & Polish | PASS | 2026-12-26 | Vijay: *"Run build low-seabeds"*, *"Run verify-build"* · built by Opus 5.6 (Claude) |
| 2b — Checkpoint & Review | PASS | 2026-12-26 | Commit (`feat(low-seabeds): implemented`): `eb6a531` · `/check-ui` consultation 2026-12-26, finished. Agreed, Vijay: *"Fix 1 to 5"*: labels clear of Kame and the chapter arrows (M1); circles on target in Ray and Shrimp (S5) and, in a commit of its own, in Cuttlefish, Manta and Hammerhead; "Brine" row readable (S6); standards: replay sign above the animal where there is no room below; the second "380°C • 241 atm" label at the vents is left out on every screen (M2: *"Leave it out"*); in the five stories, on upright phones, big words go just below the small card when the top has no room (S1: *"Below the small card"*). Right as it is: chapter arrows over the tail and the left vent (S2: *"Leave it as it is"*). Later, with the story camera: the sinking whale on sideways phones (S3: *"we need to redo the camera on the action. lets fix this at that time"*). The sand on the Ray blends into the ground (S4: *"Blend it in"*). N1 goes on the findings list. Re-check on `7122a89` (830/830, browser suite 63/63): all of these are fixed. Then M3, on upright phones the open Story Panel covers the Shrimp's clubs and most of the snail, so the strike cannot be seen (caused by the low floor): Ray and Shrimp stand on Story Panel plus 15 % there (*"Yes, those two"*), `82ac291` · built by Opus 5.6 (Claude) |
| Archived | Implemented | 2026-12-26 | Vijay: *"Verified, archive it"* |

- **Track:** `Track B — Visual / Simulation / Retrofit`
- **Governing standards:** [`dimensional-rendering-spec.md`](../../../../rules/standards/dimensional-rendering-spec.md), [`canvas-callouts-spec.md`](../../../../rules/standards/canvas-callouts-spec.md) §2, [`x-ray-spec.md`](../../../../rules/standards/x-ray-spec.md), [`high-speed-replay-spec.md`](../../../../rules/standards/high-speed-replay-spec.md), [`episode-pacing-and-continuity-spec.md`](../../../../rules/standards/episode-pacing-and-continuity-spec.md)
- **Source:** finding F7 of [`phone-view`](../phone-view/DESIGN.md), and Vijay, 2026-12-24: *"seabeds should be a feature enhancement. it is a not a bug perse."*

![Top: the five stories today. Bottom: the trial with low floors](shots/phone-before-after.webp)
*`390×844`, chapter 3, top row today, bottom row the trial: Electric Ray, Mantis Shrimp, Whale Fall, Hydrothermal Vents, Brinicle · `15fcf95` · 2026-12-24*

![Top: Electric Ray, Mantis Shrimp and Whale Fall today. Bottom: the trial](shots/desktop-before-after.webp)
*`1280×800`, chapter 3, top row today, bottom row the trial*

![Whale Fall and Hydrothermal Vents on a phone: today, low floor only, low floor and bigger](shots/bigger-phone.webp)
*`390×844`, chapter 3, left to right: today, low floor only, low floor and bigger. The stretched signs are only in the trial*

![The same on desktop, top to bottom](shots/bigger-desktop.webp)
*`1280×800`, chapter 3, top to bottom: today, low floor only, low floor and bigger*

## 1. Today
Share of the screen below the floor line, chapter 3:

| Story | Phone `390×844` | Phone sideways `844×390` | Tablet `834×1194` | Desktop `1280×800` |
| :--- | :--- | :--- | :--- | :--- |
| Electric Ray | 28 % | 28 % | 28 % | 28 % |
| Mantis Shrimp | 31 % | 31 % | 31 % | 31 % |
| Whale Fall (on the seafloor) | 36 % | 12 % | 42 % | 35 % |
| Hydrothermal Vents | about 30 % | about 0 %, the feet of the vents are cut off | about 37 % | about 31 % |
| Brinicle | 31 % | 2 % | 38 % | 30 % |

**Why:** Electric Ray and Mantis Shrimp place the floor at a fixed share of the height (`0.72`, `0.695`). The other three place it by depth, with a camera that ignores how high the screen is.

**Also seen in the pictures, and part of this feature:**
- Upright phones: the Ray's tail and the Mantis Shrimp's tail are cut off at the left, because both still leave 180 px at the right for a side card that is small and at the top now.
- Upright phones: the whale's skull is cut off at the right, and its "TIME-LAPSE" sign is outside the picture (on tablets it is cut off).
- Every screen: the Electric Ray's sand ends in a slanted edge before the right side of the screen.
- The Mantis Shrimp's burrow rock is a straight block that reaches down to the bottom of the screen.

## 2. The change
![Top: the build before. Bottom: this build, on a phone](shots/built-phone.webp)
![Top: the build before. Bottom: this build, on desktop](shots/built-desktop.webp)
*Built, chapter 3 with X-Ray, `390×844` and `1280×800` · 2026-12-26; on phones the Ray and the Shrimp stand higher since the review*

**The floor line:** one shared rule for all five, with the same numbers as the Dolphin's, so the bottom strip stays free for the Story Panel:

| Screen | Strip below the floor line | Share |
| :--- | :--- | :--- |
| Upright phone | 12.5 % of the height, at least 104 px | 12.5 % at `390×844` |
| Upright phone, **Electric Ray and Mantis Shrimp** | Story Panel (104 px) plus 15 % of the height, so that the panel never covers the animal | 27 % at `390×844`, 31 % at `360×640` |
| Sideways phone | 12 % | 12 % |
| Sideways phone, tablet and desktop, **Mantis Shrimp** (since 2026-12-27) | Story Panel (a slim bar of 24 px on sideways phones, else 150 px) plus 15 % of the height, so that labels have room below the animals | 21 % at `844×390`, 34 % at `1280×800`, 29 % at `1920×1080` |
| Tablet and desktop | 150 px | 13 to 19 % |

**Story by story:**
1. **Electric Ray:** low floor; on upright phones the scene moves to the middle, so that the whole ray is in view, and the ray is about 14 % bigger on every screen. The sand reaches the right edge.
2. **Mantis Shrimp:** low floor; on upright phones it moves to the middle. The sea fans stand on the new floor. The burrow rock gets a natural foot instead of a block. Same size, because shrimp, club and snail already fill the width of a phone.
3. **Whale Fall:** low floor from chapter 2 on; chapter 1 at the surface stays as it is. On upright phones the whole skeleton is in view, and the sign stays inside the screen. The skeleton, with its bone-eaters and the mats around it, gets bigger: about 2 times on desktop, 1.9 on tablets, 1.3 on sideways phones, and on upright phones as wide as the screen allows (about 1.15). The carcass in chapter 2 grows the same way, so nothing jumps when it becomes the skeleton. The other deep-sea animals keep their size.
4. **Hydrothermal Vents:** low floor; the feet of the vents are always in view, sideways too. The slow descent at the start stays. Vents and smoke get bigger: about 1.5 times on desktop, 1.5 wide and 1.9 high on tablets, 1.15 on sideways phones. On upright phones they get about 1.75 times as high but slightly narrower, so that all three are in view. The yeti crabs stay on the vents.
   For Whale Fall and the Vents the factors come from the trial; the build may adjust them a little on each screen. Signs keep their normal text size.
5. **Brinicle:** the ice at the top stays where it is and the floor goes down, so the water and the icicle get longer: about 38 % longer on upright phones. This works by drawing more pixels per meter in this story; the 85 m on the readout stay true.

**Must not change:** story texts, numbers and timing, the real-speed action and its replay, and every other story.

## 3. Files
- `ts/render/hudLayout.ts`: the shared rule (one function, used by drawing, taps and spotlights)
- `ts/episodes/electricRayBattery.ts`, `ts/episodes/mantisShrimpStrike.ts`: floor, size and center of the scene
- `ts/render/episodes/sensoryReef/electricRayBattery.ts`, `mantisShrimpStrike.ts`: right edge of the sand, sea fans, burrow rock
- `ts/simEngine.ts`: the camera of the three depth-based stories; it has to know the height of the screen (today `SimEnv` has only the width)
- `ts/app.ts`, `ts/renderer.ts`: pixels per meter for the Brinicle; today it is one fixed number for the whole app (`4.5`). It must go back to `4.5` when the story is left
- `ts/render/episodes/polarAbyssal/whalefall.ts`, `hydrothermal.ts`, `brinicle.ts`: size and place in the picture, signs
- `ts/episodes/featureWorldPos.ts`, `ts/render/hitTest.ts`: taps and spotlight circles stay on their targets
- `tests/`, `REQUIREMENTS.md`, `ts/pwa.ts` (cache version)

**Biggest risk:** the Brinicle's pixels per meter are also used by the simulation. If the build shows that animals move differently or taps miss, only the drawing gets stretched instead.

## 4. How it is checked
- **Unit tests:** the floor line of all five on eight screen sizes, upright, sideways, tablet and desktop: strip at most 22 % on screens at least 800 px high (a lower window needs a bit more, because the Story Panel does not shrink), never less than the Story Panel needs; animals inside the picture on `360×640` and `390×844`; the whole skeleton and all three vents inside the picture; the crabs on the vents; the floor line does not jump between chapters or when a phone is turned (the dive from the surface in Whale Fall and the descent in the Vents stay smooth, as today).
- **Unit tests:** taps and spotlight circles hit their targets at the new places; leaving the Brinicle brings back `4.5`.
- **Pictures:** all chapters of the five stories, X-Ray on and off, on those sizes; X-Ray labels and replay signs clear of the Story Panel and of each other.
- **Smoothness:** compared with the build before the change.

## 5. Open questions
None.

**Not in this spec:** the corals above the water on sideways phones (F5 in the `phone-view` findings). It is a bug and waits for `bug-run --qualify`, together with F6 on the same screen.

## 6. Track Checklists
### Track A — UI, Routing & State
N/A — no controls, links or saved settings change.

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Pacing and continuity:** no jump between chapters, on turning the phone or on resize; narration and timing unchanged.
- [x] **Callouts:** signs and X-Ray labels stay clear of the live HUD and the Story Panel (`exclusions`).
- [x] **X-Ray:** organs stay on the bigger animals, skin fade `1 - 0.74 * xa` unchanged.
- [x] **Replay:** real-speed action and replay still share one evaluator, at the new place.
- [x] **Depth and form:** shading, haze and 2.5D depth unchanged; tap areas follow (`projectCreatureScreenX`, `computeCreatureDepth`).
- [x] **Factual claims & telemetry:** no text or number changes; the vents and the icicle keep their stated sizes on the readouts.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |
| check-code M1: in the Brinicle, the app still placed taps in the last second, fact cards and sparkles with the fixed `4.5` pixels per meter, so they were off on screens where the story has its own scale | new | `6811347` | new test, fails without the fix |
| check-code S1: a wide label that moves in from the edge could end up under a panel | new | `6811347` | new test, fails without the fix |
| check-code S2: `REQUIREMENTS.md` still named `refitEpisodeToWidth()` | new | `6811347` | read again |
| check-ui M1: labels under Kame or on the chapter arrows | new | `785a90b` | new test, fails without the fix; phones of 390, 360×740 and 360×640, Story Panel open and closed |
| check-ui M2: "380°C • 241 atm" twice at the vents; other labels also keep off the vents' own sign now | new | `785a90b` | new test, fails without the fix; seen on desktop and phones |
| check-ui M3: on upright phones the open Story Panel covered the Shrimp's clubs and the snail | new | `82ac291` | new test; Ray and Shrimp on phones of 390 and 360×640, Story Panel open and closed |
| check-ui S1: big words over the animal on upright phones | new | `785a90b` | new test, fails without the fix; seen in the Ray, Shrimp and Brinicle |
| check-ui S4: hard edge of the sand on the Ray | old | `785a90b` | seen on desktop and phones |
| check-ui S5: spotlight circles beside their target in the Ray and the Shrimp | old | `785a90b` | new test, fails without the fix; seen on desktop and phones |
| check-ui S6: faded "Brine" row; this should also settle F4 of the `20261226-wrap` list (a penguin over the same card) | old | `785a90b` | seen at 360×640 and 390×844; the penguin itself did not pass by |
| the circles of S5 in Cuttlefish, Manta and Hammerhead; the Manta's first circle now sits on the plankton cloud | old | `7122a89` | new test, fails without the fix; seen on desktop |
| check-feature M2: X-Ray labels on the shrimp and the snail, on desktop and sideways phones, almost the whole time | new | `830835d` | new test, fails without the fix; measured in the browser on 7 screen sizes in all 4 chapters: 0 s, before up to 25 s of 25 |
| "HIT ONE!" and "HIT TWO!" did not know the replay sign; on sideways phones, big words over low seabeds now go right below it | new | `830835d` | new test; seen on `844×390`, `667×375` and `568×320` |

## 7. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | 823/823 | 2026-12-26 | builder's run, 21 new tests in `tests/low-seabeds.test.ts` |
| Browser suite (`npm run test:ui`) | 63/63 | 2026-12-26 | builder's run, on `fad66b7` |
| Smoothness, 1280×800, chapter 3, X-Ray on | same as before | 2026-12-26 | 16.5 ms per frame before and after, all five stories |
| `/check-code 20261226-feature plans/features/low-seabeds` | PASS | 2026-12-26 | Reviewed `eb6a531`, re-check on `6811347` (825/825, browser suite 63/63); Must-Fix: 1; fixed: M1, S1, S2; S3 (wording of two standards) and S4 (hard edge of the sand on the Ray) settled in the consultation, fixed in `785a90b`; re-check of the later fixes on `82ac291`: no new findings; reviewed by the builder, Opus 5.6 (Claude) |
| `/check-ui plans/features/low-seabeds 20261226-feature http://localhost:8124` | PASS | 2026-12-26 | Reviewed `c1fa67f`, fixes verified at `82ac291` (831/831, browser suite 63/63); fixed: M1, M2, M3, S1, S4, S5, S6; right as it is: S2; listed: S3, N1 (`plans/fixes/findings/20261226-low-seabeds/`); blocked: real phone, a short look by Vijay |
| `/check-feature plans/features/shipped/low-seabeds http://127.0.0.1:34305/` | PASS AFTER FIXES | 2026-12-27 | By Antigravity, in the first `/check-daily`. Reviewed `acbfec6` on `20261226-feature`; Must-Fix: 2; report: `plans/code_reviews/20261227_low-seabeds_feature_check/report.md`; answered: M2 and S1 fixed in `830835d`, M1 waits for the story camera; signed off by Antigravity, Gemini Neon (Medium), at `84d6679` |

## 8. Decision Log
- 2026-12-24 · Ideation · A feature, not a fix · Vijay: *"seabeds should be a feature enhancement. it is a not a bug perse."*
- 2026-12-24 · Ideation · The goal comes from the Phone view consultation · Vijay: *"lets keep the sand to < 20% or even ideally 10%"*, *"exactly more space to tell the story and make the dolphins look even larger potentially"*
- 2026-12-24 · Ideation · Q1: low floors on every screen, as for the Dolphin, Octopus and Cuttlefish · rejected: phones only · Vijay: *"Every screen"*
- 2026-12-24 · Ideation · Q2: the whale skeleton and the vents get bigger too; on upright phones the vents only get higher · rejected: low floor only, which leaves empty black water above · Vijay, after seeing the trial pictures: *"Yes, bigger"*
- 2026-12-24 · Ideation · Q3: the Coral bug (F5) stays out · rejected: fixing it here · Vijay: *"Yes, leave it out"*
- 2026-12-24 · Sign-off · Spec approved · Vijay: *"Spec approved"*
- 2026-12-26 · Build · Started · Vijay: *"Run build low-seabeds"*
- 2026-12-26 · Build · On upright phones the whale and the vents stand in the middle of the screen · before, their middle was at 260 px, right of the middle; so the vents can be about 1.17 times wider on `390` instead of slightly narrower, and all three are still in view
- 2026-12-26 · Build · The whale grows on the way down, and the camera stops at the low floor while the whale sinks onto it · so nothing jumps at the landing, and chapter 2 begins without a move of the camera
- 2026-12-26 · Build · In the Vents the floor stands still after chapter 1 · before, the camera swayed a little with the diver
- 2026-12-26 · Build · The yeti crabs hold on to the vents and creep on them · before, they drifted off through the water
- 2026-12-26 · Build · Replay signs of the Ray and the Shrimp go above the animal where the low floor leaves no room below it (phones, and everywhere when the Story Panel is open); on phones labels keep off the animal's body
- 2026-12-26 · Build · A label wider than its place moves in from the edge of the screen instead of being cut off · this is in the shared `ts/render/sceneLabels.ts`, so it also helps labels in other stories
- 2026-12-26 · Build · Nothing to do for the whale's "TIME-LAPSE" sign · `text-labels` has removed it
- 2026-12-26 · Build · More files than in section 3: new `ts/sim/sceneCamera.ts` (camera and pixels per meter, moved out of `ts/simEngine.ts`), the size of the whale, vents and Brinicle in `ts/episodes/*.ts`, `ts/render/sideCards.ts`, `ts/render/sceneLabels.ts`, `ts/render/depth25d.ts`, `ts/sim/refitEpisode.ts`
- 2026-12-26 · Review · On upright phones the seabed of the Ray and the Shrimp is higher: Story Panel plus 15 % of the height, 27 % of a normal phone · the open Story Panel covered the Shrimp's clubs and the snail · rejected: 45 px higher, only while the panel is open, all five stories · Vijay, after seeing the pictures: *"we should have the sand occupy the story panel + 15% of the screen"*, *"Yes, those two"*
- 2026-12-27 · Second review · The Shrimp's floor is the Story Panel plus 15 % of the height on every screen, not only on upright phones, and labels keep off the shrimp and the snail · before, labels covered them almost all the time on desktop and sideways phones; 15 % alone was not enough on desktop · rejected: the old floor of 31 %, which left a label on the shrimp · Vijay: *"i tihnk we should raise the bottom floor a bit more. I asked the floor to be 15% + story board height right?"*, and *"sure"* to *"Shall I build the small Mantis Shrimp fix now, and put everything else into the one spec?"*
- 2026-12-27 · Second review · The Shrimp's tail, cut off at the left on upright phones for the first seconds, waits for the story camera · it was cut off more before (about 79 px, now 25) · Vijay: *"our animation on mobile portrait mode is not focused on the center of the story. This will get fixed when we address that."*
