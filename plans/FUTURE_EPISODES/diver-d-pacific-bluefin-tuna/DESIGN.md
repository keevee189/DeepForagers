# Hero Diver D: Pacific Bluefin Tuna (*Thunnus orientalis*) — "The Warm-Blooded Torpedo"

> **How to use this template:** Copy to `plans/FUTURE_EPISODES/<slug>/DESIGN.md` at the start of Stage 1a. This file is the **single source of truth** for the feature: Stage 2 implements exactly what it specifies, verification checks against it, and archival requires it to be complete. Fill each Part only during its own sub-step (see `AGENTS.md`); leave later Parts as `_Pending (1b)_` / `_Pending (1c)_`.
>
> **Links:** Standard links below resolve from `plans/FUTURE_EPISODES/<slug>/DESIGN.md` (where copies live), not from this template file.
>
> **Standards mirror rule:** Part C §11 repeats the checklists of every file in `rules/standards/`. The standard files are authoritative: if a standard is added or changed, update this template in the same change. If a mirror line and its standard disagree, the standard wins.

## Status & Sign-Off Log

| Gate | Status | Signed off by / date | User's words | Notes |
| :--- | :--- | :--- | :--- | :--- |
| 1a — Concept & Science | **Approved** | User, 2026-12-05 | "1. yes... 2. Yes. Concept approved." | `storyboard.svg` saved; Mode 3 `Steady Ram-Cruise` will explicitly explain swimming-while-resting ram ventilation; Deep mode `300–800 m` |
| 1b — Storyboard Preview | **Approved** | User, 2026-12-05 | "storyboard approved" | `preview.html` approved as-is |
| 1c — Production Spec (Phase 1 complete) | Exploring | | | Commit: |
| Stage 2 — Implemented (Phase 2) | Pending | | | Commit / branch: |
| Archival | Pending | | | |

- **Slug:** `diver-d-pacific-bluefin-tuna` · **Diver ID (`DiverSpecies`):** `'bluefin_tuna'` · **Branch:** _Pending_
- **Files in this folder:** `DESIGN.md` · `storyboard.svg` (after 1a) · `preview.html` (after 1b)

## Decision Log
Read this first when resuming. One line per decision. A logged decision is reopened only if the user reopens it, or if new evidence (e.g., an adversarial verdict) contradicts it — then flag it to the user; never change it silently.

| Date | Gate | Decision | Rejected alternatives | Why |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-05 | 1a (user) | Build **Pacific Bluefin Tuna (*Thunnus orientalis*)** as **Hero Diver D** (`DiverSpecies: 'bluefin_tuna'`) | 4-chapter Rare Ocean Episode; Atlantic Bluefin Tuna (*T. thynnus*) | User chose Hero Diver format and Japanese coast (Kuroshio Current) to add a Japan pin and fill the blank Northwest Pacific on the Expedition Atlas |
| 2026-12-05 | 1a (adversarial audit) | Cut unqualified `~1,000 m` dive number and `70+ km/h` blurb; anchor Deep mode at `~550–800 m` (C2, C6); hedge adult `+10–20°C` muscle delta vs juvenile scaling (C3); frame Mode 3 as **Steady Ram-Cruise** rather than "night sleep" (C7) | Unqualified `1,000 m` / `70+ km/h` claims; static "Sleep" mode | Adversarial audit caught *T. thynnus* vs *T. orientalis* conflation, 510 m early tag ceiling, cavitation speed ceiling (`~36–54 km/h` near surface), and active nocturnal DSL foraging |
| 2026-12-05 | 1a (user sign-off) | Locked `Steady Ram-Cruise` (`15–40 m`) as Mode 3 and `300–800 m` as Deep mode; explicitly teach how tunas rest/autopilot while swimming continuously to ram-ventilate | Static sleep posture; `1,000 m` depth | User confirmed both open questions and highlighted "moving while still resting" as a centerpiece hook |

---

# Part A — Concept & Science (Stage 1a)

