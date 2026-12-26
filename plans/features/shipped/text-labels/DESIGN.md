# Feature Spec: Calm text labels (`text-labels`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Feature Spec | Implementation Ready | 2026-12-25 | Vijay: *"spec approved."* |
| **Build order check** | PASS | 2026-12-25 | Both `phone-fixes` and `mobile-panels` archived |
| 2a — Build & Polish | Done | 2026-12-25 | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | PASS | 2026-12-25 | Commit (`feat(text-labels): implemented`): `eebafa1`; fixes at `7511f9f`, `9fde57b`; built by Gemini Neon (Medium) |
| Archived | Implemented | 2026-12-26 | Signed off by Claude (Opus 5.6) at `6b0e4b8`; archived per Vijay |

> **Build order: 1 `phone-fixes` → 2 `mobile-panels` → 3 `text-labels` (this is 3).** Before the first code change, run this on the build branch:
> ```bash
> test -f plans/fixes/shipped/phone-fixes/DESIGN.md && test -f plans/features/shipped/mobile-panels/DESIGN.md && echo OK || echo "STOP: phone-fixes or mobile-panels is not archived yet"
> ```
> If it prints `STOP`, do not build, also after "Start implementation": tell Vijay which spec is missing. Only Vijay can change the order, and that goes into the Decision Log. If it prints `OK`, set the row above to `PASS` with the date.

- **Track:** Track B — Visual / Simulation / Retrofit
- **Governing standards, both change with this spec:** [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md), [`x-ray-spec.md`](../../../rules/standards/x-ray-spec.md)
- **Built after:** [`mobile-panels`](../mobile-panels/DESIGN.md), so that every value has its panel before its label goes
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
3. The 4 labels have fixed places. A new one takes the freed place, so the others do not move. A label near its target (decision of 2026-12-25) chooses its place once, when it enters, and keeps it until it leaves.
4. A label may stay as long as no new one needs its place.
5. When a new label comes and four are showing, an old one goes as soon as it is at least 3 seconds old. If several are, the least important goes (order in §4).
6. The old one can come back later when a place is free again and it still makes sense.

7. Rules 4 to 6 are only for labels without a lifetime of their own. A label with one, such as a story badge (4 seconds, with its ring), lives exactly that long: it is not replaced earlier and does not stay longer.

**Example (shark):** Gills, Heart, Electro-Pores and Oily Liver show. "Oahu Seamount" appears, Oily Liver steps out, and returns when "Oahu Seamount" goes.

**Pop-ups (Vijay, 2026-12-25)** are one or two words, no more, in a bigger font, for 3 seconds; at most two at a time, a third waits up to 2.5 s. The word only has to register. The 3-second rule is for labels, not for pop-ups. They do not count towards the 4, and one is skipped when there is no spot clear of the labels.

**Labels whose text changes (Vijay, 2026-12-25)** are removed completely; no plain-text label stays behind. Each one is decided case by case:
- **A. Duplicate:** a panel already shows it. Drop it.
- **B. Interesting:** add it to an existing panel, or make one.
- **C. Trivial:** it does not help tell the story well and accurately. Drop it.

A panel row that replaces a label names the organ and uses its color. The migration story stays as approved in `phone-fixes` §7.

