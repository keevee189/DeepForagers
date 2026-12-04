# Episode 21: Giant Pacific Octopus (*Enteroctopus dofleini*) — "The Hunter Who Stopped Eating"

> Copied from [`DESIGN_TEMPLATE.md`](../DESIGN_TEMPLATE.md). This file is the **single source of truth** for the feature: Stage 2 implements exactly what it specifies, verification checks against it, and archival requires it to be complete. Later Parts stay `_Pending (1b)_` / `_Pending (1c)_` until their sub-step.
>
> **Standards mirror rule:** Part C §11 repeats the checklists of every file in `rules/standards/`. The standard files are authoritative.

## Status & Sign-Off Log

| Gate | Status | Signed off by / date | User's words | Notes |
| :--- | :--- | :--- | :--- | :--- |
| 1a — Concept & Science | **Approved** | User, 2026-12-04 | "Concept approved" | Strip v1 saved as `storyboard.svg`; Q1–Q3 settled on the recommended options; Q4–Q5 carried to 1b |
| 1b — Storyboard Preview | **Approved** | User, 2026-12-04 | "Storyboard approved" | `preview.html` approved as built; Q4–Q5 carried to 1c. Commit: `episode-21-giant-pacific-octopus: 1b approved` |
| 1c — Production Spec (Phase 1 complete) | Pending | | | Commit: |
| Stage 2 — Implemented (Phase 2) | Pending | | | Commit / branch: |
| Archival | Pending | | | |

- **Slug:** `episode-21-giant-pacific-octopus` · **Branch:** `20261204-episode-21-giant-pacific-octopus` (cut from `20261204`)
- **Files in this folder:** `DESIGN.md` · `storyboard.svg` (after 1a sign-off) · `preview.html` (after 1b)

## Decision Log
Read this first when resuming. One line per decision. A logged decision is reopened only if the user reopens it, or if new evidence (e.g., an adversarial verdict) contradicts it — then flag it to the user; never change it silently.

| Date | Gate | Decision | Rejected alternatives | Why |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-03 | Ideation (user) | Tell the Giant Pacific Octopus mother **factually** as a regular episode | Put it in "Stories from the Deep" (speculative) | User: "i think we can factually tell an amazing story here". Brooding biology is well documented |
| 2026-12-04 | 1a (user, "design a new episode") | Take the octopus mother into Stage 1a first; colossal squid stays parked | Colossal squid pilot of Stories from the Deep | User asked for a new episode while away. The squid first needs a new `rules/standards/` file (Living Directory Rule), which should not be created unattended. The octopus fits the existing process |
| 2026-12-04 | 1a (proposed) | Frame the episode as **a forager who stops foraging**: Ch 1 shows her as a master hunter so the sacrifice has weight | Start at the den with eggs already laid | DeepForagers is about foraging; the reversal is the hook |
| 2026-12-04 | 1a (proposed) | X-Ray stars are the **optic gland**, the **emptying gut**, the **arm nerve cords** and the **developing embryos**. Three hearts and blue blood stay in the X-Ray but are not the star | Lead with three hearts + blue blood | Episode 15 (cuttlefish) already made three hearts + blue blood its X-Ray headline |
| 2026-12-04 | 1a (proposed) | End on the hatchlings rising to the light, not on her death; death is told gently ("her whole body was built for one great gift") and never shown graphically | Show the mother dying on screen | Kids' app; agreed tone from the 2026-12-03 ideation |
| 2026-12-04 | 1a (proposed) | Optic-gland science is narrated as **"in octopuses, scientists found…"** (other species), never as a fact measured in this species | State "her optic gland switches her off" | The experiments are on *O. hummelincki* (1977) and *O. bimaculoides* (2022) |
| 2026-12-04 | 1a sign-off (user) | Q1: X-Ray headline is optic glands + emptying gut + embryos; three hearts / blue blood kept but secondary | Lead with three hearts + blue blood | Ep 15 already starred them. Recommended option, approved with "Concept approved" |
| 2026-12-04 | 1a sign-off (user) | Q2: say once, gently, in Ch 4 that her long watch ends; never show the death | Hide the death; show it on screen | Truthful but kind. Recommended option, approved with "Concept approved" |
| 2026-12-04 | 1a sign-off (user) | Q3: deep-sea mother (C20) as a fact card + one closing narration line, no extra scene | Full deep scene; leave it out | Honors the user's surface-to-deep love without breaking 4 chapters. Recommended option, approved with "Concept approved" |
| 2026-12-04 | 1a sign-off (user) | Thumbnail strip v1 approved and saved as `storyboard.svg` | — | "Concept approved" |
| 2026-12-04 | 1b sign-off (user) | Preview approved as built: invertebrate X-Ray structure = cranial cartilage + beak; calendar ring inside the Tier 4 Brood Card; den sized between top chrome and Story card | Calendar ring on the reef; vertebrate-style skeleton | "Storyboard approved" |
| 2026-12-04 | 1a (adversarial) | Applied reviewer verdicts: generic egg thieves (C11), siphon launch visual-only (C22), no exact HUD depth (C24), no percentages / hatchling size / neuron count on screen | Keep named crabs/sea stars, narrated siphon launch, `15–25 m` HUD depth | No species-specific sources; Low/Weakened claims stay off HUD per AGENTS.md |
| 2026-12-04 | 1a (proposed) | High-speed replay **N/A**: no central act under ~0.5 s | Make the Ch 1 crab pounce a replay | The pounce is not ballistic; the episode's time scale is months, not milliseconds |

