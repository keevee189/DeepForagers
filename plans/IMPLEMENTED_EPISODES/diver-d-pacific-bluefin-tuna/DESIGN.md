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
| 1b — Storyboard Preview | **Approved** | User, 2026-12-05 | "storyboard approved" | Commit: `219d356` (`preview.html` approved as-is) |
| 1c — Production Spec (Phase 1 complete) | **Approved** | User, 2026-12-05 | "spec approved. Lets commit the design changes" | Locks Phase 1 contract (`diver-d-pacific-bluefin-tuna: 1c approved`) |
| Stage 2 — Implemented (Phase 2) | **Implemented** | Agent, 2026-12-05 | "vamos a implementar!" | Branch `20261205-diver-d-pacific-bluefin-tuna` (local checkpoint commit) |
| Archival | **Archived** | User, 2026-12-05 | "verified , archive it" | Moved to `plans/IMPLEMENTED_EPISODES/diver-d-pacific-bluefin-tuna/` and `plans/IMPLEMENTED_EPISODES/ideas.md` |

- **Slug:** `diver-d-pacific-bluefin-tuna` · **Diver ID (`DiverSpecies`):** `'bluefin_tuna'` · **Branch:** `20261205-diver-d-pacific-bluefin-tuna`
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

## 8. X-Ray Plan
- **Skin Fade & Shell (Layer 1):** Natural metallic-navy/silver skin fades (`1 - 0.74 * xa`) into translucent glass (`rgba(74, 126, 168, 0.24)`) with `rgba(138, 232, 255, 0.78)` radiographic rim around the fusiform torso, lunate caudal fin, finlets, and retracted/erected fins. Nothing drawn at `xrayAlpha <= 0.02`.
- **Thermal Wash (Layer 2):** Low-alpha (`α ≤ 0.24`) radial warm amber-coral wash (`rgba(255, 107, 53, 0.24)`) confined strictly inside the deep red-muscle core, behind the skeleton and organs.
- **Articulated Skeleton (Layer 3):** Ice-white (`rgba(226, 244, 255, 0.60)`) cranium + parted ram-ventilation jaw, flexing segmented vertebral column coupled to live tail-beat phase, rib arches, fin radials, and dashed cyan groove markers (`rgba(138, 232, 255, 0.65)`) where the 1st dorsal and pectoral fins fold flush during bursts/dives.
- **Organs (Layer 4) with canonical colors:**
  - **Deep Red Muscle + *Rete Mirabile* (`#ff6b35` / `#ff3b5c`):** Glowing lateral propulsion core kept up to `+10–20°C` warmer than ambient cold water in large adults (C3).
  - **Gill-Fed Heart + Ventral/Dorsal Aorta (`rgba(244, 63, 94, 0.82)`):** Sits immediately downstream of the gills at ambient water temperature — glows `#38bdf8` icy blue with slow beat when chilled below the thermocline, shifting back to `#ff3b5c` crimson with faster beat on bounce-dive rewarming (C4).
  - **Ram-Ventilation Gills (`#fb7185`):** 4 paired gill arches with animated cyan water-flow streamlines entering the parted mouth 24/7 (C7).
  - **Lymphatic Hydraulic Fin Sinuses (`#38e8ff`):** Vascular sinuses at the base of the **2nd dorsal and anal fins**, brightening and pressurizing during high-G turns while 1st dorsal/pectorals fold into grooves (C5).
  - **Stomach (`#4ade80`):** Fills incrementally as Kuroshio anchovies, sardines, mackerel, and flying squid are captured.
- **Organ pills (5 pills, `≤ 32 chars` each, `drawXrayOrganPills()` + `layoutXrayOrganPills()`):**
  1. `Rete (+10–20°C)` — points to *rete mirabile* / red-muscle core
  2. `Heart (ambient cold)` / `Heart (rewarming)` / `Heart (ram-fed)` — points to gill-fed heart
  3. `Hydraulic 2nd Dorsal` — points to 2nd dorsal lymphatic sinus
  4. `Ram Gills (24/7 swim)` — points to gill arches
  5. `Stomach` — points to stomach

