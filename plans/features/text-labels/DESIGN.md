# Feature Spec: Calm text labels (`text-labels`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Feature Spec | Exploring | | *"Spec approved"* → `Implementation Ready` + commit `spec(text-labels): approved` |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | Pending | | Commit (`feat(text-labels): implemented`): |
| Archived | Pending | | |

- **Track:** Track B — Visual / Simulation / Retrofit
- **Governing standards, both change with this spec:** [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md), [`x-ray-spec.md`](../../../rules/standards/x-ray-spec.md)
- **Source:** Vijay's phone notes 2026-12-24 (bug 8 and two label rules), the bug consultation 2026-12-25, and `phone-fixes` §7, which names this follow-up

## 1. Problem
Too many labels around the animal, they jump, and their text changes while you read it. Vijay: labels change "too fast", are "hard to read" and "hurt the eyes" (bug log wording).

![Six labels around the hammerhead, and two of them disagree](shots/shark-six-labels-today.jpg)
*`1280×800` · `/?episode=hammerhead_breath_hold&chapter=2&xray=1` · `76c1bac` · 2026-12-25. Six labels. "GILLS SEALED" and "Gills: OPEN" show together.*

**Labels are drawn in four ways that do not know about a shared limit:**
| Kind | Shown for | Drawn by |
| :--- | :--- | :--- |
| Spotlight badges | 4 s | `placeSpotlightBadge()` in `ts/render/hudLayout.ts` |
| Pop-ups | 2.3 s | `addPopup()` in `ts/sim/runtime.ts`, `placePopupCallouts()` |
| X-Ray labels | while X-Ray is on | `layoutXrayOrganPills()` |
| Text drawn by a story itself | as the story decides | `fillText` in `ts/render/episodes/**` |

**Why they jump:** the first three look for a free spot again in every frame, with no memory of the last one.

## 2. Settled rules (Vijay)
1. The text of a label on the scene does not change.
2. At most 4 labels around the animal. They are ranked.
3. The 4 labels have fixed places. A new one takes the freed place, so the others do not move.
4. Each label shows for at least 3 seconds.
5. With 4 on screen, a new one replaces an old one.
6. The old one can come back when the short-lived one is done.

**Example (shark):** Gills, Heart, Electro-Pores and Oily Liver show. "Oahu Seamount" appears, Oily Liver steps out, and returns when "Oahu Seamount" goes.

**Pattern for changing values,** agreed for the migration story: the value goes into a small fixed card at the top right, the label becomes plain text, a number that the top bar already shows is dropped, and plain words replace jargon and false precision.

## 3. Open questions
| # | Question | Suggestion (Claude, not agreed) |
| :-: | :--- | :--- |
| Q1 | Do X-Ray labels count towards the 4? | Yes |
| Q2 | A fifth label comes while all four are younger than 3 s: wait or drop? | |
| Q3 | May a label change once at a story moment ("Gills: OPEN" to "Gills: SEALED")? | Yes, once, as a swap that keeps the 3 s |
| Q4 | Where do live numbers such as "♥ 162 bpm" go? | Top bar or side card only |
| Q5 | Do the tap-to-learn cards belong here? `phone-fixes` §7 puts them here; Vijay's 2026-12-25 note says text badges only | A spec of their own |
| Q6 | Which of the texts that stories draw themselves count as labels? | |
| Q7 | Does this spec replace the draft `plans/fixes/xray-labels-tight-landscape`? | Yes |

## 4. What the running app shows
Measured 2026-12-25 at `76c1bac`: `1280×800`, X-Ray on, first 8.5 s of every chapter in all 24 stories and 8 dives.

- **More than 4 at once in 28 of 32.** All but Hydrothermal, Whale fall, Bubble net and Thresher. The count is generous: it includes text inside small drawings, such as Barreleye's lens.
- **More than 4 X-Ray labels alone in 14 of 32:** Blue whale (7); 5 each in Orca wave, Iguana, Swordfish, Cuttlefish, Mantis shrimp, Manta, Electric ray, Sailfish, Larvacean, Dolphins, Leatherback, Beaked whale and Bluefin tuna.
- **Text changes while it shows in 16 of 24 stories and 5 of 8 dives:**

| Where | Label that changes |
| :--- | :--- |
| Brinicle | brine °C and PSU |
| Whale fall | time-lapse week, month or year, and biomass % |
| Migration | solved in `phone-fixes` §7 |
| Bubble net | depth, "Net Ø … px", Boyle volume |
| Orca wave | sync %, seal's heart rate, ice area %, wave height |
| Barreleye | "EYE PITCH: …°" |
| Thresher | tip speed |
| Blue whale | lungs %, heart rate, krill %, pouch tonnes |
| Iguana | heart rate, salt gland %, algae % |
| Swordfish | eye heater °C, gills and body °C |
| Gannet | heart rate, lung pressure |
| Cuttlefish | heart rate |
| Mantis shrimp | saddle load %, heart rate |
| Manta | heart rate, gill flow, stomach % |
| Electric ray | µV, organ charge and volts, heart rate |
| Hammerhead | gills open or sealed and °C, heart rate and core °C |
| Sperm whale, Elephant seal, Weddell seal | lungs %, heart rate |
| Narwhal | lungs %, heart rate |
| Emperor penguin | air sacs %, heart rate and pressure, air-coat % |

**Limits of this measurement:** later parts of long chapters, X-Ray off and phone sizes were not recorded, so the build repeats it over whole chapters first. The handoff also named Hydrothermal's temperature and pressure and Cuttlefish's gas %; neither changed in these samples. Script: `$AGENT_HOME/scratch/claude/20261225-text-labels/measure.mjs`.

## 5. Open bugs that belong here
- Barreleye's "Nematocysts Deflected Off Dome!" swaps sides four times in 4 s (F1, `plans/fixes/findings/20261224-quick-fixes-20261224/`).
- Labels above the voice panel hide too on sideways phones: `isAcrossPanel()` ignores the height (F5, same list).
- X-Ray labels hop on sideways phones (`xray-labels-tight-landscape`, Q7).

Not here: `hammerhead-gills-tag-early` and `coral-reef-low-on-phones`.

## 6. Proposed solution & files touched
To write once §3 is settled.

## Decision Log
| Date | Decision | Why / rejected |
| :--- | :--- | :--- |
| 2026-12-24 | Rules 1 to 3 | Vijay; fixed places were Claude's suggestion, agreed by Vijay |
| 2026-12-25 | Rules 4 to 6 | Vijay |
| 2026-12-25 | This plan becomes a spec | Vijay: "the objective of this session is to solidify this as a spec" |
