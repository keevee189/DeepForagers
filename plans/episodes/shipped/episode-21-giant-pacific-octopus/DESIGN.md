# Episode 21: Giant Pacific Octopus (*Enteroctopus dofleini*) — "The Hunter Who Stopped Eating"

> Copied from [`DESIGN_TEMPLATE.md`](../../../episodes/DESIGN_TEMPLATE.md). This file is the **single source of truth** for the feature: Stage 2 implements exactly what it specifies, verification checks against it, and archival requires it to be complete. Later Parts stay `_Pending (1b)_` / `_Pending (1c)_` until their sub-step.
>
> **Standards mirror rule:** Part C §11 repeats the checklists of every file in `rules/standards/`. The standard files are authoritative.

## Status & Sign-Off Log

| Gate | Status | Signed off by / date | User's words | Notes |
| :--- | :--- | :--- | :--- | :--- |
| 1a — Concept & Science | **Approved** | User, 2026-12-04 | "Concept approved" | Strip v1 saved as `storyboard.svg`; Q1–Q3 settled on the recommended options; Q4–Q5 carried to 1b |
| 1b — Storyboard Preview | **Approved** | User, 2026-12-04 | "Storyboard approved" | `preview.html` approved as built; Q4–Q5 carried to 1c. Commit: `episode-21-giant-pacific-octopus: 1b approved` |
| 1c — Production Spec (Phase 1 complete) | **Approved** | User, 2026-12-04 | "Spec approved" | Q4/Q5 proposals accepted; Phase 1 closed. Commit: `episode-21-giant-pacific-octopus: 1c approved` |
| Stage 2 — Implemented (Phase 2) | **Implemented** | User, 2026-12-04 | "Implement episode-21-giant-pacific-octopus" (go-ahead confirmed in the Stage 2 session) | Commit: `episode-21-giant-pacific-octopus: stage 2 implemented` on `20261204-episode-21-giant-pacific-octopus` (WIP checkpoint `09b0dae` before it) |
| Archival | **Archived** | User, 2026-12-04 | "Verified, archive it" | Moved to `plans/episodes/shipped/episode-21-giant-pacific-octopus/`; entry moved to `plans/episodes/shipped/ideas.md` |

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
| 2026-12-04 | 1c (approved) | Q4: Ch 3 calendar ring without month numbers ("Months pass"); Brood Card states the true range "5–10 months" | "Month 1 … Month 6" | Six numbered months would imply a fixed six-month brood; C8 is a 5–10 month range |
| 2026-12-04 | 1c (approved) | Q5: Atlas pin Puget Sound, Washington (47.6° N, 122.5° W), standalone pin (no cluster) | Saanich Inlet, BC | C23 (broods filmed hatching) is from Puget Sound; `classifyAtlasCluster` returns `null`; nearest pin ~11° away |
| 2026-12-04 | 1c (approved) | Episode ID `octopus_long_watch`; chapters 33 / 32 / 38 / 35 s (`chapterBoundariesSec [33, 65, 103]`, ~138 s), no story-clock stretch at design time | Fit into 24 s chapters | Narration needs ~28–35 s per chapter for ≥ 3.0 s headroom |
| 2026-12-04 | 1c (approved) | Mission HUD depth shows the label "Shallow den", never metres; flag in Stage 2 if the HUD forces a number | Show "15–25 m" | C24 Weakened: no source for den depth |
| 2026-12-04 | 1c (approved) | C20 narration says "more than four years" | "four and a half years" | 53 months = 4.4 years; exact and shorter |
| 2026-12-04 | 1a (adversarial) | Applied reviewer verdicts: generic egg thieves (C11), siphon launch visual-only (C22), no exact HUD depth (C24), no percentages / hatchling size / neuron count on screen | Keep named crabs/sea stars, narrated siphon launch, `15–25 m` HUD depth | No species-specific sources; Low/Weakened claims stay off HUD per AGENTS.md |
| 2026-12-04 | 1a (proposed) | High-speed replay **N/A**: no central act under ~0.5 s | Make the Ch 1 crab pounce a replay | The pounce is not ballistic; the episode's time scale is months, not milliseconds |
| 2026-12-04 | Stage 2 (user) | Mission HUD uses a **text override** for this episode: depth slots read `Shallow den`, pressure reads `—`, temp `~10 °C`; the depth-ruler marker sits near the top with no number. Added as optional `depthText` / `pressureText` on `getEpisodeTelemetry()`; other episodes unchanged | Show a hedged number (`~20 m` / `3 atm`); pressure `Low` | The live HUD always printed numeric depth and derived pressure; C24 forbids invented metres. User chose "Text override (Recommended)" |
| 2026-12-04 | Post-archive fix (user) | **Reopens Q5:** the Puget Sound pin joins the Atlas **Pacific Coast of North America** cluster (id `california_current`) instead of staying standalone. Coordinates are unchanged. See [`plans/features/shipped/atlas-pacific-coast-cluster/DESIGN.md`](../../../features/shipped/atlas-pacific-coast-cluster/DESIGN.md) | Standalone pin; collision-avoidance nudging | Measured: the pin sat under the California orb (48 px apart at desktop, 30 px at mid width; needs ≥ 54 px). User approved the fix ("Fix spec approved") |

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
| C8 | Brooding lasts about 5–10 months, longer in colder water | Ch 3 narration; calendar ring | [ADW](https://animaldiversity.org/accounts/Enteroctopus_dofleini/); NOAA Kodiak | H | Holds | Use | "For five to ten months" (narration); card shows "Brood: 5–10 months" |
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
| C20 | A deep-sea octopus mother (*Graneledone boreopacifica*) brooded for 53 months at ~1,400 m in Monterey Canyon — the longest brooding known | Ch 4 coda (Q3), fact card | [Robison, Seibel & Drazen 2014, *PLoS ONE*](https://pmc.ncbi.nlm.nih.gov/articles/PMC4116195) | H (one female) | Holds | Use | "Far below, one deep-sea mother guarded her eggs for more than four years." (1c: was "four and a half"; 53 months = 4.4 years) |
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
- [x] **Q4 (settled in 1c: no numbers, see §9) — Calendar on screen:** the Ch 3 calendar ring would show months passing. Show "months" without numbers, or "Month 1 … Month 6" (C8 supports 5–10 months, so 6 is a representative example, not a measurement)?
- [x] **Q5 (settled in 1c: Puget Sound, see §10) — Location:** Puget Sound (Washington, USA) or a British Columbia site (e.g. Saanich Inlet)? Atlas-cluster check happens in 1c.

---

# Part B — Storyboard Preview (Stage 1b)

## 7. Preview Notes
- [`preview.html`](./preview.html) — started 2026-12-04 from `plans/episodes/preview-base.html` (frame, HUD rects, pill layout and controls unchanged); keys `1–4` chapters, `D` depth zone, `X` X-Ray, `Z` exclusion-zone overlay, `M` mobile frame, plus **`C`** to toggle numbered months in the Ch 3 calendar (to settle Q4). ~220 lines.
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

> **Code identity (verified 2026-12-04 by targeted lookups):** new `RareEpisodeId` **`'octopus_long_watch'`** (`ts/types.ts` L215 union; last member today `'sailfish_invisible_sword'`), catalog entry in `ts/episodes.ts` (shape as `sailfish_invisible_sword` L685: `title`, `shortTitle`, `emoji`, `depthLabel`, `durationLabel`, `accentColor`, `recommendedDiver`, `location: GeoLocation`, `chapters`, `chapterBoundariesSec`, `scienceHook`, `featureFact`), plus `VALID_EPISODE_KINDS` (`ts/chatContext.ts` L130), routing (`ts/routing.ts` L74 pattern), `EPISODE_SOUNDSCAPE` (`ts/soundscape.ts` L310), `EPISODE_INSPECT_HEROES` (`ts/data.ts` L1499) and the spotlight table (`ts/episodes.ts` ~L5947 pattern).
>
> - **Title:** `Giant Pacific Octopus — The Hunter Who Stopped Eating` · `shortTitle: 'Octopus Mother'` · `emoji: '🐙'` · `accentColor: '#e9805f'` · `recommendedDiver: 'seal'` (shallow-reef companion, like Ep 20).
> - **`depthLabel`:** `'Shallow rocky den'` (no metres, C24). **`durationLabel`:** `'~138 s'`.
> - **Chapters:** `['Master Forager', 'The Chandelier', 'The Long Watch', 'The Release']` · **`chapterBoundariesSec: [33, 65, 103]`**, end `138`.

## 8. X-Ray Plan
- **Structure layer (invertebrate; x-ray-spec rule 2 applies to vertebrates):** cranial cartilage capsule around the brain (`rgba(226,244,255,.6)`), beak with salivary-papilla tip (Ch 1 drill, C3), arm nerve cords as cyan `#7dd3fc` lines along every arm, bending with the arm kinematics (C19). No invented bones.
- **Glass shell:** mantle + head + arm skin fade `1 − 0.74·xa`; glass fill `rgba(92,132,172,.26)`, rim `rgba(138,232,255,.78)`.
- **Organs (Layer 4):**
  - **Optic glands** (star) — two `#fbbf24` dots between the optic lobes; steady in Ch 1–2, slow pulse from Ch 3 (C16, hedged).
  - **Stomach + digestive gland** (star) — `#4ade80` outline; fill level by chapter: Ch 1 rises to full after the crab, Ch 2 drains, Ch 3–4 empty (C9).
  - **Brain** — `#f472b6` ring around the oesophagus.
  - **Systemic heart** `#ff3b5c` + glow, two smaller **branchial hearts**, **gills** `#fb7185`, blue-blood vessel `rgba(56,189,248,.8)` (C18, secondary). Heart rate slows visibly from Ch 1 to Ch 3 (visual only, no number).
  - **Embryo eyes** in the eggs from Ch 3 month 4 (C25) — drawn in natural view faintly, stronger in X-Ray.
- **Organ pills (Tier 1, ≤ 32 chars):**

| Ch | Pill text | Organ | Claim |
| :--- | :--- | :--- | :--- |
| 1 | `Stomach • filling` | stomach | C4 |
| 1 | `Beak • shell driller` | beak | C3 |
| 1 | `Brain` | brain | — |
| 1 | `3 hearts • blue blood` | systemic heart | C18 |
| 2 | `Stomach • emptying` | stomach | C9 |
| 2 | `Optic glands` | optic glands | C16 |
| 2 | `Siphon • fresh water` | siphon | C10 |
| 3 | `Stomach • empty` | stomach | C9 |
| 3 | `Optic glands` | optic glands | C16 (detail lives in the fact card, hedged) |
| 3 | `Arm nerves • cleaning` | arm nerve cord | C10, C19 |
| 4 | `Optic glands` | optic glands | C16 |
| 4 | `Stomach • empty` | stomach | C9 |

- **Thermal wash:** none (cold-blooded; nothing to show).
- **2× Inspect Zoom:** register `octopus_long_watch: ['octopus_mother', 'octopus_optic_glands']` in `EPISODE_INSPECT_HEROES`; mantle, head, arms and organs drawn inside `beginHeroInspect()` / `endHeroInspect()`. Eggs and hatchlings stay 1×.

## 9. Callouts & Telemetry Plan
| Tier | Text (≤ 32 chars) | Chapter(s) | Anchor / placement | Notes |
| :--- | :--- | :--- | :--- | :--- |
| 1 — Organ pill | see §8 | 1–4 | shared `layoutXrayOrganPills()` | X-Ray only |
| 2 — Environmental | `Shell midden` | 1 | pile of shells by the rock | C3 |
| 2 — Environmental | `Egg strings • ~250 each` | 2 | longest egg string | C7 |
| 2 — Environmental | `Tiny eyes appear` | 3 (month ≥ 4) | front egg string | C25 |
| 2 — Environmental | `Babies swim to the light` | 4 | upper hatchling spiral | C14 |
| 3 — Story-beat badge (≤ 5 words, < 4 s) | `Web pounce!` | 1 | above the crab at the moment of capture | |
| 3 — Story-beat badge | `Hunting stops` | 2 | above the den mouth when the last string is hung | C9 |
| 3 — Story-beat badge | `Egg thief chased off` | 3 | beside the retreating scavenger | C11 (unnamed animal) |
| 3 — Story-beat badge | `Hatching night` | 4 | top-centre, HUD-safe | |
| 4 — Telemetry card | **Brood Card** — Ch 1 `Meals: Hunting · Eggs: — · Water: ~10 °C`; Ch 2 `Eggs: ~50,000 · Strings: ~250 each · Meals: Stopped`; Ch 3 calendar ring + `Time: Months pass · Brood: 5–10 months · Meals: None`; Ch 4 `Hatching: Tonight · Babies: Thousands · Meals: None` | 1–4 | Right edge, width `136 px` desktop / `104 px` phone; pure `octopusBroodCardRect(w, h)` passed as `exclusions` (no `rightMargin` strip) | C6, C7, C8, C9, C24 |

- **Mission HUD telemetry:** depth shown as the label `Shallow den` (no metres), water `~10 °C`, plus phase label per chapter. If the live HUD requires a numeric depth, use the episode's catalog `depthLabel` text instead — **flag in Stage 2 before inventing a number** (C24).
- **Q4 resolution (approved 2026-12-04):** the ring fills over the chapter with **no month numbers** (`Months pass`) and the card states the true range `5–10 months`, so the time-lapse never implies exactly six months.

## 10. On-Paper Narration Timing
`Est. clip = words ÷ 1.3 words/s`. Target headroom `≥ 3.0 s` per chapter.

| Ch | Narration text | Words | Est. clip (s) | Planned chapter (s) | Est. headroom (s) | Claims used (C#) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | Night on a cold Puget Sound reef. One of the biggest octopuses on Earth is hunting. She throws her arm web over a crab, and she can drill right through a shell. She has babies only once. | 37 | 28.5 | 33 | 4.5 | C1, C2, C3, C4, C23 |
| 2 | She squeezes into a rocky den and lays tens of thousands of eggs, each the size of a grain of rice. She braids them into strings and hangs them from the ceiling. Then she stops hunting. | 36 | 27.7 | 32 | 4.3 | C6, C7, C9, C26 |
| 3 | For five to ten months she never leaves, and never eats. She blows fresh water over her eggs and chases away hungry egg thieves. She grows thinner and paler. In octopuses, scientists found two tiny glands behind the eyes that switch on this last stage. | 45 | 34.6 | 38 | 3.4 | C8, C9, C10, C11, C12, C16 |
| 4 | Tonight her babies hatch and swim up toward the light. Only a few will grow up, so a mother makes many. Soon her long watch ends. Far below, one deep-sea mother guarded her eggs for more than four years. | 39 | 30.0 | 35 | 5.0 | C13, C14, C15, C20 |

- **Total:** 157 words · ~138 s · every chapter ≥ 3.0 s headroom on paper.
- **`EPISODE_STORY_CLOCKS` plan:** none needed at design time — chapters are planned at their narrated length (`chapterBoundariesSec: [33, 65, 103]`, end `138`). If a real WAV runs long, add a stretch entry for that chapter only; `tests/narration.test.ts` decides.
- **C20 wording change:** "more than four years" replaces "four and a half years" (53 months = 4.4 years) — more exact, one word shorter.
- **High-speed replay plan:** N/A (see §11.4).

### Platform content (for §11.5)
- **Atlas pin (`GeoLocation`):** `{ name: 'Puget Sound, Washington', region: 'Salish Sea, Northeast Pacific', lat: 47.6, lon: -122.5, targetZoom: 3.2, whyHere: 'Divers in Puget Sound find giant Pacific octopus mothers guarding eggs in rocky dens, and have filmed the babies hatching.' }`. `classifyAtlasCluster(47.6, −122.5)` → `null` (California Current box ends at 40° N), so it is a **standalone pin**, the first in the Pacific Northwest; nearest pin is Monterey Bay Canyon (36.7° N, 122.2° W), ~11° south — no crowding. **Q5 resolution (approved 2026-12-04): Puget Sound** (C23 is filmed there).
- **12 spotlights (3 per chapter):** Ch 1 `octopus_web_pounce`, `octopus_shell_drill`, `octopus_midden` · Ch 2 `octopus_den_squeeze`, `octopus_egg_strings`, `octopus_hunting_stops` · Ch 3 `octopus_siphon_jets`, `octopus_egg_thief`, `octopus_embryo_eyes` · Ch 4 `octopus_hatchling_rise`, `octopus_moon_light`, `octopus_last_watch`. All anchored to finite, on-screen world positions.
- **Clickable targets (4) and fact cards:**
  - `octopus_mother` — size (C1), lifespan and one brood (C2), aquarium shark catch (C5).
  - `octopus_optic_glands` — the hedged gland story (C16, C17), always "in octopuses / in a small Caribbean octopus".
  - `octopus_egg_strings` — counts and size (C6, C7, C26), tiny eyes (C25), and the deep-sea mothers: 53-month brood (C20) and the warm-seep Octopus Garden (C21) — the Q3 fact card.
  - `octopus_hatchlings` — paralarvae drift and swim to light (C14), few survive (C15).
- **Gemini:** add `'octopus_long_watch'` to `VALID_EPISODE_KINDS`; episode-aware system instruction carries the §4 approved wordings. Scene chips: *"Why does she stop eating?"*, *"How many babies survive?"*, *"Do other octopuses do this?"*. Three chips per target (written in Stage 2 from the fact cards).
- **Summary modal:** `sumPrey` = `1 crab — then nothing for months`; depth range = `Shallow rocky den`; `sumSpotted` = crab, egg thief, egg strings, hatchlings.
- **Closing line (Q2):** the summary modal subtitle may carry *"Her whole body was built for one great gift."* (no new claim; tone only).

### Stage 2 deviations (2026-12-04, recorded during implementation)
- **`sumSpotted` = location region** (`Salish Sea, Northeast Pacific`), not "crab, egg thief, egg strings, hatchlings". The platform standard and the modal's "Location" label require the region; the animals are named in `sumPrey` and the Story Archive instead.
- **One owned siphon cue for two beats:** the Ch 1 web pounce and the Ch 3 thief-chased beat both play `octopus_siphon_whoosh` (both are siphon jets), so no extra cue was added.
- **Spotlight badge wording:** the Ch 2 `octopus_hunting_stops` badge reads "She Stops Hunting" (not "Den Closed • Hunting Stops"). Sealing the den with stones is not in the claims table, so it stays visual only. The Ch 4 `octopus_hatchling_rise` badge reads "Paralarvae Rise" so it doesn't repeat the Tier 2 label "Babies swim to the light".
- **Mission HUD text override (C24):** depth `Shallow den`, pressure `—`, temp `~10°C` via optional `depthText` / `pressureText` on `getEpisodeTelemetry()` (see Decision Log).

## 11. Standards Compliance
For each standard: how the design meets it (in 1c), then ticked in Stage 2 once verified.

### 11.1 Radiographic X-Ray — [`x-ray-spec.md`](../../../../rules/standards/x-ray-spec.md)
How the design meets it: §8 — glass mantle/head/arms with cyan rim; the octopus has no skeleton, so the structural layer is cartilage cranium + beak + arm nerve cords (truthful anatomy, as Ep 15 used the cuttlebone); canonical organ colours; optic glands and stomach as stars; 2× Inspect Zoom registered.
- [x] Glass shell + cyan rim: skin fades (`1 - 0.74 * xa`) into translucent glass with `rgba(138, 232, 255, 0.78)` rim — no opaque FLIR skin.
- [x] Articulated skeleton: skull/jaw, segmented spine, ribs, fin/limb bones present and moving with live kinematics. — **Invertebrate equivalent:** cartilage cranium, beak and arm nerve cords move with the arms.
- [x] Connected organs: iconic `#ff3b5c` heart + glow wired into a vessel/aorta; lungs or gills present; species-unique organs highlighted.
- [x] Consistent color semantics: crimson → icy blue for cold/vasoconstriction; thermal washes low-alpha (`≤ 0.28`) behind organs. — No thermal story, so no wash; canonical `#ff3b5c` systemic heart, blue-blood vessels for hemocyanin.
- [x] Biological completeness: no more than 50% of the body left blank in X-Ray.
- [x] Museum-diagram organ pills: `10.5px Nunito` dark-navy pills, colored `1px` border, dotted leaders, pinpoint dots, safe HUD margins, vertical anti-overlap.
- [x] Natural view unaffected: X-Ray off restores the exact natural creature; nothing drawn at `xrayAlpha <= 0.02`.
- [x] 2× Inspect Zoom: paused + X-Ray + hover (or the hero's fact card) eases the hero to `2×` around the inspected point; hero features registered in `EPISODE_INSPECT_HEROES` and drawn inside `beginHeroInspect()` / `endHeroInspect()`.

### 11.2 On-Canvas Callouts — [`canvas-callouts-spec.md`](../../../../rules/standards/canvas-callouts-spec.md)
How the design meets it: §9 — every message is one of the 4 tiers; Brood Card is a rect exclusion via `octopusBroodCardRect(w, h)`; the Ch 3 calendar ring lives inside the card; preview verified the den and Ch 4 floor stay clear of the Story card.
- [x] Every on-canvas message belongs to one of the 4 tiers (no ad-hoc prose banners).
- [x] Shared helpers used: `renderLabelPills()` / `drawXrayOrganPills()`.
- [x] Zero ad-hoc X-Ray banners or unboxed floating vitals; no Story Dock duplication; pills `≤ 32` chars.
- [x] Bundled fonts only (`Nunito` / `Outfit`).
- [x] Live-HUD clearance via the shared `layoutXrayOrganPills()` (`ts/render/hudLayout.ts`): pill box in `[topInset + 8, H − bottomInset − 8]`, pushed ≥ 8 px out of side cards / FAB / Tier 4 rects, `≥ 22 px` anti-overlap, never drawn under HUD; Tier 2–3 also clear the live HUD; pills always upright.
- [x] Tier 4 rect helper: every side card exports a `…Rect(w, h)` helper passed as `exclusions` (no full-height `rightMargin`).
- [x] Safe margins verified at `1280×800`, `768×1024` and `390×844`, in every chapter. — Tests at all three sizes; live check at 1280×800 and 390×844. Deferred (platform-wide): the transient Tier 3 spotlight badge, drawn by `renderer.ts` after the episode, does not avoid X-Ray pills in any episode (seen briefly on the phone in Ch 4).
- [x] Pill-layout invariants green in `tests/simulation.test.ts`.

### 11.3 Pacing & Continuity — [`episode-pacing-and-continuity-spec.md`](../../../../rules/standards/episode-pacing-and-continuity-spec.md)
How the design meets it (link §10): on-paper headroom 4.5 / 4.3 / 3.4 / 5.0 s. Arms, mantle breathing, egg sway, siphon jets and hatchlings all run on `state.time`. Seams: the hero's den position is shared by Ch 2→3; Ch 1→2 and Ch 3→4 are scene cuts (reef → den, den → night water column), so position/pitch continuity is checked within each continuous scene, with the den position identical at the Ch 2/3 seam and the mother's fade value continuous across Ch 3→4.
- [x] Headroom: every chapter `≥ 3.0 s` over its WAV (`tests/narration.test.ts`).
- [x] Story clock: `EPISODE_STORY_CLOCKS` matches `chapterBoundariesSec`, strictly increasing, round-trips.
- [x] Fluid with and without voice: completes with `narratorBusy` false/true with zero stalls at `1×`.
- [x] Living motion driven by `state.time`, never solely by `ep.elapsed` (no frozen ocean on boundary holds).
- [x] $C^0$ continuity: zero position/depth/pitch/morph jumps at every chapter seam (`tests/simulation.test.ts`).

### 11.4 High-Speed Replay — [`high-speed-replay-spec.md`](../../../../rules/standards/high-speed-replay-spec.md)
Applies? **N/A — no act under ~0.5 s carries the story.** The Ch 1 web pounce is a visible, seconds-long envelopment, not a ballistic strike; the episode's time scale is months.
- [x] Single pure evaluator: Beats A and C share one `evaluate<Action>(strikeU)`, `strikeU ∈ [0, 1]`. — N/A
- [x] Beat A: `1.0×` real speed with motion-blur streak, crisp SFX, `≥ 2.0 s` aftermath hold. — N/A
- [x] Beat B: smooth `u: 1 → 0` rewind scrub with cyan `rewindFlash` and rewind pill. — N/A
- [x] Beat C: top-center `↺ SLOW-MO REPLAY` pill (HUD-safe; hit badges at `y ≥ 136`), vignette, separated SFX/telemetry. — N/A
- [x] Beat D: clean $C^0$ settle back to live; narration calls out the rewind beat; `≥ 3.0 s` headroom. — N/A

### 11.5 Platform & UX — [`episode-platform-and-ux-spec.md`](../../../../rules/standards/episode-platform-and-ux-spec.md)
How the design meets it: see "Platform content" under §10 (Atlas pin, 12 spotlights, 4 targets, chips, summary modal).
- [x] Progress rail with 3 chapter ticks; 4-step phase stepper with click and `1`–`4` chapter jumping.
- [x] Completes once (`experience_complete` on the edge only); triple chime after `2.0 s` quiet; summary modal shown.
- [x] Atlas pin: `GeoLocation` (`name`, `region`, `lat`, `lon`, `targetZoom`, `whyHere`) registered in `EPISODE_CATALOG` and `ts/atlasMap.ts`, with test parity.
- [x] Story Dock beats + Story Archive → Gemini Dive Story Log.
- [x] Gemini: registered in `VALID_EPISODE_KINDS`, episode-aware system instruction, 3 starter chips for scene and each clickable target.
- [x] Controls parity: `Space`, `R`, `X`, `1`–`4`, `1× / 1.5× / 2×`, `E`, live Mission HUD telemetry.
- [x] Summary modal: `sumPrey`, depth range, `sumSpotted`.
- [x] 12 spotlights (3 per chapter) with finite, visible world positions.
- [x] 3–4 clickable targets with fact cards, mini-portraits, and "Ask Gemini…".

### 11.6 Dimensional Rendering — [`dimensional-rendering-spec.md`](../../../../rules/standards/dimensional-rendering-spec.md)
How the design meets it — tier map:
- **Tier A:** the octopus mother — radial form shading on mantle/head, rim light from the upper left (sun in Ch 1, moon in Ch 4, den ambient in Ch 2–3), mottles that wrap the mantle, far arms darker behind / near arms with suckers in front, eye specular, translucent web in Ch 1; skin pales with `fade` in Ch 3 (C12).
- **Tier B:** crab (Ch 1), egg thief (Ch 3), egg strings (back strings dimmer and offset = back/front layering).
- **Tier C:** kelp stalks and distant fish with depth haze (Ch 1), reef rock silhouettes.
- **Crowds:** ~260 hatchlings from one cached glow sprite; ~14 egg strings × ~10 eggs share one gradient per frame (move to a cached egg sprite in Stage 2).
- **Scene depth:** Ch 1 house sunlit water (gradient, shafts, waterline band); Ch 2–3 den lit by ambient glow, no sun; Ch 4 moonlit waterline band and a single moon shaft.
- [x] Tier map: each actor listed with its tier (A Hero / B Supporting / C Background).
- [x] Tier A hero: form shading (real countershading where present), highlight/rim light, body-wrapping markings, near/far appendages, eye specular, transmitted light on translucent parts.
- [x] Tier B supporting actors: body shading plus back/front layering for groups; individuals visible against the water.
- [x] Tier C background: depth haze (smaller, lower contrast, fading toward the water color).
- [x] Scene depth: water depth gradient, light shafts in sunlit scenes, waterline reflection band where the surface shows; dark scenes use ambient/bioluminescent light, not fake sun.
- [x] Readability: every silhouette clear against the water at `1280×800` and `390×844`.
- [x] One consistent light source for all highlights and shafts.
- [x] X-Ray compatible: shading fades with the skin (`1 - 0.74 * xa`); X-Ray off restores the exact natural view.
- [x] Performance: crowds (`> ~20`) use cached sprites or shared gradients.

### 11.7 Episode Soundscape — [`episode-soundscape-spec.md`](../../../../rules/standards/episode-soundscape-spec.md)
How the design meets it:
- **Habitat:** `['temperate_reef', 'temperate_reef', 'temperate_reef', 'temperate_reef']` (shallow cold reef; gap limit `6.0 s`, interval `[2.5, 5]` s). The den is quiet but never silent.
- **Opening cue:** `dive_entry` (shared, as Ep 15).
- **Chapter stingers:** Ch 2 `pebble_settle` (entrance stones), Ch 4 `hatch_shimmer` (soft, high, airy — a texture, not a call).
- **Incidental pool:** `octopus_siphon_whoosh` (owned, weight 3), `bubble_stream` (shared, weight 2), `octopus_crab_scuttle` (owned, Ch 1 and Ch 3 only, weight 1), `school_swish` (shared, Ch 1 only, weight 1).
- **No vocalizations:** octopuses make no calls; every cue is water, movement or texture, so no Science Claims rows are needed for sounds.
- **Replay mode:** N/A (no replay). **Completion:** quiet from `COMPLETE` to chime + 3 s, then half density.
- [x] `EPISODE_SOUNDSCAPE` entry with per-chapter habitat, opening cue and incidental pool
- [x] Gap test green (`≤ 6.0 s` sunlit / `≤ 8.0 s` twilight & abyssal; hush windows `≤ 12 s` each, `≤ 20 %` total)
- [x] Cues keep running through boundary holds; quiet from `COMPLETE` to chime + 3 s, then half density
- [x] Ownership test green (every cue owned or shared; one synth per cue; no borrowed species sounds)
- [x] Animal-call sounds backed by Science Claims Table rows; movement or water sounds for species with no known calls
- [x] Mix budget respected (incidental peak `≤ 0.06`, bed `≤ 0.07`, 4-voice cap); replay Beat A + B free of incidental cues, Beat C soft

### 11.x New standards
None: `rules/standards/` holds the same 7 files the template mirrors (checked 2026-12-04).

---

# Part D — Verification & Archival Record (Stage 2 → Archival Gate)

## 12. Verification Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | Pass — 293/293 | 2026-12-04 | Re-run after the review fixes. Includes the Episode 21 block in `tests/simulation.test.ts` (9 tests), the C24 chat test in `tests/chat.test.ts`, `tests/narration.test.ts` (3.0 s strict headroom, clips present), `tests/soundscape.test.ts`, `tests/standards-sync.test.ts` and `tests/hero-inspect-zoom.test.ts` |
| Live browser check (deep links, `Esc`, Back/Forward, zero console errors) | Pass | 2026-12-04 | Built-in preview: Atlas pin "Octopus Mother"; `/?episode=octopus_long_watch&chapter=N`; keys `1`–`4` and `X`; `Esc` → Atlas; Back → episode (HUD `Shallow den`); Forward → Atlas; completion modal; 1280×800 and 390×844; zero console errors |
| `/audit-me plans/episodes/episode-21-giant-pacific-octopus 20261204 http://localhost:8124/?episode=octopus_long_watch` | Pass after fixes — 0 Must-Fix, 1 Should-Fix (fixed) | 2026-12-04 | Clean tree at `6db74ea`. Should-Fix S1 fixed (see §13); Nice-to-Haves deferred |
| `/grill-this 20261204` | Pass after fixes — 1 Must-Fix (fixed) | 2026-12-04 | Commit reviewed: `6db74ea` (clean tree). Verdict: shippable once M1 was fixed. Deferred: see §13 |
| Shipped narration/callouts/telemetry match §4 claims table | Pass | 2026-12-04 | Narration matches §10 exactly (tested). Story Dock, fact cards, badges and Gemini notes use Use/Hedge wording only. No den depth in metres on screen or in the Gemini context (C24) |
| All §11 checkboxes ticked (or `N/A` with reason) | Pass | 2026-12-04 | §11 |

**Narration WAVs:** the real clips run 18.6 / 18.8 / 26.3 / 20.8 s against chapters of 33 / 32 / 38 / 35 s. That leaves headroom of about 14.4 / 13.2 / 11.7 / 14.2 s, so no `EPISODE_STORY_CLOCKS` stretch is needed.

## 13. Post-Implementation Findings
| Finding | Source (audit / grill / user) | Resolution | Status |
| :--- | :--- | :--- | :--- |
| M1 — The Gemini telemetry line sent the internal camera depth/pressure (`Depth: 12 m \| Pressure: 2.2 atm`), against C24, and prompt rule 4 told the model to rely on it | grill | `ts/chatContext.ts`: the octopus now sends `Depth: shallow rocky den (exact depth unknown) \| Water Temp: ~10°C`; regression test in `tests/chat.test.ts` | Fixed |
| S1 — On the phone, Ch 1 X-Ray pills and the "Shell midden" label covered the crab, hiding the web pounce | audit | `ts/render/episodes.ts`: crab rect added to the reef-scene exclusions (labels, badges, pills); checked at 390×844 and 1280×800 | Fixed |
| The zone chip reads "Sunlight Zone • 0–200 m • Bright Blue" in the night and den chapters | audit | Not a den depth; platform zone chip | Deferred |
| The Ep 21 pill test uses synthetic slots, not the renderer's pill list; the spotlight test checks only the horizontal position | grill | Test hardening | Deferred |
| The egg thief's leg-wiggle phase jumps at 82.5 s (`time * 1.6` switch) | grill | Cosmetic | Deferred |
| "Like a parachute" simile in the Ch 1 Story Dock is not in the approved wording (no factual claim) | grill | Tone only | Deferred |
| Platform-wide: spotlight badges don't avoid X-Ray pills; the Atlas card shows "km from N. America" for a North American pin; on the phone, the Ch 4 moon sits behind the top bar | audit | Out of scope (shared platform code) | Deferred |
