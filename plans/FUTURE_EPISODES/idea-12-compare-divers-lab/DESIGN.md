# Design Document — Idea 12: Side-by-Side "Compare Divers" Physiology Lab

> **Idea ID:** `idea-12-compare-divers-lab`  
> **Status:** `Exploring` *(Taxonomy: `Exploring` | `Approved` | `Parked` | `Implemented`)*  
> **Category:** Platform UX — Comparative Marine Physiology  
> **Interactive Prototype:** [preview.html](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES/idea-12-compare-divers-lab/preview.html)  
> **Backlog Reference:** [FUTURE_EPISODES.md — Idea 12](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES.md#L232-L248)

---

## 1. Problem & Learning Goal
DeepForagers simulates four extraordinary polar divers (**Bull Sperm Whale**, **Bull Elephant Seal**, **Weddell Seal**, **Arctic Narwhal**)—and will soon add reptiles, birds, and beaked whales. Observing them one at a time hides the comparative physics (*why can an Elephant Seal hit `2,388 m` at `240 atm` with `6 bpm` bradycardia while a Weddell Seal caps near `723 m`?*).

## 2. Visual System & Layout Blueprint
- **Entry Points**: Accessible from the Field Guide header (`Compare Divers`) or Settings popover (auto-pauses active dive, `Esc` closes).
- **Data-Driven Comparison Matrix (Zero Hardcoded Drift)**: Reads directly from `DIVER_SPECS` via `getDiverComparisonMetrics()` to render aligned visual bars across all divers for:
  1. **Max Dive Depth & Pressure** (`m` / `atm`, with Sunlight / Twilight / Midnight zone markers)
  2. **Extreme Bradycardia Drop** (surface `bpm` → deep `bpm`)
  3. **Alveolar Collapse / Freefall Glide Depth** (`m`)
  4. **Primary Oxygen Store & Signature Hunting Skill**
- **1-Click Launch**: Clicking any diver column closes the lab and launches straight into that diver's live simulation.

```mermaid
stateDiagram-v2
    [*] --> CompareLabOpen: Click Compare Divers (Auto-Pause)
    CompareLabOpen --> LiveDiver: Click Any Diver Column (1-Click Launch)
    CompareLabOpen --> [*]: Press Esc or Close (Resume)
```

## 3. Planned Architecture Hook
- `ts/divers.ts`: Export pure `getDiverComparisonMetrics()` projecting directly from `DIVER_SPECS`.
- `index.html`, `styles.css`, `ts/ui/controllers.ts`, `ts/app.ts`: Frosted-glass modal, responsive 4-column bar grid, 1-click diver launch, and metric-parity unit tests in `tests/simulation.test.ts`.
