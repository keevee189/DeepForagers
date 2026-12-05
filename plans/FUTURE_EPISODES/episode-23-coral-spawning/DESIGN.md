# Episode 23: Great Barrier Reef Mass Coral Spawning (*Acropora millepora* & reef corals) — "The Inverted Lunar Snowstorm"

> **How to use this template:** Copy to `plans/FUTURE_EPISODES/<slug>/DESIGN.md` at the start of Stage 1a. This file is the **single source of truth** for the feature: Stage 2 implements exactly what it specifies, verification checks against it, and archival requires it to be complete. Fill each Part only during its own sub-step (see `AGENTS.md`); leave later Parts as `_Pending (1b)_` / `_Pending (1c)_`.

## Status & Sign-Off Log

| Gate | Status | Signed off by / date | User's words | Notes |
| :--- | :--- | :--- | :--- | :--- |
| 1a — Concept & Science | Approved | User / 2026-12-05 | "concept approved." | `storyboard.svg` saved |
| 1b — Storyboard Preview | Approved | User / 2026-12-05 | "Storyboard approved." | |
| 1c — Production Spec (Phase 1 complete) | Exploring | | | Commit: |
| Stage 2 — Implemented (Phase 2) | Pending | | | Commit / branch: |
| Archival | Pending | | | |

- **Slug:** `episode-23-coral-spawning` · **Branch:** `20261205-episode-23-coral-spawning`
- **Files in this folder:** `DESIGN.md` · `storyboard.svg` (after 1a) · `preview.html` (after 1b)

## Decision Log
Read this first when resuming. One line per decision. A logged decision is reopened only if the user reopens it, or if new evidence (e.g., an adversarial verdict) contradicts it — then flag it to the user; never change it silently.

| Date | Gate | Decision | Rejected alternatives | Why |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-05 | 1a | Feature *Acropora* staghorn coral as the Tier A hero colony with multi-species reef silhouettes in Tier B/C | Generic abstract coral blobs | *Acropora millepora* is the model organism for cryptochrome moonlight sensing (Levy et al. 2007; Kaniewska et al. 2015) and classic bundle "setting" |
| 2026-12-05 | 1a | No high-speed replay (`N/A` in §11.4) | Forced slow-mo of bundle ejection | Bundle setting takes ~15–30 min and buoyant ascent is ~0.5 cm/s (minutes to surface), well above the < 0.5 s threshold |
| 2026-12-05 | 1a | Use Orpheus Island / Central GBR (`18.6°S, 146.5°E`) as Atlas pin (open question vs. `18.3°S, 147.7°E`) | Exact `18.3°S, 147.7°E` coordinate | Avoids colliding on the exact same Atlas pixel as Episode 16 (Peacock Mantis Shrimp) while remaining in the Central GBR where Harrison & Babcock worked |

---

# Part A — Concept & Science (Stage 1a)

## 1. Hook & Logline
- **Scientific hook (1–2 sentences):** Following late-spring full moons, over 100 coral species across the 2,300 km Great Barrier Reef synchronize in regional bursts—cued by rapid seasonal warming, sunset timing, and blue-light sensors including cryptochromes—to release millions of lipid-packed egg–sperm bundles that float *upward* like an inverted snowstorm to cross-fertilize at the calm sea surface.
- **Logline:** On moonlit late-spring nights, Great Barrier Reef corals snow *upward*—sending millions of glowing pink-and-gold bundles rising to the surface to build the next generation of reefs.
- **Location & depth band:** Central Great Barrier Reef (Orpheus Island / Coral Sea, Australia · `18.6°S, 146.5°E`) · `0–12 m` shallow coral reef to surface · estimated runtime `~120 s`.

