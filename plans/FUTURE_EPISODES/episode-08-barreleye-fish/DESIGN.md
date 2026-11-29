# Design Document — Episode 8: Deep-Sea Barreleye Fish ("The Glass-Domed Thief")

> **Idea ID:** `episode-08-barreleye-fish`  
> **Status:** `Exploring` *(Taxonomy: `Exploring` | `Approved` | `Parked` | `Implemented`)*  
> **Category:** Rare Ocean Episode (Wave 2 — Twilight Zone Kleptoparasitism)  
> **Interactive Visual Storyboard:** [preview.html](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES/episode-08-barreleye-fish/preview.html)  
> **Backlog Reference:** [FUTURE_EPISODES.md — Episode 8](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES.md#L30-L41)

---

## 1. Scientific & First-Principles Audit
- **Depth & Pressure**: `600–800 m` (`61–81 atm`, lower mesopelagic / twilight-midnight boundary), ambient temperature `4.5°C`.
- **Optical Physics (Green-Tinted Lenses vs. Blue Skylight)**:
  - Downwelling ocean sunlight at `700 m` is strictly narrow-band blue (`~475 nm`) and extraordinarily dim (`<10⁻⁸` of surface intensity).
  - *Macropinna microstoma* uses **tubular eyes** packed with rod cells plus **emerald-green yellow-pigmented lenses** that attenuate ambient `475 nm` blue skylight while transmitting longer-wavelength bioluminescence—making transparent gelatinous prey and bioluminescent copepods pop into sharp contrast!
- **Transparent Fluid-Filled Shield Dome**:
  - A delicate, crystal-clear membrane encapsulates the top of the head in refractive fluid. Two small dark spots above the mouth are **olfactory nares (nostrils)**—*not* eyes! The real eyes are the two glowing emerald cylinders rotating smoothly inside the glass dome from `90°` (straight up) to `0°` (straight forward).
- **Ecological Behavior (Kleptoparasitism)**:
  - Giant colonial siphonophores (*Apolemia* / *Praya*, `10 m+` long) drift as pulsing bioluminescent curtains trailing venomous nematocyst filaments. The barreleye hovers motionless below on broad flat pectoral fins, spots trapped crustaceans upward, rotates its eyes forward, and darts between tentacles to steal prey while its fluid dome shields its eyes from stings.

---

## 2. Visual System & Atmosphere
| Element | Color / Shader Style | Visual Purpose |
| :--- | :--- | :--- |
| **Twilight Abyss Backdrop** | `#020b1b` → `#01050e` with faint `475 nm` indigo downwelling shafts | Establishes the silhouette-hunting light regime |
| **Transparent Skull Dome** | `rgba(165, 243, 252, 0.14)` fill + crisp specular crescent rim `#e0f2fe` | Unmistakable glass-helmet silhouette |
| **Emerald Tubular Eyes** | Radial glow `#10b981` → `#6ee7b7` inside darkened eyecups | Instant focal "WOW" landmark |
| **Siphonophore Curtain** | Translucent violet-cyan bells `#a78bfa` + trailing stinging filaments `#f472b6` | Dramatic living curtain framing the top third |
| **X-Ray (`X`) Overlay** | Dashed optical field-of-view cones + `475 nm` blue-filter vs. green-pass wavelength badge | Turns the fish into a live optical instrument |

---

## 3. 4-Chapter Story Arc (`~96 s`, `700 m`, `71 atm`)

| Chapter | Window | Title | Visual & Behavioral Beats |
| :--- | :--- | :--- | :--- |
| **Ch 1** | `0–24 s` | **Ghost of the Twilight** | Camera reveals a motionless barreleye hovering beneath a glowing 10 m siphonophore curtain; spotlights debunk the "fake nostril eyes" and reveal the real emerald eyes inside the glass dome. |
| **Ch 2** | `24–48 s` | **Green-Lens Silhouette** | Tubular eyes lock straight upward (`90°`); faint downwelling blue light silhouettes trapped copepods inside the stinging curtain while emerald lenses filter out background glare. |
| **Ch 3** | `48–72 s` | **The Tentacle Heist** | Eyes smoothly rotate `90° → 0°` forward; the barreleye tilts nose-up, slips between pulsing nematocyst filaments, snatches a stolen crustacean, and deflects a grazing sting off its transparent dome. |
| **Ch 4** | `72–96 s` | **Living Optical Instrument** | Wide twilight pullback as the siphonophore drifts on and the barreleye settles back into motionless upward scan, celebrating deep-sea optical evolution. |

---

## 4. State Flow & Interactivity

```mermaid
stateDiagram-v2
    [*] --> Ch1_HoverScan: 0s (Eyes 90° Up)
    Ch1_HoverScan --> Ch2_OpticalLock: 24s (Target Silhoutted)
    Ch2_OpticalLock --> Ch3_EyeRotateForward: 48s (Eyes 90° -> 0°)
    Ch3_EyeRotateForward --> Ch3_TentacleSnatch: 54s (Dart + Dome Deflect)
    Ch3_TentacleSnatch --> Ch4_TwilightDrift: 72s (Eyes 0° -> 90°)
    Ch4_TwilightDrift --> [*]: 96s (Complete)
```

- **4 Clickable Targets**: `barreleye_dome` (Transparent Shield), `barreleye_eyes` (Rotating Emerald Tubular Eyes), `barreleye_siphonophore` (Colonial Siphonophore Curtain), `barreleye_prey` (Stolen Twilight Crustacean).
- **12 Chapter-Synced Spotlights**: 3 per chapter (`storyMode: 'chapter_sync'`), including X-Ray hints (`Green Lens Filter • Press X`, `Rotating Optic Nerve • Press X`, `Nematocyst Shield • Press X`).

---

## 5. Planned Architecture Hook
- `ts/types.ts`: Add `'barreleye_thief'` to `RareEpisodeId`, `BarreleyeState`, and 12 `barreleye_*` spotlight keys.
- `ts/episodes.ts`: Pure `computeBlueAttenuation(depthM)` + `createBarreleyeState()` / `stepBarreleyeEpisode()` with smooth eye-angle interpolation (`eyePitchDeg: 90 -> 0 -> 90`).
- `ts/render/episodes.ts`: Translucent fluid-dome renderer, articulated siphonophore curtain with sinusoidal tentacle drag, and X-Ray optical cone overlay.
- `ts/audio.ts`: Ethereal crystalline twilight shimmer + soft tentacle-pulse hum.
