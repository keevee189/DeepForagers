# Design Document — Episode 14: Cape Gannet & The Sardine Run ("The 100 km/h Plunge-Dive")

> **Idea ID:** `episode-14-cape-gannet` · **Code ID:** `gannet_plunge_dive`  
> **Status:** `Implemented` *(Taxonomy: `Exploring` | `Approved` | `Parked` | `Implemented`)*  
> **Category:** Rare Ocean Episode (Wave 2 — Eastern Hemisphere & Indian Ocean Expansion)  
> **Interactive Visual Storyboard:** [preview.html](./preview.html)  
> **Backlog Reference:** [ideas.md — Episode 14](../ideas.md)

---

## 0. Story in One Breath

**Every winter along South Africa's Wild Coast, a narrow river of cold water opens a highway for billions of sardines—and the sky turns into a rain of living darts.** Thirty meters above the waves, Cape Gannets spot a shimmering silver baitball herded upward by dolphins. A gannet pitches nose-down, flaps to accelerate past free-fall to nearly **`100 km/h`**, tucks its wings into an M-shape to steer, and snaps them razor-straight milliseconds before hitting the ocean. Hitting water at highway speed would injure almost any animal—yet the gannet slices in unharmed thanks to its **conical spear-beak**, **braced neck**, **sealed nostrils**, and **inflatable chest-and-neck air-sac airbags**. Trailing a silver cone of bubbles, it unfolds its wings underwater to fly through the sardine school, swallows its catch beneath the waves, and pops back into the sunlight.

**Why it works as a story:** it is DeepForagers' **first air-to-sea ballistic biomechanics episode** and our **first Indian Ocean pin**, pairing a dramatic sky-to-ocean split camera with a crisp slow-motion impact moment (`0.22×`) where **Radiographic X-Ray (`X`)** reveals *how* a `2.6 kg` bird survives a `100 km/h` ocean crash.

---

## 1. Location — Wild Coast, South Africa (Agulhas Current)

| Field | Value |
| :--- | :--- |
| **Pin** | `31.6°S, 29.6°E` — Wild Coast (Port St Johns corridor), Eastern Cape, South Africa |
| **Region** | Indian Ocean / Agulhas Current |
| **Season** | Austral winter (May–July, peak Sardine Run) |
| **Why here** | A cool (`~15–18°C`) coastal upwelling corridor slips northward between the shoreline and the warm (`~22–24°C`) southward-flowing Agulhas Current. Billions of South African pilchards (*Sardinops sagax*) funnel into this narrow cool lane, bringing dolphins, sharks, and tens of thousands of plunge-diving Cape Gannets together in one of Earth's greatest marine spectacles. |
| **Atlas impact** | **First Indian Ocean pin (`0 → 1`).** Standalone marker off Southern Africa with zero cluster overlap. |

---

## 2. Scientific & First-Principles Audit

- **The animal**: *Morus capensis* (Cape Gannet) — `~90 cm` body length, `~1.75 m` wingspan, `~2.6 kg` mass. Snow-white plumage, **saffron-gold head & nape**, pale slate-blue conical bill with black facial mask/gular stripe, and stark **black wingtips and tail edge**.
- **Plunge kinematics & why speed exceeds pure free-fall** (Ropert-Coudert et al., 2004; Machovsky-Capuska et al., 2012):
  - Pure frictionless free-fall from `30 m` yields $v = \sqrt{2gh} = \sqrt{2 \times 9.81 \times 30} \approx 24.3\text{ m/s}$ (`87 km/h`), and real air drag lowers passive fall speed further.
  - Gannets achieve **`~24–28 m/s` (`~86–100 km/h`)** by **actively flapping early in the descent** before folding their wings into a streamlined spear. Our physics curve models powered acceleration (`0 → 18 m` drop) followed by aerodynamic dart glide (`18 → 30 m` drop) peaking at **`~98 km/h` (`27.2 m/s`)**.
- **Two-stage wing fold**:
  1. **M-shape mid-air tuck**: Halfway down, wings fold into a swept `M` so the gannet can micro-steer toward the shifting baitball.
  2. **Needle-spear lock (`< 4 m` above waves)**: Wings snap completely flush against the flanks right before impact, reducing frontal cross-section to a `~10 cm` cone.
- **Surviving highway-speed water impact** (Chang et al., 2016, *PNAS*):
  - **Conical beak & skull**: Low-angle nose cone parts water smoothly instead of slamming flat, cutting peak drag force dramatically.
  - **Neck buckling safety**: Stiffened cervical muscles and a straight spine keep deceleration (`~12–20 g` peak pulse) well below the neck-buckling limit (which exceeds `~80–100 g` in straight-neck loading).
  - **Subcutaneous air-sac airbags**: Spongy inflatable air pockets under the skin of the throat, neck, and breast inflate just before entry to cushion and spread impact forces across the torso.
  - **Permanently sealed external nostrils**: Gannets lack open outer nostrils (breathing through the corners of the mouth) so `100 km/h` water cannot blast into the skull.
  - **Nictitating membrane**: Translucent third eyelid snaps shut across the eye as built-in underwater goggles.