## 2. Four-Chapter Outline
| Ch | Title | What happens on screen | What the viewer learns | Signature visual |
| :--- | :--- | :--- | :--- | :--- |
| 1 | The Lunar Clock | Night settles over a calm `2–12 m` *Acropora* reef (`~27°C` local spring water, easing currents). Cool blue moonlight pierces the water; coral polyps extend tentacles while cryptochrome and light sensors register the lunar phase after rapid spring warming. | Corals sense blue moonlight with light-sensing proteins including cryptochromes and track rapid seasonal warming + lunar phase to sync spawning across regional reefs. | Moonlit indigo water column with blue light shafts illuminating glowing polyp tips on a branching staghorn reef. |
| 2 | The Setting | Polyps across the colony swell as bright rose-pink and amber-gold egg–sperm bundles (`~1 mm`) push into their mouths ("setting"). Neighboring colonies sync up in the quiet dark. | In most broadcast-spawning corals like *Acropora*, each polyp packs eggs and sperm into one buoyant, lipid-rich bundle and holds it ready at its mouth for ~15–30 minutes before release. | Close-up staghorn branches studded with glowing pink-gold pearls at every polyp mouth. |
| 3 | The Inverted Snowstorm | Polyps contract in a synchronized wave and erupt, sending thousands of buoyant rose-gold bundles drifting *upward* toward the moonlit surface. A nocturnal reef fish darts in, overwhelmed by sheer numbers. | Lipid droplets make *Acropora* bundles lighter than seawater so they rise (`~0.5 cm/s`) in an inverted snowstorm; mass synchrony both concentrates gametes and overwhelms predators. | Luminous rose-and-gold upward blizzard rising from dark indigo coral antlers toward the silver waterline. |
| 4 | Surface Slick & New Reef | Bundles break apart at the calm `0–1 m` surface into a shimmering pink slick for cross-fertilization. A labelled days-long time-lapse follows a ciliated planula larva following reef cues to settle and bud into a new primary polyp. | Surface mixing promotes cross-fertilization between colonies within a few peak hours; fertilized embryos become swimming planulae that follow chemical cues (such as coralline algae) to settle and grow a new colony. | Shimmering pink surface slick under the moon, transitioning to a tiny glowing planula settling onto reef rock. |

## 3. Differentiation
Closest existing episodes/divers (1–3): **Episode 16 — Peacock Mantis Shrimp**, **Episode 4 — The Great Diel Vertical Migration**, **Episode 21 — Giant Pacific Octopus**.

| Dimension | This feature (Ep 23: Coral Spawning) | Closest: Ep 16 (Peacock Mantis Shrimp) | Closest: Ep 4 (Diel Vertical Migration) | Closest: Ep 21 (Giant Pacific Octopus) |
| :--- | :--- | :--- | :--- | :--- |
| Core behavior / phenomenon | Synchronized annual broadcast spawning & buoyant upward gamete ascent | Ballistic spring-loaded cavitation punch against a snail shell | Daily twilight vertical swimming migration of pelagic plankton & fish | Months-long maternal brooding and starvation in a rocky den |
| Habitat & depth band | Nighttime moonlit Great Barrier Reef (`0–12 m`), calm slackening water | Sunlit Great Barrier Reef rubble (`5–15 m`) | Open-ocean polar twilight/midnight column (`580 → 38 → 580 m`) | Cold temperate rocky den, Puget Sound (`Shallow den`) |
| X-Ray story (star organs/structures) | Cnidarian polyp & planula: aragonite cup, blue-light cryptochrome sensor, lipid-buoyant egg–sperm bundle, basal plate | Crustacean meral saddle spring, sclerite latch, Bouligand club, hemocyanin | No X-Ray animal (environmental/isolume & photophore story) | Solitary mollusk optic glands, 3 hearts, arm nerve cords, shrinking stomach |
| Signature on-screen moment | Thousands of rose-gold bundles erupting upward from dark coral antlers into a moonlit "inverted snowstorm" | `2.7 ms` double-hit strike with `~4,700°C` sonoluminescence flash | Stratified pelagic wave rising with counter-illumination photophores | Hundreds of paralarvae hatching and swimming up toward moonlight |
| High-speed replay use | None (`N/A` — setting is minutes, ascent is `~0.5 cm/s`) | Yes (`500×` slow-mo of `2.7 ms` strike) | None | None |

**Verdict:** Distinct on every axis. Even though Episode 16 shares the Great Barrier Reef region, it is a daytime crustacean ballistic-combat episode, whereas Episode 23 is a nocturnal moonlit broadcast-spawning and buoyancy-physics story featuring cnidarian polyp/planula X-Ray anatomy and an upward snowstorm visual.

## 4. Science Claims Table
Every factual claim that reaches the screen (narration, callouts, fact cards, on-screen numbers).

