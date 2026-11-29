# Design Document — Episode 9: Pelagic Thresher Shark ("The Underwater Bullwhip")

> **Idea ID:** `episode-09-thresher-shark`  
> **Status:** `Exploring` *(Taxonomy: `Exploring` | `Approved` | `Parked` | `Implemented`)*  
> **Category:** Rare Ocean Episode (Wave 2 — Hydrodynamic Shockwave Hunting)  
> **Interactive Visual Storyboard:** [preview.html](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES/episode-09-thresher-shark/preview.html)  
> **Backlog Reference:** [FUTURE_EPISODES.md — Episode 9](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES/episode-09-thresher-shark/preview.html)

---

## 1. Scientific & First-Principles Audit
- **Depth & Pressure**: `20–120 m` (`3–13 atm`, sunlit-to-upper-twilight pelagic zone), ambient temperature `16.0°C`.
- **Tail-Whip Kinematics (Oliver et al., 2013)**:
  - *Alopias pelagicus* possesses an elongated upper caudal lobe equal to **~50% of its total body length** (`~1.6 m` tail on a `3.2 m` shark).
  - **4-Stage Mechanical Sequence**: (1) High-speed lunge toward a compressed sardine baitball → (2) abrupt **pectoral-fin braking** & nose-down pitch → (3) rapid dorsal spine flexion catapulting the tail overhead at **`>80 km/h` (`~22 m/s`)** → (4) recovery glide to harvest stunned fish.
- **Cavitation & Hydrodynamic Shockwave Physics**:
  - At `~22 m/s` tip velocity, local dynamic pressure drop ($\Delta P \approx \frac{1}{2}\rho v^2 \approx 2.5\text{ atm}$) combined with rapid tip acceleration drops local pressure below vapor pressure near the surface, nucleating a **luminous white crescent of cavitation micro-bubbles** and an acoustic pressure shockwave that stuns or kills `2–7` sardines simultaneously—even those never physically touched by the fin!

---

## 2. Visual System & Atmosphere
| Element | Color / Shader Style | Visual Purpose |
| :--- | :--- | :--- |
| **Pelagic Blue Column** | `#083863` → `#031830` with crisp animated sun caustics | Bright pelagic contrast against dark abyssal episodes |
| **Thresher Shark Silhouette** | Metallic slate-indigo dorsal `#334155`, silver-white belly `#e2e8f0`, scythe-like caudal lobe | Unmistakable elongated whip-tail silhouette |
| **Sardine Baitball** | 60+ shimmering boid-flocking silver fish `#cbd5e1` with specular flashes | Dynamic visual target that parts around the whip |
| **Cavitation Crescent** | High-contrast foaming white-cyan bubble arc `#ecfeff` + expanding pressure ring | Signature "WOW" frame of the episode |
| **X-Ray (`X`) Overlay** | Velocity vectors (`22 m/s`), local pressure-drop heatmap, and shockwave iso-bars | Explains *how* fish are stunned without direct contact |

---

## 3. 4-Chapter Story Arc (`~90 s`, `45 m`, `5.5 atm`)

| Chapter | Window | Title | Visual & Behavioral Beats |
| :--- | :--- | :--- | :--- |
| **Ch 1** | `0–20 s` | **Herding the Baitball** | Thresher shark sweeps wide tightening arcs around a swirling silver sardine school, packing them into a dense shimmering sphere. |
| **Ch 2** | `20–42 s` | **The Pectoral Brake** | Shark accelerates straight into the baitball flank, flares broad pectoral fins to brake hard, and pitches nose-down—coiling elastic energy along its spine. |
| **Ch 3** | `42–68 s` | **Sonic Whip & Cavitation** | Overhead tail-slap fires at `>80 km/h` (2 dramatic strikes), carving a luminous white cavitation bubble crescent and sending stunned sardines tumbling in slow motion. |
| **Ch 4** | `68–90 s` | **Calm Harvest** | The baitball scatters; the shark loops gracefully back through the drifting silver cloud, plucking stunned fish effortlessly. |

---

## 4. State Flow & Interactivity

```mermaid
stateDiagram-v2
    [*] --> Ch1_HerdOrbit: 0s (Compress Baitball)
    Ch1_HerdOrbit --> Ch2_PectoralBrake: 20s (Lunge + Nose-Down Pitch)
    Ch2_PectoralBrake --> Ch3_OverheadWhip: 42s (>80 km/h Whip + Cavitation Arc)
    Ch3_OverheadWhip --> Ch4_CalmHarvest: 68s (Collect Stunned Sardines)
    Ch4_CalmHarvest --> [*]: 90s (Complete)
```

- **4 Clickable Targets**: `thresher_tail` (Scythe Caudal Whip), `thresher_cavitation` (Cavitation Bubble Crescent), `thresher_pectorals` (Hydrodynamic Braking Fins), `thresher_baitball` (Sardine Baitball).
- **12 Chapter-Synced Spotlights**: 3 per chapter, including X-Ray hints (`80 km/h Tip Speed • Press X`, `Cavitation Shockwave • Press X`).

---

## 5. Planned Architecture Hook
- `ts/types.ts`: Add `'thresher_whip'` to `RareEpisodeId`, `ThresherWhipState`, `SardineAgent`, and 12 `thresher_*` spotlight keys.
- `ts/episodes.ts`: Pure `computeCavitationPressureDropAtm(tipSpeedMps)` + multi-segment spine/tail whip kinematics & sardine stun physics.
- `ts/render/episodes.ts`: Articulated scythe-tail shark renderer, 60-fish boid baitball, expanding cavitation bubble crescent, and X-Ray shockwave iso-bars.
- `ts/audio.ts`: Low-frequency water-whoosh buildup + crisp underwater cavitation crack/pop SFX.
