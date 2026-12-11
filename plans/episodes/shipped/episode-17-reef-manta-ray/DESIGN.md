# Design Document — Episode 17: Reef Manta Ray ("The Ricochet Cyclone")

> **Idea ID:** `episode-17-reef-manta-ray` · **Code ID:** `manta_ricochet`  
> **Status:** `Implemented` *(Taxonomy: `Exploring` | `Approved` | `Parked` | `Implemented`)*  
> **Category:** Rare Ocean Episode (Wave 2 — Tropical Indian Ocean Hydrodynamics)  
> **Interactive Visual Storyboard:** [preview.html](./preview.html)  
> **Backlog Reference:** [ideas.md — Episode 17](../ideas.md)

---

## 0. Story in One Breath

**Inside a dead-end coral reef cul-de-sac in the Maldives, lunar spring tides trap a glowing river of microscopic plankton—and Reef Manta Rays harvest it with barrel-roll backflips, a living cyclone herding wall, and a filter that never clogs.** During the southwest monsoon at **Hanifaru Bay** (`6–14 m`, `28°C`), rich oceanic currents surge over the outer reef lip and pile zooplankton into a dense sunlit ribbon. A `4.2 m`-wingspan **Reef Manta Ray** (*Mobula alfredi*) glides in with its front **cephalic lobes** rolled tight to cut drag, then unfurls them into a wide funnel and pitches into continuous **`360°` vertical barrel-roll backflips** to stay inside the richest cloud. Inside its gaping mouth, **Radiographic X-Ray (`X`)** and a live **Ricochet Cross-Section** reveal the real hydrodynamic breakthrough: mantas do **not** filter with a clogging sieve. Parallel, wing-shaped **gill filter lobes** (`~0.5 mm` gaps) force low-inertia seawater to bend sharply out the 5 gill slits—spinning up tiny **micro-vortices**—while denser zooplankton particles (`0.15–1.5 mm`) carry forward momentum and **ricochet like pinballs** straight down into the throat at **`0%` clog**. Finally, companion mantas link nose-to-tail into a drafting chain that curves into Hanifaru Bay's iconic **spiral feeding cyclone**, forming a living herding wall around the trapped plankton column before gliding away as the tide turns.

**Why it works as a story:** it is DeepForagers' **first Tropical Indian Ocean pin** (`5.17°N, 73.15°E`), our **first cartilaginous ray Radiographic X-Ray (`X`)** (showing calcified pectoral wing radials, 5 paired branchial arches, and a 2-chambered elasmobranch heart), and a direct physical counterpoint to both **Episode 10 (Giant Larvacean — clogging mucus sieve)** and **Episode 11 (Blue Whale — batch-gulp baleen)** by showcasing continuous, zero-clog **ricochet separation**.

---

## 1. Location — Hanifaru Bay, Baa Atoll, Maldives

| Field | Value |
| :--- | :--- |
| **Pin** | `5.17°N, 73.15°E` — Hanifaru Bay UNESCO Biosphere Reserve, Baa Atoll, Maldives |
| **Region** | Tropical Indian Ocean |
| **Season** | Southwest Monsoon (`May–November`), peaking during lunar spring tides |
| **Depth & Water** | `2–18 m` (canonical stage `8 m`, `1.8 atm`), warm `~28°C` sunlit turquoise-to-indigo water over a shallow coral reef cul-de-sac lip |
| **Why here** | Hanifaru Bay is a narrow `~1,300 m × 600 m` blind reef funnel. Lunar spring tides push monsoon currents over the outer coral lip and trap massive zooplankton blooms inside the cul-de-sac—drawing up to 50–200+ Reef Manta Rays (*Mobula alfredi*) into synchronized chain and cyclone feeding. |
| **Atlas impact** | **First Tropical Indian Ocean pin (`0 → 1`).** Sits `>4,500 km` north-northeast of Cape Gannet (`31.6°S, 29.6°E`) and `>5,400 km` west of Pescador Island (`9.9°N, 123.3°E`), filling a major global gap on the Expedition Atlas. |

---

## 2. Scientific & First-Principles Audit