| # | Claim | Where used | Source (author, year, venue / URL) | Confidence (H/M/L) | Adversarial verdict (Holds / Weakened / Refuted) | Decision (Use / Hedge / Cut) | Approved wording |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| C1 | The Great Barrier Reef stretches over `2,300 km` and comprises ~`3,000` reefs. | Ch 1 narration, fact card | GBRMPA / Queensland Gov (`https://www.detsi.qld.gov.au/great-barrier-reef/about`) | High | **Holds** | **Use** | "Across the 2,300-kilometre Great Barrier Reef…" *(strictly geographic; avoid implying all 2,300 km spawns on one single night)* |
| C2 | Over `100` reef-building coral species (`105` documented in early surveys; `>130` in later surveys) spawn in synchronized bursts after late-spring full moons. | Ch 1 & 3 narration, fact card | Harrison et al. (1984, *Science*); Willis et al. (1985); Babcock et al. (1986, *Marine Biology*) | High | **Weakened** *(inshore Oct/Nov vs. outer Nov/Dec)* | **Hedge** | "Over a hundred coral species on the Great Barrier Reef spawn in synchronized bursts over a few nights following late-spring full moons." |
| C3 | Most mass spawning occurs `1–6` nights after a late-spring full moon, often as tides ease toward neap and night currents slacken. | Ch 1 narration, HUD / Ch 1 badge | GBRMPA Coral Spawning 101 (`https://www.gbrmpa.gov.au/learn/coral-spawning-101`); Harrison et al. (1984) | High | **Weakened** *(nights 1–2 are still spring tides; sunset hour cues release)* | **Hedge** | "Most mass spawning occurs roughly one to six nights after a late-spring full moon, often as tides ease toward neap and night currents slacken." |
| C4 | Rapid seasonal warming of spring ocean water (local Central GBR November water `~27°C`) helps pace gamete maturation and spawning timing. | Ch 1 narration, HUD temp | Keith et al. (2016, *Proc R Soc B*, `https://pmc.ncbi.nlm.nih.gov/articles/PMC4874704/`) | High | **Weakened** *(rate of SST rise, not a fixed `>26°C` threshold)* | **Hedge** | "Rapidly warming spring water—around 27°C here in the central reef—helps pace egg and sperm maturation…" *(HUD `~27°C` = local water temp, not a trigger)* |
| C5 | Light-sensing proteins including **cryptochromes** (studied in *Acropora millepora*) help corals detect blue moonlight. | Ch 1 narration, X-Ray pill, fact card | Levy et al. (2007, *Science*, `https://pubmed.ncbi.nlm.nih.gov/17947585/`); Kaniewska et al. (2015, *eLife*, `https://pmc.ncbi.nlm.nih.gov/articles/PMC4721961/`) | High | **Weakened** *(studied in *A. millepora*; opsins/clock genes also involved)* | **Hedge** | "Light-sensing proteins including cryptochromes—studied in staghorn corals like *Acropora*—help detect the blue glow of moonlight." |
| C6 | In most broadcast-spawning corals like *Acropora*, each polyp packages eggs and sperm into a `~1 mm` bundle and holds it ready ("setting") at its mouth for `~15–30 minutes` before release. | Ch 2 narration, X-Ray pill, fact card | Monfared et al. (2023, `https://pmc.ncbi.nlm.nih.gov/articles/PMC10621594/`); Reef Resilience Guidelines | High | **Weakened** *(~15–25% of broadcasters are gonochoric; size/time vary by taxon)* | **Hedge** | "In most broadcast-spawning corals like *Acropora*, each polyp packs eggs and sperm into a ~1 mm bundle and holds it ready at its mouth for roughly 15 to 30 minutes." |
| C7 | Eggs are packed with **lipids** (wax esters) that make *Acropora* bundles positively buoyant, rising toward the surface at roughly `~0.5 cm/s` in calm water. | Ch 3 narration, X-Ray pill, HUD/card | Ricardo et al. (2016, *Sci Rep*, `https://pmc.ncbi.nlm.nih.gov/articles/PMC4761919/`); NOAA | High | **Holds** | **Use** | "Rich in buoyant lipids, *Acropora* bundles float upward at roughly half a centimetre per second." |
| C8 | Mass synchrony concentrates gametes for fertilization and overwhelms predators ("safety in numbers"). | Ch 3 narration | GBRMPA (`https://www.gbrmpa.gov.au/learn/coral-spawning-101`); Harrison et al. (1984) | High | **Holds** | **Use** | "Releasing billions at once both concentrates gametes and overwhelms hungry reef fish—safety in numbers." |
| C9 | Bundles break apart at the sea surface, forming visible pink-orange slicks where eggs and sperm from different colonies mix and cross-fertilize within a few peak hours. | Ch 4 narration, fact card | NOAA (`https://oceanservice.noaa.gov/facts/coral-spawning.html`); PMC11670066 | High | **Weakened** *(surface mixing promotes cross-fertilization; self-incompatibility also prevents selfing; eggs stay viable longer than sperm)* | **Hedge** | "At the calm surface, bundles break open so eggs and sperm from different colonies can mix and cross-fertilize within a few peak hours." |
| C10 | Fertilized embryos develop into free-swimming ciliated **planula** larvae that drift for days to weeks before following chemical cues (such as crustose coralline algae) to settle and metamorphose into a primary polyp. | Ch 4 narration, time-lapse label, fact card | NOAA; *Acropora* settlement studies (`https://pmc.ncbi.nlm.nih.gov/articles/PMC5755313/`) | High | **Weakened** *(planulae cue on coralline algae/biofilms, not bare rock)* | **Hedge** | "Days later, swimming planula larvae follow chemical cues from coralline algae to settle onto reef rock and grow into a new polyp." |

