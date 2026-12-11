# Episode 10: Blue-Tailed Giant Larvacean (*Bathochordaeus mcnutti*) — "The 1-Meter Mucus Palace"

> **Template:** migrated 2026-12-04 onto [`DESIGN_TEMPLATE.md`](../../../episodes/DESIGN_TEMPLATE.md) from the dormant pre-template package (`Exploring`, written before the template existed). Every idea from the old package is kept in the Decision Log or in Part A, or is listed there as corrected or cut.
>
> **Also a process trial:** this episode is the first end-to-end run of the new `check-code` / `check-ui` review skills (see [`plans/fixes/shipped/review-skills-rename/DESIGN.md`](../../../fixes/shipped/review-skills-rename/DESIGN.md)). Any gap the run exposes in the process or the skills is logged there too.

## Status & Sign-Off Log

| Gate | Status | Signed off by / date | User's words | Notes |
| :--- | :--- | :--- | :--- | :--- |
| 1a — Concept & Science | Approved | User, 2026-12-04 | *"concept approved"* | Hero *B. mcnutti* (Claude's pick at the user's request); strip saved as `storyboard.svg` |
| 1b — Storyboard Preview | Approved | User, 2026-12-04 | *"storyboard approved"* | Commit: `episode-10-giant-larvacean: 1b approved`; two mobile/X-Ray nits carried to 1c (§7) |
| 1c — Production Spec (Phase 1 complete) | Approved | User, 2026-12-05 | *"spec approved"* | Commit: `episode-10-giant-larvacean: 1c approved` |
| Stage 2 — Implemented (Phase 2) | Implemented | Claude, 2026-12-05 | *"implement episode"* (go-ahead) | Commit: `episode-10-giant-larvacean: stage 2 implemented` on `20261204-episode-10-giant-larvacean`; `/check-code` and `/check-ui` both PASS (§12) |
| Archival | Archived | User, 2026-12-05 | *"verified, archive it."* | Moved to `plans/episodes/shipped/episode-10-giant-larvacean/`; first episode archived under the `check-code` / `check-ui` gate |

- **Slug:** `episode-10-giant-larvacean` · **Branch:** `20261204-episode-10-giant-larvacean` (cut from `20261204-review-skills-rename`)
- **Files in this folder:** `DESIGN.md` · `storyboard.svg` (after 1a) · `preview.html` (after 1b; rebuilt from `preview-base.html` on 2026-12-04, replacing the pre-template prototype)

## Decision Log
Read this first when resuming. One line per decision. A logged decision is reopened only if the user reopens it, or if new evidence (e.g., an adversarial verdict) contradicts it — then flag it to the user; never change it silently.