- **Authentic Species Choice (*Mobula alfredi*, not *M. birostris*)**:
  - While popular accounts often conflate Maldives cyclone feeders with the `7 m` Giant Oceanic Manta (*Mobula birostris*), Hanifaru Bay's famous mass feeding cyclones are overwhelmingly **Reef Manta Rays** (*Mobula alfredi*, adult disc width `3.5–5.0 m`, canonical hero `4.2 m`, `~650 kg`).
  - Both species share identical mobuliform wing-flapping locomotion, barrel-roll somersault feeding, and angled gill-plate **ricochet filtration** (Divi, Strother & Paig-Tran, 2018, *Science Advances*). Starring *M. alfredi* keeps both the geography and the mass-cyclone ecology 100% authentic.
- **No "Whirlpool Blender" Myth — Honest Macro Hydrodynamics**:
  - Mantas do **not** spin an entire bay like a blender to suck plankton in from afar. First, **lunar spring tides + reef cul-de-sac topography** concentrate the zooplankton bloom (`>10×` ambient density). Second, arriving mantas form nose-to-tail **drafting chains** that curve into a **spiral cyclone wall**—corralling the trapped plankton cloud so it cannot disperse laterally while individual mantas draft in each other's wake and perform tight **barrel-roll backflips** inside the densest pockets.
- **Cephalic Lobes & Ram Ventilation**:
  - The two front "devil horns" (**cephalic lobes**) are modified anterior pectoral fin extensions. During cruising they curl into streamlined spirals (`lobeUnfurl = 0`) to reduce hydrodynamic drag; upon entering a plankton ribbon they unfurl (`lobeUnfurl = 1`) into a wide scoop funneling water into the terminal mouth.
  - Mantas are obligate **ram ventilators**: they must swim continuously (`~1.0–1.8 m/s` during feeding, pushing `~150–280 L/s` of seawater through the buccal cavity) so oxygenated water flows uninterrupted across their **5 pairs of ventral gill slits**.
- **Ricochet Filtration (Divi, Strother & Paig-Tran, 2018, *Science Advances*)**:
  - A conventional fine-mesh sieve small enough to catch `0.15–1.0 mm` copepods would clog rapidly and choke ram-ventilation breathing.
  - Instead, manta gill arches carry rows of parallel, airfoil-shaped **filter lobes** angled at `~30–40°` to the inflow, separated by pores (`~0.3–1.0 mm`) that are often **wider** than the smallest captured prey.
  - **Low-inertia water** turns sharply around the angled wing-like lobes and exits through the gill slits, forming stable **micro-vortices** inside each inter-lobe cavity.
  - **Higher-inertia zooplankton** cannot make the sharp turn: particles strike the angled lobes and **ricochet** elastically downstream along the narrowing buccal funnel into the esophagus (`~0%` clogging, low drag, `>90%` capture efficiency for particles down to `~0.15 mm`).
- **Cartilaginous Elasmobranch Anatomy (for Radiographic X-Ray `X`)**:
  - Zero true mineralized bone: skeleton is **tessellated calcified cartilage** (neurocranium, jaws, 5 paired branchial arches, vertebral column into whip tail, and radiating **pectoral fin radials** that flex in a sinusoidal wave along the wings).
  - **Brain:** Highest brain-to-body ratio of any fish/elasmobranch, supplied by a cranial vascular *rete mirabile*.
  - **Heart & Gut:** 2-chambered elasmobranch heart (`~30–46 bpm`) just posterior to the 5th gill arch, pumping through the ventral/dorsal aorta; esophagus leads into a compact **spiral-valve stomach** that fills visibly during foraging.
