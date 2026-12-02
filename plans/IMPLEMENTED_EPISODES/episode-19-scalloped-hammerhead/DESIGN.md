# Episode 19: Scalloped Hammerhead Shark (*Sphyrna lewini*) — "The Breath-Holding Shark"

> **Status:** `Implemented`
> **Episode ID:** `'hammerhead_breath_hold'`
> **Location:** Oahu Seamounts, Hawaii (`21.4°N, 157.8°W` • Central Pacific)
> **Depth & Environment:** `0 → 800 m` (`1 → 81 atm`, `26.0°C → 4.8°C` tropical thermocline)
> **Duration:** `~112 s` across 4 chapters (`EPISODE_STORY_CLOCKS` with `≥ 3.0 s` narration headroom)
> **Interactive Storyboard:** [preview.html](./preview.html) • **Backlog Index:** [ideas.md](../ideas.md)

---

## 1. Scientific Foundation & First-Principles Invariants

Grounded in Royer et al. (*Science*, 2023 — *"Breath holding as a thermoregulation strategy in the deep-diving scalloped hammerhead shark"*):

1. **Why a Fish Holds Its Breath Underwater:**
   - Scalloped hammerheads are **ectotherms** (cold-blooded) living in warm `~26°C` tropical surface waters that make repeated nocturnal dives to `800–1,000 m` (`4–5°C`) to hunt deep-sea squid.
   - Fish gills are high-surface-area countercurrent exchangers. Pumping `5°C` seawater across open gills would chill the shark's blood and shut down its muscles and brain within minutes.
   - Just before plunging past the warm mixed layer, the shark **clamps its 5 gill slits shut**, halting ram ventilation to seal its warm `~26°C` blood inside its muscular core like a vacuum thermos.
2. **The Counterintuitive "Coldest on the Way Up" Signature:**
   - Throughout the deep plunge and `800 m` bottom hunt (`~17 min` real dive), muscle core temperature stays remarkably stable (`< 0.1°C/min` drift, holding `~+20°C` above ambient `4.8°C` water).
   - Around **`~290 m` on the ascent**, declining oxygen forces the shark to **open its gills** while still in cold `~11.5°C` water—triggering a sudden **`~2.8°C` core-temperature drop on the way *up*** before it reaches the warm `26°C` surface layer to recharge.
3. **Strict Domain Accuracy (No Mammal / Sonar Myths):**
   - **No lungs, no bends, no lung-collapse freefall:** Hammerheads have no lungs and no swim bladder; they remain negatively buoyant at all depths, generating hydrodynamic lift via pectoral fins and the flattened **cephalofoil** (hammer head) plus an oily liver.
   - **Short-range electroreception (`< 1 m`):** The **Ampullae of Lorenzini** across the cephalofoil detect `~5 nV/cm` bioelectric fields only within **`~30–100 cm`**. Never render them as long-range sonar beams. Long-range acquisition at `800 m` uses **bioluminescence + lateral-line wakes**, followed by a close-range (`< 1 m`) yawing cephalofoil electro-sweep right before the strike.
   - **Vision accuracy:** Hammerheads have a **360° vertical panoramic visual field** and a wide **forward binocular overlap (`~42°`)**, not "360° binocular vision."
4. **High-Speed Forensic Replay Exemption (`high-speed-replay-spec.md`):**
   - **Exempt.** The headline science is multi-minute thermal breath-holding, the `290 m` ascent chill, and close-range electro-sweeping—not a sub-`0.5 s` ballistic cavitation strike.

---

## 2. 4-Chapter Story Arc & $C^0$ Continuity Plan

