# Design Document — Episode 8: Deep-Sea Barreleye Fish ("The Glass-Domed Thief")

> **Idea ID:** `episode-08-barreleye-fish`  
> **Status:** `Implemented` *(Taxonomy: `Exploring` | `Approved` | `Parked` | `Implemented`)*  
> **Category:** Rare Ocean Episode (Wave 2 — Twilight Zone Kleptoparasitism & Optical Physics)  
> **Interactive Visual Storyboard:** [preview.html](./preview.html)  
> **Backlog Reference:** [ideas.md — Episode 8](../ideas.md)

---

## 1. Scientific & First-Principles Audit
- **Depth & Pressure**: `600–800 m` (`61–81 atm`, lower mesopelagic / twilight-midnight boundary), ambient temperature `4.5°C`, body length `~15 cm` (*Macropinna microstoma*).
- **70-Year Mystery (MBARI ROV Discovery, 2004–2009)**:
  - Described from trawl specimens in **1939**, *Macropinna microstoma* baffled biologists for seven decades because fishing nets shredded its fragile transparent head shield on ascent. Only intact in-situ MBARI ROV footage revealed the fluid-filled dome and rotating eyes alive at `600–800 m`.
- **Optical Physics (`475 nm` Blue Skylight vs. Green-Pigmented Lenses)**:
  - Downwelling ocean sunlight at `700 m` is strictly narrow-band blue (`~475 nm`) and extraordinarily dim (`<10⁻⁸` of surface intensity).
  - *Macropinna* packs two large **tubular eyes** with dense rod cells and **emerald-green yellow-pigmented lenses** that filter out `475 nm` ambient blue glare while transmitting longer-wavelength bioluminescence—breaking the ventral **counter-illumination camouflage** used by mesopelagic prey (like DeepForagers's Lanternfish!) and making translucent gelatinous predators and trapped crustaceans pop into crisp contrast.
- **Transparent Fluid-Filled Shield Dome & Nostril Misdirection**:
  - Two small dark spots right above the tiny mouth are **olfactory nares (nostrils)**—*not* eyes! The real eyes are the two glowing emerald cylinders suspended inside a refractive, fluid-filled glass dome covering the forehead.
  - Because the dome seals the eyes in clear fluid, the eyes can smoothly **gimbal-rotate from `90°` (straight upward) to `0°` (straight forward)** inside the skull as the fish pitches nose-up, keeping unbroken binocular lock on overhead prey.
- **Kleptoparasitism & Nematocyst Shielding**:
  - Giant colonial siphonophores (*Apolemia* / *Praya*, `10 m+` long)—hundreds of specialized zooid clones working as one pulsing chandelier—drift through the twilight zone trailing venomous nematocyst filaments.
  - The barreleye hovers motionless below on broad flat pectoral fins, spots snared copepods and small crustaceans upward, swivels its eyes forward, and threads between tentacles to steal prey while its fluid dome deflects grazing stinging cells.

---

## 2. Harmonious 4-WOW Architecture & Visual Guardrails

Rather than firing every effect at once, the four signature WOW moments are sequenced as a single cause-and-effect heist where each reveal sets up the next:

1. **WOW #1 — "Fake Nostril Eyes" Misdirection & Gimbal Eye-Lock**:
   - Ch 1 deliberately frames the dark olfactory nares before twilight catches the glass dome and reveals the emerald globes inside the skull.
   - Ch 3 delivers the signature anatomical payoff: as the fish pitches nose-up (`0° → -42°`), its tubular eyes counter-rotate smoothly (`90° → 0°`) like a biological camera gimbal, keeping gaze pinned on the prey.
2. **WOW #2 — "Through the Emerald Lens" Live Optical Filter**:
   - Ch 2 projects an upward emerald optical scan cone that cuts through `475 nm` blue haze to expose the trapped crustacean silhouette.
   - **X-Ray (`X`)** adds an upper-right circular **"Through the Emerald Lens" PiP inset** splitting raw `475 nm` blue skylight glare (washed-out prey/bells) against the green-filtered view (sharp silhouette contrast), plus internal brain/optic stalks and live `EYE PITCH` telemetry.
3. **WOW #3 — Nematocyst Sparks Deflecting Off the Fluid Dome**:
   - Immediately after the Ch 3 snatch, a recoiling tentacle grazes the curved outer forehead, scattering harmless magenta-white nematocyst micro-sparks along the dome meniscus while the emerald eyes remain untouched beneath—viscerally answering *why* the glass helmet exists.
4. **WOW #4 — Living Colonial Siphonophore "Chandelier"**:
   - Undulating translucent nectophore swimming bells fire peristaltic jet pulses above two depth-sorted layers of damped-pendulum stinging filaments, flashing a traveling violet-pink bioluminescent snare ripple only when prey is captured (Ch 2) or brushed (Ch 3).

### Two Core Visual Guardrails
- **Contrast Calibration (WOW #2 vs. WOW #4)**: Keep the siphonophore bells and prey ethereal, translucent, and low-alpha in resting normal view—reserving bright violet-pink bioluminescent pulses strictly for snare (Ch 2) and recoil (Ch 3). That ensures the emerald lens filter produces a genuine "night-vision goggles" leap in contrast.
- **Two-Layer Clarity Split**: **Normal Mode** stays pure documentary cinema (glass rim specular sweep, gimbal eye-lock, soft scan shimmer, ghostly chandelier, meniscus deflection sparks). **X-Ray Mode (`X`)** reveals the living optical instrument (the "Through the Emerald Lens" split PiP inset, dashed binocular FOV cones, internal brain & pivoting optic stalks, and live `EYE PITCH` readout).

---

## 3. Visual System & Atmosphere
| Element | Color / Shader Style | Visual Purpose |
| :--- | :--- | :--- |
| **Twilight Abyss Backdrop** | `#030e24` → `#010611` → `#000208` with faint `475 nm` blue shafts | Establishes the silhouette-hunting light regime |
| **Transparent Skull Dome** | `rgba(165, 243, 252, 0.14)` fill + crisp cyan-white rim `#bae6fd` + skylight sweep | Unmistakable glass-helmet silhouette & blast shield |
| **Emerald Tubular Eyes** | Dark eyecup barrels + radial glow `#10b981` → `#a7f3d0` | Instant focal "WOW" landmark inside the skull |
| **Siphonophore Chandelier** | Ghostly resting bells `rgba(167, 139, 250, 0.24)` → snare/recoil flash `#f472b6` | Ethereal 10 m predator that preserves filter contrast |
| **Nematocyst Sparks** | Crisp magenta-white arc ripple `#fdf4ff` / `#f472b6` along outer dome rim | Shows venom discharge deflected harmlessly off fluid shield |
| **X-Ray (`X`) Optical Lab** | Dashed FOV cones, internal brain/optic stalks, & upper-right **"Emerald Lens"** split PiP inset | Turns the fish into a live optical-filtering instrument |

---

## 4. 4-Chapter Story Arc (`~96 s`, `700 m`, `71 atm`)

| Chapter | Window | Title | Sub-Beats & Choreography |
| :--- | :--- | :--- | :--- |
| **Ch 1** | `0–24 s` | **Ghost of the Twilight** | **Beat 1A (`0–10 s`)**: Motionless hover on feathered pectoral fins; spotlight frames dark nostrils above the mouth (*"Wait—not eyes!"*).<br>**Beat 1B (`10–16 s`)**: Faint `475 nm` skylight sweeps across the skull rim, illuminating the fluid glass dome & twin emerald eyes.<br>**Beat 1C (`16–24 s`)**: Pulsing 10 m colonial siphonophore chandelier glides into the upper frame. |
| **Ch 2** | `24–48 s` | **Green-Lens Silhouette** | **Beat 2A (`24–34 s`)**: Drifting copepod hits a trailing filament—triggering a cascading violet-pink snare ripple & slow upward reel.<br>**Beat 2B (`34–48 s`)**: Tubular eyes (`90°` up) project an emerald filter cone that strips `475 nm` blue haze, snapping the trapped prey into sharp silhouette lock. |
| **Ch 3** | `48–72 s` | **The Tentacle Heist** | **Beat 3A (`48–56 s` — *Gimbal Lock*)**: Body pitches nose-up (`0° → -42°`) while eyes smoothly counter-rotate `90° → 0°` forward, never breaking target lock.<br>**Beat 3B (`56–64 s` — *The Snatch*)**: Fish threads gently between parting tentacles and nips the stolen crustacean.<br>**Beat 3C (`64–72 s` — *Glass Shield*)**: Adjacent filament whips across the forehead—magenta-white nematocyst sparks ripple harmlessly off the dome rim. |
| **Ch 4** | `72–96 s` | **Living Optical Instrument** | Fish backs cleanly clear of the curtain, levels horizontal as its eyes swivel smoothly `0° → 90°` upward, and the giant siphonophore drifts peacefully away into twilight. |

---

## 5. State Flow & Interactivity

```mermaid
stateDiagram-v2
    [*] --> Ch1A_HoverIllusion: 0s (Nostril Misdirection)
    Ch1A_HoverIllusion --> Ch1B_DomeReveal: 10s (475nm Rim Sweep)
    Ch1B_DomeReveal --> Ch1C_ChandelierArrival: 16s (Siphonophore Glides In)
    Ch1C_ChandelierArrival --> Ch2A_TentacleSnare: 24s (Copepod Snared + Alarm Wave)
    Ch2A_TentacleSnare --> Ch2B_EmeraldLock: 34s (90° Upward Filter Cone)
    Ch2B_EmeraldLock --> Ch3A_GimbalRotate: 48s (Nose-Up Pitch + Eyes 90° -> 0°)
    Ch3A_GimbalRotate --> Ch3B_TentacleSnatch: 56s (Part Tentacles + Snatch Prey)
    Ch3B_TentacleSnatch --> Ch3C_DomeDeflect: 64s (Nematocyst Sparks Off Dome)
    Ch3C_DomeDeflect --> Ch4_TwilightEscape: 72s (Level Out + Eyes 0° -> 90°)
    Ch4_TwilightEscape --> [*]: 96s (Complete)
```

- **4 Clickable Targets**:
  - `barreleye_dome` (Transparent Fluid-Filled Shield Dome)
  - `barreleye_eyes` (Gimbal-Rotating Emerald Tubular Eyes)
  - `barreleye_siphonophore` (10 m Colonial Siphonophore Chandelier)
  - `barreleye_prey` (Stolen Twilight Crustacean / Counter-Illumination Prey)
- **12 Chapter-Synced Spotlights**: 3 per chapter (`storyMode: 'chapter_sync'`), covering nostril misdirection, MBARI dome discovery, green-lens `475 nm` filtering (`Press X`), gimbal counter-rotation, tentacle parting, nematocyst dome deflection, and upward scan reset.

---

## 6. Planned Architecture Hook
- `ts/types.ts`: Add `'barreleye_thief'` to `RareEpisodeId`, `BarreleyeState` (sub-beat timers, `eyePitchDeg`, `bodyPitchRad`, filament deflection offsets, nematocyst spark particles), and 12 `barreleye_*` spotlight keys.
- `ts/episodes.ts`: Pure `computeBlueAttenuation(depthM)`, damped-filament parting/recoil math, and `createBarreleyeState()` / `stepBarreleyeEpisode()` with continuous gimbal eye-lock interpolation (`90° → 0° → 90°`).
- `ts/render/episodes.ts`: Translucent fluid-dome renderer, two-layer colonial siphonophore chandelier with traveling snare ripples, nematocyst meniscus sparks, X-Ray optic-stalk/brain anatomy, and upper-right **"Through the Emerald Lens"** split PiP inset.
- `ts/audio.ts`: Ethereal crystalline twilight shimmer, soft siphonophore pulse hum, delicate suction-nip cue, and crisp microscopic static crackle on dome sting deflection.
