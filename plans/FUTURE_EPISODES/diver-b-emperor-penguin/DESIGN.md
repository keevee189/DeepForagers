# Design Document — Hero Forager B: Emperor Penguin (*Aptenodytes forsteri*)

> **Idea ID:** `diver-b-emperor-penguin`  
> **Status:** `Exploring` *(Taxonomy: `Exploring` | `Approved` | `Parked` | `Implemented`)*  
> **Category:** Hero Forager Expansion (Polar Avian Deep Diver)  
> **Interactive Visual Storyboard:** [preview.html](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES/diver-b-emperor-penguin/preview.html)  
> **Backlog Reference:** [FUTURE_EPISODES.md — Candidate B](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES.md#L74-L80)

---

## 1. Scientific & First-Principles Audit
- **Depth, Pressure & Hypoxia Tolerance**:
  - Dives to **`565 m` (`57 atm`)** for `25+ minutes` beneath Antarctic fast ice—far deeper than any other bird.
  - Ultra-high-affinity **hemoglobin + myoglobin** lets Emperors keep hunting at arterial oxygen tensions (`~12 mmHg`) that would knock a human unconscious in seconds, paired with dramatic bradycardia (`~15 bpm` during deep dives).
- **Micro-Bubble Drag Reduction (Plumage Lubrication Physics)**:
  - Before diving, tightly interlocked feathers trap a compressed layer of air. During high-speed ascent and sprint chases through Antarctic silverfish (*Pleuragramma*), the penguin **releases millions of microscopic air bubbles** from its plumage.
  - This micro-bubble boundary layer reduces skin-friction drag dramatically—roughly **doubling burst speed** (`>25 km/h`) so the penguin can rocket vertically `2 m` out of the sea onto a thick fast-ice shelf!

---

## 2. Visual System & X-Ray (`X`) Showcase
| Layer | Visual Styling | Teaching Payoff |
| :--- | :--- | :--- |
| **Silhouette & Kinematics** | Jet-black dorsal, bright snow-white belly, warm golden ear-patch `#f59e0b`; rapid stiff-wing torpedo propulsion | Agile, nimble scale contrast against 45-ton whales |
| **Micro-Bubble Trail** | Dense twin ribbons of shimmering silver-cyan micro-bubbles streaming off the feathers during ascent & sprints | Signature visual physics spectacle |
| **X-Ray (`X`) — Plumage Air Coat** | Glowing compressed air-jacket outline along feathers transitioning into released drag-reducing bubble streams | Makes boundary-layer physics instantly intuitive |
| **X-Ray (`X`) — Avian Air Sacs & Myoglobin** | Compressed thoracic air sacs + deep crimson pectoral flight muscles packed with myoglobin | Distinct avian diving physiology vs. mammals |

---

## 3. Dive-Loop Architecture

```mermaid
stateDiagram-v2
    [*] --> IceEdgePlunge: 0 m (Compressed Plumage Air Coat)
    IceEdgePlunge --> TorpedoDescent: 0 -> 565 m (Wing-Propelled Glide)
    TorpedoDescent --> UnderIceHunt: Corkscrew Chase of Antarctic Silverfish
    UnderIceHunt --> BubbleBoostAscent: Release Micro-Bubbles (Drag Cut -> 2x Speed!)
    BubbleBoostAscent --> BallisticLaunch: Rocket +2 m Onto Fast-Ice Shelf
    BallisticLaunch --> [*]
```

---

## 4. Planned Architecture Hook
- `ts/types.ts` & `ts/divers.ts`: Add `'penguin'` to `DiverSpecies` and `DIVER_SPECS` (max depth `565 m`, Antarctic fast-ice native, ballistic ice-edge launch flag).
- `ts/render/divers.ts` & `ts/simEngine.ts`: Wing-propelled torpedo kinematics, plumage micro-bubble boundary-layer emitter, and X-Ray air-sac / myoglobin overlay.
- `ts/audio.ts`: Crisp underwater bubble-fizz surge on ascent + icy splash exit.