```mermaid
flowchart LR
    C1["Ch 1: Seamount School\n0–26 s • 15–45 m • 26.0°C\nGills OPEN • Core 26.2°C\nBreaks from warm school at dusk"]
    C2["Ch 2: The Living Thermos\n26–54 s • 45→800 m • 26→4.8°C\nGills SEALED at ~90 m\nCore stays ~25.4°C (+20.6°C)"]
    C3["Ch 3: Midnight Electro-Sweep\n54–84 s • 780–800 m • 4.8°C\nSpots squid bioluminescence\nClose-range (<1 m) hammer sweep"]
    C4["Ch 4: Ascent Chill & Recharge\n84–112 s • 800→25 m • 4.8→26°C\nGills OPEN at ~290 m (11.5°C)\nCore dips -2.8°C on the way UP!"]

    C1 --> C2 --> C3 --> C4
```

| Chapter | Story Window | Depth (`m`) | Water `T` | Core `T` | Gill State | O₂ Store | Visual & Physics Beat |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Ch 1** | `0–26 s` | `18 → 45 m` | `26.0°C` | `26.2°C` | `OPEN` | `100%` | Sunlit turquoise Oahu seamount crest; school of hammerheads cruising; hero pitches downward into dusk drop-off. |
| **Ch 2** | `26–54 s` | `45 → 800 m` | `26.0 → 4.8°C` | `26.2 → 25.3°C` | `SEALED` (`>90 m`) | `100 → 58%` | Crosses shimmering tropical thermocline (`100–250 m`); clamps 5 gill slits shut; heart slows (`44 → 18 bpm`); warm core defies `4.8°C` abyss. |
| **Ch 3** | `54–84 s` | `800 ↔ 780 m` | `4.8°C` | `25.3 → 24.7°C` | `SEALED` | `58 → 26%` | Pitch-black midnight zone; deep-sea jewel squid pulses cyan-violet bioluminescence; hammerhead closes to `< 1 m` and sweeps cephalofoil to lock micro-volt electric field and strike. |
| **Ch 4** | `84–112 s` | `780 → 25 m` | `4.8 → 26.0°C` | `24.7 → 21.8 → 25.4°C` | `OPEN` (`290 m`) | `26 → 22 → 100%` | Powers upward; at `290 m` (`11.5°C`), low O₂ forces gills open—triggering the iconic `-2.8°C` core chill on ascent before surfacing into `26°C` sunbeams to warm up. |

- **$C^0$ Continuity Guarantee:** Depth, shark `(cx, cy)`, body `pitchRad`, `gillOpenAmount ∈ [0, 1]`, `yawSweepRad`, `squidDistM`, `coreTempC`, `oxygenPct`, and `electroSweepAmp` all evaluate from continuous piecewise smoothstep curves (`evaluateHammerheadState(storyT)`). Both the side-profile main stage and the synchronized top-down dorsal inset read from this exact same state (1:1 sync, zero drift). All ambient motion (tail undulation, school drift, caustic shafts, plankton motes, heart pulse) is driven by `state.time` so boundary holds never freeze the ocean (`episode-pacing-and-continuity-spec.md`).

---

## 3. Visual Palette & Spatial Layout

### Color Tokens
- **Ch 1 Sunlit Seamount (`0–45 m`):** Top `#0e6b8a` → Mid `#08405c` → Seamount basalt `#0a2538`, warm dusk sunbeams `rgba(255, 224, 150, 0.16)`.
- **Ch 2 Thermocline Descent (`45–800 m`):** Indigo `#062442` → Abyssal `#020a18`, thermocline shimmer ribbon `rgba(56, 224, 255, 0.24)` at `100–250 m`.
- **Ch 3 Midnight Zone (`800 m`):** Deep `#020712`, squid bioluminescence `#5ce1ff` / `#a78bfa`, close-range (`< 1 m`) electro-field arcs `rgba(250, 204, 21, 0.72)` & `rgba(56, 232, 255, 0.65)`.
- **Hero Shark Natural Coat:** Bronze-olive dorsal `#5d6b66` → slate flank `#7c8b8d` → silver-white belly `#d8e2e6`, distinct scalloped cephalofoil notch profile and tall falcate first dorsal fin.