## 1. Hook & Logline
- **Scientific hook (1–2 sentences):** Off Japan's Kuroshio Current, Pacific bluefin tuna (*Thunnus orientalis*) run a **hot-engine, cold-heart** body plan: countercurrent *retia mirabilia* keep their deep red swimming muscle up to **10–20°C warmer** than freezing twilight water (C3), while their heart sits right behind the gills at **ambient water temperature**—forcing dramatic **bounce dives** back to warm surface water to rewarm the heart (C4). They are also the only known vertebrates to use their **lymphatic system as a hydraulic pump** to stiffen their 2nd dorsal and anal fins for high-G turns (C5), and as **obligate ram ventilators** they must swim 24/7 to breathe (C7).
- **Logline:** *"A living torpedo off Japan with a blazing-hot muscle engine, an icy-cold heart, and hydraulic fins—that can never stop swimming."*
- **Location & depth band:** Kuroshio Current, Off Japan (`~34.0°N, 140.0°E`, C1).
  - **Typical (`typical`):** Kuroshio Surface & Thermocline Hunt (`0–250 m`, hunting Japanese anchovy, Japanese sardine, mackerel, and Japanese flying squid, C1, C2).
  - **Deep (`deep`):** Cold-Heart Bounce Dive (`300–800 m`, plunging below the thermocline to hunt mesopelagic squid/fish before shooting back to the warm surface to rewarm the heart, C2, C4).
  - **Calm / Rest (`sleep`):** Steady Ram-Cruise (`15–40 m`, continuous lower-effort cruising with mouth slightly parted to demonstrate obligate ram ventilation—never stopping motionless, C7).

## 2. Four-Phase Outline (Covering All 3 Hero Diver Modes)
Hero Divers use the 4-step stepper (`Surface — Descent — Hunt/Cruise — Ascent`); the story phases below ride on top of it.

| Phase | Story title | What happens on screen | What the viewer learns | Signature visual |
| :--- | :--- | :--- | :--- | :--- |
| **1** | **The Never-Stopping Torpedo** | Metallic-blue Pacific bluefin cruises through sunlit Kuroshio waters off Japan (`~3–6 km/h`, mouth slightly parted for ram ventilation). **X-Ray:** continuous water flow across crimson gills into the heart. | Obligate ram ventilators cannot pump water at rest—they must swim 24/7 to breathe (C7); wild cruising is steady endurance, not comic-book `70+ km/h` (C6). | Sleek torpedo silhouette + shimmering Kuroshio sunbeams + steady gill-flow streamlines |
| **2** | **Hot Engine, Cold Heart** | Tuna pitches down across the shimmering Kuroshio thermocline (`200 → 550+ m`). **X-Ray:** deep red muscle & *rete mirabile* glow warm amber-crimson (`+10–20°C` in large adults), while the heart right behind the gills chills to icy blue and slows down. | Countercurrent *retia mirabilia* trap muscle heat (C3), but the gill-fed heart runs at ambient water temperature and chills on deep dives (C4). | Dual-temperature X-Ray contrast: blazing amber-crimson muscle core next to an icy-blue, slow-beating heart |
| **3** | **Hydraulic Turn & Baitball Burst** *(signature moment)* | **Typical / Deep:** First dorsal and pectoral fins fold flush into body grooves for a sleek straight burst (within the `~36–54 km/h` near-surface cavitation limit); then lymphatic pressure locks the **2nd dorsal & anal fins** stiff for a crisp high-G bank into Japanese anchovies/sardines/squid. **Calm (`sleep`):** Steady `15–40 m` ram-cruise. | Lymphatic fluid acts as a biological hydraulic pump to stiffen turning fins (C5); near-surface cavitation caps top bursts below `~54 km/h` (C6). | Folded 1st dorsal/pectorals + glowing cyan lymphatic-hydraulic 2nd dorsal/anal fin lock during a banked turn |
| **4** | **The Bounce-Dive Recharge** | After a cold deep plunge, the tuna shoots upward along a steep **bounce-dive** climb back into warm sunlit Kuroshio surface water; **X-Ray** heart warms from icy blue back to `#ff3b5c` crimson and speeds up. | Vertical bounce dives let the chilled heart rewarm in surface water so the tuna can keep hunting and migrating `7,600+ km` across the Pacific (C4, C8). | Steep upward bounce-dive trail + heart color shifting icy blue → warm crimson as it crosses the thermocline |

