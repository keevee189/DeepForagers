# Design Document — Episode 18: Marbled Electric Ray ("The 200-Volt Living Battery")

> **Idea ID:** `episode-18-marbled-electric-ray` · **Code ID:** `electric_ray_battery`  
> **Status:** `Implemented`  
> **Interactive Visual Storyboard:** [preview.html](./preview.html)  
> **Category:** Rare Ocean Episode (Euro-African Atlantic / Mediterranean Bioelectricity)  
> **Standards Enforced:** [x-ray-spec.md](../../../../rules/standards/x-ray-spec.md) · [canvas-callouts-spec.md](../../../../rules/standards/canvas-callouts-spec.md) · [episode-pacing-and-continuity-spec.md](../../../../rules/standards/episode-pacing-and-continuity-spec.md) · [high-speed-replay-spec.md](../../../../rules/standards/high-speed-replay-spec.md)

---

## 0. Story in One Breath

**Buried invisibly beneath golden Sicilian sand, a Marbled Electric Ray (*Torpedo marmorata*) turns 500 columns of modified muscle cells into a living 200-volt battery.** Breathing clean overlying Mediterranean seawater through twin dorsal spiracles, the ray detects the faint **`15 µV`** bioelectric heartbeat of a passing red mullet (*Mullus barbatus*) with its snout **Ampullae of Lorenzini**. As the prey hovers overhead, paired kidney-shaped electric organs charge to **`100%`** while fatty connective tissue shields the ray's own brain. Then time splits into a **4-beat forensic replay**: first the unfiltered **`1.0×` real-speed** sand-burst ambush (`0.35 s`), then **`↺ Rewind`**, then **`↺ 25× Slow-Mo Replay`** showing one synchronous **electric-lobe** nerve command firing all **`~400–500` stacked electrocytes in series** per column—unleashing **`200 V`** at **`200+ Hz`** in glowing ventral-to-dorsal seawater dipole loops. Finally, the ray swallows the immobilized mullet whole, recharges its ion-pump membranes to `100%`, and flutters a fresh sand cloak overhead as a Mediterranean rainbow wrasse glides past.

---

## 1. Location — Aci Trezza & Cyclops Coast, Sicily (`37.5°N, 15.2°E`)

| Field | Value |
| :--- | :--- |
| **Pin** | `37.5°N, 15.2°E` — Aci Trezza & Cyclops Coast, Eastern Sicily, Mediterranean Sea |
| **Region** | Euro-African Atlantic / Mediterranean |
| **Depth & Water** | `8–20 m` (canonical `12 m`, `2.2 atm`), `19.0°C` sunlit coastal Mediterranean volcanic sand flats bordered by *Posidonia oceanica* seagrass & basalt stacks |
| **Atlas Impact** | Lights up the Euro-African Atlantic / Mediterranean region with a completely distinct bioelectric ambush physics exhibit. |

---

## 2. Scientific & First-Principles Audit

| Phenomenon / Metric | Value Used | Biological / Physical Mechanism |
| :--- | :--- | :--- |
| **Paired Electric Organs** | `~500` hexagonal columns × `~400–500` stacked electrocytes | Modified branchial jaw muscles wired **in series** within each column (summing `~0.15 V` cell potentials to `~200 V`) and **in parallel** across columns for high amperage in conductive seawater. |
| **Peak Discharge & Rate** | `~200 V`, `~200–215 Hz` EOD volley | High-frequency tetanic pulse train locks prey neuromuscular junctions almost instantaneously. |
| **Electroreception** | `~15 µV` threshold | Gel-filled **Ampullae of Lorenzini** along the snout detect prey gill/cardiac potentials even through sand. |
| **Self-Protection** | Fatty connective tissue sheath | High-resistance adipose/connective insulation around the cranium & spinal cord diverts current safely into seawater rather than the ray's own CNS. |
| **Sand-Cloak Respiration** | Twin dorsal spiracles | One-way valves behind the eyes pump clean water down over 5 pairs of ventral gill arches while buried flush under sand. |

---

## 3. Visual System & 5-Layer Radiographic X-Ray (`X`)

- **Natural Exterior (`1 - 0.74 · xa`):** Marbled ochre-amber dorsal pectoral disc (`#c8a368 / #9d7643`) with dark umber rosettes (`#543418`), fluttering disc rim, thick tail with 2 dorsal fins, dorsal eyes + pulsing spiracles, and dynamic sand cloak + explosive sand burst particles.
- **Layer 1 (Cyan Glass Hull):** Translucent cyan glass (`rgba(72, 128, 168, 0.24)`) + crisp `2 px` contour rim (`rgba(138, 232, 255, 0.78)`).
- **Layer 2 (Localized Charge Glow):** Low-alpha (`≤ 0.28`) warm gold charge wash strictly inside the paired kidney-shaped electric organs.
- **Layer 3 (Articulated Cartilage Skeleton):** Ice-white chondrocranium, segmented vertebral spine curving into the tail, radiating pectoral disc radials, and brain-insulation sheath contour.
- **Layer 4 (Connected Organs):** `#38e8ff` snout Ampullae of Lorenzini, `#f472b6` rose-pink Electric Lobe + 4 paired `#fde047` electromotor nerves, stacked hexagonal electrocyte columns in both kidney organs, 5 `#38bdf8` gill arches, pulsing `#ff3b5c` heart wired into dorsal aorta, and `#4ade80` spiral-valve stomach filling live in Ch 4.
- **Layer 5 (Museum Organ Pills):** 5 upright `700 10.5px Nunito` pills via `drawXrayOrganPills(..., { rightMargin: 180 })`, staying cleanly clear of the `154 px` right-edge **Bioelectric Scope** Tier 4 card.

---

## 4. 4-Chapter Story Arc & Interactivity

- **Story Clock (`EPISODE_STORY_CLOCKS.electric_ray_battery`):** `elapsedKnots: [0, 32, 66, 100, 132]`, `storyKnots: [0, 24, 48, 72, 96]`.
- **Ch 1 (`0–24 s` story / `0–32 s` real):** *Sand Cloak & 15 µV Sense* — Buried ray breathes through spiracles and locks onto approaching red mullet.
- **Ch 2 (`24–48 s` story / `32–66 s` real):** *The 500-Cell Series Battery* — Electric organs charge to `100%` behind the fatty brain shield.
- **Ch 3 (`48–72 s` story / `66–100 s` real):** *200-Volt Ambush & Replay* — Shared pure evaluator `evaluateElectricRayDischarge(strikeU)` drives Beat 3a (`1.0×` real-speed `0.35 s` ambush), Beat 3b (`↺ Rewind`), Beat 3c (`↺ 25× Slow-Mo Replay` with `200 V • 200 Hz` dipole arcs), and Beat 3d (live settle).
- **Ch 4 (`72–96 s` story / `100–132 s` real):** *Swallow, Recharge & Vanish* — Ray settles over paralyzed mullet, swallows whole (`stomachFill → 94%`), recharges electrocytes to `100%`, and restores its sand cloak while a Mediterranean rainbow wrasse cruises overhead.
- **4 Clickable Targets (`EpisodeFeatureId`):** `electric_ray_organs`, `electric_ray_lorenzini`, `electric_ray_dipole`, `electric_ray_spiracles`.
- **12 Spotlights:** `ray_sicily_seabed`, `ray_sand_cloak`, `ray_lorenzini_sense`, `ray_electric_organs`, `ray_series_stack`, `ray_insulation_shield`, `ray_real_speed_shock`, `ray_sync_command`, `ray_200v_dipole`, `ray_whole_swallow`, `ray_battery_recharge`, `ray_camouflage_reset`.
