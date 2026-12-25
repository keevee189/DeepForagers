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

![Six labels around the hammerhead](shots/shark-six-labels-today.jpg)
*`1280×800` · `/?episode=hammerhead_breath_hold&chapter=2&xray=1` · `76c1bac` · 2026-12-25. Six labels at once.*

**Labels are drawn in four ways that do not know about a shared limit:**
| Kind | Shown for | Drawn by |
| :--- | :--- | :--- |
| Spotlight badges | 4 s | `placeSpotlightBadge()` in `ts/render/hudLayout.ts` |
| Pop-ups | 2.3 s | `addPopup()` in `ts/sim/runtime.ts`, `placePopupCallouts()` |
| X-Ray labels | while X-Ray is on | `layoutXrayOrganPills()` |
| Text drawn by a story itself | as the story decides | `fillText` in `ts/render/episodes/**` |

**Why they jump:** the first three look for a free spot again in every frame, with no memory of the last one.

## 2. Settled rules (Vijay)
1. The text of a label on the scene does not change, except for a rare switch between fixed texts at a story moment (Q3).
2. At most 4 labels around the animal, X-Ray labels included. They are ranked.
3. The 4 labels have fixed places. A new one takes the freed place, so the others do not move.
4. Each label shows for at least 3 seconds.
5. With 4 on screen, a new one replaces an old one.
6. The old one can come back when the short-lived one is done.

**Example (shark):** Gills, Heart, Electro-Pores and Oily Liver show. "Oahu Seamount" appears, Oily Liver steps out, and returns when "Oahu Seamount" goes.

**Pop-ups (Vijay, 2026-12-25)** are short-lived: about 2 seconds, in a bigger font, then gone. The 3-second rule is for labels, not for pop-ups. Suggested by Claude, not agreed: they do not count towards the 4, only one shows at a time, and they have at most four words.

**Labels whose text changes (Vijay, 2026-12-25)** are removed completely; no plain-text label stays behind. Each one is decided case by case:
- **A. Duplicate:** a panel already shows it. Drop it.
- **B. Interesting:** add it to an existing panel, or make one.
- **C. Trivial:** it does not help tell the story well and accurately. Drop it.

A panel row that replaces a label names the organ and uses its color. The migration story stays as approved in `phone-fixes` §7.

