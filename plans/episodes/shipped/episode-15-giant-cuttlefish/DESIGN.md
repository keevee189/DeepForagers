# Design Document — Episode 15: Giant Australian Cuttlefish ("The Living Hypnotic Billboard")

> **Idea ID:** `episode-15-giant-cuttlefish` · **Code ID:** `cuttlefish_hypnosis`  
> **Status:** `Implemented` *(Taxonomy: `Exploring` | `Approved` | `Parked` | `Implemented`)*  
> **Category:** Rare Ocean Episode (Wave 2 — Eastern Hemisphere & Australian Expansion)  
> **Interactive Visual Storyboard:** [preview.html](./preview.html)  
> **Backlog Reference:** [ideas.md — Episode 15](../ideas.md)

---

## 0. Story in One Breath

**Every austral winter in South Australia's Upper Spencer Gulf, hundreds of thousands of meter-long Giant Australian Cuttlefish gather along an eight-kilometer rocky reef—and turn their own skin into a living projection screen.** A bumpy, algae-covered boulder sits motionless on the kelp ledge as a blue swimmer crab scuttles past. Suddenly the "rock" blinks an unmistakable **W-shaped pupil**, flattens its spiky **3D skin papillae** glass-smooth, and lifts effortlessly off the seafloor on an **undulating ribbon skirt fin**. Gliding silently forward, its brain fires direct nerve waves into millions of **chromatophores** and **iridophores**, sending dark, emerald-edged **"Passing Cloud"** stripes rolling down its body at `2.5 Hz` until the crab freezes in sensory overload. Then time slows to **`0.18×`**: its eight outer arms flare open, and two coiled **ballistic feeding tentacles** rocket out of hidden cheek pouches in `25 milliseconds` to snare the crab. When a Spencer Gulf bottlenose dolphin dives out of the kelp canopy, the cuttlefish blasts backward on a **siphon jet**, leaves behind a sculpted, cuttlefish-sized **ink "pseudomorph"** decoy, and vanishes back into a spiky reef rock in less than a second.

**Why it works as a story:** it is DeepForagers' **first Australian pin**, **first cephalopod**, and **first invertebrate Radiographic X-Ray (`X`)**, revealing **three beating hearts**, **blue copper blood (hemocyanin)**, an internal **chambered aragonite cuttlebone**, and **live brain-to-skin neural pulses** synced 1:1 with every hypnotic Passing Cloud wave.

---

## 1. Location — Stony Point / Point Lowly, Upper Spencer Gulf, South Australia

| Field | Value |
| :--- | :--- |
| **Pin** | `33.0°S, 137.7°E` — Stony Point / Point Lowly Reef (near Whyalla), Upper Spencer Gulf, South Australia |
| **Region** | Southern Australia / Temperate Indo-Pacific |
| **Season** | Austral winter (May–August, peak mass breeding & foraging aggregation) |
| **Depth & Water** | `2–8 m` (`1.2–1.8 atm`), cool `~14°C` sun-dappled rocky limestone ledges & brown *Ecklonia* / *Sargassum* kelp |
| **Why here** | A narrow `~8 km` strip of flat, undercut limestone ledges in Upper Spencer Gulf hosts the **only known mass aggregation of *Sepia apama* on Earth**, drawing up to `100,000+` Giant Australian Cuttlefish every winter to mate, hunt crabs, and dodge resident bottlenose dolphins. |
| **Atlas impact** | **First Australian pin (`0 → 1`).** Lights up the Southern Indo-Pacific with zero cluster overlap. |

---

## 2. Scientific & First-Principles Audit

- **The animal**: *Sepia apama* (Giant Australian Cuttlefish) — world's largest cuttlefish: mantle length up to `~50 cm`, total length up to `~1.0 m`, mass up to `~10.5 kg`. Broad oval mantle ringed by a continuous muscular **undulating ribbon skirt fin**, 8 tapered arms + 2 hidden cheek-pouch feeding tentacles, and prominent brow ridges framing iconic **W-shaped pupils**.
- **Color-blind master of camouflage & polarized light** (Stubbs & Stubbs, 2016, *PNAS*; Hanlon & Messenger, 2018):
  - Cuttlefish have only **one visual pigment (monochromatic / color-blind)**—a surprising counterfactual for kids who assume super color vision!
  - They defeat color-blindness using three real mechanisms: (1) matching **luminance, contrast, and spatial edge frequency**, (2) reading **polarized light (`e-vector`)** invisible to humans, and (3) **off-axis chromatic aberration** through their **W-shaped pupil** to focus different wavelengths at slightly different depths.