- **Adversarial check record:** Independent skeptical pass run by `research` subagent (`Adversarial Science Reviewer`) on `2026-12-05`. Three claims held (`C1`, `C7`, `C8`) and seven (`C2`–`C6`, `C9`–`C10`) were weakened for over-generalizing across taxa, implying a fixed `27°C` temperature threshold (Keith et al. 2016), conflating spring vs. neap tides on nights 1–2, oversimplifying surface selfing prevention, and omitting coralline algae settlement cues. All seven were hedged in `DESIGN.md` §1, §2, and §4 before presenting Stage 1a.

## 5. Storyboard Thumbnails
- Inline SVG strip iterated in chat; the signed-off version will be saved as [`storyboard.svg`](./storyboard.svg).
- **Palette:** Deep Moonlit Indigo `#040d21` → `#0a224c` (water) · Silver Moonlight `#dbeafe` / `#93c5fd` · Staghorn Coral Umber-Rose `#4c1d3d` / `#831843` · Egg-Sperm Bundle Rose-Pink `#fb7185` / `#fda4af` · Lipid Gold `#ffd166` / `#fde047` · Cryptochrome Cyan `#38bdf8`.
- **Composition notes:**
  - Ch 1: Full moon above calm waterline; blue moonlight shafts diagonal onto branching *Acropora* reef; extended polyps with cyan cryptochrome glow.
  - Ch 2: Closer framing on hero *Acropora* branches; swollen polyp mouths ("setting") dotted with bright rose-gold bundle pearls.
  - Ch 3: Hero coral reef silhouette along bottom third; dense upward blizzard of rose-pink & gold spheres rising toward the silver surface; small nocturnal reef fish silhouette in midwater.
  - Ch 4: Shimmering pink surface slick under moonlight at top; dashed time-lapse arrow downward to a glowing ciliated planula larva settling onto reef rock beside a tiny new polyp.

## 6. Open Questions
- [ ] **Atlas Pin Placement:** Episode 16 (Peacock Mantis Shrimp) already uses `18.3°S, 147.7°E` (Great Barrier Reef). Should Episode 23 use **Orpheus Island / Central GBR (`18.6°S, 146.5°E`)** or **Lizard Island (`14.7°S, 145.5°E`)** so both GBR pins sit cleanly apart on the Expedition Atlas?

---

# Part B — Storyboard Preview (Stage 1b)

## 7. Preview Notes
- [`preview.html`](./preview.html) — started from `plans/FUTURE_EPISODES/preview-base.html` (~142 lines); keys `1–4` chapters, `D` depth zone (`sunlit` moonlit reef / `twilight` / `abyssal`), `X` X-Ray, `Z` exclusion-zone overlay, `M` mobile frame (`390×844`).
- **What it demonstrates:** Moonlit indigo night sky + silver moon + calm waterline reflection band + cool blue moonlight shafts; Tier A/B/C coral depth hierarchy; 5-layer radiographic polyp & branch X-Ray (`Cryptochrome Sensor`, `Lipid Buoyancy ↑`, `Egg–Sperm Bundle`, `Aragonite Cup`, plus `Planula Larva` in Ch 4); Tier 4 `Lunar & Spawn` card (`136 px`) as a rect exclusion; and live HUD-clamped upright pills.
- **What it intentionally omits:** Full multi-colony reef geometry, hydrodynamic wave turbulence, clickable target modals, and audio/narration timing (deferred to Stage 1c/Stage 2).
- **Feedback received and changes made:** _Awaiting 1b review._

---

# Part C — Production Spec (Stage 1c, the Stage 2 contract)

_Pending (1c)_

---

# Part D — Verification & Archival Record (Stage 2 → Archival Gate)

_Pending (Stage 2)_