## 3. Differentiation
Closest existing / in-flight features (1–3): **Episode 13: Swordfish**, **Episode 19: Scalloped Hammerhead**, **Hero Diver B: Emperor Penguin / Hero Diver: Leatherback Turtle**.

| Dimension | This feature (Pacific Bluefin Tuna) | Ep 13 — Swordfish | Ep 19 — Scalloped Hammerhead | Hero Diver — Leatherback Turtle |
| :--- | :--- | :--- | :--- | :--- |
| Core behavior / phenomenon | **Hot muscle + cold gill-fed heart bounce dives**, **lymphatic hydraulic fins**, **24/7 ram ventilation** | Eye/brain heater organ (`+10–15°C`) for crisp twilight bill-slashes | Clamping 5 gill slits shut at `~90 m` to hold surface warmth (`+20.6°C`) | Gigantothermy (`+18°C` core) + high-volume jelly foraging |
| Habitat & depth band | **Kuroshio Current, Off Japan** (`0–800 m` Hero Diver, 3 modes) | Tropical twilight (`0–600 m` episode) | Oahu seamount (`0–800 m` episode) | Nova Scotia shelf / Open Atlantic (`0–1,200 m` Hero Diver) |
| X-Ray story (star organs) | **Amber-crimson *rete mirabile* + red muscle vs. icy-blue chilling heart + hydraulic 2nd dorsal/anal fin sinuses** | Cranial heater tissue behind eye + sword rostrum | Sealed vs. open 5-gill banks + ascent chill | Spiky esophageal throat ratchet + flipper-base heat loops |
| Signature on-screen moment | **Chilled blue heart driving a steep bounce dive + hydraulic fin-lock turn into Kuroshio baitfish** | Slow-mo twilight bill slash | Opening gills at `290 m` → `-2.8°C` ascent chill | X-Ray jelly ratchet + water squirt |
| High-speed replay use | **N/A** (Hero Diver continuous foraging loop, not a `<0.5 s` single-strike episode) | Yes (bill slash) | N/A (exempt) | N/A (Hero Diver) |

**Verdict:** Completely distinct from Ep 13 (Swordfish) and Ep 19 (Hammerhead). Swordfish heats only its eyes and brain in a fixed-script twilight hunt; Hammerhead seals its gills shut to stay warm as an ectotherm. Pacific Bluefin Tuna is a **3-mode Hero Diver off Japan** with the opposite thermal twist (**hot swimming muscle next to a cold, ambient-temperature heart**), **vertebrate lymphatic-hydraulic fins**, and **no static sleep mode** because it must swim 24/7 to breathe.

## 4. Science Claims Table
Every factual claim that reaches the screen (narration, callouts, fact cards, on-screen numbers).

