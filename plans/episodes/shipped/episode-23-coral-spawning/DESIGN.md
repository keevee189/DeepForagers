# Episode 23: Great Barrier Reef Mass Coral Spawning (*Acropora millepora* & reef corals) — "The Inverted Lunar Snowstorm"

> **How to use this template:** Copy to `plans/episodes/<slug>/DESIGN.md` at the start of Stage 1a. This file is the **single source of truth** for the feature: Stage 2 implements exactly what it specifies, verification checks against it, and archival requires it to be complete. Fill each Part only during its own sub-step (see `AGENTS.md`); leave later Parts as `_Pending (1b)_` / `_Pending (1c)_`.

## Status & Sign-Off Log

| Gate | Status | Signed off by / date | User's words | Notes |
| :--- | :--- | :--- | :--- | :--- |
| 1a — Concept & Science | Approved | User / 2026-12-05 | "concept approved." | `storyboard.svg` saved |
| 1b — Storyboard Preview | Approved | User / 2026-12-05 | "Storyboard approved." | |
| 1c — Production Spec (Phase 1 complete) | Approved | User / 2026-12-05 | "Spec approved." | Phase 1 locked |
| Stage 2 — Implemented (Phase 2) | Implemented | User / 2026-12-05 | "Yes lets do the implementation" | Commit `21048f6` on `20261205-episode-23-coral-spawning` |
| Archival | Implemented | User / 2026-12-05 | "verfied. archive it." | Archived to `plans/episodes/shipped/episode-23-coral-spawning/` |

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
- [`preview.html`](./preview.html) — started from `plans/episodes/preview-base.html` (~142 lines); keys `1–4` chapters, `D` depth zone (`sunlit` moonlit reef / `twilight` / `abyssal`), `X` X-Ray, `Z` exclusion-zone overlay, `M` mobile frame (`390×844`).
- **What it demonstrates:** Moonlit indigo night sky + silver moon + calm waterline reflection band + cool blue moonlight shafts; Tier A/B/C coral depth hierarchy; 5-layer radiographic polyp & branch X-Ray (`Cryptochrome Sensor`, `Lipid Buoyancy ↑`, `Egg–Sperm Bundle`, `Aragonite Cup`, plus `Planula Larva` in Ch 4); Tier 4 `Lunar & Spawn` card (`136 px`) as a rect exclusion; and live HUD-clamped upright pills.
- **What it intentionally omits:** Full multi-colony reef geometry, hydrodynamic wave turbulence, clickable target modals, and audio/narration timing (deferred to Stage 1c/Stage 2).
- **Feedback received and changes made:** _Awaiting 1b review._

---

# Part C — Production Spec (Stage 1c, the Stage 2 contract)

- **Episode ID:** `coral_spawning` (`RareEpisodeId` in `ts/types.ts`, `VALID_EPISODE_KINDS` in `ts/chatContext.ts`)
- **Narration Cue IDs:** `coral_spawning_ch0`, `coral_spawning_ch1`, `coral_spawning_ch2`, `coral_spawning_ch3`
- **Clickable Targets (`EpisodeFeatureId`, 4):** `coral_polyp_colony` (hero, `EPISODE_INSPECT_HEROES`), `coral_cryptochrome` (hero, `EPISODE_INSPECT_HEROES`), `coral_egg_bundle`, `coral_planula`
- **Atlas Pin & Cluster Impact:** `Orpheus Island, Great Barrier Reef` (`18.6°S, 146.5°E`, region `Coral Sea, Australia`, `targetZoom: 3.2`) — grouped into the `indo_pacific` macro-region on narrow (`< 700 px`) maps in `ts/atlasMap.ts`, and cleanly separated from Episode 16 (`18.3°S, 147.7°E`) on desktop.