## 9. Callouts & Telemetry Plan
| Tier | Text (≤ 32 chars) | Phase / Mode | Anchor / placement | Notes |
| :--- | :--- | :--- | :--- | :--- |
| 1 — Organ pill | `Rete (+10–20°C)` / `Heart (ambient cold)` / `Hydraulic 2nd Dorsal` / `Ram Gills (24/7 swim)` / `Stomach` | All modes (X-Ray `X`) | `drawXrayOrganPills()` via `layoutXrayOrganPills(pills, W, H, { hud, exclusions })` | `10.5px Nunito`, `18 px` pill height, `≥ 22 px` vertical anti-overlap |
| 2 — Environmental | `Thermocline ~200 m` · `Kuroshio Front • 18–22°C` · `Cavitation limit ~54 km/h` | Typical & Deep | `renderLabelPills()` in HUD-safe band `[topInset + 8, H − bottomInset − 8]` | Never overlaps Mission HUD or Story card |
| 3 — Story-beat badge (`≤ 5 words, < 4 s`) | `24/7 RAM VENTILATION` · `HEART CHILLING — BOUNCE UP` · `HYDRAULIC FIN LOCK` · `HEART REWARMING` | Phase triggers | Top-center HUD-safe (`y ≥ 100 px`, `< 4 s` fade) | Concise visual beat cues |
| 4 — Telemetry / Engine card | `THERMAL ENGINE` (`Muscle +10–20°C`, `Heart: steady/chilling/rewarming`, `2nd Dorsal: LOCKED/CRUISE`, `Swim: 24/7 Ram`) | All modes | Right edge, `144 px` wide; pure `bluefinEngineCardRect(w, h)` passed as `exclusions` | `heartRateMode: 'trend'` in `DIVER_SPECS` (no unverified live bpm); `locomotionLabel: '24/7 Ram Swim'` |

## 10. On-Paper Narration Timing
Hero Divers trigger spoken-cadence naturalist cues (`DIVER_SPECS['bluefin_tuna'].narrationCues`) across launch, descent, X-Ray, hunt, steady ram-cruise, and bounce-dive surfacing. `Est. clip = words ÷ 1.3 words/s`. Every phase window (`~12–20 s` typical diver phase) provides `≥ 3.0 s` headroom over its cue.