| # | Claim | Where used | Source (author, year, venue / URL) | Confidence (H/M/L) | Adversarial verdict (Holds / Weakened / Refuted) | Decision (Use / Hedge / Cut) | Approved wording |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| C1 | Kuroshio Current off Japan (`~34.0°N, 140.0°E`) is a core *Thunnus orientalis* foraging & migratory corridor where thermal fronts aggregate Japanese anchovy (*Engraulis japonicus*), Japanese sardine (*Sardinops melanostictus*), mackerel, and Japanese flying squid (*Todarodes pacificus*) | Atlas pin, Mission HUD, prey spawns, fact cards | Kitagawa et al.; Fujioka et al.; NOAA/FAO Kuroshio trophic studies | H | **Holds** | **Use** | "Off Japan's Kuroshio Current, warm fronts gather anchovies, sardines, mackerel, and squid." |
| C2 | *Thunnus orientalis* routinely forages in `0–200 m` and dives below the thermocline to `300–550 m`, with occasional deeper excursions past `600 m` (PSAT records reach `>1,000 m`, while early archival tags had a `510 m` sensor ceiling) | Typical (`0–250 m`) & Deep (`300–800 m`) depth bands, narration, fact card | Kitagawa et al. (archival tags); FishBase; recent western North Pacific PSAT telemetry | H | **Weakened** (`~1,000 m` often conflated from *T. thynnus*; early *T. orientalis* tags capped at `510 m`) | **Hedge** | "Pacific bluefin routinely hunt in the upper 0–200 m and dive below the thermocline to 300–550 m, with occasional deeper plunges past 600 m." |
| C3 | Countercurrent *retia mirabilia* keep deep red swimming muscle significantly warmer than cold ambient water—up to `10–20°C` warmer in large adult bluefin (with smaller juveniles holding narrower `~4–12°C` margins) | Phase 2 X-Ray muscle/rete glow, HUD thermal badge, fact card | Carey & Teal (1966, 1969); Kitagawa et al. (2001, 2006); Marcinek et al. (2001) | H | **Weakened** (`+10–20°C` / `20–24°C` comes from large adults; juvenile excess scales with mass) | **Hedge** | "Countercurrent heat exchangers (retia mirabilia) keep deep red swimming muscle up to 10–20°C warmer than cold water in large adults." |
| C4 | The tuna heart sits directly downstream of the gills and operates at ambient water temperature—deep cold dives cause steep cold-induced bradycardia, driving vertical "bounce dives" back to warm surface water to rewarm the heart | Phase 2 & 4 X-Ray heart color/rate, bounce-dive path, fact card | Blank et al. (2004), *J. Exp. Biol.*; Shiels et al. (2015); Kitagawa et al. | H | **Holds** (keep cause-effect accurate without implying instant arrest) | **Use** | "Because its heart sits right behind the gills at ocean temperature, cold deep dives slow the heart—driving vertical bounce dives back to warm surface water to rewarm it." |
| C5 | Bluefin and yellowfin tuna use skeletal muscles to pump lymphatic fluid into vascular sinuses at the base of the 2nd dorsal and anal fins to erect/stiffen them during turns, while folding the 1st dorsal and pectorals into recessed body grooves | Phase 3 hydraulic turn, X-Ray fin sinuses & grooves, fact card | Pavlov, Block et al. (2017), *Science* 357:310–314 | H | **Holds** (keep 2nd dorsal/anal lymphatic pump distinct from 1st dorsal/pectoral mechanical fold) | **Use** | "Tunas pump lymphatic fluid like hydraulics to stiffen their second dorsal and anal fins for sharp turns, while tucking their first dorsal and pectoral fins into body grooves." |
| C6 | Hydrodynamic cavitation models cap cavitation-free swimming near the surface at `~10–15 m/s` (`~36–54 km/h`), busting popular `70–100 km/h` myths; wild bluefin routinely cruise at `~3–6 km/h` | Phase 1 & 3 narration, speed telemetry, myth-bust fact card | Iosilevskii & Weihs (2008), *J. R. Soc. Interface*; Itoh et al. archival cruising speeds | H | **Holds** (qualify `36–54 km/h` as a near-surface physical model limit; tighten cruise to `~3–6 km/h`) | **Use** | "Bluefin cruise steadily around 3–6 km/h; near the surface, cavitation physics limits burst speeds to roughly 36–54 km/h—busting the 70+ km/h myth." |
| C7 | Pacific bluefin are obligate ram ventilators (no effective buccal pumping) and must swim continuously with mouth slightly parted 24/7—continuing to cruise or hunt vertically migrating prey at night rather than resting motionless | Mode 3 (`Steady Ram-Cruise`), Phase 1 X-Ray gill flow, fact card | Mandatory ram ventilation physiology; *T. orientalis* nocturnal DSL telemetry | H | **Weakened** ("slowing to sleep at night" overstated—they also actively forage on DSL prey at night) | **Hedge** | "As obligate ram ventilators, bluefin never stop swimming—even at night they keep gliding or hunting in the dark to keep water flowing over their gills." |
| C8 | Tagged juvenile Pacific bluefin tuna migrate `~7,600–8,000+ km` across the North Pacific from waters off Japan to the California Current (covering `~7,600 km` in as little as `~55 days` during active transit) | Phase 4 narration, Atlas/Globe context, fact card | Itoh et al. (2003); Boustany et al. (2010) | H | **Holds** | **Use** | "Tagged young Pacific bluefin have crossed 7,600+ km of open ocean from Japan to California." |