| Date | Gate | Decision | Rejected alternatives | Why |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-04 | 1a | Next episode = Giant Larvacean, as the end-to-end trial of the new review skills | Mud-Ring Dolphin (overlaps Ep 14's air/water split), Bryde's Whale (third baleen whale) | User's pick |
| 2026-12-04 | 1a | Keep the original arc: Ch 1–2 the forager (building and filtering), Ch 3–4 the deep-sea story (clog, escape, sinking house feeding the deep) | Re-spine around feeding in all 4 chapters (the sinker as someone else's meal) | User: *"lets go with the original take on it (half forager, half deep sea)"*. Ch 4 having no forager on screen is a deliberate break from the series pattern (§3) |
| 2026-12-04 | 1a | Migrated onto the template; old package ideas kept: title, 4 chapter names, palette (§5), 4 clickable targets, 12-spotlight idea, X-Ray flow-lines + carbon idea | — | AGENTS.md: dormant folders migrate on resume |
| 2026-12-04 | 1a | Corrected old numbers: depth `200–600 m` → `100–400 m` (C17); body `9 cm` → `3–10 cm` (C1); `40–80 L/h` → mean `~43`, max `~76 L/h` (C6); tail `1.5 Hz` → no number on screen (C9) | Keep old figures | Primary sources disagree with them |
| 2026-12-04 | 1a | Adversarial check applied: escape hatch cut (C11); "fastest" and "daily" hedged (C7, C10); seafloor eaters from Choy 2019 (C15); temperature from WOA23 (C19); Ch 4 labelled time-lapse (C13) | Keep "escape hatch" (old package and press) | Adversary: the door is documented only in *Oikopleura* |
| 2026-12-04 | 1a | Ch 3 renamed "Clog & Escape Hatch" → "Clog & Getaway" | Keep the old name | The hatch was cut (C11); a title should not promise it |
| 2026-12-04 | 1a | Hero = blue-tailed *B. mcnutti* at ~100 m (`~9 °C`); palette lifted to dim blue (still no sun shafts), with the iridescent blue tail as the hero's signature colour | *B. stygius* at ~250 m (darker, most filtration data) | User: *"Choose one for me … they need to be great heros and their story has to be FUN and colorful"*. The blue tail and brighter water give colour; it also owns the record pumping rate (C7, hedged) and a fun naming story (C25). Reverses Claude's earlier recommendation of *B. stygius* |
| 2026-12-04 | 1a | Ch 1 renamed "Architecture in the Dark" → "Palace in the Blue" | Keep the old name | At ~100 m the water is dim blue, not dark |
| 2026-12-04 | 1a | Cut from the old package: "every single day!" as fact, `6.5 °C`, "locks carbon away for centuries", brittle stars / sea cucumbers as named sinker eaters | — | Unsourced; see §4 rows marked Cut and §6 |
| 2026-12-04 | 1b | Preview approved as built; mobile Tier 4 card over the house (Ch1–2) and the faint Ch4 sinker pill go to 1c | Fix them in the preview first | User approved without changes; both are placement details the 1c callout plan owns |
| 2026-12-05 | 1c | Narration reworded after the 1c adversarial check (§4): hedged house size and body size, "plankton filter-feeder on record", "start of a new house", "many animals, in midwater and on the seafloor" | Keep the 1b-era wording | Reviewer flagged each as overstated; K17 compares only with zooplankton filter feeders |
| 2026-12-05 | 1c | Atlas pin: distinct "Outer Monterey Bay (MBARI midwater site)" at `36.75, -122.03` (M1 mooring area) | Share Ep 8's canyon pin | Two episodes on one pin would hide one; spiderfy handles the 15 km gap |
| 2026-12-05 | 1c | Ch 4 sink rate on the card as "can reach ~800 m/day"; no depth number for the floor; temperature tile hidden in Ch 4 | Hard `800 m/day` and a floor depth | C13 is Medium/Hedge; no sourced floor depth or temperature for the landing spot |
| 2026-12-05 | 1c | Three clickable targets (hero, house, sinker); vampire squid and sea cucumber stay unnamed on screen | A 4th target for the sea cucumber | C15 names those species as visual only |
| 2026-12-05 | 1c | Episode id `larvacean_mucus_palace`; runtime ~132 s with knots `[0, 33, 68, 96, 132]` | Shorter 24 s chapters | Narration needs ≥ 3 s headroom at the 1.3 words/s estimate |
| 2026-12-05 | 1c | Spec approved as presented; Phase 1 closed | — | User: *"spec approved"* |
| 2026-12-05 | Stage 2 | Chapter timing built directly as a 132 s storyboard (`chapterBoundariesSec: [33, 68, 96]`) with no story-clock entry | `EPISODE_STORY_CLOCKS` knots `[0, 33, 68, 96, 132]` over a 96 s storyboard | Same real chapter lengths; an identity clock is simpler (Ep 21 precedent) |
| 2026-12-05 | Stage 2 | Pacific Coast Atlas view retuned for its 5th pin: cluster `targetZoom` `4.0 → 4.8`, `compactBelowWidth` `646 → 720`, `PACIFIC OCEAN` label `33.0°N, 128.5°W → 28.5°N, 128.5°W`; desktop snapshot re-taken for that one view | Move the pin; change the spiderfy or narrow-map mobility code | The pin is right (Q3). With 2 Monterey pins plus Santa Barbara the group fans to 3 pins, which put the larvacean on the ocean label, pushed the Gulf of California pin > 30 px on phones, and left no clear spot for the Humboldt preview card. A parameter search found the zoom/label pair that passes every Atlas test with margin (all 20 nearby label spots pass); code changes failed |
| 2026-12-05 | Stage 2 | Browser-check polish: X-Ray flow lanes drawn dashed and moving with arrowheads; Ch 4 sinker pill flips side (below on desktop, above on phones, upper-left once landed) to clear the spotlight badge and the sea cucumber; phone depth label moved below the house; hero swims out down-right (under the cards, not behind them); "Wriggle out!" badge moved below the hero | Keep the 1c placements | Each placement collided on screen at `1280×800` or `390×844` |
| 2026-12-05 | Stage 2 | Gemini chat header and guide context drop the water temperature once the sinker is below ~120 m (`chatWaterTempText`) | Keep showing `9.0°C` all the way down | C19 only sources `~9 °C` at ~100 m; the HUD already hides it in Ch 4 |
| 2026-12-05 | Stage 2 | App shell cache bumped `v98 → v99` (`ts/pwa.ts`) | Leave it | Returning visitors otherwise keep a cached shell without the new episode |
| 2026-12-05 | Stage 2 | `/check-code` fixes: floor reads `1,000+ m` · `100+ atm` on landing (HUD, Story Log, guide), reconciling §9 with the 1c "no depth number for the floor" row; flow particles and X-Ray lanes move at a constant speed with pump strength shown by brightness and count; snow drift tied to the fall's story progress | Keep `time × rate(flow)` phases and a 0/1 `rise` switch | The old phases ran the flow backwards while the screens clogged and made the snow jump at 99 s and 124 s |
| 2026-12-05 | Stage 2 | `/check-ui` fixes: House & Flow card shows the approved C6 readout (`typical ~43 L/h` with `best measured ~76 L/h` under it); hidden floor depth set to 1,001 m so the shared zone pill reads Midnight at the `1,000+ m` landing (never shown as a number) | Keep the shortened `~43 L/h · best ~76`; override the zone pill per episode | The short form dropped "measured" (C6: never a steady 76); the pill read `Twilight · 200–1,000 m` under a `1,000+ m` HUD; a constant change is smaller than a shared-HUD override |

---

# Part A — Concept & Science (Stage 1a)

## 1. Hook & Logline
- **Scientific hook:** A blue-tailed, tadpole-shaped animal no longer than a finger builds a see-through house of mucus **up to a metre across**, more than ten times its own length, and beats its tail to pump seawater through it, more water than any other plankton yet measured. When the filters clog (scientists think after about a day), it **wriggles out, abandons the house and starts again**. The empty house collapses and **sinks fast to the deep seafloor**, carrying food and carbon down with it.
- **Logline:** *"A finger-sized architect builds a palace of snot, eats until the filters clog, wriggles out — and its leftover house becomes dinner for the deep."*
- **Location & depth band:** Monterey Bay, California, where MBARI's ROVs study them · hero at ~`100 m` (*B. mcnutti* lives mostly at `90–120 m`; Q1), dim blue water below the sunlit zone; Ch 4 follows the sinker down to the canyon floor, `1,000+ m` · estimated runtime `~132 s` (set by the narration in §10).

## 2. Four-Chapter Outline
| Ch | Title | What happens on screen | What the viewer learns | Signature visual |
| :--- | :--- | :--- | :--- | :--- |
| 1 | **Palace in the Blue** | Dim blue water at ~100 m with drifting marine snow. A faint glowing shape resolves into a huge, layered, see-through house. The camera pushes in past the outer walls to the fist-sized inner house and the tiny tadpole at its heart, tail beating. | A finger-sized animal (C1–C2) builds a mucus house up to a metre across (C3), with a coarse outer house and a fine inner filter (C4). | The 1 m translucent palace with a tiny glowing architect at its centre (scale contrast) |
| 2 | **The Pump** | Tail beats drive streams of water and particles in through the outer screens; big flakes bounce off, tiny particles flow into the inner house and up to the mouth. A litres-per-hour readout shows a typical rate (~43 L/h) and the best ever measured (~76 L/h). | The tail is a pump (C5); a big one can filter up to ~76 L an hour, more than any other plankton yet measured (C6–C7), straining out bacteria and tiny bits of food (C8). | Streamlines: blue water in, gold food funnelled to the mouth |
| 3 | **Clog & Getaway** | Marine snow builds up on the screens; the flow slows and the counter falls. The tadpole wriggles out of the inner house and swims free (no door drawn: C11); on its trunk, a folded new house starts to unfold. | Filters clog; scientists think a house lasts about a day (C10); it leaves (C11) and builds a new one (C12). | The empty palace behind, the tiny architect swimming out of frame with a fresh bud |
| 4 | **Sinking Carbon Elevator** | The abandoned house deflates "like a punctured balloon" and drops, labelled **time-lapse: days**. Depth readout races down past a vampire squid; the sinker lands on the dark canyon floor and a sea cucumber moves in. | Sinkers can fall about 800 m a day (C13), feed midwater and seafloor animals (C15), and may carry up to a third of the food reaching the deep floor here (C14): a steady rain of small houses, not one big fall like a whale. | A collapsing house plunging through the dark to a waiting seafloor |

## 3. Differentiation
Closest existing episodes: **Episode 8 — Barreleye Fish** (same bay, twilight zone, gelatinous deep-sea life), **Episode 17 — Reef Manta Ray** (filter feeding), **Episode 5 — Abyssal Whale Fall** (a food fall feeding the seafloor).

| Dimension | This feature (Giant Larvacean) | Closest: Ep 8 Barreleye | Closest: Ep 17 Reef Manta | Closest: Ep 5 Whale Fall |
| :--- | :--- | :--- | :--- | :--- |
| Core behavior / phenomenon | **Building a filter**: the animal makes an external feeding machine, then throws it away | Stealing prey from a siphonophore using tube eyes | Somersault filter feeding in a tidal trap | Ecological succession on a dead whale over years |
| Habitat & depth band | Monterey Bay midwater, `100–400 m`, then a fall to the seafloor | Monterey Canyon, `600–800 m` | Sunlit Maldives bay, `6–14 m` | Surface to `2,200 m` abyss |
| X-Ray story (star organs/structures) | **The house, not the body**: flow lines through outer and inner filters; tail notochord; gut packed with food | Transparent head dome and rotating tube eyes | Gill-raker filter lobes and cross-flow | Bone-eating worms and chemosynthesis |
| Signature on-screen moment | A 1 m see-through palace around a 6 cm animal; the **walk-out** from the clogged house | Eyes rotating up through the clear dome | The feeding cyclone | A whale skeleton turning into a reef over time |
| High-speed replay use | **Exempt**: filtering, exiting and sinking are slow (seconds to hours), no sub-0.5 s act | Exempt | Exempt | Exempt |

**Verdict:** Not a reskin. No shipped episode is about an animal that **builds** its feeding tool, and the hero's structure is outside its body. Two overlaps to manage: (1) **location**, since Ep 8 already pins Monterey Bay Canyon (§6 Q3); (2) **Ch 4's food-fall payoff** echoes Ep 5's whale fall, but it is a daily rain of small houses in the midwater, not one huge carcass over years; narration should make that contrast. Ch 4 also has **no forager on screen**, a deliberate break from the series pattern chosen by the user (Decision Log).

## 4. Science Claims Table
Every factual claim that reaches the screen (narration, callouts, fact cards, on-screen numbers).

Sources used: **[K17]** Katija, Sherlock, Sherman & Robison 2017, *Science Advances* 3:e1602374, "New technology reveals the role of giant larvaceans in oceanic carbon cycling" ([PMC5415331](https://pmc.ncbi.nlm.nih.gov/articles/PMC5415331)). **[K17m]** Katija, Choy, Sherlock, Sherman & Robison 2017, *Science Advances* 3:e1700715, microplastics ([PMC5559207](https://pmc.ncbi.nlm.nih.gov/articles/PMC5559207)). **[R05]** Robison, Reisenbichler & Sherlock 2005, *Science* 308:1609, "Giant larvacean houses: rapid carbon transport to the deep sea floor" (via [MBARI release](https://www.mbari.org/sinkers-provide-missing-piece-in-deep-sea-puzzle/)). **[K20]** Katija et al. 2020, *Nature* 583:78, "Revealing enigmatic mucus structures in the deep sea using DeepPIV" ([doi:10.1038/s41586-020-2345-2](https://doi.org/10.1038/s41586-020-2345-2); via [Science News](https://www.sciencenews.org/article/larvaceans-underwater-snot-palaces-boast-elaborate-plumbing), [Smithsonian](https://www.smithsonianmag.com/smart-news/scientists-tour-snot-palaces-deep-180975057/)). **[M17]** [MBARI release, 2017](https://www.mbari.org/lasers-shed-light-on-the-inner-workings-of-the-giant-larvacean/). **[HR92]** Hamner & Robison 1992, *Deep-Sea Research* 39:1299 (house size; cited by [Sherlock et al. 2016](https://link.springer.com/10.1186/s41200-016-0075-9)). **Sherlock et al. 2017**, *Marine Biology* 164:20 ([PMC5159439](https://pmc.ncbi.nlm.nih.gov/articles/PMC5159439/)), describes *B. mcnutti* and species depth ranges. **Choy et al. 2019**, *Scientific Reports* 9:7843 ([link](https://www.nature.com/articles/s41598-019-44117-2)), sinkers, their eaters and microplastics.

| # | Claim | Where used | Source (author, year, venue / URL) | Confidence (H/M/L) | Adversarial verdict (Holds / Weakened / Refuted) | Decision (Use / Hedge / Cut) | Approved wording |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| C1 | Adult giant larvaceans are 3–10 cm long including the tail; the trunk of measured animals was 0.9–2.7 cm | Ch1 narration, hero scale, fact card | K17 ("3- to 10-cm total length as adults"; trunk "0.9 to 2.7 cm") | H | Holds (Sherlock 2017 agrees: 3–10 cm) | Use | "About the size of your finger." (1c; was "no longer than your finger") Hero staged at ~6–7 cm total. |
| C2 | Larvaceans are tunicates: chordates that keep a notochord (a stiff rod) in the tail as adults. Tunicates are the closest living relatives of vertebrates among animals without a backbone | Fact card, X-Ray pill on tail | Standard zoology ([Larvacea](https://en.wikipedia.org/wiki/Larvacea)); Delsuc et al. 2006, *Nature* 439:965 (tunicates as vertebrates' sister group) | H | Holds (adversary: original "distant cousin" undersold it) | Use | "One of our closest relatives without a backbone: it keeps a stiff rod, like an early backbone, in its tail." Pill: `Notochord • early backbone` |
| C3 | The house (with its outer filters) can exceed 1 m across, an order of magnitude larger than the animal | Ch1 narration (core claim), fact card | K17 ("reach diameters greater than 1 m"); R05/MBARI ("up to one meter across"); HR92 | H | Holds (Sherlock 2017: can exceed 1 m) | Use | "…a house made of mucus, and it can grow more than a metre across." |
| C4 | The house has a coarse outer filter that keeps large particles out and a denser inner house that concentrates food particles for the mouth; the inner house is roughly fist-sized | Ch1–2 narration, X-Ray, clickable targets | R05/MBARI (outer screen, inner filter "slightly more dense"); K20 via Smithsonian ("fist-sized inner sanctum") | H (two layers) / M (size) | Weakened (size only: one press summary; K17 inlet chamber ~2–3 cm) | Use (layers) / Hedge (size) | "A coarse outer wall keeps big bits out; a finer inner filter, roughly fist-sized, gathers the food." Size never on the HUD. |
| C5 | The animal beats its tail to pump water through the house | Ch2 narration, animation | K17; R05/MBARI | H | Holds | Use | "Its tail is a pump." |
| C6 | Measured filtration: ~43 L/h (42.9) on average for animals with trunk > 1.5 cm; the highest, ~76 L/h (76.2 ± 22.8, mean of 5 measurements), came from one large *B. mcnutti* (trunk 2.7 cm). Filtration was tabulated for 9–10 animals (24 had flow measurements) | Ch2 readout, narration | K17 (text + Table 1) | H | Holds (adversary corrected the source detail: the max is one animal) | Use | Readout: `typical ~43 L/h · best measured ~76 L/h`; narration "a big one was measured filtering about seventy-six litres an hour". Never "80", never a steady 76. |
| C7 | The top giant-larvacean rate (>20 ml/s) beat the previous highest reported for any zooplankton filter feeder (salps, 15.3 ml/s). This is per animal, not per body size, and the record animals were also the biggest | Ch2 narration | K17 | M | Weakened (not a species trait; confounded with size; K17 does not say "fastest") | Hedge | "A big one was measured filtering about seventy-six litres an hour, more than any other plankton filter-feeder on record." (1c; K17 compares with other zooplankton filter feeders) Never as a trait of the whole species. |
| C8 | They strain out bacteria and other tiny food particles; the outer filter keeps out pieces too big to eat | Ch2 narration, Tier 2 callout | K20 via Science News ("bacteria and other suitable food particles"); R05/MBARI | H | Holds | Use | "It sieves out bacteria and tiny specks of food." |
| C9 | Tail-beat rate is slow: about 0.6–1.3 beats per second in adults (0.40 in a small 0.9 cm animal) | Animation only | K17 Table 1 (BS1–BS7 1.26, 1.13, 0.70, 0.72, 1.01, 0.97, 0.40; BM1–BM3 0.59, 0.68, 1.04 s⁻¹), checked by the adversary | H | Holds | Use (animation only) | **No number on screen.** Animate ~0.7–1 beat per second. Old `1.5 Hz` cut. |
| C10 | Filters clog, and each house is thought to last about a day before it is replaced (inferred for giant larvaceans, not measured) | Ch3 narration | K17 ("replacement intervals can be daily", citing *Oikopleura* lab work + R05); Sherlock et al. 2017 *Mar Biol* 164:20 ([PMC5159439](https://pmc.ncbi.nlm.nih.gov/articles/PMC5159439/)) ("approximately one house per day", citing Silver et al. 1998, R05); MBARI | M | Weakened (inference, not a measurement) | Hedge | "Scientists think each house lasts about a day." Never "every single day". |
| C11 | The animal leaves the clogged house and swims free | Ch3 signature moment | R05/MBARI ("the animal swims free"); Barham 1979 *Science* ("evacuates the house") | H (leaves) | Escape door/hatch: unverified for giant larvaceans (documented in *Oikopleura* only), close to Refuted as first worded | Use (leaves) / Cut (door or hatch) | "It wriggles out and swims free." No door drawn or named. |
| C12 | A new house starts as a folded rudiment on the trunk, made by a special skin layer, and is inflated into a working house; captured giant larvaceans start a new house very soon | Ch3 visual + narration | Sherlock et al. 2017 (*Bathochordaeus* "will begin to make a house very soon after capture"; region "can be obscured by the house-rudiment"); *Oikopleura* ([PMC9617304](https://pmc.ncbi.nlm.nih.gov/articles/PMC9617304)) | H | Holds (upgraded: primary source for the genus) | Use | "It already wears the start of a new house, and builds again." (1c; was "a folded spare") **No build time on screen** ("~45 min" seen only in press, unverified). |
| C13 | Discarded houses ("sinkers") collapse and can sink about 800 m per day; the trip to the canyon floor (`1,000–3,600 m`; sinkers collected as deep as `2,967 m`) takes days | Ch4 narration, depth readout | R05 (as cited by K17m: "about 800 m day⁻¹"; measured vs estimated not confirmed); MBARI ("deflates like a punctured balloon"); Choy et al. 2019 *Sci Rep* 9:7843 ([link](https://www.nature.com/articles/s41598-019-44117-2)) | M | Holds (indirect source) | Hedge | "It can fall about 800 metres a day." Ch 4 labelled `time-lapse: days`. |
| C14 | In Monterey Bay, sinkers deliver almost as much carbon to the deep floor as the particles caught in sediment traps (10-year record); regionally up to about a third of the carbon flux | Ch4 narration (core claim) | R05/MBARI (origin of the estimate); K17 ("as much as one-third") | M | Holds as hedged (regional, not ocean-wide) | Hedge | "In this bay, these falling houses may carry up to a third of the food that reaches the deep floor." |
| C15 | Sinkers and larvaceans are eaten by a broad range of midwater and seafloor animals during and after the fall; ROV-observed associates include a sea cucumber (*Peniagone* sp.) and the vampire squid (*Vampyroteuthis infernalis*) | Ch4 visual + narration | Choy et al. 2019 *Sci Rep* 9:7843 (Fig. 3E; does not say which ate sinkers vs live larvaceans); K17m | H (general) / M (named species) | Holds (adversary moved the source from K17m to Choy 2019) | Use (general) / Hedge (species, visual only) | "Many animals, in midwater and on the seafloor, feed on it." (1c; was "all the way down") Show a *Peniagone* sea cucumber at the floor and a vampire squid in midwater, unnamed in narration. |
| C16 | Together they could filter their whole 100–300 m layer of the bay in as little as 13 days (at peak numbers and top rate; ~500 days at average rates) | Ch2 bonus fact / fact card | K17; M17 | M | Holds | Hedge | "At their busiest, they could filter their whole layer of the bay in about two weeks." Never without "at their busiest". |
| C17 | Giant larvaceans live in the upper 400 m, mostly 100–300 m; by species, *B. mcnutti* is mostly at 90–120 m and *B. stygius* mostly at 200–330 m | Depth HUD, Atlas card | K17; Sherlock et al. 2017 (64% of *B. mcnutti* at 90–120 m; 68% of *B. stygius* at 200–330 m) | H | Holds for the genus; species differ (drives Q1) | Use | Hero at `~100 m`; Atlas/summary depth label `~100 m → seafloor`. |
| C18 | Pressure at ~100 m is about 11 atm (absolute) | Depth/pressure HUD | Physics: 1 + 100 × 1025 × 9.81 ÷ 101325 ≈ 10.9 atm | H | Holds (method checked by the adversary at 250 m) | Use | `~11 atm` |
| C19 | Annual-mean water temperature off Monterey Bay: ~9.0 °C at 100 m, ~8.3 °C at 200 m, ~7.8–7.9 °C at 250 m (seasonal upwelling shifts it) | Mission HUD TEMP tile | NOAA World Ocean Atlas 2023 annual climatology (0.25° cells 36.6–36.9°N, 122.1–122.4°W; `woa23_decav_t00_04.nc` via NCEI THREDDS), read by the adversarial reviewer | M (climatology, one read) | Resolved (old NOAA page link dead; removed) | Use | `~9 °C` at ~100 m (hero *B. mcnutti*, Q1). Old `6.5 °C` cut. |
| C20 | They are studied in Monterey Bay with ROVs and a laser instrument (DeepPIV), because their houses are too fragile to collect | Atlas `whyHere`, fact card | K17 ("cannot be collected intact by any available means"); M17 | H | Holds | Use | "Their houses are too fragile to collect, so scientists study them with lasers from underwater robots." |
| C21 | They swallow microplastic particles (10–600 µm in tests) and pack them into fecal pellets; plastic also sticks to their houses | Optional fact card | K17m | H (ingestion) / M (that sinkers carry plastic down: assumed, not measured) | Holds (Choy 2019 later found 3–17 microplastic particles per collected sinker) | Hedge | Optional: "In tests, they swallowed tiny plastic bits and packed them into their droppings." No claim that sinkers carry plastic down. |
| C22 | The outer house may protect the animal from stinging animals | Optional fact card | K20 (proposed by the authors, via Science News) | L | Holds as hypothesis | Hedge or Cut | Only as "Scientists think the outer house may also act as a shield." |
| C23 | The house is more than ten times the animal's length (1 m house vs a 6–10 cm animal: ~10–16×) | Hook, Ch1 narration | Derived from C1 + C3 | H | Holds (derived; added by the adversary) | Use | "More than ten times its own length." |
| C24 | Monterey Bay's deep floor receives about four sinkers per square metre per day | Optional Ch4 contrast with Ep 5 ("a steady rain") | R05 via MBARI press release only | L (primary not read) | Not verified from the primary paper | Hedge (fact card only) or Cut | Only if verified in 1c: "Like a slow, steady snowfall of houses." No number until then. |
| C25 | *B. mcnutti* has a bright, iridescent blue margin on its tail; it was described as a new species in 2016–2017 by MBARI scientists and named after Marcia McNutt | Hero colouring, fact card | Sherlock, Walz, Schlining & Robison 2017, *Mar Biol* 164:20 ([PMC5159439](https://pmc.ncbi.nlm.nih.gov/articles/PMC5159439/)); K17 ("a bright blue tail margin") | H | Holds (adversary confirmed description, naming and blue margin) | Use | Fact card: "Scientists only named this species in 2017, and it's the one with the shimmering blue tail." Tail glints blue as it beats (natural colour, not bioluminescence). |
| C26 | The larvacean trunk holds a beating heart, a pair of gill openings (spiracles), a gut with stomach, and a simple brain (cerebral ganglion); a house-making skin (oikoplastic epithelium) on the trunk secretes the house; the tail holds the notochord between muscle bands. Detailed anatomy comes mostly from *Oikopleura* (same family, Oikopleuridae) | X-Ray layers and pills (§8) | [Larvacea](https://en.wikipedia.org/wiki/Larvacea) (two ciliated spiracles; oikoplastic epithelium); Nishida et al. 2021, *Sci Rep*, SBF-SEM of *O. dioica* ([PMC7921577](https://pmc.ncbi.nlm.nih.gov/articles/PMC7921577)); [PMC9617304](https://pmc.ncbi.nlm.nih.gov/articles/PMC9617304) (trunk covered by oikoplastic epithelium); figure legend with heart (PMC6589888 Fig 14) | H (heart, notochord, house-making skin) / M (spiracle count, by family) | Holds; wording fixed (1c adversary: skin covers the front of the trunk in this family; "brain" is used for the larvacean cerebral ganglion) | Use | Pills: `Heart`, `House-making skin`. Gill openings and brain drawn in X-Ray **without** pills or counts. |

- **Rules:** `To verify` blocks sign-off · Low confidence = hedged narration only, never telemetry/HUD numbers · Myths only as explicit myth-busting.
- **Adversarial check record:** 2026-12-04, an independent reviewer subagent told to refute every claim. It read K17 Table 1, Sherlock et al. 2017, K17m and Choy et al. 2019 directly and queried World Ocean Atlas 2023; R05, K20 and Hamner & Robison 1992 were paywalled. Changes: C11 escape door **cut** (only documented in *Oikopleura*); C7 and C10 **weakened** to hedges; C4 size hedged; C6 source detail corrected (max = one animal); C12 upgraded with a genus-level primary source; C15 re-sourced to Choy 2019 with named species; C19 resolved from WOA23 (old link dead); C17 split by species, which created Q1's depth conflict; C23 and C24 added. No claim marked Use is Refuted.
- **1c adversarial check (2026-12-05):** an independent reviewer subagent checked the narration lines in §10, C26 and the Atlas pin. Its live searches failed, so it worked from memory; Claude then re-checked the two load-bearing points by web search (K17: the record is against other **zooplankton filter feeders**, previously salps; spiracles come as a pair in larvaceans). Changes, all made in §10: line 1 hedged ("can grow more than a metre", "about the size of your finger"); line 2 "coarse screens" and "more than any other plankton filter-feeder on record" (was "more water than any other plankton yet measured"); line 3 "the start of a new house" (was "a folded spare"); line 4 "many animals, in midwater and on the seafloor" (was "all the way down"). C14 now also cites R05 as the origin of the one-third estimate. No claim marked Use was Refuted.

## 5. Storyboard Thumbnails
- Inline SVG strip iterated in chat; the signed-off version is saved as [`storyboard.svg`](./storyboard.svg).
- **Palette (kept from the old package, lifted for ~100 m):** dim-blue water `#0e3a66 → #072447 → #031226` (brighter than the old twilight values, still no sun shafts); hero tail margin iridescent blue `#38bdf8 → #818cf8`; outer house cyan-violet `#67e8f9` / `#a78bfa` at `0.14–0.28` alpha; inner filter golden-aqua `#5eead4`; architect peach-gold `#fdba74`; food streams gold `#fbbf24`; seafloor slate `#1e293b`.
- **Composition:** Ch 1 wide shot, palace centred and filling ~70 % of the frame, tiny architect at its heart. Ch 2 closer, flow streamlines left to right into the inner house. Ch 3 clogged, dimmer palace on the left, architect exiting right with a folded bud. Ch 4 vertical fall: collapsing sinker top, depth streaks, dark seafloor and scavengers at the bottom. Twilight and deep zones: no sun shafts (dimensional-rendering standard).

## 6. Open Questions
- [x] **Q1 — Hero species and depth:** *B. mcnutti*, the blue-tailed giant, at ~100 m (`~9 °C`, `~11 atm`). User asked Claude to choose for a hero that is great, fun and colourful (Decision Log).
- [x] **Q2 — Temperature (C19):** resolved from WOA23 (`~8 °C` at 250 m, `~9 °C` at 100 m).
- [x] **Q3 — Atlas pin:** decided in 1c: a distinct pin, "Outer Monterey Bay (MBARI midwater site)" (§9). Was: Ep 8 already pins "Monterey Bay Canyon, California" (`36.7°N, 122.2°W`). Use a distinct midwater point and name (e.g. "Monterey Bay midwater, off Moss Landing") or share the pin? Decided in 1c with `ts/atlasMap.ts`.
- [x] **Q4 — Seafloor eaters (C15):** *Peniagone* sea cucumber at the floor, vampire squid in midwater, unnamed in narration (Choy et al. 2019).
- [x] **Q5 — Exit (C11):** no door or hatch: it wriggles out and swims free.

---

# Part B — Storyboard Preview (Stage 1b)

## 7. Preview Notes
- [`preview.html`](./preview.html) (209 lines) — started from `plans/episodes/preview-base.html`; keys `1–4` chapters, `D` depth zone (`sunlit` / `twilight` / `abyssal`), `X` X-Ray, `Z` exclusion-zone overlay, `M` mobile frame. Chapter zones: `twilight, twilight, twilight, abyssal`. At ~100 m the twilight grade is lifted to dim blue with a soft glow from above and **no sun shafts**.
- **What it shows, per chapter:**
  1. *Palace in the Blue* — the 1 m outer house (Tier A glass screen with ribs) around the fluted inner filter, the peach tadpole with its shimmering blue tail beating at its heart; far houses hazed in the background (Tier C); marine snow in back/front layers (Tier B).
  2. *The Pump* — camera closer; blue flow particles enter the outer screen, turn gold in the inner filter and reach the mouth. Tier 4 card **HOUSE & FLOW**: Depth ~100 m · ~11 atm, Water ~9 °C, Flow ~43 L/h · best ~76.
  3. *Clog & Getaway* — marine snow builds up on the outer screen, the flow slows (card: *slowing…*), the tadpole wriggles out and swims free with its folded spare house bud showing (no "escape hatch": cut in 1a).
  4. *Sinking Carbon Elevator* — abyssal grade; the dropped house collapses and falls past a vampire squid (Tier B) with depth streaks, a "⏩ time-lapse: days" pill, and lands on the seafloor by a *Peniagone* sea cucumber. Tier 4 card **SINKER**: ~800 m/day, 100 m → floor, time-lapse: days.
- **X-Ray (`X`):** glass shell + cyan rim on the tadpole and house; notochord, gill openings, heart, stomach with food specks, ganglion; house flow vectors. Upright pills: *Notochord • early backbone*, *Heart*, *Stomach • full of specks*, *House-making skin*, *Inner filter • fine sieve*; Ch4: *Sinker • food for the deep*.
- **What it does not do:** real filtration physics, flow rates, house-building animation, timing to narration, sound, hotspots or fact cards. Numbers on the card are the 1a Science Claims values as placeholders; 1c fixes wording and placement.
- **Browser check (2026-12-04, Claude):** all four chapters, `X`, `Z`, `D` and `M` at 1280×800 and the 390×844 frame; no console errors. Pills keep clear of the top inset, the Story Dock and the Tier 4 card.
- **Carried to 1c:** on the 390×844 frame the Tier 4 card sits over the top-right of the house in Ch1–2 (decide mobile card placement or a smaller house framing); the Ch4 sinker pill is faint against the inner-filter glass (raise its contrast); the base's unused `fish()` helper is still in the file (harmless; preview only).
- Feedback received and changes made: approved as built (2026-12-04, *"storyboard approved"*); no changes requested.

---

# Part C — Production Spec (Stage 1c, the Stage 2 contract)

## 8. X-Ray Plan
A tunicate has no bones: its **skeleton layer is the notochord**, and the house is drawn as part of the X-Ray story (flow, not anatomy).
- **Skeleton (Layer 3):** the notochord as a segmented, ivory rod down the tail centre, bending with the live tail-beat wave (~0.7–1 beat/s, C9), flanked by two faint muscle bands. No skull, jaw, ribs or fin rays exist; that template item is marked N/A with this reason in §11.1.
- **Organs (Layer 4), canonical colours:** heart `#ff3b5c` with glow, pulsing at the trunk's base and wired to a short vessel; **gill openings** as two small cyan-rimmed rings in the pharynx (no pill, no count on screen); stomach/gut amber, packed with gold food specks that grow during Ch 2; brain (cerebral ganglion) as a small pale-violet node at the front; **house-making skin** (species-unique) as a soft teal sheen over the front of the trunk; in Ch 3 the folded house rudiment sits on it.
- **House layer (species-unique, drawn under X-Ray only as vectors):** blue intake arrows through the coarse screens, gold arrows from the inner filter to the mouth; arrows shrink with the Ch 3 clog. Ch 4: the sinker's collapsed walls with packed marine snow.
- **Organ pills (≤ 32 chars):** `Notochord • early backbone` (notochord, C2) · `Heart` (heart, C26) · `Stomach • full of specks` (stomach, C8) · `House-making skin` (trunk skin, C12/C26) · `Inner filter • fine sieve` (inner house, C4). Ch 4 only: `Sinker • food for the deep` (sinker, C15), with a brighter border and its anchor on the sinker's outer edge so the pill sits over open water (fixes the faint 1b pill).
- **Thermal wash:** none (no thermal story).
- **2× Inspect Zoom:** hero = the larvacean trunk; registered in `EPISODE_INSPECT_HEROES`.

## 9. Callouts & Telemetry Plan
| Tier | Text (≤ 32 chars) | Chapter(s) | Anchor / placement | Notes |
| :--- | :--- | :--- | :--- | :--- |
| 1 — Organ pill | the six pills in §8 | 1–4 (X-Ray) | Shared `layoutXrayOrganPills()` with the HUD insets and `larvaceanCardRect(w, h)` as `exclusions` | Upright; dotted leaders |
| 2 — Environmental | `~100 m • dim blue light` | 1 | Near the top of the water column, under the top inset | C17 |
| 2 — Environmental | `Marine snow piling up` | 3 | Beside the clogging outer screen | Visual fact, no number |
| 2 — Environmental | `Canyon floor` | 4 | Above the seafloor band at landing | No depth number (C13) |
| 3 — Story-beat badge (≤ 5 words, < 4 s) | `A 1 m palace!` · `Pump on!` · `Wriggle out!` · `Time-lapse: days` | 1 · 2 · 3 · 4 | Top-centre, HUD-safe | Ch 4's badge stays as the `⏩ time-lapse: days` pill while the sinker falls |
| 4 — Telemetry card | **HOUSE & FLOW**: Depth `~100 m · ~11 atm` · Water `~9 °C` · Flow `—` (Ch 1), `~43 L/h · best ~76` (Ch 2), `slowing…` (Ch 3) | 1–3 | Right edge; desktop `148 × 150 px` at `y = 264`; mobile (`w < 700`) `104 × 132 px` at `y = 116`; pure `larvaceanCardRect(w, h)` passed as `exclusions` (no `rightMargin` strip) | C6, C17, C18, C19. Flow never a steady 76 |
| 4 — Telemetry card | **SINKER**: Sinks `can reach ~800 m/day` · Trip `~100 m → canyon floor` · Clock `time-lapse: days` | 4 | Same rect | C13 hedged wording on the card |

- **Mission HUD:** depth follows the hero (`~100 m`) in Ch 1–3, then the sinker in Ch 4, counting up with physics-derived pressure while it falls (time-lapsed). On landing the HUD, Story Log and Gemini guide read `1,000+ m` · `100+ atm` (canyon floor, C13: `1,000–3,600 m`), never a bare floor depth; temperature tile `~9 °C` in Ch 1–3, hidden in Ch 4 (no sourced value below ~100 m). *(Stage 2, after `/check-code`: was "`100 m → 1,000+ m`", which the build had shown as a bare `1,000 m · 100 atm`.)*
- **Mobile framing (1b carry-over):** below `640 px` the house is drawn at `0.8×` and centred `12 %` left so its right edge clears the mobile card in every chapter.
- **12 spotlights (3 per chapter):** Ch 1 outer house · the architect · inner filter; Ch 2 tail pump · coarse screens · food stream to the mouth; Ch 3 clogged screen · the getaway · new-house start; Ch 4 collapsing sinker · midwater diner (vampire squid, unnamed) · seafloor diner (sea cucumber, unnamed).
- **Clickable targets (3):** `larvacean_hero` (giant larvacean: C1, C2, C25), `larvacean_house` (house: C3, C4, C16, C22 hedged), `larvacean_sinker` (sinker: C13, C14, C21 hedged). Each has a fact card, mini-portrait and "Ask Gemini…".
- **Summary modal:** `sumPrey` "Bacteria & tiny food specks" · depth `~100 m → canyon floor` · `sumSpotted` = `location.region`.
- **Atlas pin (Q3):** `{ name: 'Outer Monterey Bay (MBARI midwater site)', region: 'Eastern Pacific', lat: 36.75, lon: -122.03, targetZoom: 3.2, whyHere: 'Their houses are too fragile to collect, so MBARI scientists study them here with lasers from underwater robots.' }`. About 15 km from Ep 8's canyon pin, inside the `california_current` cluster (now 5 pins), so it relies on regional auto-spiderfy; the narrow-zoom label clearance tests must stay green. No depth on the pin.
- **Gemini:** episode kind `larvacean_mucus_palace` in `VALID_EPISODE_KINDS`. Scene chips: "How does a mucus house work?" · "Why does it leave its house?" · "Where do the old houses go?" Target chips: hero "Why is its tail blue?" · "Is it related to us?" · "How big does it get?"; house "How does the filter work?" · "How big is the house?" · "Why build it outside its body?"; sinker "How fast does it sink?" · "Who eats it?" · "Why does it matter for carbon?"

## 10. On-Paper Narration Timing
`Est. clip = words ÷ 1.3 words/s`. Target headroom `≥ 3.0 s` per chapter. Lines revised after the 1c adversarial check (§4).

| Ch | Narration text | Words | Est. clip (s) | Planned chapter (s) | Est. headroom (s) | Claims used (C#) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | "A hundred metres down, the light turns blue. This see-through palace is a house made of mucus, and it can grow more than a metre across. Its builder, a giant larvacean, is about the size of your finger." | 38 | 29.2 | 33 | 3.8 | C1, C3, C17 |
| 2 | "Its tail is a pump. Coarse screens keep big bits out; a finer inner filter sieves out tiny specks of food. A big one was measured filtering about seventy-six litres an hour, more than any other plankton filter-feeder on record." | 40 | 30.8 | 35 | 4.2 | C4, C5, C6, C7, C8 |
| 3 | "But the filters clog. Scientists think each house lasts about a day. So it wriggles out and swims free. It already wears the start of a new house, and builds again." | 31 | 23.8 | 28 | 4.2 | C10, C11, C12 |
| 4 | "The empty house collapses. It can sink about eight hundred metres a day. Many animals, in midwater and on the seafloor, feed on it. In this bay, falling houses may carry up to a third of the food reaching the deep floor." | 42 | 32.3 | 36 | 3.7 | C13, C14, C15 |

- **Chapter timing plan (Stage 2 update, 2026-12-05):** the episode is built on its own 132 s storyboard, so it needs **no** `EPISODE_STORY_CLOCKS` entry (identity clock, like Ep 21): `chapterBoundariesSec: [33, 68, 96]`, duration `132 s`. Same real chapter lengths as the 1c plan (33 / 35 / 28 / 36 s). Runtime ~132 s. Real WAV lengths replace the estimates; `tests/narration.test.ts` decides.
- **High-speed replay plan:** N/A: no act under ~0.5 s (§3).

## 11. Standards Compliance
For each standard: how the design meets it (in 1c), then ticked in Stage 2 once verified. Mark a whole standard `N/A — <reason>` only if its scope genuinely excludes this feature.

### 11.1 Radiographic X-Ray — [`x-ray-spec.md`](../../../../rules/standards/x-ray-spec.md)
How the design meets it: §8. The larvacean trunk and tail fade to cyan-rimmed glass; the notochord is the skeleton layer (a tunicate has no skull, jaw, ribs or fin rays: that part of the skeleton item is N/A, the notochord and muscle bands bend with the live tail beat); heart `#ff3b5c` wired to a vessel; two gill openings; stomach with food specks; house-making skin and the house's flow vectors as the species-unique story. Six pills, all ≤ 32 chars. No thermal wash.
- [x] Glass shell + cyan rim: skin fades (`1 - 0.74 * xa`) into translucent glass with `rgba(138, 232, 255, 0.78)` rim — no opaque FLIR skin.
- [x] Articulated skeleton: skull/jaw, segmented spine, ribs, fin/limb bones present and moving with live kinematics. *(Tunicate: notochord + paired muscle bands bending with the live tail beat; skull, ribs and fins N/A.)*
- [x] Connected organs: iconic `#ff3b5c` heart + glow wired into a vessel/aorta; lungs or gills present; species-unique organs highlighted.
- [x] Consistent color semantics: crimson → icy blue for cold/vasoconstriction; thermal washes low-alpha (`≤ 0.28`) behind organs. *(N/A part: no thermal story or wash; canonical heart and organ colours used.)*
- [x] Biological completeness: no more than 50% of the body left blank in X-Ray.
- [x] Museum-diagram organ pills: `10.5px Nunito` dark-navy pills, colored `1px` border, dotted leaders, pinpoint dots, safe HUD margins, vertical anti-overlap.
- [x] Natural view unaffected: X-Ray off restores the exact natural creature; nothing drawn at `xrayAlpha <= 0.02`.
- [x] 2× Inspect Zoom: paused + X-Ray + hover (or the hero's fact card) eases the hero to `2×` around the inspected point; hero features registered in `EPISODE_INSPECT_HEROES` and drawn inside `beginHeroInspect()` / `endHeroInspect()`.

### 11.2 On-Canvas Callouts — [`canvas-callouts-spec.md`](../../../../rules/standards/canvas-callouts-spec.md)
How the design meets it: §9. Every message is one of the 4 tiers; Tier 4 card exports `larvaceanCardRect(w, h)` (desktop `148 × 150` at `y = 264`, mobile `104 × 132` at `y = 116`) passed as `exclusions`; Ch 4 pill anchored outside the house glass; mobile house framing at `0.8×` clears the card. Safe margins to be checked at all three viewports in every chapter.
- [x] Every on-canvas message belongs to one of the 4 tiers (no ad-hoc prose banners).
- [x] Shared helpers used: `renderLabelPills()` / `drawXrayOrganPills()`.
- [x] Zero ad-hoc X-Ray banners or unboxed floating vitals; no Story Dock duplication; pills `≤ 32` chars.
- [x] Bundled fonts only (`Nunito` / `Outfit`).
- [x] Live-HUD clearance via the shared `layoutXrayOrganPills()` (`ts/render/hudLayout.ts`): pill box in `[topInset + 8, H − bottomInset − 8]`, pushed ≥ 8 px out of side cards / FAB / Tier 4 rects, `≥ 22 px` anti-overlap, never drawn under HUD; Tier 2–3 also clear the live HUD; pills always upright.
- [x] Tier 4 rect helper: every side card exports a `…Rect(w, h)` helper passed as `exclusions` (no full-height `rightMargin`).
- [x] Safe margins verified at `1280×800`, `768×1024` and `390×844`, in every chapter.
- [x] Pill-layout invariants green in `tests/simulation.test.ts`.

### 11.3 Pacing & Continuity — [`episode-pacing-and-continuity-spec.md`](../../../../rules/standards/episode-pacing-and-continuity-spec.md)
How the design meets it (link §10): all four chapters ≥ 3.7 s estimated headroom; knots `[0, 33, 68, 96, 132]`; tail beat, marine snow, house shimmer and the sinker's drift all run on `state.time`; Ch 3 → 4 seam: the empty house collapses in place before the fall, and the camera follows it (no jump); hero exits frame in Ch 3 and is not shown in Ch 4.
- [x] Headroom: every chapter `≥ 3.0 s` over its WAV (`tests/narration.test.ts`).
- [x] Story clock: `EPISODE_STORY_CLOCKS` matches `chapterBoundariesSec`, strictly increasing, round-trips. *(No entry: identity clock on a 132 s storyboard, Decision Log.)*
- [x] Fluid with and without voice: completes with `narratorBusy` false/true with zero stalls at `1×`.
- [x] Living motion driven by `state.time`, never solely by `ep.elapsed` (no frozen ocean on boundary holds).
- [x] $C^0$ continuity: zero position/depth/pitch/morph jumps at every chapter seam (`tests/simulation.test.ts`).

### 11.4 High-Speed Replay — [`high-speed-replay-spec.md`](../../../../rules/standards/high-speed-replay-spec.md)
Applies? **N/A** — no act under ~0.5 s: filtering, leaving the house and sinking take seconds to days (§3). Boxes below stay unticked as N/A.
- [ ] Single pure evaluator: Beats A and C share one `evaluate<Action>(strikeU)`, `strikeU ∈ [0, 1]`.
- [ ] Beat A: `1.0×` real speed with motion-blur streak, crisp SFX, `≥ 2.0 s` aftermath hold.
- [ ] Beat B: smooth `u: 1 → 0` rewind scrub with cyan `rewindFlash` and rewind pill.
- [ ] Beat C: top-center `↺ SLOW-MO REPLAY` pill (HUD-safe; hit badges at `y ≥ 136`), vignette, separated SFX/telemetry.
- [ ] Beat D: clean $C^0$ settle back to live; narration calls out the rewind beat; `≥ 3.0 s` headroom.

### 11.5 Platform & UX — [`episode-platform-and-ux-spec.md`](../../../../rules/standards/episode-platform-and-ux-spec.md)
How the design meets it: progress rail + 4-step stepper; once-only completion; Atlas pin "Outer Monterey Bay (MBARI midwater site)" `36.75, -122.03` (§9); Story Dock beats from the Tier 3 badges and narration; Gemini kind `larvacean_mucus_palace` with the chips in §9; controls parity; summary modal (`sumPrey` "Bacteria & tiny food specks", `~100 m → canyon floor`, region); 12 spotlights and 3 targets as listed in §9. Mirrors the standard's §2 checklist; *Code* = `check-code` + tests, *UI* = `check-ui`.
- [x] Progress rail with 3 chapter ticks; 4-step phase stepper with click and `1`–`4` chapter jumping. *Code: tests. UI: jump to each chapter.*
- [x] Completes once (`experience_complete` on the edge only); triple chime after `2.0 s` quiet; summary modal shown. *Code: tests. UI: play to the end; the audio meter hears the chime once.*
- [x] Atlas pin: `GeoLocation` (`name`, `region`, `lat`, `lon`, `targetZoom`, `whyHere`) registered in `EPISODE_CATALOG` and `ts/atlasMap.ts`, with test parity. *Code: tests. UI: the pin appears and fly-to lands on it.*
- [x] Story Dock beats + Story Archive → Gemini Dive Story Log. *UI: watch beats archive; open the log and check it is complete.*
- [x] Gemini: registered in `VALID_EPISODE_KINDS`, episode-aware system instruction, 3 starter chips for scene and each clickable target. *Code. UI: chips shown for the scene and each target.*
- [x] Controls parity: `Space`, `R`, `X`, `1`–`4`, `1× / 1.5× / 2×`, `E`, live Mission HUD telemetry. *UI: each key and its touch equivalent.*
- [x] Summary modal: `sumPrey`, depth range, `sumSpotted`. *UI: read the modal at completion.*
- [x] 12 spotlights (3 per chapter) with finite, visible world positions. *Code: tests. UI: each spotlight appears on screen.*
- [x] 3–4 clickable targets with fact cards, mini-portraits, and "Ask Gemini…". *UI: click each target.*

### 11.6 Dimensional Rendering — [`dimensional-rendering-spec.md`](../../../../rules/standards/dimensional-rendering-spec.md)
How the design meets it (list every actor with its tier): **A** giant larvacean (peach trunk with form shading and rim light, iridescent blue tail margin, eye-less trunk so no eye specular — N/A, transmitted light through the translucent tail) and its house (glass walls with rim light, ribs, flow); **B** marine snow in back/front layers, vampire squid (Ch 4), sea cucumber (Ch 4), the falling sinker; **C** far houses and distant snow, hazed toward the water colour. Twilight scenes: dim blue gradient with a soft glow from above, **no sun shafts**; Ch 4 abyssal dark. One light source from above. Mobile zoom `0.8×` (§9). Signature act: the tail beat drives visible flow, food reaches the mouth, the stomach fills.
- [x] Tier map: each actor listed with its tier (A Hero / B Supporting / C Background).
- [x] Tier A hero: form shading (real countershading where present), highlight/rim light, body-wrapping markings, near/far appendages, eye specular, transmitted light on translucent parts.
- [x] Tier B supporting actors: body shading plus back/front layering for groups; individuals visible against the water.
- [x] Tier C background: depth haze (smaller, lower contrast, fading toward the water color).
- [x] Scene depth: water depth gradient, light shafts in sunlit scenes, waterline reflection band where the surface shows; dark scenes use ambient/bioluminescent light, not fake sun.
- [x] Readability: every silhouette clear against the water at `1280×800` and `390×844`.
- [x] One consistent light source for all highlights and shafts.
- [x] X-Ray compatible: shading fades with the skin (`1 - 0.74 * xa`); X-Ray off restores the exact natural view.
- [x] Performance: crowds (`> ~20`) use cached sprites or shared gradients.
- [x] Hero framing & viewport-aware zoom: hero is framed as the centerpiece without breaking relative prey proportions, using two viewport-width zoom values (`desktop` vs. `mobile < 640 px`) if desktop zoom crowds mobile.
- [x] Vivid & accurate feeding / signature-action animation: prey capture and consumption (or signature foraging act) is animated with clear, biomechanically accurate articulation (no generic lunge or instant vanish) in both natural view and X-Ray.

### 11.7 Episode Soundscape — [`episode-soundscape-spec.md`](../../../../rules/standards/episode-soundscape-spec.md)
How the design meets it (habitat preset per chapter, opening cue, incidental pool, replay sound mode): habitat `['twilight', 'twilight', 'twilight', 'abyssal']`; opening cue `deep_tick` (shared); incidental pool: new `larvacean_tail_pump` (soft rhythmic water push, weight 3, Ch 1–3, owned by this episode, own synth), shared `deep_tick` (weight 2); chapter cue: new `larvacean_house_slump` (soft deflating thump, Ch 4 stinger, owned). **No animal calls**: larvaceans have no known sounds, so only water and movement sounds. No replay, so no replay sound mode. Gap limit 8 s throughout.
- [x] `EPISODE_SOUNDSCAPE` entry with per-chapter habitat, opening cue and incidental pool
- [x] Gap test green (`≤ 6.0 s` sunlit / `≤ 8.0 s` twilight & abyssal; hush windows `≤ 12 s` each, `≤ 20 %` total)
- [x] Cues keep running through boundary holds; quiet from `COMPLETE` to chime + 3 s, then half density
- [x] Ownership test green (every cue owned or shared; one synth per cue; no borrowed species sounds)
- [x] Animal-call sounds backed by Science Claims Table rows; movement or water sounds for species with no known calls
- [x] Mix budget respected (incidental peak `≤ 0.06`, bed `≤ 0.07`, 4-voice cap); replay Beat A + B free of incidental cues, Beat C soft

### 11.x New standards
Any standard added to `rules/standards/` after this template was last updated must be added here as its own subsection before 1c sign-off.
- None: `rules/standards/` holds the same 7 standards as the template (checked 2026-12-05).

---

# Part D — Verification & Archival Record (Stage 2 → Archival Gate)

## 12. Verification Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | Pass (332 / 332) | 2026-12-05 | At ada9103 (328 at bfe5ffe, plus 4 tests from the `/check-code` fixes: floor telemetry, flow phase and snow drift, house/sinker hit test, guide floor line). Includes the new Ep 10 suite (catalog, §10 script, C0 seams, story, one-shots, HUD band, pills vs `larvaceanCardRect` at 3 sizes, 12 spotlights), narration headroom ≥ 3.0 s on the real WAVs, soundscape gaps, and the retuned Pacific Coast Atlas |
| Live browser check (deep links, `Esc`, Back/Forward, zero console errors) | Pass, with fixes | 2026-12-05 | `1280×800` and `390×844`: `?episode=…&chapter=1–4&xray=1` deep links, `1`–`4`, `X`, `Space`, 3 targets + fact cards + Gemini chips, Inspect Zoom 2×, completion modal, Pacific Coast Atlas. Fixes in the Decision Log. Only console error: the in-app browser refused the service worker script (also refused after re-registering; `/sw.js` serves 200), not from this change. Back/Forward not exercised |
| `/check-code 20261204` | PASS | 2026-12-05 | Reviewed bfe5ffe (PASS AFTER FIXES, Must-Fix: 3); fixes verified at ada9103; deferred: sinker pill side at 640–768 px (to `/check-ui`), chat vs HUD temp switch (~4 s at start of Ch 4), shared `drawOctopus*` helper names |
| `/check-ui plans/FUTURE_EPISODES/episode-10-giant-larvacean 20261204 http://localhost:8123/?episode=larvacean_mucus_palace` | PASS | 2026-12-05 | Reviewed aea1d14 (built from aea1d14); Must-Fix: 0 (a first-pass soundscape-gap Must-Fix was withdrawn as a sampling artefact after a 20 ms rerun with source-start logging); Should-Fix 2–3 fixed after review (Flow readout wording, Midnight zone pill on the floor); deferred: spotlight rings slide under side cards (Ch 3 desktop, Ch 4 at 700 px), depth-track tooltip `100 m` without `~`, Ch 1–2 zone pill `Bright Blue` vs *dim blue*, Back after `Esc` restarts at Ch 1 (platform). Smoothness 97.5–99.2 % at 1280×800 (rig hitch 83 ms, same on comparison); metered audio: no clipping, narration complete, cues every 4–7 s at ~+14 dB over the bed |
| Shipped narration/callouts/telemetry match §4 claims table | Pass (self-check) | 2026-12-05 | Narration equals §10 (test); cards use hedged C4/C6/C14 wording; no door (C11, test); Ch 4 temperature hidden on HUD and in chat (C19) |
| All §11 checkboxes ticked (or `N/A` with reason) | Pass | 2026-12-05 | 11.4 N/A (no act under ~0.5 s) |

## 13. Post-Implementation Findings
| Finding | Source (audit / grill / user) | Resolution | Status |
| :--- | :--- | :--- | :--- |