---

# Part A — Concept & Science (Stage 1a)

## 1. Hook & Logline
- **Scientific hook:** The giant Pacific octopus is one of the biggest, cleverest hunters on its reef: it drills through crab shells and has even caught small sharks in an aquarium. Then, once in its life, a mother seals herself into a rock den with tens of thousands of eggs and **never eats again**. For about half a year or more she blows clean water over them and cleans them, until the babies hatch and drift up toward the light. Then she dies. In octopuses, scientists traced this final switch to two tiny glands behind the eyes.
- **Logline:** *"She was the smartest hunter on the reef — and she gave it all up for fifty thousand babies."* (C6: Holds)
- **Location & depth band:** Rocky reef in the Salish Sea (Puget Sound, Washington), where divers have filmed broods hatching (C23) · shallow rocky den, cold `~10 °C` water; no exact depth on the HUD (C24) · estimated runtime `~110–120 s` (set by the narration in 1c). The episode is a **time-lapse**: Ch 1 is one night, Ch 2–3 span months, Ch 4 is one night.

## 2. Four-Chapter Outline
| Ch | Title | What happens on screen | What the viewer learns | Signature visual |
| :--- | :--- | :--- | :--- | :--- |
| 1 | **Master Forager** | Night on a kelp-fringed rocky reef. The octopus flows over boulders, changes colour, spreads her arm web over a red rock crab and pulls it in. Back at a midden of empty shells she drills a tiny hole in a shell. In X-Ray her stomach fills. | The largest octopus; a clever, strong hunter that drills shells (C1, C3, C4); she lives 3–5 years and breeds only once (C2). | The red web billowing over a crab like a parachute |
| 2 | **The Chandelier** | She squeezes into a rock den and, over days, hangs braided strings of rice-grain eggs from the ceiling until the den glitters like a chandelier. She closes the entrance with stones. | Tens of thousands of eggs, in strings of about 200–300, hung from the den ceiling (C6, C7, C26). | Pearl-white egg strings hanging in a dark den, lit by her rim light |
| 3 | **The Long Watch** | A time-lapse of months: a calendar ring around the den advances. She jets water over the eggs with her siphon and strokes them with her suckers. A small scavenger creeps toward the eggs; she pushes it away (C11). Each month she is paler and thinner. In X-Ray: her gut stays empty, the optic gland glows, and tiny embryos with dark eyes grow inside the eggs. | She never leaves and never eats; brooding lasts about 5–10 months depending on temperature (C8–C11). In octopuses, a gland behind the eyes switches on this final stage (C16, hedged). | The empty X-Ray gut beside eggs full of growing embryos, a gift passing from her body to theirs |
| 4 | **The Release** | Hatching night. The eggs hatch; a soft puff from her siphon swirls the babies out of the den (visual only, C22). Thousands of tiny paralarvae swirl up through the dark water toward the moonlit surface. The camera follows the babies up, not her. Optional deep coda (Q3): "Far below, other octopus mothers wait even longer…" with the 53-month deep-sea mother. | Babies are tiny drifting paralarvae drawn to light; very few survive, which is why there are so many; she dies soon after (C13–C15, C22). | A rising spiral of glowing hatchlings against the moonlit waterline |

## 3. Differentiation
Closest existing episodes: **Episode 15 — Giant Australian Cuttlefish**, **Episode 5 — Abyssal Whale Fall**.