- **Underwater wing-propelled flight & bubble cone (`0 → 12 m`)**:
  - Entry momentum carries the bird `~5–6 m` deep inside a trailing **silver air-cavity / bubble cone**.
  - Unlike terns that barely submerge, Cape Gannets **open their wings underwater** and beat them like flippers to chase sardines down to `~10–14 m` (`~2.2–2.4 atm`), grabbing prey from below and **swallowing whole underwater** before buoyant ascent so kleptoparasitic gulls cannot steal the fish at the surface.
- **Focus differentiation**: To avoid repeating Episode 9 (Pelagic Thresher Shark)'s baitball-only framing, the camera and telemetry center strictly on **air-to-sea ballistic biomechanics**, the **waterline impact slow-mo**, **airbag shock absorption**, and **air-to-water wing switching**.

### Numbers Audit
| Claim | Value used | Confidence |
| :--- | :--- | :--- |
| Plunge height | `30 m` (typical range `15–30 m`) | High |
| Water-entry speed | `~98 km/h` (`27.2 m/s`, range `80–100 km/h`) | High (with powered early flapping) |
| Peak entry deceleration | `~15–20 g` (short pulse; well below buckling) | High (Chang et al. 2016) |
| Underwater pursuit depth | `0 → 12 m` (`1.0 → 2.2 atm`, max `~22 m`) | High |
| Cold upwelling corridor temp | `~17°C` (inside `~23°C` Agulhas Current) | High |
| Diving bradycardia | `~160 bpm` (flight) → `~48 bpm` (underwater) | Medium-high (avian diving reflex) |

---

## 3. Visual System, Atmosphere & Radiographic X-Ray (`X`)

Follows [rules/standards/x-ray-spec.md](../../../../rules/standards/x-ray-spec.md) and [rules/standards/canvas-callouts-spec.md](../../../../rules/standards/canvas-callouts-spec.md):

| Element | Color / Shader Style | Visual Purpose |
| :--- | :--- | :--- |
| **Split Sky-to-Sea Stage** | Dynamic vertical tracking camera: crisp coastal sky (`#0c2d52 → #38bdf8 → #bae6fd`) with windswept clouds above `0 m`; emerald-indigo Agulhas upwelling (`#0e7490 → #0a3554 → #041428`) with sunbeams below `0 m`. | Grounds the `30 m` air-to-sea vertical scale instantly |
| **Cape Gannet (Hero)** | Bright white `#f8fafc` fuselage, saffron-gold head `#f59e0b → #fde047`, slate-blue conical bill `#64748b`, black facial mask & wingtips `#0f172a`. | Razor-sharp silhouette against both sky and deep turquoise water |
| **Baitball & Dolphins** | Swirling 90-sardine silver-cyan shoal (`#e0f2fe` / `#38bdf8`) + 2 patrolling common dolphins (`#334155` with hourglass cream flank) driving the ball upward. | Authentic Sardine Run ecosystem context without stealing hero focus |
| **Impact & Bubble Cone** | Crisp white splash crown at `0 m` + shimmering silver-cyan trailing air-cavity cone & Boyle-expanding bubble wake. | Makes `100 km/h` hydrodynamic entry feel visceral |
| **Radiographic X-Ray (`X`)** | 5-layer glass stack (`1 - 0.74·xa` skin fade, `rgba(138,232,255,0.78)` cyan rim), articulated avian skeleton (conical skull, straight braced neck vertebrae, sternum keel, ribs, folding wing bones), inflatable **cyan-gold subcutaneous air-sac airbags**, `#ff3b5c` beating heart + dorsal aorta, `#ff9ab6` compressing lungs, sealed-nostril & eye-goggle highlight, and `#4ade80` stomach filling with the swallowed sardine. | Teaches shock absorption + diving physiology in one cohesive museum blueprint |
| **Telemetry Side Card (Tier 4)** | Right-edge rounded glass card (`140 px` wide, `rightMargin = 166 px` reserved for X-Ray pills): live **Altitude / Depth (`+30 m` → `-12 m`)**, **Speed (`km/h`)**, **Impact G-Force (`g`)**, and **Airbag Pressure**. | Tracks the physics curve without cluttering the bird |

---

## 4. 4-Chapter Story Arc (`~96 s`, `+30 m` sky → `-12 m` underwater)