- **3-layer brain-wired dynamic skin + 3D papillae**:
  - Unlike hormonal color changes that take seconds to minutes, cephalopod skin is wired directly to **motor neurons** in the optic/chromatophore lobes—firing full-body pattern changes in **`< 200 ms`**.
  - **Chromatophores** (top): elastic pigment sacs (yellow, orange-red, dark brown-black) pulled open by radial muscles.
  - **Iridophores** (middle): **reflectin** protein Bragg-stack plates producing metallic iridescent **cyan, emerald, and electric-teal** shimmer plus polarized reflections.
  - **Leucophores** (bottom): broadband white reflectors mirroring ambient reef light.
  - **3D Skin Papillae**: muscular hydrostatic skin projections that erect from `0 mm` (glass-smooth) to `~6 mm` spiky kelp/rock bumps in `< 1 s`.
- **The "Passing Cloud" hunting wave** (How et al., 2017):
  - Not random neon—a directional traveling wave of high-contrast dark **chromatophore** bands bordered by shimmering **iridophore** cyan-emerald highlights sweeping posteriorly → anteriorly (`~2.0–3.5 Hz`).
  - Function: **motion dazzle / optic-flow masking** that disrupts crab motion detectors and hides the cuttlefish's own forward glide.
- **Ballistic feeding tentacles (`~25 ms`)**:
  - Two specialized club-tipped tentacles stay coiled inside cheek pouches. At strike range (`~1 body length`), transverse circular muscles compress the incompressible **muscular hydrostat** stalk (like squeezing a water-filled tube), shooting both clubs forward in **`~15–30 ms`** to latch onto the crab with toothed suckers and haul it to the **chitinous parrot beak**.
- **Cuttlebone buoyancy honesty**:
  - The internal porous aragonite **cuttlebone** adjusts gas-to-liquid ratio via **osmotic ion pumping** (`Na⁺/Cl⁻` out → water out → dissolved gases diffuse in at `< 1 atm` internal pressure). Because osmosis operates over **minutes to hours** (not milliseconds), we model the cuttlebone accurately as holding rock-steady **neutral buoyancy (`~5 m`, `1.5 atm`)**, while the **undulating ribbon skirt fin** and **jet siphon** handle instant hovering, stalking, and escape recoil.
- **Three hearts & blue copper blood**:
  - Two **branchial hearts** pump deoxygenated blood through paired feathery gills; one central **systemic heart** pumps oxygenated blood to the body. Oxygen binds to copper-rich **hemocyanin**, making cuttlefish blood **translucent icy blue** when oxygenated!
- **Ink "pseudomorph" decoy & siphon jet**:
  - Resident Spencer Gulf bottlenose dolphins (*Tursiops aduncus*) actively hunt *Sepia apama*. Rather than a diffuse cloud alone, cuttlefish mix melanin with thick mucus to eject a coherent, body-sized **pseudomorph decoy** while blasting backward via mantle-cavity **siphon jet propulsion**.

### Numbers Audit
| Claim | Value used | Confidence |
| :--- | :--- | :--- |
| Adult total length / mass | `~0.9–1.0 m`, up to `~10.5 kg` | High |
| Reef depth & pressure | `2–8 m` (`1.2–1.8 atm`, hero cruises at `~5.0 m`) | High |
| Austral winter water temp | `~14°C` (May–August Spencer Gulf) | High |
| Chromatophore neural response | `< 200 ms` (direct motor-neuron control) | High |
| Passing Cloud wave frequency | `~2.5 Hz` (range `2–4 Hz`) | High (How et al. 2017) |
| Ballistic tentacle extension time | `~25 ms` (range `15–30 ms`) | High |
| Cuttlebone buoyancy gas fraction | `~78%` gas / `22%` liquid (neutral at `~5 m`) | High |
| Heart count & blood pigment | `3` hearts (1 systemic + 2 branchial), copper hemocyanin (blue) | High |

---

## 3. Visual System, Atmosphere & Invertebrate Radiographic X-Ray (`X`)

Follows [rules/standards/x-ray-spec.md](../../../../rules/standards/x-ray-spec.md) and [rules/standards/canvas-callouts-spec.md](../../../../rules/standards/canvas-callouts-spec.md):