- **High-Speed Replay Standard (`high-speed-replay-spec.md`)**:
  - **Explicitly Exempt:** Barrel-rolling, cyclone herding, and steady-state ricochet filtration are multi-second continuous hydrodynamic processes (`> 2 s`), not sub-`0.5 s` ballistic strikes. Rather than forcing an artificial rewind, Chapter 3 uses a live **Ricochet Cross-Section Close-Up Lens** (modeled after Barreleye's optical inset) to reveal the micro-vortex and particle-bounce physics at true scale.

### Numbers Audit
| Claim | Value used | Confidence |
| :--- | :--- | :--- |
| Species & wingspan | Reef Manta Ray (*Mobula alfredi*), `4.2 m` (`3.5–5.0 m`), `~650 kg` | High |
| Stage depth & water temp | `6–14 m` (canonical `8 m`, `1.8 atm`), `~28°C` tropical Indian Ocean | High |
| Feeding swim speed | `1.0–1.7 m/s` (cruise `~1.1 m/s`, barrel-roll `~1.5 m/s`) | High |
| Buccal water throughput | `~140–280 L/s` continuous ram flow | Medium-high (mouth-area × speed scaling) |
| Gill filter lobe gap vs. captured prey | `~0.5 mm` lobe gap capturing `0.15–1.5 mm` copepods/mysids | High (Divi et al., 2018) |
| Filter clogging & capture efficiency | `0%` steady-state clog, `~88–94%` ricochet separation | High (Divi et al., 2018) |
| Elasmobranch heart rate | `~32 bpm` (glide) → `~46 bpm` (active barrel-roll) | Medium-high (batoid scaling) |

---

## 3. Visual System, Atmosphere & Cartilaginous Radiographic X-Ray (`X`)

Follows [rules/standards/x-ray-spec.md](../../../../rules/standards/x-ray-spec.md) and [rules/standards/canvas-callouts-spec.md](../../../../rules/standards/canvas-callouts-spec.md):

| Element | Color / Shader Style | Visual Purpose |
| :--- | :--- | :--- |
| **Hanifaru Bay Coral Cul-de-Sac (`8 m`)** | Sunlit monsoon turquoise-to-cobalt gradient (`#0ea5b8 → #085c7e → #04253e`), shimmering diagonal sunbeams, sunlit outer reef lip on the left pouring tidal current ribbons into a glowing golden-emerald zooplankton plume. | Instantly recognizable bright tropical Indian Ocean identity |
| **Hero Reef Manta Ray (*Mobula alfredi*)** | Sleek charcoal-indigo dorsal mantle (`#132238 → #1e3554`) with iconic pale chalky-white shoulder chevrons, gleaming pearl-white ventral belly (`#e8f4fa`) exposed during barrel-rolls, unfurling **cephalic lobes**, 5 crisp ventral gill slits, and sinusoidal mobuliform wingbeats. | Graceful, unmistakable diamond-wing silhouette in both side-profile and dorsal/ventral banking turns |
| **Micro-Scale Ricochet Cross-Section Lens (Ch 3)** | Circular/rounded glass-rimmed fluid-dynamics cutaway inset anchored cleanly in the upper-left safe zone (`y ≥ 96`, clear of HUD and Tier 4 card): draws 5 angled airfoil **gill lobes** (`#ffd166` / `#e2f4ff`), live cyan water streamlines bending through `0.5 mm` gaps with spinning **micro-vortices**, and golden plankton particles physically bouncing lobe-to-lobe into the throat (`0% CLOG`). | Turns invisible millimeter-scale fluid physics into an instant kid-friendly "aha!" pinball machine |
| **Cartilaginous Radiographic X-Ray (`X`)** | **5-layer glass stack** (`1 - 0.74·xa` skin fade, `rgba(68, 126, 166, 0.24)` glass fill, `rgba(138, 232, 255, 0.78)` `2px` cyan contour rim): **Layer 2** soft cyan-gold buccal flow wash (`≤ 0.22 α`); **Layer 3** ice-white (`rgba(226, 244, 255, 0.62)`) articulated **calcified cartilage skeleton** (cranium, jaws, vertebral column, whip tail, 5 paired branchial arches, and flexing **pectoral wing radials**); **Layer 4** pulsing `#ff3b5c` **2-chambered heart** + `#f43f5e` aorta, `#38bdf8` **5-pair ram-ventilated gill slits**, `#ffd166` **angled ricochet filter lobes** with live bouncing particles inside the mouth, `#f472b6` **large manta brain**, and `#4ade80` **spiral-valve stomach** filling `0 → 100%`; **Layer 5** `4–5` upright `700 10.5px Nunito` museum-diagram organ pills via `drawXrayOrganPills()`. | First cartilaginous batoid blueprint in DeepForagers; strict adherence to glass-shell + canonical organ colors |
| **Telemetry Side Card (Tier 4)** | Right-edge rounded glass card (`152 px` wide, `rightMargin = 178 px` reserved for all Tier 1–3 pills): live **Ricochet Efficiency & Clog Bar**, **Ram Speed (`m/s`)**, **Buccal Flow (`L/s`)**, **Capture (`%`)**, **Filter Clog (`0.0%`)**, and **Stomach Fill (`%`)**. | Grounds flow rate, zero-clog stability, and foraging intake without touching hero or pills |

---

## 4. 4-Chapter Story Arc, Pacing & Continuity

Follows [rules/standards/episode-pacing-and-continuity-spec.md](../../../../rules/standards/episode-pacing-and-continuity-spec.md):

- **Storyboard Clock (`96 s`) & `EPISODE_STORY_CLOCKS` (`129 s`)**: All choreography is defined deterministically on `storyT ∈ [0, 96]` (`[0, 24, 48, 72, 96]`). Production integration maps elapsed seconds via `EPISODE_STORY_CLOCKS.manta_ricochet = { elapsedKnots: [0, 31, 62, 95, 129], storyKnots: [0, 24, 48, 72, 96] }` so every chapter has `31–34 s` of real runtime (`≥ 4.0 s` narration headroom above the studio WAVs).
- **Continuous Living Motion (`state.time`)**: Sunbeams, tidal plankton drift, coral-reef ambient shimmer, gentle wingbeat phase, gill-lobe micro-vortex spin, and heart pulse run on `state.time`, so chapter boundary holds never freeze the bay.
- **$C^0$ Seam Continuity**: Every kinematic channel (`mx`, `my`, `pitchRad`, `rollPhase`, `lobeUnfurl`, `mouthGape`, `ramSpeedMps`, `buccalFlowLps`, `ricochetLensAlpha`, `capturePct`, `stomachFill`, `heartBpm`, `cycloneBlend`, `companionAlpha`) uses `smoothstep` envelopes so `|f(b⁺) - f(b⁻)| ≈ 0` at `storyT = 24, 48, 72 s`.

| Chapter | Story Window | Real Pacing (`124 s`) | Title | Visual & Behavioral Beats |
| :--- | :--- | :--- | :--- | :--- |
| **Ch 1** | `0–24 s` | `0–31 s` | **The Lunar Tidal Trap** | At `8 m` (`28°C`) in Hanifaru Bay, spring-tide currents surge over the outer coral reef lip into the blind cul-de-sac, concentrating shimmering golden zooplankton into a dense ribbon. Our `4.2 m` Reef Manta glides in with **cephalic lobes rolled tight**, senses the bloom, unfurls its lobes (`0 → 100%`), and opens its terminal mouth wide. |
| **Ch 2** | `24–48 s` | `31–62 s` | **Barrel-Roll Somersaults** | Inside the richest plankton pocket, the manta pitches backward into two smooth, continuous **`360°` vertical barrel-roll backflips**, flashing its pearl-white belly and 5 ventral gill slits against the sunlit turquoise surface while staying locked inside the densest cloud instead of swimming past it. |
| **Ch 3** | `48–72 s` | `62–94 s` | **The Zero-Clog Ricochet Filter** | The hero levels into steady `1.5 m/s` ram-filtration cruise as the **Ricochet Cross-Section Lens** smoothly opens. Water streams (`1.5 m/s`) bend sharply around angled airfoil **gill lobes** (`0.5 mm` gaps) with spinning **micro-vortices** out the gill slits, while smaller `0.2 mm` plankton particles carry inertia and **ricochet like pinballs** into the throat (`Clog: 0.0%`). In **X-Ray (`X`)**, the full cartilaginous wing radials, 5 gill arches, and `#4ade80` stomach filling light up. |
| **Ch 4** | `72–96 s` | `94–124 s` | **The Living Feeding Cyclone** | The cutaway lens fades out cleanly; 6 companion Reef Mantas glide in nose-to-tail to form a **drafting chain** that curves into Hanifaru Bay's iconic **spiral feeding cyclone**—corralling the trapped plankton column inside a living herding wall before gracefully banking out toward open blue water as the tide slackens. |

---

## 5. State Flow & Interactivity

```mermaid
stateDiagram-v2
    [*] --> Ch1_TidalTrap: 0s (Spring Tide Traps Plankton -> Cephalic Lobes Unfurl)
    Ch1_TidalTrap --> Ch2_BarrelRoll: 24s (Continuous 360-deg Somersaults Inside Plankton Ribbon)
    Ch2_BarrelRoll --> Ch3_RicochetFilter: 48s (Steady Ram Cruise -> Micro-Vortex & Pinball Ricochet Lens)
    Ch3_RicochetFilter --> Ch4_FeedingCyclone: 72s (Drafting Chain -> Spiral Herding Wall -> Tide Slackens)
    Ch4_FeedingCyclone --> [*]: 96s story / 124s real (Complete)
```

- **Deterministic pure-function timeline**: Every actor coordinate, barrel-roll angle, cephalic lobe unfurl (`0..1`), mouth gape (`0..1`), ram speed (`0.9..1.7 m/s`), buccal flow (`120..280 L/s`), ricochet lens alpha (`0..1`), particle capture (`0..94%`), clog (`0.0%`), stomach fill (`0..1`), heart rate (`32..46 bpm`), and 6-manta cyclone formation blend is a pure $C^0$-continuous function of `storyT` (`0..96 s`), supporting deterministic pause, `1× / 1.5× / 2×` playback, and Chapter Jumper.
- **4 Clickable Targets (`EpisodeFeatureId`)**:
  1. `manta_cephalic_lobes` — **Unfurling Cephalic Lobes** (rolled drag-cutters → wide plankton scoop funnel)
  2. `manta_ricochet_lobes` — **Ricochet Gill Filter Lobes** (angled airfoil plates + micro-vortices + `0%` clog pinball bounce)
  3. `manta_pectoral_wings` — **Cartilaginous Pectoral Wings** (`4.2 m` sinusoidal mobuliform flight & barrel-roll agility)
  4. `manta_plankton_bloom` — **Tidal Cul-de-Sac Plankton Ribbon** (lunar spring-tide zooplankton trap in Hanifaru Bay)
- **12 Chapter-Synced Spotlights** (3 per chapter):
  - **Ch 1**: `manta_hanifaru_bay` (Hanifaru Bay • 8 m, 28°C), `manta_tidal_culdesac` (Spring-Tide Plankton Trap), `manta_lobe_unfurl` (Cephalic Lobes Unfurl)
  - **Ch 2**: `manta_barrel_roll` (360° Somersault Feeding), `manta_ram_ventilation` (5 Ventral Gill Slits • Ram Flow), `manta_wing_radials` (Cartilaginous Wing Radials • Press X)
  - **Ch 3**: `manta_ricochet_physics` (Ricochet Separation • Press X), `manta_micro_vortices` (Inter-Lobe Micro-Vortices), `manta_zero_clog` (0% Clog • Smaller Than The Gaps!)
  - **Ch 4**: `manta_drafting_chain` (Nose-to-Tail Drafting Chain), `manta_cyclone_wall` (Living Herding Cyclone), `manta_spiral_stomach` (Spiral-Valve Feast • Press X)

---

## 6. Planned File Mapping (Post-Approval Implementation)

| File | Planned Changes |
| :--- | :--- |
| `ts/types.ts` | Add `'manta_ricochet'` to `RareEpisodeId`; add 4 clickable `EpisodeFeatureId` values (`manta_cephalic_lobes`, `manta_ricochet_lobes`, `manta_pectoral_wings`, `manta_plankton_bloom`); add `MantaRicochetState` fields to `EpisodeState`. |
| `ts/episodes.ts` | Add `EPISODE_CATALOG.manta_ricochet` (Hanifaru Bay `5.17°N, 73.15°E`), `EPISODE_STORY_CLOCKS.manta_ricochet` (`[0, 31, 62, 94, 124]`), pure `evaluateMantaEpisode(storyT)` kinematics, 12 spotlights, and 4 clickable hit targets. |
| `ts/render/episodes.ts` | Add `renderMantaRicochetEpisode()` with sunlit Hanifaru Bay cul-de-sac, tidal plankton ribbon, hero + 6 cyclone mantas, Ch 3 Ricochet Cross-Section Lens, 5-layer cartilaginous Radiographic X-Ray (`X`) with `drawXrayOrganPills()`, and Tier 4 right-edge telemetry card. |
| `ts/content.ts` & `audio/narration/` | Add 4-chapter narration scripts (`manta_ricochet_ch0..ch3.wav`) and feature facts. |
| `ts/audio.ts` | Add subtle sunlit tropical reef ambience, soft low-frequency wingbeat whoosh, and gentle laminar-water / micro-vortex shimmer during Ch 3. |
| `tests/simulation.test.ts` & `tests/narration.test.ts` | Add $C^0$ chapter-seam continuity assertions, pill-layout non-overlap checks, and `≥ 3.0 s` narration headroom verification. |