- **Adversarial check record:** 2026-12-05, independent skeptical `research` subagent (`Skeptical Science Reviewer`) instructed to refute C1–C8. **Changed:** C2 cut unqualified `~1,000 m` for *T. orientalis* and noted early `510 m` tag sensor ceiling; C3 hedged `+10–20°C` as large-adult scaling vs. smaller juveniles; C6 tightened routine cruising to `~3–6 km/h` and explicitly framed `36–54 km/h` as a near-surface hydrodynamic model limit; C7 replaced "night sleep cruise" with continuous 24/7 ram-ventilation cruising / nocturnal DSL foraging; C4 & C5 sharpened to avoid melodrama or blurring fin mechanisms.

## 5. Storyboard Thumbnails
- Inline 4-panel SVG strip iterated in chat; once signed off, saved as [`storyboard.svg`](./storyboard.svg).
- **Palette:** Kuroshio sunlit surface `#0d6e8a` → thermocline `#083b5c` → twilight `#041428` → deep `#020814`; Pacific bluefin metallic navy-blue dorsal `#1e3a5f` → steel-cobalt flank `#3b6998` → bright silver belly `#dbeafe` with golden-yellow finlets `#facc15`; X-Ray glass cyan `#8ae8ff`, warm *rete mirabile* / red muscle `#ff6b35` / `#ff3b5c`, chilled heart `#38bdf8`, hydraulic fin sinuses `#38e8ff`.
- **Composition notes:**
  - **P1 (The Never-Stopping Torpedo):** Sunlit Kuroshio surface shafts, metallic-blue torpedo gliding forward with mouth slightly parted, subtle gill-flow streamlines.
  - **P2 (Hot Engine, Cold Heart):** Descending past the shimmering thermocline (`200 → 550+ m`) in X-Ray: blazing amber-crimson red-muscle core & *rete mirabile* right next to an icy-blue, slow-beating heart.
  - **P3 (Hydraulic Turn & Baitball Burst):** Dynamic banked turn into shimmering Japanese anchovies/sardines; 1st dorsal & pectorals tucked flush, 2nd dorsal & anal fins glowing cyan-stiffened via lymphatic hydraulics.
  - **P4 (The Bounce-Dive Recharge):** Steep upward bounce-dive arc crossing back into warm sunlit Kuroshio water as the heart shifts from icy blue back to `#ff3b5c` crimson.

## 6. Open Questions
- [x] Confirm **Mode 3 label**: `Steady Ram-Cruise` (`15–40 m`, continuous breathing cruise—no static sleep) — *Resolved 2026-12-05 (user confirmed; must explicitly explain how tunas rest/autopilot while swimming continuously).*
- [x] Confirm **Deep mode depth band**: `300–800 m` (honest to *T. orientalis* PSAT/archival biology per C2) rather than `1,000 m` — *Resolved 2026-12-05 (user confirmed).*

---

# Part B — Storyboard Preview (Stage 1b)
## 7. Preview Notes
- [`preview.html`](./preview.html) — started strictly from `plans/FUTURE_EPISODES/preview-base.html` (`~193` lines); keys `1–4` phases, `D` depth zone (`sunlit` / `twilight` / `abyssal`), `X` 5-layer X-Ray, `Z` exclusion-zone overlay, `M` mobile frame (`390×844`).
- **Demonstrates:** 4-phase progression (`sunlit → twilight → sunlit → sunlit`), Tier A Pacific Bluefin Tuna with countershading, golden-yellow finlets, parted ram-ventilation mouth, folding 1st dorsal/pectoral grooves & hydraulic cyan 2nd dorsal/anal fin lock (Phase 3), 5-layer X-Ray (hot amber-crimson *rete mirabile* / red muscle vs. icy-blue chilling heart in Phase 2 → rewarming `#ff3b5c` heart in Phase 4, ram-flow gills, hydraulic fin sinuses, stomach), Tier B Japanese anchovy/sardine baitball & mesopelagic squid, Tier C depth-hazed silhouettes, Tier 4 `THERMAL ENGINE` card rect exclusion, and HUD-safe museum pills.
- **Intentionally omits:** Production physics/dive-state integration, narration audio, and fact-card click modals (reserved for Stage 2).
- **Feedback received & changes made:** Approved as-is by user (2026-12-05).

---

# Part C — Production Spec (Stage 1c, the Stage 2 contract)
_Pending (1c)_

---

# Part D — Verification & Archival Record (Stage 2 → Archival Gate)
_Pending (Stage 2)_