## 3. Open questions
| # | Question | Suggestion (Claude, not agreed) |
| :-: | :--- | :--- |
| Q1 | Settled 2026-12-25: X-Ray labels count towards the 4 | |
| Q2 | Settled 2026-12-25: story badges wait for the first label to reach 3 s, quick pop-ups are dropped. In the swap the old label fades out while the new one fades in, about half a second, so 5 can show for that moment only (Claude's reading, told to Vijay) | |
| Q3 | Settled 2026-12-25: yes, a label may switch between fixed texts at a story moment, if that is rare. Each text keeps the 3 s and swaps with the fade; no live numbers. Suggested limit (Claude): once per chapter, never back and forth | |
| Q4 | Settled 2026-12-25: a panel, or dropped; see §2 | |
| Q5 | Settled 2026-12-25: not here; see Follow-up | |
| Q6 | Settled 2026-12-25: text in the animation around the main actor or the scene counts, gets the normal label look and stays level. Text in cards and small drawings does not count, nor do depth lines and replay signs | |
| Q8 | Should numbers inside panels also change more slowly? | |
| Q9 | Who steps out first when a new label needs a place, and may a pop-up push another label out? | First a scene label, then the organ that matters least to the story; never a badge before its time is up. Pop-ups only take a free place |
| Q7 | Does this spec replace the draft `plans/fixes/xray-labels-tight-landscape`? | Yes |

## 4. What the running app shows
Measured 2026-12-25 at `76c1bac`: `1280×800`, X-Ray on, first 8.5 s of every chapter in all 24 stories and 8 dives.

- **More than 4 at once in 23 of 32,** counting X-Ray labels, spotlight badges and pop-ups. All 8 dives and 15 stories. An earlier count of 28 also counted text that stories draw themselves line by line, so it was too high (Brine pool's two-line labels counted twice).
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

### Review of every changing label
From the recording and from the code, so that later parts of long chapters are covered. "Left card" is the story's card at the top left with its live line (`ts/ui/controllers/hud.ts`). Panels were checked on a laptop; phones still have to be checked, since they show fewer panels.

**A. Already in a panel: drop**
| Where | Label | Already shown in |
| :--- | :--- | :--- |
| Sperm whale, Elephant seal, Weddell seal, Narwhal, Emperor penguin | heart rate, lungs or air sacs % | vitals panel |
| Brinicle | brine °C, PSU | left card, the same words |
| Bubble net | phase, depth, Boyle volume | left card |
| Orca wave | ice floe %, wave height | left card, wave card |
| Barreleye | eye pitch | left card |
| Thresher | tip speed | left card |
| Blue whale | pouch tonnes, speed | left card |
| Swordfish | eye, gills and body °C | temperature card |
| Gannet | heart rate, lung pressure | side card, left card (pressure) |
| Cuttlefish | heart rate, cuttlebone gas % | side card |
| Mantis shrimp | saddle load %, club speed | side card |
| Manta | flow speed, stomach % | side card |
| Electric ray | prey signal µV, charge %, volts | side card |
| Hammerhead | gills open or sealed, water °C, core °C | side card |
| Sailfish | sardines in the stomach | side card (catches) |
| Whale fall | week, month or year, and stage | left card |

**B. Interesting: add to a panel** (agreed by Vijay 2026-12-25)
| Where | Label today | Panel row |
| :--- | :--- | :--- |
| Blue whale | heart rate | left card, as a number (measured: Goldbogen et al. 2019) |
| Hammerhead | heart rate | side card, in words ("Heart: slow"): no source found for 44 and 18 bpm in its spec |
| Iguana | heart rate | body heat card, in words ("slow", "normal"): its own notes call the bpm values illustrative only |
| Iguana | salt gland % | body heat card, in words: "filling", "full", "empty" after the sneeze. The % is an animation value |
| Emperor penguin | air-coat % | vitals panel, in words: "Air coat: sealed", then "2× boost" in the escape. Check the source for "2×" before it ships |

**C. Not needed for the story, or already told another way: drop** (agreed by Vijay 2026-12-25)
| Where | Label | Why |
| :--- | :--- | :--- |
| Orca wave | pod sync % | the card says it in words ("Abreast Align") and a badge does too |
| Orca wave | seal's heart rate | not part of the story |
| Whale fall | biomass left % | no source found; the card shows the stage |
| Bubble net | "Net Ø … px" | screen pixels |
| Blue whale | lungs %, krill % | the badge "~16 Tonnes of Krill a Day" tells the meal |
| Iguana | algae % | you see him eat |
| Mantis shrimp, Manta, Electric ray | heart rate | not part of the story |
| Electric ray | stomach % | you see it eat |
| Emperor penguin | 12 mmHg | not part of the story, and always the same |

**What is left after the review** (counted from the same recording): only five still have more than four X-Ray labels, with 5 each: Larvacean, Dolphins, Leatherback, Beaked whale and Bluefin tuna. Before it was 14. The animals left with just one X-Ray label are Iguana, Electric ray and Emperor penguin ("Air Sacs 45% (Keel 25%)").

**Not in this review: labels that change once, between two texts** (Q3), such as spermaceti warm or cooled, blood flow core only, spleen turbo, gannet airbags and iguana breathing.

**Seen on the way:** the live line in the left card also changes fast ("Flukes Power Up • 2.3 m/s • 0 t"). To discuss (Q8).

## 5. Open bugs that belong here
- Barreleye's "Nematocysts Deflected Off Dome!" swaps sides four times in 4 s (F1, `plans/fixes/findings/20261224-quick-fixes-20261224/`).
- Labels above the voice panel hide too on sideways phones: `isAcrossPanel()` ignores the height (F5, same list).
- X-Ray labels hop on sideways phones (`xray-labels-tight-landscape`, Q7).

Not here: `hammerhead-gills-tag-early` and `coral-reef-low-on-phones`.

## Follow-up: labels become info cards
Agreed by Vijay 2026-12-25: first clean up and keep only the essential labels, then a second spec where tapping a label opens an info card, the bluefin tuna first. It needs this spec's labels, which stay in place long enough to tap. The idea, the approved tuna texts, quiz questions and sources are parked in [`label-info-cards`](../label-info-cards/EXPLORATION.md). This changes `phone-fixes` §7, which had put the cards into this spec.

## 6. Proposed solution & files touched
To write once §3 is settled.

## Decision Log
| Date | Decision | Why / rejected |
| :--- | :--- | :--- |
| 2026-12-24 | Rules 1 to 3 | Vijay; fixed places were Claude's suggestion, agreed by Vijay |
| 2026-12-25 | Rules 4 to 6 | Vijay |
| 2026-12-25 | Changing labels are removed; duplicate, interesting or trivial decides what happens to the value | Vijay. Rejected: keeping the label with plain text (Claude) |
| 2026-12-25 | The iguana's salt gland stays, as a panel row | Vijay: "lets keep it". It leads to the salt sneeze; it does not limit the dive |
| 2026-12-25 | Groups B and C of the label review | Vijay: "Sure. sounds good" |
| 2026-12-25 | X-Ray labels count towards the 4 | Vijay: "4 seems just right , anything more it is hard to read them all together" |
| 2026-12-25 | With four young labels on screen, badges wait and pop-ups are dropped | Vijay: "sure" |
| 2026-12-25 | An old label goes after its 3 s; 5 labels only during the swap | Vijay: "lets evict the old ones after 3 secs that we originally planned for. for that brief time we will have 5" |
| 2026-12-25 | Slow, rare text switches are allowed | Vijay: "not super frequently. slow changing labels are fine … we cannot make everything static" |
| 2026-12-25 | Text that a story draws around the actor or the scene counts towards the 4; text in cards does not | Vijay: "anything for the cards do not count. the text that is in the animation itself around the main actor or the scene counts" |
| 2026-12-25 | Tap-to-learn cards get their own spec after this one | Vijay: "lets first clean up and only have the essential text labels. and lets have a follow up where we also make them info cards" |
| 2026-12-25 | Pop-ups come and go fast: 2 s, bigger font | Vijay: "let them be short lived and come and go fast". Rejected: 3 s like the labels (Claude) |
| 2026-12-25 | This plan becomes a spec | Vijay: "the objective of this session is to solidify this as a spec" |