### Dual-View Synchronized Stage (Anatomically Honest Side + Top-Down Inset)
- **Main Stage — True Side Profile:** Renders *Sphyrna lewini* in an authentic lateral silhouette (flattened horizontal cephalofoil edge protruding forward with the near-lobe eye at the lateral rim, tall falcate first dorsal fin, heterocercal caudal fin, and **5 crisp gill slits** on the flank that visibly clamp shut in Ch 2–3 and open at `290 m` in Ch 4). Avoids any rotated "Picasso" vertical hammer pasted onto a side body.
- **Synchronized Top-Down Dorsal Inset (`144 × 152 px`):** Stacked `10 px` directly beneath the `THERMAL THERMOS` card in the same right-edge column (`x = W - 158`, `y = 334 → 486`), preserving `rightMargin = 168 px` so the main vertical dive stage and Tier 1 X-Ray pills stay completely unobstructed (auto-hidden when viewport width `< 700 px` or height `< 620 px`).
- **1:1 State Sync (Zero Drift):** Both views evaluate from the exact same pure simulation state (`swimPhase`, `yawSweepRad`, `gillOpenAmount`, `xrayAlpha`, `squidDistM`, `coreTempC`, `chillDip`):
  - Showcases the authentic **scalloped T-bar cephalofoil** and lateral head-sweep (`±15–20°` yaw) that would otherwise move along the camera axis in side view.
  - Visualizes the **`~42°` forward binocular overlap cone** and Ch 3's **`< 1 m` Ampullae of Lorenzini electro-lock** onto the bioluminescent jewel squid directly ahead of the hammer.
  - Mirrors **X-Ray (`X`)** live: displays the T-shaped cephalofoil cartilage, leading-edge electro-pores, and **both left & right 5-gill banks** sealing shut in Ch 2–3 and flashing icy cyan simultaneously at `290 m` in Ch 4.

### HUD & Telemetry Safe Zones (`canvas-callouts-spec.md`)
- **Top Nav Exclusion:** `y < 92 px` (zero pills or labels).
- **Bottom Story Dock Exclusion:** `y > height - 134 px`.
- **Right-Edge Stacked Column (`rightMargin = 168 px`):**
  1. **Tier 4 Telemetry Card (`THERMAL THERMOS`, `144 × 228 px`, `y = 96 → 324`):** Rounded glass card (`rgba(4, 12, 28, 0.78)`, `14 px` radius), docked `14 px` from right edge. Displays live **Core `T`** (`#fb7185` / `#ffd166`), **Water `T`** (`#38bdf8`), **`ΔT` Insulation Badge** (`+20.6°C`), **Gill State** (`OPEN` / `SEALED`), **O₂ Bar**, and a mini **Core-Temp Sparkline** highlighting the `290 m` ascent chill dip.
  2. **Synchronized Top-Down Dorsal Inset (`TOP-DOWN · HAMMER`, `144 × 152 px`, `y = 334 → 486`):** Matching rounded glass card directly underneath, leaving `≥ 100 px` clearance above the bottom story dock on `720 px+` viewports. Pass `rightMargin = 168 px` into `drawXrayOrganPills()`.

---

## 4. Radiographic X-Ray (`X`) Design (`x-ray-spec.md`)

Strictly follows the **5-Layer Radiographic Glass Stack** (never opaque FLIR):