## 8. X-Ray Plan
- **Skeleton (Layer 3):** Calcium-carbonate **aragonite corallite cup** & septa (`rgba(226, 244, 255, 0.65)`), axial branch canal (`[4, 4]` dashed `rgba(226, 244, 255, 0.55)`), and in Ch 4 the settling planula's **first basal plate** (`#e2f4ff`) anchoring to coralline rock.
- **Organs / Structures (Layer 4) with canonical colors:**
  - **Cryptochrome blue-light sensor ring:** `#38bdf8` pulsing cyan-blue halo in the oral disc / polyp tissue.
  - **Gastrovascular cavity & mesenteries:** `#4ade80` translucent green cavity.
  - **Egg–sperm bundle:** `#fb7185` rose-pink oocytes + `#ffd166` amber-gold wax-ester lipid droplets.
  - **Planula cilia & symbiont tint (Ch 4):** `#38bdf8` ciliated rim + `#ffd166` zooxanthellae tint.
- **Organ pills (3–5, `≤ 32` chars each):**
  1. `Cryptochrome Sensor` (`#38bdf8`) → polyp oral-disc sensor ring
  2. `Lipid Buoyancy ↑` (`#ffd166`) → rising / setting bundle lipid droplet
  3. `Egg–Sperm Bundle` (`#fb7185`) → hermaphroditic gamete bundle
  4. `Aragonite Cup` (`#e2f4ff`) → corallite skeletal cup
  5. `Planula Larva` (`#4ade80`, Ch 4 only) → settling ciliated larva
- **Thermal wash:** None (`N/A` — ectothermic tropical reef coral in `~27°C` water; no internal thermal differential).

## 9. Callouts & Telemetry Plan
| Tier | Text (`≤ 32` chars) | Chapter(s) | Anchor / placement | Notes |
| :--- | :--- | :--- | :--- | :--- |
| 1 — Organ pill | `Cryptochrome Sensor` | 1–4 | Polyp oral disc (`drawXrayOrganPills`) | `#38bdf8`, `onHero: true` |
| 1 — Organ pill | `Lipid Buoyancy ↑` | 1–4 | Lipid core of bundle (`drawXrayOrganPills`) | `#ffd166`, `onHero: false` (unzoomed bundle) |
| 1 — Organ pill | `Egg–Sperm Bundle` | 1–4 | Polyp mouth / rising bundle (`drawXrayOrganPills`) | `#fb7185` |
| 1 — Organ pill | `Aragonite Cup` | 1–4 | Corallite cup base (`drawXrayOrganPills`) | `#e2f4ff`, `onHero: true` |
| 1 — Organ pill | `Planula Larva` | 4 | Settling planula (`drawXrayOrganPills`) | `#4ade80` |
| 2 — Environmental | `Moonlight: 475 nm Blue` | 1 | Upper-left quiet water (`drawDottedCalloutLeader`) | Points to moonlight shaft |
| 2 — Environmental | `Setting: Polyp Mouth` | 2 | Hero branch tip (`drawDottedCalloutLeader`) | Points to staged bundle |
| 2 — Environmental | `F_buoy > F_grav (~0.5 cm/s)` | 3 | Midwater rising bundle (`drawDottedCalloutLeader`) | Buoyancy physics cue |
| 2 — Environmental | `Surface Slick • Cross-Mix` | 4 | Surface slick (`drawDottedCalloutLeader`) | Calm `0–1 m` surface |
| 3 — Story-beat badge (`≤ 5` words, `< 4 s`) | `LUNAR CUE` / `BUNDLES SET` / `UPWARD SNOW!` / `NEW REEF` | 1 / 2 / 3 / 4 | Upper-safe zone (`y ≥ topInset + 16`), transient `< 3.5 s` | Never overlaps Tier 1 pills |
| 4 — Telemetry card | `Lunar & Spawn` (`~27°C`, `~0.5 cm/s`, `Nights 1–6`, phase) | 1–4 | Right edge, width `136 px`; pure `coralSpawningCardRect(w, h)` passed as `exclusions` (no `rightMargin` strip) | HUD-safe rect |

## 10. On-Paper Narration Timing
`Est. clip = words ÷ 1.3 words/s` (conservative rate measured from shipped clips). Target headroom `≥ 3.0 s` per chapter.

