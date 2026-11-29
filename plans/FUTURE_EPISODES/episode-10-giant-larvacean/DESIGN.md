# Design Document — Episode 10: Giant Deep-Sea Larvacean ("The 1-Meter Mucus Palace")

> **Idea ID:** `episode-10-giant-larvacean`  
> **Status:** `Exploring` *(Taxonomy: `Exploring` | `Approved` | `Parked` | `Implemented`)*  
> **Category:** Rare Ocean Episode (Wave 2 — Midwater Filter Architecture & Biological Carbon Pump)  
> **Interactive Visual Storyboard:** [preview.html](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES/episode-10-giant-larvacean/preview.html)  
> **Backlog Reference:** [FUTURE_EPISODES.md — Episode 10](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES/episode-10-giant-larvacean/preview.html)

---

## 1. Scientific & First-Principles Audit
- **Depth & Pressure**: `200–600 m` (`21–61 atm`, mesopelagic twilight zone), ambient temperature `6.5°C`.
- **Scale Miracle (`~11×` Body-Length Architecture)**:
  - *Bathochordaeus* is a tiny tadpole-like tunicate (`~9 cm` long) that secretes an intricate, translucent **1-meter-wide two-chambered mucus filtration house** around itself—every single day!
- **Dual-Mesh Low-Reynolds-Number Hydrodynamics**:
  - Rhythmic tail beats (`~1.5 Hz`) inside the inner chamber pump **`40–80 liters/hour`** of seawater through two nested filters:
    1. **Outer Coarse Filter Screen**: Rejects large, clogging marine-snow aggregates.
    2. **Inner Ultra-Fine Mesh**: Traps micron-scale bacteria, picoplankton, and organic detritus, funneling concentrated food straight to the larvacean's mouth.
- **Climate & Abyssal Impact (The Biological Carbon Pump)**:
  - Once the outer screen clogs after `~24 hours`, the larvacean slips out an **escape hatch**, leaving the abandoned house behind. The sticky mucus collapses into a dense, fast-sinking **"sinker"** (`~800 m/day`) that delivers a massive fraction of surface carbon straight to the abyssal floor—feeding deep-sea brittle stars, sea cucumbers, and locking atmospheric carbon away for centuries!

---

## 2. Visual System & Atmosphere
| Element | Color / Shader Style | Visual Purpose |
| :--- | :--- | :--- |
| **Mesopelagic Twilight** | `#041126` → `#020714` with drifting marine-snow flecks | Calm, cathedral-like deep-water stage |
| **Outer Mucus Dome** | Ethereal translucent cyan-violet `#67e8f9` / `#a78bfa` (`0.14–0.28` alpha) | Delicate 1-meter architectural sculpture |
| **Inner Filtration Chamber** | Luminous golden-aqua mesh ribs `#5eead4` pulsing softly with tail beats | Reveals nested dual-filter geometry |
| **Tadpole Architect** | Warm translucent peach-gold `#fdba74` undulating at center | Dramatic `9 cm` vs. `100 cm` scale contrast |
| **X-Ray (`X`) Overlay** | Laminar flow streamlines (blue in → gold filtered → clean out) + carbon-flux counter (`mg C / day`) | Visualizes invisible fluid pumping & climate pump |

---

## 3. 4-Chapter Story Arc (`~96 s`, `400 m`, `41 atm`)

| Chapter | Window | Title | Visual & Behavioral Beats |
| :--- | :--- | :--- | :--- |
| **Ch 1** | `0–24 s` | **Architecture in the Dark** | Camera frames the glowing, 1-meter translucent mucus cathedral suspended in midwater, zooming attention to the tiny 9 cm tail-beating tadpole inside. |
| **Ch 2** | `24–48 s` | **Dual-Mesh Pump** | Rhythmic tail beats draw shimmering streams of marine snow through the coarse outer dome while micron particles funnel through the fine inner chamber to the mouth. |
| **Ch 3** | `48–72 s` | **Clog & Escape Hatch** | Coarse marine snow gradually coats and clogs the outer dome; the tiny larvacean slips cleanly out the escape hatch and begins inflating a fresh miniature mucus bud. |
| **Ch 4** | `72–96 s` | **Sinking Carbon Elevator** | The abandoned 1-meter palace collapses into a dense carbon-rich sinker plummeting into the abyss, feeding benthic scavengers and powering Earth's biological carbon pump. |

---

## 4. State Flow & Interactivity

```mermaid
stateDiagram-v2
    [*] --> Ch1_CathedralReveal: 0s (1m Dual-Mesh House)
    Ch1_CathedralReveal --> Ch2_LaminarPump: 24s (40-80 L/hr Filtration)
    Ch2_LaminarPump --> Ch3_ClogAndEscape: 48s (Outer Screen Clogs -> Escape Hatch)
    Ch3_ClogAndEscape --> Ch4_CarbonSinker: 72s (House Collapses -> 800 m/day Sink)
    Ch4_CarbonSinker --> [*]: 96s (Complete)
```

- **4 Clickable Targets**: `larvacean_architect` (9 cm *Bathochordaeus* Tadpole), `larvacean_outer_dome` (Coarse Outer Pre-Filter), `larvacean_inner_mesh` (Ultra-Fine Inner Mesh), `larvacean_sinker` (Collapsing Carbon Sinker).
- **12 Chapter-Synced Spotlights**: 3 per chapter, including X-Ray hints (`Laminar Flow • Press X`, `Micron Sieve • Press X`, `Carbon Pump • Press X`).

---

## 5. Planned Architecture Hook
- `ts/types.ts`: Add `'giant_larvacean'` to `RareEpisodeId`, `LarvaceanState`, and 12 `larvacean_*` spotlight keys.
- `ts/episodes.ts`: Pure `computeFiltrationRateLph(tailFreqHz, clogFraction)` + house inflation/collapse & sinker terminal-velocity physics.
- `ts/render/episodes.ts`: Multi-layer Bezier mucus cathedral renderer, laminar flow particle streamlines, escape-hatch animation, and X-Ray flow/carbon overlay.
- `ts/audio.ts`: Soft rhythmic `1.5 Hz` harmonic pumping pulse + gentle abyssal drift ambience.