## 3. Settled questions
| # | Question | Suggestion (Claude, not agreed) |
| :-: | :--- | :--- |
| Q1 | Settled 2026-12-25: X-Ray labels count towards the 4 | |
| Q2 | Settled 2026-12-25: story badges wait for the first label to reach 3 s, quick pop-ups are dropped. In the swap the old label fades out while the new one fades in, about half a second, so 5 can show for that moment only (Claude's reading, told to Vijay) | |
| Q3 | Settled 2026-12-25: yes, a label may switch between fixed texts at a story moment, if that is rare. Each text keeps the 3 s and swaps with the fade; no live numbers. Suggested limit (Claude): once per chapter, never back and forth | |
| Q4 | Settled 2026-12-25: a panel, or dropped; see §2 | |
| Q5 | Settled 2026-12-25: not here; see Follow-up | |
| Q6 | Settled 2026-12-25: text in the animation around the main actor or the scene counts, gets the normal label look and stays level. Text in cards and small drawings does not count, nor do depth lines and replay signs | |
| Q8 | Settled 2026-12-25: numbers inside panels also change more slowly | Yes: at most twice a second, in the left card, side cards and small phone panels. The drawings in them stay smooth |
| Q9 | Settled 2026-12-25: a scene label steps out first, then the least important organ (order in §4) | |
| Q7 | Settled 2026-12-25: this spec covers the draft `plans/fixes/xray-labels-tight-landscape` | |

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

**Phones** (checked 2026-12-25 at `390×844` and `844×390`): the left card, the vitals panel and the hammerhead's side card are not shown there, so a "duplicate" has no other place yet. [`mobile-panels`](../mobile-panels/DESIGN.md) solves that and adds the group B rows. **It is built first; this spec waits for it.**

**Not in this review: labels that change once, between two texts** (Q3), such as spermaceti warm or cooled, blood flow core only, spleen turbo, gannet airbags and iguana breathing.

**Seen on the way:** the live line in the left card also changes fast ("Flukes Power Up • 2.3 m/s • 0 t"). To discuss (Q8).

### Review of every pop-up (agreed by Vijay 2026-12-25)
From a search for every `addPopup()` and `triggerSpotlightOrPopup()` call in `ts/`, and the `popupText` and `firstBreathPopup` lines in `ts/divers.ts`. Sperm whale coda names and prey names are filled in while playing.

**Keep as they are**
SPLASH! · Porpoise Splash! · 💤 · 🧠💤 · Bubble Flush! · Flippers tucked! · Closing in! · STOLEN COPEPOD! · SEABED TOUCHDOWN!

**Shorten to one or two words**
| Today | New |
| :--- | :--- |
| WHOOSH! 9 m SPOUT | WHOOSH! |
| ROCKET +2 m LAUNCH! | ROCKET LAUNCH! |
| BIG RECOVERY BREATH! | Big breath! |
| Calm Surface Breath! | Calm breath! |
| 4s Microsleep! | Microsleep! |
| Tusk-Tap Stun! | Tusk tap! |
| Piston-tongue suction! | SLURP! |
| CLICK... 230 dB | CLICK! |
| 5° Laser Sonar | Laser sonar! |
| ~80 km/h WHIP-CRACK! | WHIP-CRACK! |
| GULP! ~80 TONNES OF WATER | GULP! |
| BRRR — 27°C. TIME TO GO! | BRRR! |
| 19 G IMPACT • AIRBAGS CUSHION! | IMPACT! |
| HEAD-FOOT DIP • 165 PSU SHOCK! | Salt shock! |
| TAIL GRAZED BRINE • AMPULLAE JOLT! | JOLT! |
| Caught <name> (1/3)! | Caught <name> (1/3)! *(kept per Vijay)* |
| Penguins zip past! | Penguins! |
| Krill swarm (too tiny!) | Krill swarm *(updated per Vijay)* |
| Lanternfish flash cyan! | Cyan flash! |
| Orca cruising nearby … / Bull whale clicks — Orca steers clear! | Orca nearby! |
| DANGER! Seal dives away from Orcas! | DANGER! |
| Leopard seal steers clear … / Patrolling Leopard Seal nearby! | Leopard seal! |
| Crabeater Seals hunting krill! | Crabeater seals! |
| Fellow deep-diving Bottlenose Whale! | Bottlenose whale! |
| Fellow deep-diver! Sleeping Seal | Sleeping seal! |
| Giant Sea Spider on the shelf! | Sea spider! |
| Sleeper shark gives space! / Seal stays alert near Sleeper Shark! | Sleeper shark! |
| <name> Coda! <pattern> / Sperm Whale Coda: <pattern> | Click-click! |
| Icefish X-Ray … / Antarctic Icefish — toggle X-Ray … | Icefish! |
| Burglar Alarm! Spinning bioluminescent ring! | Burglar alarm! |
| Comb Jelly rainbow alarm wave! | Comb jelly! |
| Spotted <name>! | the animal's name, if it has one or two words; else dropped |
| Zzz... Drift-Dive Sleep Spiral! and the three other falling-asleep lines | Zzz... |
| RARE OCEAN DISCOVERY! | Rare discovery! |

**Drop: the story panel, a badge, a label or a card already says it**
- Chapter headlines in `ts/ui/episodeChapterStory.ts`, all except SEABED TOUCHDOWN!: whale fall (3), migration (3), bubble net (3), orca wave (4), brine pool (3), Barreleye (2), hydrothermal (2).
- Body facts: Heart chilling (ambient)! · Heart Rewarmed (Kuroshio) · Hydraulic 2nd Dorsal Lock! · 24/7 Ram Ventilation · 24/7 Ram-Cruise · Steady Ram-Cruise · 1st Dorsal Folding • Diving · Air Sacs 45% O₂! · Plumage Air-Coat Sealed! · Loading Blood O₂! · Charging Spleen O₂! · Airway Clear • Diving · Sonar ON (~475 m)
- Plain status lines: Diving to … m! · Rising to … m! · Diving Back Down! · Climbing Closer to Surface! · Surface Breath · Brief Surface Breath · Surfacing for Air · Resting drift · Resting drift complete · Shallow recovery dive · Silent ascent · Resuming wing-flight · Rising in Kuroshio · the five "waking up" lines
- Repeats of a badge: the pop-ups in `triggerSpotlightOrPopup()` that stand in when the badge has already shown (trumpet call, lunge, phantom echo, laser trill, spiky throat, suction slurp, micro-bubble turbo, exhale, dragonfish beam).

**Not a pop-up after this:** "TAIL-TIP BUBBLES • 0.25×" and "IF ITS EYES WERE COLD…" announce a slow-motion or what-if scene. They become replay signs, which do not count either.

### Banners become splash messages (merging and wording agreed by Vijay 2026-12-25)
Found by Vijay in the hammerhead: "GILLS SEALED • THERMOS LOCKED". Stories draw these themselves, mostly at a fixed place above the animal and for up to 6 s. They become one kind with the pop-ups: big, one or two words, about 1 second, one at a time, not counted towards the 4. Drawn today by `drawCuttlefishKineticBadge()`, `drawOctopusBadge()` and a few direct `fillText` calls.

| Story | Today | New |
| :--- | :--- | :--- |
| Hammerhead | GILLS SEALED • THERMOS LOCKED | GILLS SHUT! (when the gills are drawn shut, not at a fixed time) |
| Hammerhead | < 1 m ELECTRO-LOCK | LOCKED ON! |
| Hammerhead | 290 m ASCENT CHILL: -2.8°C! | BRRR! |
| Mantis shrimp | SADDLE COCKED • LATCH LOCKED | LOADED! |
| Mantis shrimp | HIT #1 • 1,500 N DIRECT IMPACT (23 m/s) | HIT ONE! |
| Mantis shrimp | HIT #2 • 4,700°C SONOLUMINESCENCE | HIT TWO! |
| Mantis shrimp | 3-PUPIL LOCK • CIRCULAR POLARIZED · CIRCULAR-POLARIZED MERAL DISPLAY | dropped: facts |
| Electric ray | 200 V • 200 Hz TETANIC VOLLEY | ZAP! |
| Electric ray | 15 µV PREY HEARTBEAT LOCKED | LOCKED ON! |
| Electric ray | SYNC ELECTRIC LOBE COMMAND | dropped: a badge says it |
| Cuttlefish | SUCKER-PAD LOCK • 25 ms | GOTCHA! |
| Cuttlefish | CRAB HYPNOTIZED | HYPNOTIZED! |
| Cuttlefish | INK PSEUDOMORPH DECOY | INK DECOY! |
| Gannet | 19 g IMPACT • CHEST AIRBAGS CUSHION | dropped: the same as IMPACT! |
| Sailfish | NO FLINCH | NO FLINCH! |
| Sailfish | HIT ×2 | HIT TWO! |
| Sailfish | 110 km/h? MYTH | dropped: the animal card, story panel and narration already explain it |
| Dolphins | RING-MAKER CIRCLING | dropped: the card says it |
| Dolphins | CATCHER JAWS READY | JAWS READY! |
| Dolphins | RARE LOCAL SKILL | dropped: the card says it |
| Octopus | Web pounce! · Hunting stops · Egg thief chased off · Hatching night | POUNCE! · dropped (badge) · GO AWAY! · HATCHING! |
| Larvacean | A 1 m palace! · Pump on! · Wriggle out! | dropped (fact) · Pump on! · Wriggle out! |
| Coral | LUNAR CUE · BUNDLES SET · UPWARD SNOW! · NEW REEF | dropped (card) · dropped (fact) · UPWARD SNOW! · NEW REEF! |
| Brine pool | OSMOTIC SHOCK! · AMPULLAE 165 PSU JOLT! · HEAD-FOOT 165 PSU SHOCK! | one message per moment, shared with the pop-ups: Salt shock! · JOLT! · Salt shock! |
| Iguana, Swordfish, crown jellyfish | ACHOO! · SWISH! · BURGLAR ALARM | keep; the jellyfish only once, since its pop-up says the same |

**Where facts and myths go (Vijay):** the animal card, "where we have time and space to explain". When the build drops a fact from a label or splash message, it checks that the animal card, story panel or narration tells it, and lists the ones that nothing tells for Vijay to decide.

**Signs stay and do not count:** REAL SPEED, REWIND, SLOW-MO REPLAY and "Time-lapse: days". REAL SPEED loses its extra facts ("• 98 km/h IMPACT!").

### Look of the splash message
Size and place agreed by Vijay 2026-12-25 on a mock-up ("love it"): above the animal, about 52 px on a laptop and 40 px on a phone. Style chosen by Vijay 2026-12-25: the font **Chewy**, tilted 4° up to the right, letters from `#6fdcee` through `#2fb4e6` to `#4a74e0` (top to bottom), a dark edge and shadow `#071a33`, no pale edge. Mock-up:

![The splash message GILLS SHUT! in ice blue on a laptop and a phone](shots/splash-style.jpg)

Chewy is not in `fonts/` yet. The build adds it as a Latin `woff2` with its license text: Apache License 2.0 according to fontsource.org and others; the build checks the license file itself. Characters Chewy lacks, such as emoji, fall back to the system font. Every message has these colors (agreed by Vijay 2026-12-25), so one is recognized at a glance. Today's pop-ups ask for Fredoka (`ts/renderer.ts:1753`), which the app does not ship, so on a device without that font they show in a plain one.

### Order of the X-Ray labels (agreed by Vijay 2026-12-25)
Only the animals that keep four or more need an order. The last one steps out first. All others fit next to a badge.
| Animal | From most to least important |
| :--- | :--- |
| Bluefin tuna | Rete · Heart · Hydraulic 2nd dorsal · Ram gills · Stomach |
| Leatherback | Spiky throat · Flipper heat exchanger · Windpipe · Heart · Stomach |
| Beaked whale | Collapsing lungs · Piston tongue · Flipper pocket · Heart · V-throat grooves |
| Dolphins | Melon · Pan bone and jaw fats · Blowhole plug · Lungs · Heart |
| Larvacean | House-making skin · Inner filter · Stomach · Heart · Notochord |
| Octopus | Optic glands · Stomach · Beak · 3 hearts · Arm nerves · Siphon · Brain |
| Humboldt squid | Light organs · 3 hearts · Giant nerve · Beak |
| Coral | Egg–sperm bundle · Cryptochrome sensor · Lipid buoyancy · Aragonite cup |

## 5. Open bugs that belong here
- Barreleye's "Nematocysts Deflected Off Dome!" swaps sides four times in 4 s (F1, `plans/fixes/findings/20261224-quick-fixes-20261224/`).
- Labels above the voice panel hide too on sideways phones: `isAcrossPanel()` ignores the height (F5, same list).
- X-Ray labels hop on sideways phones (`xray-labels-tight-landscape`, Q7).

Solved here too: the half second in which the hammerhead's banner and label disagree (`hammerhead-gills-tag-early`, which Vijay closes as not a bug).

Not here: `coral-reef-low-on-phones`.

## Follow-up: labels become info cards
Agreed by Vijay 2026-12-25: first clean up and keep only the essential labels, then a second spec where tapping a label opens an info card, the bluefin tuna first. It needs this spec's labels, which stay in place long enough to tap. The idea, the approved tuna texts, quiz questions and sources are parked in [`label-info-cards`](../label-info-cards/EXPLORATION.md). This changes `phone-fixes` §7, which had put the cards into this spec.

## 6. Proposed solution & files touched
Order of work; each step is a commit of its own. `mobile-panels` must be merged first.

1. **Record first.** Run the measuring script over whole chapters, X-Ray on and off, at `1280×800`, `390×844` and `844×390`. Changing labels that are missing from §4 are added to its lists and shown to Vijay.
2. **One place that decides which labels show:** new `ts/render/sceneLabels.ts`. X-Ray labels, story badges and scene texts all ask it. It is plain logic without drawing, so it can be tested. It remembers which label has which place and since when.
   - **Four places** around the animal: upper left, upper right, lower left, lower right. They move with the animal, and only with it. A label gets the free place nearest to its organ and keeps it until it leaves.
   - **Panels win:** a place that would sit under a panel, the top bar, the story panel or Kame moves just clear of it. If it cannot, it is closed, and fewer than four labels show. This covers small and sideways phones.
   - **Who leaves:** rules 4 to 7 in §2, with the order in §4. The swap is a fade of about 0.5 s.
   - **Reset** on a new story, chapter jump, replay, resize or turning the phone, and X-Ray on or off. Pausing keeps everything. Time comes from `state.time`, so a pause does not age a label.
   - **2× look with X-Ray:** the places move outward with the bigger animal; no label changes place.
3. **Use it everywhere:** `drawXrayOrganPills()` (`ts/render/episodesShared.ts`), `renderLabelPills()` (`ts/render/divers.ts`), `_drawPhenomenonSpotlight()` (`ts/renderer.ts`) and the scene texts that count (Q6). Then remove what nobody uses any more: `separateStackedPills()` and the search in `placeSpotlightBadge()` (`ts/render/hudLayout.ts`).
4. **Remove the changing labels** of groups A to C in §4 from the stories in `ts/render/episodes/**` and the dives in `ts/render/divers.ts`. Check for each that its panel shows the value.
5. **Splash messages:** one drawing function for pop-ups and banners, with the words in §4 and the look above. `addPopup()` (`ts/sim/runtime.ts`) lasts 1 s, and a new message replaces the one on screen. Banner calls become `addPopup()` at the moment something happens; "GILLS SHUT!" waits until the gills are drawn shut. With reduced motion there is no bounce or scaling. Replay signs keep their own drawing.
6. **Font:** `fonts/chewy-latin.woff2` with its license text, preloaded like the others.
7. **Panel numbers** change at most twice a second (Q8).
8. **Standards, in the same change:** `x-ray-spec.md` §4 ("3–5 concise, live-updating pills" becomes at most four fixed texts), `canvas-callouts-spec.md` (tiers, splash messages, live numbers only in panels, the fonts list), and what the Living Directory Rule asks: `AGENTS.md`, `DESIGN_TEMPLATE.md`, active episode designs. `REQUIREMENTS.md` too.

**Main risk:** almost every story and dive is touched, so a label can be lost without anyone noticing. The recording from step 1 is run again at the end and compared per story: each label is still there, moved to a panel, or named in §4.

**Tests** (new `tests/scene-labels.test.ts`, and the existing `sim-hud-xray`, `waterline-pills`, `sim-spotlights-phase2` and `runtime-text`)
- Never more than four labels, five only during a fade, over every chapter of all 24 stories and 8 dives.
- A label without a lifetime stays at least 3 s; it leaves only when a new one needs the place, and can come back.
- A badge lives exactly 4 s. It waits while all four labels are younger than 3 s.
- A label's place does not change while it shows, measured from the animal, also on sideways phones.
- Label text does not change, except for a switch between two fixed texts, at most once per chapter.
- Splash messages: one at a time, 1 s, at most two words, never on a label or panel.
- Browser check at the three sizes, plus the bugs in §5.

## 7. Track Checklists
Track A: N/A — no routes, settings or panels change.

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Standards:** both changed standards followed in every story; labels keep clear of the live HUD; no jump at chapter seams; ambient motion goes on.
- [x] **Factual claims:** no new facts. Dropped facts that nothing else tells are listed for Vijay.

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
| 2026-12-25 | Pop-ups do not count towards the 4 | Vijay: "and lets not count them in a group" |
| 2026-12-25 | Pop-ups are one or two words, about 1 second | Vijay: "all we want is for that word to register. they should be simple one or two words, no more" and "1 sec and go". Rejected: up to four words, 2 s (Claude) |
| 2026-12-25 | 3-second rule made exact: a label stays until a new one needs its place, and goes only once it is 3 s old | Vijay: "It an be there as long as there is no new candidate. If a new candidate comes, an old candidate has to be removed after it is 3 seconds old. it can come back later if that makes sense" |
| 2026-12-25 | The pop-up review in §4: wording, time on screen, and dropping obvious facts | Vijay: "i am good with all of your proposals in your earlier response about the splash messages, time on screen and culling of obvious facts as splash messages" |
| 2026-12-25 | A label's own lifetime wins | Vijay: "if a text label is only supposed to be for 2 seconds, then it leaves in 2 seconds. that is its lifetime" |
| 2026-12-25 | Labels with a built-in lifetime are outside the 3-second and stay-as-long-as rules | Vijay: "we do not impose 3 second rule or as long as rule for any cards that have their one ttl built in" |
| 2026-12-25 | Banners and pop-ups become one kind, the splash message | Vijay: "yup lets merge them together. it can be a big splash message and goes away fast." |
| 2026-12-25 | Splash wording agreed; facts and myths belong in the animal card | Vijay: "sure. maybe such things can be moved to the animal card (myths). where we have time and space to explain" |
| 2026-12-25 | Which X-Ray label steps out first, for eight animals | Vijay: "Sure." |
| 2026-12-25 | A panel that only the desktop has is brought to the phone | Vijay: "if the desktop has a panel and the mobile has none, we can bring that one in as now we have more space in the mobile". Rejected: new cards for three stories only (Claude) |
| 2026-12-25 | A mobile panel for the 10 stories that lack one, with the desktop panel's data | Vijay: "create a mobile panel if it does not exist for these episodes for the corresponding desktop panel" |
| 2026-12-25 | The spec gets a task with every desktop panel and its mobile panel | Vijay: "which we should have as a task. for every episode, which desktop panel should have a corresponding mobile panel." |
| 2026-12-25 | The panels are a spec of their own, `mobile-panels`, built before this one | Vijay: "we can have it as the first task we execute before this one. so that all of this info would be available when we implement this" |
| 2026-12-25 | Splash message: size and place as in the mock-up, colorful, with a playful font | Vijay: "love it. may be a colorful color and good looking fonr. this font is so serious :)" |
| 2026-12-25 | Splash style: Chewy, ice blue, light gray edge | Vijay: "i will go with 4. but blue color from 2 instead of pink and may be a light gray background instead of white". Rejected: Bangers in yellow to red (Claude's pick), Luckiest Guy, Fredoka in rainbow |
| 2026-12-25 | Splash colors: calmer blue, only a dark edge (version A) | Vijay: "it feels too bright", then "i like this" with a picture of A. Replaces the light gray edge; rejected: gray edges (B, D), darker blue (C) |
| 2026-12-25 | One color for every splash message | Vijay: "yes. lets keep them and revise them when we build the spec" |
| 2026-12-25 | This plan becomes a spec | Vijay: "the objective of this session is to solidify this as a spec" |
| 2026-12-25 | The build order is checked before the build starts | Vijay: "can you add the ordering in the spec.so that we have some check to make sure that they are built in order" |
| 2026-12-25 | Spec approved, together with `mobile-panels`; includes the four places, panel numbers at most twice a second (Q8), and this spec covering `xray-labels-tight-landscape` (Q7) | Vijay: "spec approved." |
| 2026-12-25 | Spotlight waiting: hold the spotlight's 4 s timer and ring together until a slot opens (drop if chapter changes first) | Vijay (`/grill-me`): accepted recommended option so ring + badge always appear together for a full 4 s |
| 2026-12-25 | 4-slot anchor for habitat/scene-wide stories: anchor the 4 fixed slots around the scene's focal center (hero animal, or main habitat/feature center in Brine Pool, Hydrothermal Vent, Whale Fall, Coral Spawning), with dotted leaders reaching each target | Vijay (`/grill-me`): accepted recommended option |
| 2026-12-25 | Splash message fallback: try above the animal first; if blocked by HUD, a panel, or a label, try one calm fallback spot (below the animal or shifted slightly to clear); if still blocked, skip it | Vijay (`/grill-me`): accepted recommended option |
| 2026-12-25 | Panel 2 Hz cadence (Q8): throttle continuously changing panel numbers to 2 Hz (every 0.5 s), flushing immediately on discrete status/word changes, `PK` peak locks, and chapter switches | Vijay (`/grill-me`): accepted recommended option |
| 2026-12-25 | Live polish: splash font reduced to `50 px` desktop / `35 px` mobile (down 2 pt / 5 pt from `52 / 40 px`), and splash lifetime increased from `1.0 s` to `3.0 s` (Hammerhead splash windows widened to match) | Vijay: *"make the desktop font for splash 2 points lower. mobile about 5 points lower. They look really big now"* and *"increase the time out of splash to 3 seconds. it is really hard to read it"* |
| 2026-12-25 | Live polish: splash messages centered `100 px` down from the top, with fallback `100 px` up from the bottom if the top area is busy (both `drawFrameSplash` and episode banners) | Vijay: *"the splash is really close to the animals. Lets just keep it t the top. say 100px down from the top. If that area is busy, 100px from the bottom."* |
| 2026-12-25 | Live polish: up to 2 concurrent `3.0 s` splashes (slots top/bottom `100 px`); a 3rd waits in queue until one retires, logging `console.warn` if dropped or blocked so timing can be tuned | Vijay: *"we can have two splashes at any time. But each splashes has to last 3 seconds. If there is another one that comes while we have two of them, it should wait unti one of the shown splashes is retired. if it cannot be fitted in a tmely basis. please write a warning in the console message"* |
| 2026-12-25 | Live polish: splash font reduced 3 pt more (`47 px` desktop / `32 px` mobile), strictly center-aligned horizontally, and auto-shrunk to fit inside viewport width with `18 px` side margin (no edge cutoffs) | Vijay: *"fonts still feel too big. can we make them 3 points smaller both on mobile and laptop viewports. Also make sure they are center alighed . i still see some cutoffs on either side of the screen."* |
| 2026-12-25 | Live polish: top splash slot lowered `30 px` (`100 px → 130 px`) to clear the top HUD; bottom slot kept at `100 px` | Vijay: *"bottom height looks perfect. Fonts now look good. but top still collides with the HUD there. may be another 30 pts down at the top"* |
| 2026-12-25 | Live polish: top splash slot now uses `Math.max(topInset + 36 + fontPx * 0.6 + tiltRise, 150)` so the `-4°` tilted right end clears `#mobile-telemetry-bar` on upright phones with real air | Vijay shared phone screenshot showing `Krill swarm (too tiny!)` right end clipping the telemetry bar |
| 2026-12-25 | Live polish: splash font reduced to `32 px` desktop / `22 px` mobile (outline `5.5 / 4`, softer shadow) | Vijay: *"ok..lets go 32 o desktop and 22 on mobile."* |
| 2026-12-25 | Live polish: `SceneLabelManager` retires withdrawn/off-screen spotlights immediately and places distant spotlight badges (`> 220 px` from hero slot) locally beside their target instead of stretching cross-screen leader lines | Vijay shared trimmed screen recording showing long leader lines to off-screen / distant spotlight targets |
| 2026-12-25 | Live polish: episode 4-slot labels anchor on the centroid of the episode hero's on-screen X-Ray organs (instead of unused `state.whale`), with slightly tighter slot offsets (`165×92` desktop, `115×82` mobile, `68` landscape) | Vijay shared screenshot of Mantis Shrimp showing labels anchored far upper-left away from the animal |
| 2026-12-25 | Live polish: generalized local proximity placement (`≤ 200 px`) to ALL label kinds (`xray`, `scene`, and `spotlight`) in `SceneLabelManager` with tighter slot offsets (`145×84` desktop, `105×76` mobile, `64` landscape) so no label stretches across the viewport | Vijay: *"i am also seeing it in other episodes. can you do a check across to make sure that the text labels are kept close to the subjects and activities"* |
| 2026-12-25 | Live polish: unified all Mode / Playback Signs (8 replay episodes, 2 time-lapse episodes, and Swordfish cold/warm-eye view) through `drawReplayPill()` at bottom-center `100 px` above bottom (lifting `8 px` above any open Story Panel), raised bottom splash slot from `100 px` to `130 px`, dropped stray prose commentary (Swordfish dawn/dusk, DVM snoozing), and routed stray action cues (`SWISH!`, `LOCKED!`, `ACHOO!`, Humboldt Ch 3 cues, Brine Pool shock cues) through unified Chewy `drawFrameSplash()` | Vijay: *"bottom center about 100 pixels above the bottom. lets raise the bottom splash to 130 pixels from the bottom."* |
| 2026-12-25 | Live polish: completed §4 pop-up & banner shortening/dropping sweep across `ts/divers.ts`, `ts/sim/**`, `ts/ui/episodeChapterStory.ts`, `ts/app.ts`, and remaining episode banners (`mantisShrimpStrike`, `electricRayBattery`, `cuttlefishHypnosis`, `gannetPlungeDive`, `sailfishInvisibleSword`, `brinePool`). Overrides: #16 kept as `Caught <name> (1/3)!` and #18 shortened to `Krill swarm` | Vijay: *"Krill swarm (too tiny) -> krill swarm. Too tiny does not explain what it is."* and *"16. keep the original"* |

**S6 — Dropped facts check (2026-12-26):** Checked by cross-referencing every row in §4's Groups A & C and dropped pop-up/banner lists against `ts/episodeData.ts`, `ts/ui/episodeChapterStory.ts`, `ts/divers.ts`, and `ts/content.ts`: every dropped fact is already covered by the matching animal card, side panel, Story Panel, or narration. No dropped fact was found to be completely untold. Blue Whale's duplicate `"25 m ≈ 2 school buses"` scale bar label was trimmed to `"25 m"` since the spotlight badge already carries the school-bus comparison.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |
| M1–M5, S1 (partial), S2, S4–S7, N1, N2 | from `/check-feature` | `29aa9d0` | `npm run typecheck && npm run build && npm test` (797/797 passed) |

## 8. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-25 | 787/787 tests passed (129 suites, 0 failures), incl. `tests/scene-labels.test.ts` |
| Live browser check (`1280×800`, `390×844`, `844×390`) | Partial | 2026-12-25 | `npm run test:ui` swept all 32 experiences in headless Chromium (`UI_SMOKE_SUMMARY`: 51/52 passed, 0 crash/systemic/layout, `tripped: false`; 1 unrelated pre-existing `depth-column` check). Full visual spot-check on `:8129` ready for Phase 2a inspection / `/check-ui` |
| Recording before and after, compared per story | PASS | 2026-12-25 | `measure.mjs` (`before.json` → `after.json` in `scratch/antigravity/20261225-text-labels/`): Divers > 4 pills `3 → 0`; Episodes > 4 X-Ray pills `9 → 0` (remaining `recordXrayPillRect` rects in `barreleye_thief`/`coral_spawning` are collision boxes); live-changing text patterns sharply reduced across all stories & divers (remaining live numbers are inside panels/cards at ≤ 2 Hz) |
| Local checkpoint commit (`feat(text-labels): implemented`) | PASS | 2026-12-25 | `eebafa1` (clean tree before review; built by Gemini Neon (Medium)) |
| `/check-code 20261225 plans/features/text-labels` | PASS | 2026-12-25 | Reviewed `eebafa1`, fixes verified at `7511f9f` and `9fde57b`; fixed: M1 (replay standard synced to bottom-center `100 px`), S1 (omit blocked local label instead of drawing under obstacle + test), S2 (splash slot comment), S3 (lazy warning string), mode-sign exclusion (`9fde57b`); listed: N1 (`realSpeedBadgeY` unused `_y` param) |
| `/check-ui plans/features/text-labels 20261225 http://localhost:8129/` | PASS | 2026-12-25 | Reviewed `533c507` (server: Antigravity :8129), fixes verified at `9fde57b`; fixed: M1 (bottom-center mode sign excluded from scene labels, verified on Mantis Shrimp Ch 3 Beat A/C at `1280×800`), S1 (splash warning wording); listed: N1 (`?diver=sperm_whale` alias); blocked: T8 (rig-throttled rAF: Atlas 53.0%, Whale 89.1%) |
| `/check-feature plans/features/text-labels http://localhost:37085` | PASS | 2026-12-26 | Reviewed `ace2220`, signed off at `6b0e4b8`; report: `plans/code_reviews/20261225_text-labels_feature_check/report.md`; listed: S1, S3, M9 (accepted by Vijay), N3 |