| Chapter | Window | Title | Visual & Behavioral Beats |
| :--- | :--- | :--- | :--- |
| **Ch 1** | `0–24 s` | **The Cold Corridor & Baitball** | Windswept Wild Coast sky above a turbulent Agulhas waterline. Below the waves, common dolphins herd a shimmering sardine baitball inside the `17°C` coastal corridor. At `+30 m`, our hero Cape Gannet circles with squadron mates, locking binocular eyes onto the boiling silver target. |
| **Ch 2** | `24–48 s` | **The 100 km/h Living Dart** | The hero pitches nose-down and powers downward (`+30 m → 0 m`), flapping early to surpass free-fall (`98 km/h`). Wings sweep into an **M-tuck** to steer, then snap **razor-straight** at `+4 m`. From **`38–48 s`**, time slows to **`0.22×` impact bullet-time** right as the conical beak pierces the surface—highlighting the splash crown, straight braced neck, sealed nostrils, and **inflated chest/neck airbags** in X-Ray (`X`). |
| **Ch 3** | `48–72 s` | **Bubble Spear & Underwater Flight** | Full speed resumes as the gannet plunges to `-6 m` inside a dramatic silver bubble cone while 3 squadron mates streak into the baitball around it. As drag slows its momentum, the gannet **unfolds its wings underwater**, flapping like a penguin from `-6 m → -12 m` to carve into the scattering sardines. |
| **Ch 4** | `72–96 s` | **Underwater Gulp & Sky Launch** | Snatch! The gannet catches a sardine in its serrated bill and **swallows it whole underwater** (visible sliding into the crop/stomach in X-Ray) so surface gulls cannot steal it. Wings tuck, trapped air lifts the bird buoyantly from `-12 m → 0 m`, and it bursts back into the Wild Coast sky shaking sea spray from its golden crown. |

---

## 5. State Flow & Interactivity

```mermaid
stateDiagram-v2
    [*] --> Ch1_SoarAndLock: 0s (+30 m Sky, Dolphins Herd Baitball)
    Ch1_SoarAndLock --> Ch2A_PoweredPlunge: 24s (Flap -> M-Tuck -> Spear Lock, 98 km/h)
    Ch2A_PoweredPlunge --> Ch2B_ImpactSlowMo: 38s (0.22x Water Entry, Airbags & Braced Neck)
    Ch2B_ImpactSlowMo --> Ch3_BubbleAndWingFlight: 48s (0 -> -12 m Bubble Cone -> Underwater Wing Flaps)
    Ch3_BubbleAndWingFlight --> Ch4_GulpAndLaunch: 72s (Underwater Swallow -> Buoyant Ascent -> Sky)
    Ch4_GulpAndLaunch --> [*]: 96s (Complete)
```

- **Deterministic pure-function timeline**: Every position, wing-fold factor (`0` spread → `0.5` M-tuck → `1.0` needle spear → underwater flap phase), speed, G-force pulse, and bubble cone is a pure function of `elapsed` (`0..96 s`), so pause, `2×` speed, and Chapter Jumper stay 100% deterministic.
- **4 Clickable Targets**:
  1. `gannet_airbags` — **Subcutaneous Air-Sac Airbags** (inflatable neck/chest shock absorbers)
  2. `gannet_beak_skull` — **Conical Spear-Beak & Sealed Nostrils** (low-drag entry & sinus protection)
  3. `gannet_wings` — **Dual-Mode Wings** (M-tuck dart steering + underwater flipper propulsion)
  4. `gannet_baitball` — **Sardine Run Baitball** (*Sardinops sagax* in the `17°C` Wild Coast cold corridor)
- **12 Chapter-Synced Spotlights** (3 per chapter):
  - Ch 1: `gannet_cold_corridor` (Cold Coastal Corridor • 17°C), `gannet_dolphin_herd` (Dolphins Herd the Baitball), `gannet_binocular_lock` (30 m Binocular Target Lock)
  - Ch 2: `gannet_m_tuck` (M-Shape Mid-Air Steering), `gannet_airbag_inflate` (Chest Airbags Inflate • Press X), `gannet_spear_entry` (98 km/h Impact • Sealed Nostrils)
  - Ch 3: `gannet_bubble_cone` (Trailing Air-Cavity Cone), `gannet_squadron_rain` (Squadron Plunge Rain), `gannet_underwater_flight` (Wings Become Flippers)
  - Ch 4: `gannet_underwater_gulp` (Swallowed Whole Underwater), `gannet_diving_heart` (Diving Bradycardia • Press X), `gannet_buoyant_launch` (Trapped-Air Rocket Ascent)

---

## 6. Planned Architecture Hook
- `ts/types.ts`: Add `'gannet_plunge_dive'` to `RareEpisodeId`, `GannetPlungeState`, `gannet_plunge_dive_ch0..ch3` narration cues, and 12 `gannet_*` spotlight keys.
- `ts/episodes.ts`: Pure `computeGannetKinematics(elapsed)` (altitude/depth, speed `km/h`, G-force pulse, wing-fold state, airbag inflation, heart rate), `createGannetPlungeEpisodeState`, and `stepGannetPlungeEpisode`, plus Wild Coast `GeoLocation` (`-31.6, 29.6`).
- `ts/render/episodes.ts`: Split sky-to-sea stage, animated articulated Cape Gannet with 5-layer radiographic X-Ray (`drawXrayOrganPills` with `rightMargin` clearance), dolphin-herded sardine baitball, splash crown, bubble cone, and Tier 4 Ballistic Telemetry card.
- `ts/audio.ts`: Coastal wind rush, sharp high-speed splash/cavity-collapse thump, muffled underwater bubble rumble, and gentle surfacing spray.
