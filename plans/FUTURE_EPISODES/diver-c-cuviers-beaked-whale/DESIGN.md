# Design Document — Hero Forager C: Cuvier's Beaked Whale (*Ziphius cavirostris*)

> **Idea ID:** `diver-c-cuviers-beaked-whale`  
> **Status:** `Exploring` *(Taxonomy: `Exploring` | `Approved` | `Parked` | `Implemented`)*  
> **Category:** Hero Forager Expansion (Extreme-Depth Stealth Cetacean)  
> **Interactive Visual Storyboard:** [preview.html](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES/diver-c-cuviers-beaked-whale/preview.html)  
> **Backlog Reference:** [FUTURE_EPISODES.md — Candidate C](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES.md#L82-L89)

---

## 1. Scientific & First-Principles Audit
- **Absolute Mammalian Depth & Endurance Record**:
  - Verified dive record: **`2,992 m` (`300 atm`)** and **`3 hours 42 minutes`** on a single breath (Schorr et al., 2014; Quick et al., 2020)—surpassing even the Sperm Whale!
- **Acoustic Stealth Against Orcas**:
  - Unlike Sperm Whales clicking near the surface, Cuvier's Beaked Whales dive in **total vocal silence** until below **`~250–400 m`**, hiding acoustically from surface-hunting killer whales.
- **Flipper-Pocket Streamlining & Diagonal Silent Ascent**:
  - Tucks pectoral flippers flush into recessed **body pockets** during descent to slash hydrodynamic drag ($C_d$), then ascends along a **slow, shallow diagonal trajectory** (sometimes surfacing kilometers away from the dive spot) to avoid predation and manage extreme decompression stress.
- **Piston-Tongue Suction Feeding**:
  - Nearly toothless (only 2 tiny tusks at the lower jaw tip in males); throat grooves expand while a muscular tongue retracts like a piston, generating sharp intra-oral negative pressure to vacuum abyssal squid whole.

---

## 2. Visual System & X-Ray (`X`) Showcase
| Layer | Visual Styling | Teaching Payoff |
| :--- | :--- | :--- |
| **Silhouette** | Sleek goose-beaked rostrum, pale cream scarred head `#cbd5e1`, slate-taupe body `#475569`, recessed flipper pockets | Distinct hydrodynamic "submarine" profile |
| **Stealth vs. Active Sonar** | `0–350 m`: Dotted *"RADIO SILENCE"* stealth aura → `350 m+`: Focused pale-cyan echolocation clicks engage | Visually dramatizes predator-evasion acoustics |
| **X-Ray (`X`) — Flipper Pockets & Piston Tongue** | Recessed flipper-slot outline + animated oral suction vortex arrows when vacuuming abyssal squid | Highlights drag reduction + toothless suction |

---

## 3. Dive-Loop Architecture

```mermaid
stateDiagram-v2
    [*] --> SurfaceBreath: 0 m (Brief Surface Interval)
    SurfaceBreath --> SilentStealthDescent: 0 -> 350 m (Flippers Tucked • Radio Silence)
    SilentStealthDescent --> AbyssalSonarHunt: 350 -> 2,992 m (300 atm • Clicks Active)
    AbyssalSonarHunt --> PistonSuction: Vacuum Abyssal Squid Whole
    PistonSuction --> ShallowDiagonalAscent: Slow Diagonal Stealth Return
    ShallowDiagonalAscent --> [*]
```

---

## 4. Planned Architecture Hook
- `ts/types.ts` & `ts/divers.ts`: Add `'beaked_whale'` to `DiverSpecies` and `DIVER_SPECS` (extending depth ruler cleanly to `3,000 m`).
- `ts/simEngine.ts` & `ts/render/divers.ts`: Silent-until-350m sonar gate, flipper-tuck streamlining toggle, piston-tongue suction vortex, and shallow diagonal ascent path.
