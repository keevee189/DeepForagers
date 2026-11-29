# Design Document — Hero Forager A: Leatherback Sea Turtle (*Dermochelys coriacea*)

> **Idea ID:** `diver-a-leatherback-turtle`  
> **Status:** `Exploring` *(Taxonomy: `Exploring` | `Approved` | `Parked` | `Implemented`)*  
> **Category:** Hero Forager Expansion (Reptilian Deep Diver)  
> **Interactive Visual Storyboard:** [preview.html](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES/diver-a-leatherback-turtle/preview.html)  
> **Backlog Reference:** [FUTURE_EPISODES.md — Candidate A](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES.md#L64-L72)

---

## 1. Scientific & First-Principles Audit
- **Depth, Pressure & Thermal Paradox**:
  - Dives to **`1,200 m` (`121 atm`)** in `0–4°C` subpolar/deep waters—yet maintains an internal core temperature up to **`+18°C` warmer** than ambient water (**gigantothermy**).
  - **Countercurrent Heat Exchangers (*Retia Mirabilia*)**: Warm arterial blood flowing into the huge wing-like front flippers transfers heat directly to cold returning venous blood, preventing catastrophic heat loss in icy water.
- **Compressible Leathery Carapace**:
  - Unlike hard-shelled turtles, *Dermochelys* has no rigid fused ribs; its flexible, oil-saturated dermal carapace with 7 hydrodynamic longitudinal ridges **flexes smoothly under `121 atm`** without fracturing.
- **Venomous Jellyfish Foraging & Esophageal Papillae Ratchet**:
  - Hunts giant lion's mane jellyfish and deep bioluminescent siphonophores (`~95%` water). Its esophagus is lined with **hundreds of backward-pointing keratin spikes (papillae)**—a biological one-way ratchet that lets the turtle expel swallowed seawater while preventing slippery jellyfish from escaping!
- **Sleep Dive Accuracy Note**: Leatherbacks do not perform deep upside-down REM spirals like elephant seals; `Sleep Dive` models calm, buoyant shallow pelagic resting (`15–35 m`).

---

## 2. Visual System & X-Ray (`X`) Showcase
| Layer | Visual Styling | Teaching Payoff |
| :--- | :--- | :--- |
| **Silhouette & Kinematics** | Dark slate-blue ridged carapace `#1e293b` with pale star-like speckles + sweeping bird-like figure-8 front flipper strokes | Completely distinct locomotion from whales & seals |
| **Prey (Twilight Jellies)** | Translucent pulsing amber-magenta lion's mane bells & bioluminescent siphonophore ribbons | High-contrast luminous targets in the twilight zone |
| **X-Ray (`X`) — Flipper Heat Loops** | Warm crimson-gold countercurrent arteries (`#f97316`) paired with cool cyan veins (`#38e8ff`) at the flipper shoulders | Shows *how* a reptile stays warm in `2°C` water |
| **X-Ray (`X`) — Papillae Ratchet** | Illuminated throat/esophagus silhouette displaying backward-pointing keratin spines locking a jellyfish in place | Unforgettable "wow" anatomy reveal |

---

## 3. Dive-Loop Architecture

```mermaid
stateDiagram-v2
    [*] --> SurfaceBreath: 0 m (Shallow Lungs Full)
    SurfaceBreath --> WingDescent: 0 -> 1,200 m (Figure-8 Flapping + Carapace Flex)
    WingDescent --> JellyHunt: Twilight/Midnight (Venomous Jellyfish & Siphonophores)
    JellyHunt --> PapillaeSwallow: Spiky One-Way Esophagus Ratchet
    PapillaeSwallow --> Ascent: Countercurrent Heat Retained
    Ascent --> [*]: Surface Recovery
```

---

## 4. Planned Architecture Hook
- `ts/types.ts` & `ts/divers.ts`: Add `'leatherback'` to `DiverSpecies` and `DIVER_SPECS` (max depth `1,200 m`, typical `450 m`, shallow pelagic sleep `25 m`, core temp `+18°C` delta).
- `ts/render/divers.ts`: Articulated figure-8 front-flipper wing kinematics + X-Ray countercurrent shoulder loops and esophageal papillae overlay.
- `ts/data.ts`: Add Lion's Mane Jellyfish & Deep Siphonophore prey interactions tailored to `'leatherback'`.