| Cue / Phase | Narration text | Words | Est. clip (s) | Phase window (s) | Est. headroom (s) | Claims used (C#) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Launch (`launch`)** | Off Japan's Kuroshio Current, this Pacific bluefin tuna never stops swimming—its parted mouth forces water over its gills twenty-four hours a day. | 22 | 16.9 | ~22 s | ~5.1 s | C1, C7 |
| **Descent / Deep (`deep`)** | Below the thermocline, heat exchangers keep its swimming muscles warm—while its gill-fed heart chills to match the cold water. | 20 | 15.4 | ~20 s | ~4.6 s | C2, C3, C4 |
| **Hunt / Hydraulics (`hunt`)** | It tucks its front fins into body grooves, pumps lymphatic fluid to lock its rear turning fins, and bursts within physical speed limits. | 23 | 17.7 | ~22 s | ~4.3 s | C5, C6 |
| **Steady Ram-Cruise (`sleep` mode)** | Even while resting on autopilot, a bluefin keeps gliding forward—slowing its pace without ever stopping, or it could not breathe. | 21 | 16.2 | ~22 s | ~5.8 s | C7 |
| **Bounce-Dive Surface (`surface`)** | Shooting back into warm Kuroshio surface water rewarms its chilled heart, fueling migrations of over seven thousand kilometers across the Pacific. | 21 | 16.2 | ~22 s | ~5.8 s | C4, C8 |

- **`EPISODE_STORY_CLOCKS` plan:** `N/A — Hero Diver` (uses `DIVER_SPECS['bluefin_tuna']` kinematics and `narrationCues` rather than fixed-clock Rare Ocean Episode chapters).
- **High-speed replay plan:** `N/A — Hero Diver continuous foraging loop` (not a `< 0.5 s` single-strike episode).

## 11. Standards Compliance
For each standard: how the design meets it (in 1c), then ticked in Stage 2 once verified.

### 11.1 Radiographic X-Ray — [`x-ray-spec.md`](../../../rules/standards/x-ray-spec.md)
How the design meets it: 5-layer radiographic glass shell (`1 - 0.74 * xa`, cyan rim), `≤ 0.24 α` warm *rete mirabile* / red-muscle wash behind organs, articulated cranium/spine/ribs/fin radials, connected `#ff3b5c`↔`#38bdf8` gill-fed heart + aorta + ram gills + `#38e8ff` hydraulic fin sinuses + stomach, and 5 HUD-safe museum pills.
- [x] Glass shell + cyan rim: skin fades (`1 - 0.74 * xa`) into translucent glass with `rgba(138, 232, 255, 0.78)` rim — no opaque FLIR skin.
- [x] Articulated skeleton: skull/jaw, segmented spine, ribs, fin/limb bones present and moving with live kinematics.
- [x] Connected organs: iconic `#ff3b5c` heart (shifting `#38bdf8` when chilled) + glow wired into a vessel/aorta; gills present; *rete mirabile* and hydraulic 2nd dorsal/anal sinuses highlighted.
- [x] Consistent color semantics: crimson → icy blue for cold-chilled heart; thermal washes low-alpha (`≤ 0.24`) behind organs.
- [x] Biological completeness: no more than 50% of the body left blank in X-Ray.
- [x] Museum-diagram organ pills: `10.5px Nunito` dark-navy pills, colored `1px` border, dotted leaders, pinpoint dots, safe HUD margins, vertical anti-overlap.
- [x] Natural view unaffected: X-Ray off restores the exact natural creature; nothing drawn at `xrayAlpha <= 0.02`.
- [x] 2× Inspect Zoom: paused + X-Ray + hover eases hero to `2×` around inspected point (Hero Diver inspect / `hoverHalo` + `hitTestEnvelope`).

### 11.2 On-Canvas Callouts — [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md)
How the design meets it: All on-canvas text uses the 4 tiers via `drawXrayOrganPills()` / `renderLabelPills()`, `Nunito`/`Outfit` fonts, `layoutXrayOrganPills()` with measured `HudLayout` + `bluefinEngineCardRect(w, h)` as `exclusions` (no full-height `rightMargin` strip).
- [x] Every on-canvas message belongs to one of the 4 tiers (no ad-hoc prose banners).
- [x] Shared helpers used: `renderLabelPills()` / `drawXrayOrganPills()`.
- [x] Zero ad-hoc X-Ray banners or unboxed floating vitals; no Story Dock duplication; pills `≤ 32` chars.
- [x] Bundled fonts only (`Nunito` / `Outfit`).
- [x] Live-HUD clearance via the shared `layoutXrayOrganPills()` (`ts/render/hudLayout.ts`): pill box in `[topInset + 8, H − bottomInset − 8]`, pushed ≥ 8 px out of side cards / FAB / Tier 4 rects, `≥ 22 px` anti-overlap, never drawn under HUD; Tier 2–3 also clear the live HUD; pills always upright.
- [x] Tier 4 rect helper: `bluefinEngineCardRect(w, h)` passed as `exclusions` (no full-height `rightMargin`).
- [x] Safe margins verified at `1280×800`, `768×1024` and `390×844`, in every phase.
- [x] Pill-layout invariants green in `tests/simulation.test.ts`.

### 11.3 Pacing & Continuity — [`episode-pacing-and-continuity-spec.md`](../../../rules/standards/episode-pacing-and-continuity-spec.md)
How the design meets it: Hero Diver `narrationCues` have `≥ 4.3 s` estimated headroom (§10); continuous `state.time`-driven tail beat, ram-ventilation gill shimmer, baitball swirl, and bounce-dive kinematics ensure zero stalls with or without voice and $C^0$ continuity across all state transitions.
- [x] Headroom: every narration cue `≥ 3.0 s` within its phase window (`tests/narration.test.ts` + `tests/trajectory.test.ts`).
- [x] Story clock: `N/A — Hero Diver` (uses `DIVER_SPECS['bluefin_tuna']` kinematics rather than `EPISODE_STORY_CLOCKS`).
- [x] Fluid with and without voice: completes dive cycles with `narratorBusy` false/true with zero stalls at `1×`.
- [x] Living motion driven by `state.time` (no frozen ocean on holds).
- [x] $C^0$ continuity: zero position/depth/pitch/morph jumps at every phase transition (`tests/simulation.test.ts`).

### 11.4 High-Speed Replay — [`high-speed-replay-spec.md`](../../../rules/standards/high-speed-replay-spec.md)
Applies? `N/A — Hero Diver continuous foraging loop (no sub-0.5 s single-strike episode beat).`

### 11.5 Platform & UX — [`episode-platform-and-ux-spec.md`](../../../rules/standards/episode-platform-and-ux-spec.md)
How the design meets it (Hero Diver platform parity):
- **Registry & Types:** Add `'bluefin_tuna'` to `DiverSpecies` (`ts/types.ts`), extend `DiverSpec.region` to include `'north_pacific'`, and register `DIVER_SPECS['bluefin_tuna']` in `DIVER_ORDER` / `VALID_DIVER_SPECIES` (`ts/divers.ts`).
- **Atlas Pin & Clusters:** `GeoLocation`: `name: 'Kuroshio Current, Off Japan'`, `region: 'Northwest Pacific'`, `lat: 34.0`, `lon: 140.0`, `targetZoom: 2.6`, `whyHere: '...'`. In `ts/atlasMap.ts`, `classifyAtlasCluster(34.0, 140.0)` returns `null` (standalone World-View pin off Japan) and `classifyAtlasMacroRegion(34.0, 140.0)` returns `'indo_pacific'` (narrow viewport).
- **3 Mode Labels:** `typical: 'Kuroshio Hunt (0–250m)'`, `deep: 'Cold-Heart Bounce (300–800m)'`, `sleep: 'Steady Ram-Cruise (15–40m)'`.
- **Gemini Context (`ts/chatContext.ts`):** Automatic Hero Diver context via `VALID_DIVER_SPECIES` + `DIVER_SPECS['bluefin_tuna']` + 3 starter chips.
- **Ocean Reel:** Hero Diver showcase clip in `SCREENSAVER_DIVER_CLIPS.bluefin_tuna`.
- [x] Diver registered in `DiverSpecies`, `DIVER_ORDER`, `VALID_DIVER_SPECIES`, and `DIVER_SPECS`. *Code: tests.*
- [x] Atlas pin (`34.0°N, 140.0°E`, Kuroshio Current, Off Japan) registered and tested (`classifyAtlasCluster` standalone / `classifyAtlasMacroRegion` `'indo_pacific'`). *Code: tests. UI: pin appears and fly-to lands on it.*
- [x] Story Dock beats + Story Archive → Gemini Dive Story Log. *UI: watch beats archive; open the log.*
- [x] Gemini: `VALID_DIVER_SPECIES` + 3 starter chips + bioCard. *Code. UI: chips shown.*
- [x] Controls parity: `Space`, `R`, `X`, `1× / 1.5× / 2×`, `E`, live Mission HUD telemetry (`heartRateMode: 'trend'`, `locomotionLabel: '24/7 Ram Swim'`). *UI: keys and touch.*
- [x] Prey species & clickable fact cards: Japanese Anchovy, Japanese Sardine, Chub Mackerel, Japanese Flying Squid. *UI: click targets.*
- [x] Ocean Reel clip registered and plays cleanly. *Code: tests. UI: `V` reel.*

### 11.6 Dimensional Rendering — [`dimensional-rendering-spec.md`](../../../rules/standards/dimensional-rendering-spec.md)
How the design meets it:
- **Tier A Hero (`bluefin_tuna`):** Metallic-navy dorsal (`#1e3a5f`) → steel-cobalt flank (`#3b6998`) → silver belly (`#dbeafe`) countershading, top-down rim highlight, golden-yellow finlets (`#facc15`), near/far pectoral fins (folding into grooves), eye specular, parted ram-ventilation mouth, and cyan-highlighted hydraulic 2nd dorsal/anal fins. `baseScale` + `mobileScale` (`< 640 px`) to prevent mobile clipping.
- **Tier B Supporting:** Japanese anchovy/sardine/mackerel schools and mesopelagic Japanese flying squid.
- **Tier C Background:** Depth-hazed distant pelagic silhouettes.
- **Scene Depth:** Kuroshio sunlit water column with shafts + waterline reflection band; smooth transition into twilight (`300–800 m`) with marine snow (no fake sun in dark zones).
- [x] Tier map: each actor listed with its tier (A Hero / B Supporting / C Background).
- [x] Tier A hero: form shading, highlight/rim light, finlets/markings, near/far pectorals, eye specular.
- [x] Tier B supporting actors: body shading plus back/front layering for schools; individuals visible against water.
- [x] Tier C background: depth haze.
- [x] Scene depth: water depth gradient, light shafts in sunlit scenes, waterline reflection band; twilight uses ambient/marine snow.
- [x] Readability: clear silhouettes at `1280×800` and `390×844`.
- [x] One consistent light source for all highlights and shafts.
- [x] X-Ray compatible: shading fades (`1 - 0.74 * xa`); X-Ray off restores exact natural view.
- [x] Performance: shared gradients / clean draw paths.
- [x] Hero framing & viewport-aware zoom: `baseScale` + `mobileScale` (`< 640 px`).
- [x] Vivid & accurate feeding animation: banked hydraulic-fin turn into prey with jaw opening and prey capture.

### 11.7 Episode Soundscape — [`episode-soundscape-spec.md`](../../../rules/standards/episode-soundscape-spec.md)
How the design meets it: Hero Diver soundscape uses `surface_waves` / `open_pelagic` habitat bed gliding smoothly into `twilight` below `200 m`, plus subtle hydrodynamic surge/burst water cues (`playBluefinHydraulicBurst`, no made-up fish vocalizations, per Science Claims Table).
- [x] Habitat bed glides smoothly with depth (`surface_waves` / `open_pelagic` → `twilight`).
- [x] Gap & mix budget respected (quiet ambient/movement cues only; no made-up fish calls).

---

# Part D — Verification & Archival Record (Stage 2 → Archival Gate)

## 12. Verification Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | **PASS** (347/347, 0 fail) | 2026-12-05 | All 51 suites green including `narration.test.ts`, `trajectory.test.ts`, `soundscape.test.ts`, `standards-sync.test.ts` |
| Live browser check (deep links, `Esc`, Back/Forward, zero console errors) | **PASS** | 2026-12-05 | Verified at `http://localhost:8123` (`1280×800` & `390×844`); `THERMAL ENGINE` card clears right-side HUD & mobile popups; zero console/network errors |
| `/check-code 20261205` | **PASS** | 2026-12-05 | Reviewed `8b2f3f1..e428cdd`; Must-Fix: 0 (re-check verified continuous subsurface swimming at `e428cdd`); deferred: none |
| `/check-ui plans/FUTURE_EPISODES/diver-d-pacific-bluefin-tuna 20261205 http://localhost:8123/?diver=bluefin_tuna&mode=deep&xray=1` | **PASS** | 2026-12-05 | Reviewed `8b2f3f1..e428cdd` (`1280×800` & `390×844`, `deep` & `sleep`); 0 console/network errors; Must-Fix: 0 (subsurface `18 m` start, continuous forward swim, `14–16 m` rewarm completion without surfacing/splashing) |
| Shipped narration/callouts/telemetry match §4 claims table | **PASS** | 2026-12-05 | C1–C8 wording, cavitation limit (`36–54 km/h`), thermocline (`~200 m`), and 24/7 ram-cruise match §4 |
| All §11 checkboxes ticked (or `N/A` with reason) | **PASS** | 2026-12-05 | All applicable §11.1–11.7 items verified and ticked |

## 13. Post-Implementation Findings
| Finding | Source (audit / grill / user) | Resolution | Status |
| :--- | :--- | :--- | :--- |
| | | | |