| Dimension | This feature (GPO mother) | Closest: Ep 15 Cuttlefish | Closest: Ep 5 Whale Fall |
| :--- | :--- | :--- | :--- |
| Core behavior / phenomenon | **Devotion**: a hunter who stops eating to guard eggs for months, then dies as they hatch | **Display**: camouflage, Passing Cloud skin strobe, tentacle strike, ink decoy | **Afterlife**: a dead whale feeds the deep for years |
| Habitat & depth band | Cold temperate Salish Sea rocky reef and shallow den (~10 °C), night and den-interior lighting | Sunlit temperate kelp reef, `2–8 m`, South Australia | Surface to abyss, `0 → 2,200 m`, Antarctic |
| X-Ray story (star organs/structures) | **Optic gland** (the switch), **emptying stomach and digestive gland**, **arm nerve cords** (two-thirds of neurons), **embryos growing in eggs**; three hearts present but secondary | Cuttlebone gas chambers, **three hearts + blue blood** (headline), brain-to-skin nerve grid, tentacle coils, ink sac | Skeleton as a habitat; bone-eating worms; bacterial mats |
| Signature on-screen moment | The **chandelier den** and the **rising spiral of hatchlings**; the X-Ray **empty gut vs growing embryos** | The hypnotic Passing Cloud skin wave | Five-year succession time-lapse on the whale skeleton |
| High-speed replay use | **N/A**: the drama is months long, not milliseconds | Yes: `0.18×` tentacle strike | No |

**Verdict:** Not a reskin. The cuttlefish also dies after breeding, but its episode is about display and hunting tricks, and never shows the death or the eggs. The whale fall shares the time-lapse and "a life becomes a gift" theme, but its hero is already dead and the setting is the abyss. Two risks go to Open Questions: the second cephalopod X-Ray could feel familiar (Q1), and the death theme follows the whale fall (Q2).

## 4. Science Claims Table
Every factual claim that reaches the screen (narration, callouts, fact cards, on-screen numbers).