1. **Layer 1 — Translucent Cyan Glass Shell:** Natural bronze-olive skin fades (`1 - 0.74·xa`) into translucent blue-glass (`rgba(74, 126, 168, 0.24)`) with crisp `rgba(138, 232, 255, 0.78)` radiographic contour rim around body, falcate dorsal fin, heterocercal tail, pectorals, and scalloped cephalofoil.
2. **Layer 2 — Low-Alpha Inner Core Thermal Wash (`≤ 0.26 α`):** Soft radial warm coral-amber wash (`rgba(255, 118, 92, 0.24)`) confined *inside* the muscular trunk while gills are sealed—cooling visibly to pale violet-blue (`rgba(96, 178, 255, 0.22)`) during the `290 m` ascent chill when cold water enters the open gills.
3. **Layer 3 — Articulated Cartilaginous Skeleton:** Ice-white `rgba(226, 244, 255, 0.58)` segmented vertebral column flexing with tail undulation, side-profile chondrocranium + articulated jaw & fin radials on the main stage, plus the full **T-shaped cephalofoil cartilage struts** in the synchronized Top-Down Inset.
4. **Layer 4 — Connected Functional Organ Systems:**
   - **Heart (`#ff3b5c`):** Iconic pulsing silhouette wired via **ventral/dorsal aorta** (`rgba(244, 63, 94, 0.82)`) to the gills, brain, and red-muscle core; rate slows `44 → 18 bpm` during deep breath-hold.
   - **5 Paired Gill Arches (Side Flank + L/R Top-Down Banks):** Warm coral `#fb7185` when open in `26°C` water → **sealed dark-gold/cyan locked slits** during breath-hold → **icy cyan `#38bdf8`** flash simultaneously on both flanks at `290 m` when opening in `11.5°C` water!
   - **Myoglobin / Red Swimming Muscle (`#9f1239`):** Warm lateral propulsion band shifting slightly plum as O₂ drops `100% → 22%`.
   - **Oily Liver (`#facc15` translucent lobe):** Buoyancy organ (explicitly showing *no lungs / no swim bladder*).
   - **Ampullae of Lorenzini (`#38e8ff` / `#fde047`):** Dotted electroreceptor pore network along the cephalofoil leading edge, emitting **short-range (`< 1 m`) micro-volt dipole arcs** only when sweeping near the squid in Ch 3.
5. **Layer 5 — Upright Museum-Diagram Organ Pills (`drawXrayOrganPills`):**
   - `700 10.5px Nunito`, `18 px` dark-navy pills, `1 px` organ-matched border, `[3, 3.5]` dashed leaders, `2.5 px` pinpoint dots, clamped to `y ∈ [92, h - 134]` and `x ≤ w - 168`, with `≥ 22 px` vertical relaxation:
     - `Gills: SEALED • Thermos` (or `Gills: OPEN • 11.5°C Chill!`)
     - `Core: 25.4°C (+20.6°C)`
     - `♥ 18 bpm • O₂ 58%`
     - `Electro-Pores (<1 m)`

---

## 5. Planned Stage 2 File Mapping (Not Touched in Stage 1)

- `ts/types.ts`: Add `'hammerhead_breath_hold'` to `RareEpisodeId` + `HammerheadEpisodeState` interface.
- `ts/episodes.ts`: Pure thermal/oxygen/gill model (`computeHammerheadWaterTempC`, `evaluateHammerheadState`), `createHammerheadEpisodeState`, `stepHammerheadEpisode`, `EPISODE_CATALOG` & `EPISODE_STORY_CLOCKS` entries, and 12 chapter-synced spotlights.
- `ts/render/episodes.ts` & `ts/renderer.ts`: `drawHammerheadEpisode` (true side-profile hero), `drawHammerheadDorsalInset` (synchronized top-down T-bar inset stacked beneath Thermal Thermos), 5-layer X-Ray cutaway + `drawXrayOrganPills`, Tier 4 Thermal Thermos & Sparkline card, 4 clickable targets (`hammerhead_hero`, `hammerhead_cephalofoil`, `hammerhead_gills`, `hammerhead_squid`), and mini-portraits.
- `ts/audio.ts`, `ts/narrator.ts`, `ts/content.ts`, `ts/chatContext.ts`, `ts/simEngine.ts`, `ts/app.ts`, `ts/ui/controllers.ts`: Deep seamount acoustics, 4 documentary narration cues (`hammerhead_breath_hold_ch0`–`ch3`), Gemini context & starter chips, Expedition Atlas pin (`21.4°N, 157.8°W`).
- `tests/simulation.test.ts` & `tests/narration.test.ts`: $C^0$ seam continuity, `290 m` ascent-chill invariant (`coreTemp` drops *more* after gill opening than during `800 m` hold), pill-layout clearance, and `≥ 3.0 s` narration headroom.