| Element | Color / Shader Style | Visual Purpose |
| :--- | :--- | :--- |
| **Spencer Gulf Kelp Reef Stage** | Sun-dappled temperate emerald-indigo (`#0b4a5e → #07293c → #031320`), swaying warm-olive *Ecklonia* kelp fronds, caustic light ribbons, terraced limestone ledges, and bright sandy foreground pocket. | Warm-cool temperate Australian contrast unlike our polar/abyssal episodes |
| **Giant Cuttlefish (Hero)** | Dynamic morph: mossy limestone camouflage (`#57534e / #78716c / #65a30d` + erectable silhouette **papillae**) ↔ glossy bronze-ivory screen (`#d6c7a9 / #92400e`) with traveling dark `#181210` **Passing Cloud** bands + iridescent `#22d3ee / #34d399` **iridophore** rims and undulating translucent skirt fin. | Makes the rock-to-billboard transformation unmistakable in 2D |
| **Blue Swimmer Crab & Dolphin** | Cobalt-and-cream *Portunus armatus* (`#2563eb / #bae6fd`) scuttling & freezing; sleek slate-blue Spencer Gulf bottlenose dolphin (`#334155 / #94a3b8`) diving through Ch 4 kelp. | Authentic South Australian food-web tension |
| **Ink Pseudomorph & Siphon Jet** | Sculpted charcoal-indigo (`#090d16` with violet-cyan rim) cohesive decoy silhouette + crisp pressurized backward vortex stream. | Teaches decoy physics rather than generic cartoon smoke |
| **Invertebrate Radiographic X-Ray (`X`)** | 5-layer glass stack (`1 - 0.74·xa` skin fade, `rgba(138,232,255,0.78)` cyan rim): **arched chambered aragonite cuttlebone** (`#e2f4ff` with visible vertical pillars + gas/fluid waterline), **chitinous parrot beak**, **1 central systemic heart (`#ff3b5c`) + 2 branchial gill-hearts** wired to **icy-blue hemocyanin vessels (`#38bdf8`)**, **donut brain (`#f472b6`) + glowing gold-cyan skin nerve pulses** synced to Passing Cloud waves, **coiled cheek-pouch tentacles**, and **ink sac (`#a78bfa`)**. | First invertebrate blueprint in DeepForagers; preserves museum-blueprint unity |
| **Telemetry Side Card (Tier 4)** | Right-edge rounded glass card (`148 px` wide, `rightMargin = 166 px` reserved for X-Ray pills): live **Skin Mode & Wave (`Hz`)**, **Papillae 3D Texture (`%`)**, **Cuttlebone Gas (`78%` Neutral)**, and **3-Heart Rate (`bpm`)**. | Grounds skin + buoyancy + cardiac physics without cluttering the hero |

---

## 4. 4-Chapter Story Arc (`~96 s`, `2–8 m` Spencer Gulf Reef)

| Chapter | Window | Title | Visual & Behavioral Beats |
| :--- | :--- | :--- | :--- |
| **Ch 1** | `0–24 s` | **The Invisible Rock** | Sunbeams dance across a limestone kelp ledge (`5 m`, `14°C`). A blue swimmer crab scuttles past a spiky, algae-mottled "boulder." At `8 s`, the rock opens its **W-shaped pupil**, flattens its **3D skin papillae** from spiky to glass-smooth, and lifts weightlessly off the ledge on an undulating ribbon skirt fin—held level by its internal **cuttlebone**. |
| **Ch 2** | `24–48 s` | **The Passing Cloud** | Silent forward hover-stalk. Direct motor-neuron impulses sweep dark, emerald-cyan-rimmed **Passing Cloud** waves (`2.5 Hz`) from tail tip to arm tips. In **X-Ray (`X`)**, glowing neural pulses race across the dorsal mantle in lockstep with each band. The crab's compound eyes overload and it freezes (`HYPNOTIZED`). |
| **Ch 3** | `48–72 s` | **The 20-Millisecond Harpoon** | The 8 outer arms flare into a crown. From **`54–66 s`**, time drops to **`0.18×` bullet-time** as two coiled **ballistic feeding tentacles** rocket forward in `25 ms` (muscular hydrostat pressure!), club-tips locking onto the crab with toothed suckers and yanking it straight into the parrot beak while the cuttlebone holds rock-steady trim. |
| **Ch 4** | `72–96 s` | **Ink Decoy & Vanishing Act** | A bottlenose dolphin swoops through the kelp canopy. The cuttlefish fires a **siphon jet** backward while ejecting a sculpted **ink pseudomorph** decoy that hangs suspended in the water. The dolphin lunges at the decoy as the real cuttlefish settles onto the limestone ledge, erects its **3D papillae**, and vanishes back into rock in `< 1 s`. |

---

## 5. State Flow & Interactivity