| Ch | Narration text | Words | Est. clip (s) | Planned chapter (s) | Est. headroom (s) | Claims used (C#) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | "Across the 2,300-kilometre Great Barrier Reef, warming spring waters around 27°C pace coral growth. Nights after the full moon, as currents ease, cryptochrome proteins sense blue moonlight." | 28 | 21.5 | 28.0 | 6.5 | C1, C3, C4, C5 |
| 2 | "In most broadcast-spawning corals like Acropora, each polyp packs eggs and sperm into one tiny bundle. For roughly fifteen to thirty minutes, glowing pearls bulge ready at every polyp mouth." | 30 | 23.1 | 28.0 | 4.9 | C6 |
| 3 | "Suddenly, polyps across the reef contract together and erupt—sending billions of bundles drifting upward like an inverted snowstorm. Packed with buoyant lipids, they float at half a centimetre per second, overwhelming hungry fish." | 34 | 26.2 | 34.0 | 7.8 | C2, C7, C8 |
| 4 | "At the calm surface, bundles break open into a pink slick so different colonies can cross-fertilize. Days later, swimming planula larvae follow coralline algae cues to settle and start a new reef." | 32 | 24.6 | 32.0 | 7.4 | C9, C10 |

- **`EPISODE_STORY_CLOCKS` plan:** `chapterBoundariesSec: [28, 56, 90, 122]`, `elapsedKnots: [0, 28, 56, 90, 122]`, `storyKnots: [0, 28, 56, 90, 122]` (total `122.0 s`, every chapter `4.9–7.8 s` above conservative WAV estimate).
- **High-speed replay plan:** `N/A` — bundle setting (`~15–30 min`) and buoyant upward ascent (`~0.5 cm/s`) are gradual, well above the `< ~0.5 s` ballistic threshold.

## 11. Standards Compliance

### 11.1 Radiographic X-Ray — [`x-ray-spec.md`](../../../../rules/standards/x-ray-spec.md)
How the design meets it: Cnidarian polyp, staghorn branch, and planula use translucent cyan glass (`1 - 0.74 * xa` fade + `rgba(138, 232, 255, 0.78)` rim), aragonite corallite cup + axial canal skeleton, `#38bdf8` cryptochrome ring, `#4ade80` gastrovascular cavity, `#fb7185` / `#ffd166` lipid-buoyant bundles, upright `10.5px Nunito` museum pills, and `EPISODE_INSPECT_HEROES` `2×` zoom.
- [x] Glass shell + cyan rim: skin fades (`1 - 0.74 * xa`) into translucent glass with `rgba(138, 232, 255, 0.78)` rim — no opaque FLIR skin.
- [x] Articulated skeleton: skull/jaw, segmented spine, ribs, fin/limb bones present and moving with live kinematics *(aragonite corallite cups, septa, axial canal, and planula basal plate)*.
- [x] Connected organs: iconic `#ff3b5c` heart + glow wired into a vessel/aorta; lungs or gills present; species-unique organs highlighted *(cnidarian species-unique anatomy: cryptochrome ring, gastrovascular cavity, and egg–sperm bundles)*.
- [x] Consistent color semantics: crimson → icy blue for cold/vasoconstriction; thermal washes low-alpha (`≤ 0.28`) behind organs.
- [x] Biological completeness: no more than 50% of the body left blank in X-Ray.
- [x] Museum-diagram organ pills: `10.5px Nunito` dark-navy pills, colored `1px` border, dotted leaders, pinpoint dots, safe HUD margins, vertical anti-overlap.
- [x] Natural view unaffected: X-Ray off restores the exact natural creature; nothing drawn at `xrayAlpha <= 0.02`.
- [x] 2× Inspect Zoom: paused + X-Ray + hover (or the hero's fact card) eases the hero to `2×` around the inspected point; hero features registered in `EPISODE_INSPECT_HEROES` and drawn inside `beginHeroInspect()` / `endHeroInspect()`.

### 11.2 On-Canvas Callouts — [`canvas-callouts-spec.md`](../../../../rules/standards/canvas-callouts-spec.md)
How the design meets it: All on-canvas text belongs to Tiers 1–4, uses bundled `Nunito` / `Outfit`, and routes Tier 1 pills through `drawXrayOrganPills()` with `exclusions: [coralSpawningCardRect(w, h)]` via `layoutXrayOrganPills()`.
- [x] Every on-canvas message belongs to one of the 4 tiers (no ad-hoc prose banners).
- [x] Shared helpers used: `renderLabelPills()` / `drawXrayOrganPills()`.
- [x] Zero ad-hoc X-Ray banners or unboxed floating vitals; no Story Dock duplication; pills `≤ 32` chars.
- [x] Bundled fonts only (`Nunito` / `Outfit`).
- [x] Live-HUD clearance via the shared `layoutXrayOrganPills()` (`ts/render/hudLayout.ts`): pill box in `[topInset + 8, H − bottomInset − 8]`, pushed ≥ 8 px out of side cards / FAB / Tier 4 rects, `≥ 22 px` anti-overlap, never drawn under HUD; Tier 2–3 also clear the live HUD; pills always upright.
- [x] Tier 4 rect helper: every side card exports a `…Rect(w, h)` helper passed as `exclusions` (no full-height `rightMargin`).
- [x] Safe margins verified at `1280×800`, `768×1024` and `390×844`, in every chapter.
- [x] Pill-layout invariants green in `tests/simulation.test.ts`.

### 11.3 Pacing & Continuity — [`episode-pacing-and-continuity-spec.md`](../../../../rules/standards/episode-pacing-and-continuity-spec.md)
How the design meets it (link §10): `chapterBoundariesSec: [28, 56, 90, 122]` gives `4.9–7.8 s` estimated headroom per chapter; all wave, polyp tentacle, moonlight, and rising-bundle motion is driven by `state.time`; and chapter morphs use `smoothstep` for $C^0$ continuity.
- [x] Headroom: every chapter `≥ 3.0 s` over its WAV (`tests/narration.test.ts`).
- [x] Story clock: `EPISODE_STORY_CLOCKS` matches `chapterBoundariesSec`, strictly increasing, round-trips.
- [x] Fluid with and without voice: completes with `narratorBusy` false/true with zero stalls at `1×`.
- [x] Living motion driven by `state.time`, never solely by `ep.elapsed` (no frozen ocean on boundary holds).
- [x] $C^0$ continuity: zero position/depth/pitch/morph jumps at every chapter seam (`tests/simulation.test.ts`).

### 11.4 High-Speed Replay — [`high-speed-replay-spec.md`](../../../../rules/standards/high-speed-replay-spec.md)
Applies? `N/A — bundle setting takes ~15–30 min and buoyant ascent is ~0.5 cm/s, well above the < ~0.5 s ballistic threshold.`

### 11.5 Platform & UX — [`episode-platform-and-ux-spec.md`](../../../../rules/standards/episode-platform-and-ux-spec.md)
How the design meets it: Registered across `EPISODE_CATALOG`, `ts/atlasMap.ts`, `VALID_EPISODE_KINDS` (`ts/chatContext.ts`), `SCREENSAVER_CLIPS['coral_spawning']` (`startSec: 60`, `durationSec: 8`, `xray: false` capturing the Ch 3 Inverted Snowstorm), 12 spotlights (3 per chapter), and 4 clickable targets.
- [x] Progress rail with 3 chapter ticks; 4-step phase stepper with click and `1`–`4` chapter jumping. *Code: tests. UI: jump to each chapter.*
- [x] Completes once (`experience_complete` on the edge only); triple chime after `2.0 s` quiet; summary modal shown. *Code: tests. UI: play to the end; the audio meter hears the chime once.*
- [x] Atlas pin: `GeoLocation` (`name`, `region`, `lat`, `lon`, `targetZoom`, `whyHere`) registered in `EPISODE_CATALOG` and `ts/atlasMap.ts`, with test parity. *Code: tests. UI: the pin appears and fly-to lands on it.*
- [x] Story Dock beats + Story Archive → Gemini Dive Story Log. *UI: watch beats archive; open the log and check it is complete.*
- [x] Gemini: registered in `VALID_EPISODE_KINDS`, episode-aware system instruction, 3 starter chips for scene and each clickable target. *Code. UI: chips shown for the scene and each target.*
- [x] Controls parity: `Space`, `R`, `X`, `1`–`4`, `1× / 1.5× / 2×`, `E`, live Mission HUD telemetry. *UI: each key and its touch equivalent.*
- [x] Summary modal: `sumPrey`, depth range, `sumSpotted`. *UI: read the modal at completion.*
- [x] 12 spotlights (3 per chapter) with finite, visible world positions. *Code: tests. UI: each spotlight appears on screen.*
- [x] 3–4 clickable targets with fact cards, mini-portraits, and "Ask Gemini…". *UI: click each target.*
- [x] Ocean Reel clip: `SCREENSAVER_CLIPS[id]` set to the signature moment (`startSec`, `durationSec`, `xray`), ending before completion. *Code: tests. UI: start the reel (`V`) and watch the clip play.*

### 11.6 Dimensional Rendering — [`dimensional-rendering-spec.md`](../../../../rules/standards/dimensional-rendering-spec.md)
How the design meets it:
- **Tier A (Hero):** *Acropora* staghorn colony + zoomed polyps + settling planula (moonlit countershading, top-right rim light, near/far branches, transmitted tentacle glow).
- **Tier B (Supporting):** Neighboring reef mounds, back/front-layered rising egg–sperm bundles (using cached radial glow sprites for `> 20` bundles), nocturnal cardinalfish with two-tone shading.
- **Tier C (Background):** Distant reef silhouettes with depth haze (`0.35–0.45` opacity).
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
How the design meets it: `coral_reef` habitat preset across all 4 chapters (`L4` dense reef crackle + gentle `L2` surface slosh); opening cue `coral_moonlight_chime` (gentle underwater shimmer); owned incidental pool (`coral_polyp_pulse`, `coral_bundle_pop`, `coral_bubble_rise`, `coral_slick_lap`) with `≤ 6.0 s` gaps, zero made-up animal vocalizations (water/movement/reef crackle only), and mix budget (`incidental ≤ 0.06`, `bed ≤ 0.07`, 4-voice cap).
- [x] `EPISODE_SOUNDSCAPE` entry with per-chapter habitat, opening cue and incidental pool
- [x] Gap test green (`≤ 6.0 s` sunlit / `≤ 8.0 s` twilight & abyssal; hush windows `≤ 12 s` each, `≤ 20 %` total)
- [x] Cues keep running through boundary holds; quiet from `COMPLETE` to chime + 3 s, then half density
- [x] Ownership test green (every cue owned or shared; one synth per cue; no borrowed species sounds)
- [x] Animal-call sounds backed by Science Claims Table rows; movement or water sounds for species with no known calls
- [x] Mix budget respected (incidental peak `≤ 0.06`, bed `≤ 0.07`, 4-voice cap); replay Beat A + B free of incidental cues, Beat C soft

---

# Part D — Verification & Archival Record (Stage 2 → Archival Gate)

## 12. Verification & Review Gate
- **Typecheck, build & test suite:** `npm run typecheck && npm run build && npm test` — `341/341` tests passing (`49/49` suites), including `narration.test.ts`, `soundscape.test.ts`, `hero-inspect-zoom.test.ts`, `standards-sync.test.ts`, and `simulation.test.ts`.
- **Narration WAVs:** `coral_spawning_ch0.wav` (~23.0 s, `5.0 s` headroom), `coral_spawning_ch1.wav` (~20.6 s, `7.4 s` headroom), `coral_spawning_ch2.wav` (~22.5 s, `11.5 s` headroom), `coral_spawning_ch3.wav` (~19.2 s, `12.8 s` headroom).
- **Browser check:** Verified `http://localhost:8123/` and `http://localhost:8123/?episode=coral_spawning` across `1280×800` and `390×844` (0 console/page errors, 50/50 network OK).

| Review | Verdict | Date | Notes |
| :--- | :--- | :--- | :--- |
| `/check-code 20261205` | PASS | 2026-12-05 | Reviewed `14589cf`, fixes verified at `21048f6`; deferred: none |
| `/check-ui` | PASS | 2026-12-05 | Reviewed `14589cf`, fixes verified at `21048f6`; deferred: pre-existing global app chrome (`Bull Sperm Whale` brand subtitle, `Polar Field Guide`, mobile `Ask Gemini` FAB position); `rAF` 60 Hz frame sampling unmeasured in sandboxed webview |