| # | Claim | Where used | Source (author, year, venue / URL) | Confidence (H/M/L) | Adversarial verdict (Holds / Weakened / Refuted) | Decision (Use / Hedge / Cut) | Approved wording |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| C1 | One of the biggest octopuses on Earth; adults are usually about as heavy as a big dog (~15 kg) | Ch 1 narration, fact card | [ADW](https://animaldiversity.org/accounts/Enteroctopus_dofleini/); Cosgrove & McDaniel 2009, *Super Suckers* | M | Weakened (seven-arm octopus rivals it; >4 m span records shaky) | Hedge | "One of the biggest octopuses on Earth, usually about as heavy as a big dog." No arm-span number |
| C2 | Lives only a few years (~3–5) and breeds once | Ch 1 narration | [ADW](https://animaldiversity.org/accounts/Enteroctopus_dofleini/); Oceana | H (once) / M (years) | Holds (lifespan figures vary) | Use / Hedge | "Lives only a few years, and has babies just once." |
| C3 | Can drill a tiny hole in a shell and inject saliva to weaken prey; many crab shells near dens have drill holes | Ch 1 visual + fact card | Anderson & Mather 2007 (*E. dofleini* drilling); [Walla Walla Univ.](https://inverts.wallawalla.edu/Mollusca/Cephalopoda/Enteroctopus_dofleini.html) citing Onthank & Marsh 2005 middens | H (drilling) | Holds; "~50 %" Weakened (one local study) | Use / Hedge | "It can drill a tiny hole right through a shell." No percentage on screen |
| C4 | Eats crabs, clams, fish and more, often at night | Ch 1 | [ADW](https://animaldiversity.org/accounts/Enteroctopus_dofleini/); Scheel & Anderson 2012, *Am. Malacol. Bull.* | H / M (night) | Weakened (also hunts by day) | Hedge | "Hunts crabs, clams and more, often at night." |
| C5 | Caught small sharks (spiny dogfish) in an aquarium | Fact card only | Seattle Aquarium footage; [Audubon](https://audubon.org/news/video-octopus-kills-shark) | M | Holds (aquarium); wild-den remains Weakened | Hedge | "In an aquarium, one even caught a small shark!" (no wild claim) |
| C6 | Lays tens of thousands of eggs in her one brood (often quoted 20,000–100,000) | Ch 2 narration; logline | [ADW](https://animaldiversity.org/accounts/Enteroctopus_dofleini/); Seattle Aquarium; [Conrath & Conners 2014](https://fisherybulletin.nmfs.noaa.gov/sites/default/files/pdf-content/2014/conrath.pdf) | H | Holds ("about 50,000" fair; 239,000 is ovarian, not laid) | Use | "Tens of thousands of eggs — fifty thousand or more." Never show ovarian maxima |
| C7 | Eggs hang in strings of about 200–300 from the den ceiling | Ch 2 visual + narration | [ADW](https://animaldiversity.org/accounts/Enteroctopus_dofleini/); Seattle Aquarium ("strands of around 250") | H | Holds | Use | "She braids them into strings of a few hundred and hangs them from the ceiling." |
| C8 | Brooding lasts about 5–10 months, longer in colder water | Ch 3 narration; calendar ring | [ADW](https://animaldiversity.org/accounts/Enteroctopus_dofleini/); NOAA Kodiak | H | Holds | Use | "About five to ten months — longer in cold water." |
| C9 | She stays in the den and does not eat while brooding | Ch 3 narration; X-Ray empty gut | [ADW](https://animaldiversity.org/accounts/Enteroctopus_dofleini/) | H | Holds | Use | "She never leaves, and she never eats." |
| C10 | She blows water over the eggs with her siphon and cleans them with her arms and suckers | Ch 3 visual + narration | [ADW](https://animaldiversity.org/accounts/Enteroctopus_dofleini/); [NPR 2011](https://www.npr.org/sections/krulwich/2011/06/02/136860918/the-hardest-working-mom-on-the-planet) | H | Holds | Use | "She blows fresh water over them and strokes them clean." |
| C11 | She guards the eggs from predators and scavengers | Ch 3 visual | [ADW](https://animaldiversity.org/accounts/Enteroctopus_dofleini/) ("guarding them from predators"); Wikipedia | M | Weakened (no source names crabs/sea stars for this species) | Hedge | "She chases away hungry egg thieves." Visual: one generic small scavenger, unnamed |
| C12 | She grows thin and pale as the months pass (senescence; brooding females lose ~50–71 % of body weight) | Ch 3 visual (fading colour, thinner mantle) | Cosgrove 1993 (GPO brooding weight loss); Anderson, Wood & Byrne 2002, *J. Appl. Anim. Welfare Sci.* 5:275–283 | H | Holds (citation corrected) | Use | "She grows thinner and paler." No percentage on screen |
| C13 | She dies soon after the eggs hatch | Ch 4 narration (gentle) | [ADW](https://animaldiversity.org/accounts/Enteroctopus_dofleini/) | H | Holds | Use | "Soon after her babies hatch, her long watch ends." |
| C14 | Hatchlings are tiny paralarvae that swim up toward the light and drift in the plankton for months | Ch 4 visual + narration | [ADW](https://animaldiversity.org/accounts/Enteroctopus_dofleini/) (swim to surface, drift 1–3 mo); Villanueva & Norman 2008 review (phototaxis common in octopus hatchlings) | H (planktonic) / M (light) | Holds; phototaxis Weakened (not tested in GPO); size conflicts | Hedge | "Tiny babies swim up toward the light and drift away." No hatchling size on screen |
| C15 | Only a few hatchlings grow up | Ch 4 narration | Seattle Aquarium / popular sources | M | Weakened (~1 % only in popular sources; causal "why" overstated) | Hedge | "Only a few will grow up — so a mother makes many." No number |
| C16 | In a small Caribbean octopus, removing two tiny glands behind the eyes (optic glands) made mothers stop brooding, eat again and live longer | Ch 3 narration (hedged), X-Ray pill, fact card | Wodinsky 1977, *Science* 198:948 (*Octopus hummelincki*) | H (that species) → Inferred for GPO | Holds for *O. hummelincki* | Hedge | "In octopuses, scientists found two tiny glands behind the eyes that switch on this last stage." Never "her gland…" |
| C17 | After breeding, the optic gland changes how the body makes cholesterol-related steroid hormones | Fact card only | Wang et al. 2022, *Current Biology* 32:2572 (*O. bimaculoides*) | H (that species) → Inferred | Holds | Hedge | "In octopuses…" framing only |
| C18 | Three hearts and copper-based blue blood | X-Ray (secondary), fact card | Standard cephalopod anatomy | H | Holds | Use | As drafted |
| C19 | In octopuses, most nerve cells are in the arms | X-Ray pill on arm nerve cords | [Gutnick et al. 2020 via OIST](https://oist.jp/node/35601) (*O. vulgaris*) | H (*O. vulgaris*) | Holds | Hedge | "In octopuses, most nerve cells live in the arms." No 500 M / ⅔ numbers |
| C20 | A deep-sea octopus mother (*Graneledone boreopacifica*) brooded for 53 months at ~1,400 m in Monterey Canyon — the longest brooding known | Ch 4 coda (Q3), fact card | [Robison, Seibel & Drazen 2014, *PLoS ONE*](https://pmc.ncbi.nlm.nih.gov/articles/PMC4116195) | H (one female) | Holds | Use | "Far below, one octopus mother guarded her eggs for four and a half years." |
| C21 | At the Octopus Garden (~3,200 m, Davidson Seamount) thousands of pearl octopus mothers brood near warm seeps, cutting brooding to ~1.8 years | Fact card / coda option | [Barry et al. 2023, *Science Advances*](https://pmc.ncbi.nlm.nih.gov/articles/PMC10446498) | H | Holds | Use | As drafted |
| C22 | At hatching she blows the babies out of the den with her siphon | Ch 4 visual | PBS *Nature* clip (species not named) | L | Weakened (not documented for GPO) | Hedge (visual only) | Narration: "Her babies hatch and swim away." Only a soft siphon puff on screen, never narrated as fact |
| C23 | Giant Pacific octopus broods have been filmed hatching in Puget Sound | Atlas pin, location card | [Sci Am Octopus Chronicles](https://www.scientificamerican.com/blog/octopus-chronicles/octopus-babies-hatch-by-the-thousands-captured-on-video-video/) | M | Holds | Use | As drafted |
| C24 | Shallow rocky den in cold water (~10 °C) | Mission HUD telemetry | Walla Walla (intertidal–100+ m); Puget Sound monitoring (~8–12 °C) | L (exact depth) / M (temp band) | Weakened (15–25 m unsourced) | Hedge | HUD shows "Shallow rocky den" and "~10 °C (cold)"; no exact depth number |
| C25 | Late in the brood, tiny eyes appear inside the eggs | Ch 3 X-Ray (late only) | Alaska SeaLife Center account via Live Science/NBC (GPO eggs with eye dots) | M | Weakened → usable | Hedge | "Tiny eyes appear inside the eggs." Shown only late in Ch 3 |
| C26 | Each egg is about the size of a grain of rice (~6–8 mm) | Ch 2 narration | [ADW](https://animaldiversity.org/accounts/Enteroctopus_dofleini/); review (biostor 128880) | H | Holds | Use | "Each egg is about the size of a grain of rice." |

- **Rules:** `To verify` blocks sign-off · Low confidence = hedged narration only, never telemetry/HUD numbers · Myths only as explicit myth-busting.
- **Adversarial check record:** Independent skeptical reviewer subagent, 2026-12-04, asked to refute C1–C26 with web sources. Result: no claim Refuted; 16 Hold (C2, C3 and C14 with a weakened detail), 10 Weakened. Changes made: C12 journal corrected and Cosgrove 1993 added; C11 crabs/sea stars dropped for generic "egg thieves"; C22 siphon launch downgraded to a soft visual, not narrated; C24 exact depth removed from HUD; percentages in C3/C15 and the 500 M neuron figure (C19) kept off screen; no hatchling size shown (C14 sources conflict). No `To verify` rows remain.

## 5. Storyboard Thumbnails
- Inline SVG strip iterated in chat; v1 signed off 2026-12-04 ("Concept approved") and saved as [`storyboard.svg`](./storyboard.svg).
- Palette (draft): cold Salish-Sea teal-green water `#2f6f73 → #1d4f57 → #12343d → #0a1f27` (night/den), moonlit waterline band `#9fc6c9 / #cfe3e2`, octopus brick-red `#c2462f` with highlight `#e9805f` and pale-mottle `#f1c1a8` (fades toward `#d9b6a6` in Ch 3), egg pearl `#f4efe2`, kelp olive `#6f7d3a`, hatchling glow `#ffe9b8`.
- Composition notes: Ch 1 hero mid-left in a red web over a crab, kelp silhouettes behind (Tier C haze). Ch 2 den interior cutaway, egg strings centre-top, her mantle below. Ch 3 same den, calendar ring top-left, paler mother, X-Ray-like embryo dots. Ch 4 vertical: den at the bottom, hatchling spiral rising to the moonlit waterline.

## 6. Open Questions
- [x] **Q1 — Second cephalopod X-Ray:** OK that the X-Ray headline is optic gland + empty gut + embryos, with three hearts/blue blood kept in but not starred (already Ep 15's headline)?
- [x] **Q2 — Death after the whale fall:** Episode 5 also turns a death into a gift. Is the gentle framing ("her whole body was built for one great gift", ending on the babies) the tone you want, or should the narration avoid saying she dies at all? (Recommend: say it once, gently, in Ch 4 — hiding it would be untruthful.)
- [x] **Q3 — Deep coda for your surface-to-deep love:** add a short Ch 4 coda ("Far below, other mothers wait even longer…") with the 53-month deep mother (C20), keep it to a fact card only, or leave it out? (Recommend: fact card + one closing narration line; a full deep scene would break the 4-chapter shape.)
- [ ] **Q4 (open, settle in 1c; preview `C` key shows both) — Calendar on screen:** the Ch 3 calendar ring would show months passing. Show "months" without numbers, or "Month 1 … Month 6" (C8 supports 5–10 months, so 6 is a representative example, not a measurement)?
- [ ] **Q5 (open, settle in 1c with the Atlas check) — Location:** Puget Sound (Washington, USA) or a British Columbia site (e.g. Saanich Inlet)? Atlas-cluster check happens in 1c.

---

# Part B — Storyboard Preview (Stage 1b)

## 7. Preview Notes
- [`preview.html`](./preview.html) — started 2026-12-04 from `plans/FUTURE_EPISODES/preview-base.html` (frame, HUD rects, pill layout and controls unchanged); keys `1–4` chapters, `D` depth zone, `X` X-Ray, `Z` exclusion-zone overlay, `M` mobile frame, plus **`C`** to toggle numbered months in the Ch 3 calendar (to settle Q4). ~220 lines.
- **What it demonstrates:**
  - **Ch 1 Master Forager** (sunlit dusk reef): Tier A octopus with the red arm web spread down over an unnamed crab (Tier B), kelp as hazed Tier C, a shell midden. X-Ray: stomach filling, beak, brain, three hearts (secondary).
  - **Ch 2 The Chandelier** (den, no sun): cave cutaway sized between the top chrome and the Story card; egg strings appear one by one (back strings dimmer = Tier B layering); siphon jets toward the eggs. X-Ray: stomach emptying, optic glands, siphon.
  - **Ch 3 The Long Watch:** six representative months loop; she grows thinner and paler each month (C12); an unnamed egg thief creeps in and is pushed back (C11); eye dots appear in the eggs from month 4 (C25). X-Ray: empty stomach, pulsing optic glands, arm nerve cords. The calendar ring lives inside the Tier 4 **Brood Card**, not on the reef.
  - **Ch 4 The Release** (night): moon and waterline (no sun), den just above the Story card, ~260 hatchlings from one cached glow sprite spiral up to the surface; a soft siphon puff only in the first seconds (C22, visual only).
  - **X-Ray (invertebrate):** glass shell + cyan rim over mantle and head; no vertebrate skeleton, so the structural layer is the **cranial cartilage + beak**; organs in canonical colours; arm nerve cords as cyan lines in every arm (C19).
  - **Brood Card (Tier 4):** per chapter — meals, eggs (~50,000), strings (~250 eggs each), month, water ~10 °C. No exact depth (C24).
- **What it intentionally does not do:** narration, timing, spotlights, fact cards, real arm physics, egg-laying choreography, the deep-sea coda card (Q3, built in Stage 2), sound.
- **Checked 2026-12-04:** 1280×800 and the 390×844 mobile frame, X-Ray on/off in all chapters, zero console errors. On phones the large Story card leaves a small stage, so the den and hero are small (phone framing to settle in 1c).
- **Feedback received and changes made:** Approved as built ("Storyboard approved", 2026-12-04). Pre-review fixes during the build: hunting pose turned so arms and web spread down over the crab; hero enlarged; den and Ch 4 seafloor kept clear of the Story card.

---

# Part C — Production Spec (Stage 1c, the Stage 2 contract)

_Pending (1c)_ — §8 X-Ray Plan · §9 Callouts & Telemetry · §10 On-Paper Narration Timing · §11 Standards Compliance (11.1 X-Ray, 11.2 Callouts, 11.3 Pacing, 11.4 High-Speed Replay (planned N/A), 11.5 Platform & UX, 11.6 Dimensional Rendering, 11.7 Soundscape).

---

# Part D — Verification & Archival Record (Stage 2 → Archival Gate)

_Pending (Stage 2)_