```mermaid
stateDiagram-v2
    [*] --> Ch1_InvisibleRock: 0s (Reef Rock Camouflage -> Papillae Flatten -> Hover Reveal)
    Ch1_InvisibleRock --> Ch2_PassingCloud: 24s (Silent Skirt-Fin Stalk -> 2.5 Hz Passing Cloud -> Crab Freezes)
    Ch2_PassingCloud --> Ch3A_ArmCrownFlare: 48s (8 Outer Arms Open, Cheek Pouches Prime)
    Ch3A_ArmCrownFlare --> Ch3B_TentacleBulletTime: 54s (0.18x Bullet-Time, 25 ms Twin Tentacle Strike)
    Ch3B_TentacleBulletTime --> Ch3C_ReelAndBeak: 66s (Crab Reeled to Parrot Beak)
    Ch3C_ReelAndBeak --> Ch4_PseudomorphEscape: 72s (Dolphin Ambush -> Siphon Jet + Ink Decoy -> Vanish)
    Ch4_PseudomorphEscape --> [*]: 96s (Complete)
```

- **Deterministic pure-function timeline**: Every position, camouflage morph (`0..1`), papillae height (`0..1`), Passing Cloud wave intensity & phase, arm flare, tentacle extension (`0..1`), siphon jet burst, ink decoy diffusion, crab freeze, and dolphin swoop is a pure function of `elapsed` (`0..96 s`), guaranteeing 100% deterministic pause, `2×` speed, and Chapter Jumper.
- **4 Clickable Targets**:
  1. `cuttlefish_skin` — **Chromatophore & Iridophore Skin** (brain-wired `< 200 ms` Passing Cloud + 3D papillae)
  2. `cuttlefish_cuttlebone` — **Chambered Aragonite Cuttlebone** (osmotic gas-chamber neutral buoyancy engine)
  3. `cuttlefish_tentacles` — **Ballistic Feeding Tentacles** (`25 ms` muscular-hydrostat harpoon + parrot beak)
  4. `cuttlefish_ink_decoy` — **Ink Pseudomorph & Siphon Jet** (melanin-mucus decoy + jet-propulsion escape)
- **12 Chapter-Synced Spotlights** (3 per chapter):
  - Ch 1: `cuttlefish_spencer_reef` (Upper Spencer Gulf • 14°C), `cuttlefish_3d_papillae` (3D Skin Papillae Morph), `cuttlefish_w_pupil` (Color-Blind W-Shaped Pupil)
  - Ch 2: `cuttlefish_skirt_fin` (Undulating Ribbon-Skirt Hover), `cuttlefish_passing_cloud` (2.5 Hz Passing Cloud Strobe), `cuttlefish_neural_skin` (Brain-to-Skin Nerve Grid • Press X)
  - Ch 3: `cuttlefish_arm_crown` (8-Arm Crown Flare), `cuttlefish_bullet_harpoon` (25 ms Muscular-Hydrostat Strike), `cuttlefish_cuttlebone_trim` (Cuttlebone Neutral Trim • Press X)
  - Ch 4: `cuttlefish_dolphin_ambush` (Spencer Gulf Dolphin Ambush), `cuttlefish_ink_pseudomorph` (Sculpted Ink Decoy & Siphon Jet), `cuttlefish_instant_vanish` (< 1 s Reef Vanishing Act)

---

## 6. Planned Architecture Hook
- `ts/types.ts`: Add `'cuttlefish_hypnosis'` to `RareEpisodeId`, `CuttlefishHypnosisState`, `cuttlefish_hypnosis_ch0..ch3` narration cues, 4 `EpisodeFeatureId` targets, and 12 `cuttlefish_*` spotlight keys.
- `ts/episodes.ts`: Pure `computeCuttlefishKinematics(elapsed)`, `createCuttlefishHypnosisEpisodeState`, `stepCuttlefishHypnosisEpisode`, plus Upper Spencer Gulf `GeoLocation` (`-33.0, 137.7`).
- `ts/render/episodes.ts`: Temperate Spencer Gulf kelp reef stage, animated Giant Australian Cuttlefish with 3D papillae morph, Passing Cloud traveling wave, undulating skirt fin, `0.18×` ballistic tentacle strike, ink pseudomorph, 5-layer invertebrate radiographic X-Ray (`drawXrayOrganPills` with `rightMargin = 166 px`), and Tier 4 Skin & Buoyancy Telemetry Card.
- `ts/audio.ts`: Gentle temperate reef surge, soft rhythmic shimmer pulse during Passing Cloud, crisp hydrodynamic snap on tentacle launch, and pressurized siphon-jet whoosh.
