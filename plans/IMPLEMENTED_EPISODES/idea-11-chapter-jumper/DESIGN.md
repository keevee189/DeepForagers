# Design Document — Idea 11: Rare Episode Chapter Jumper (In-Place Story Card Stepper)

> **Idea ID:** `idea-11-chapter-jumper`  
> **Status:** `Implemented` *(Taxonomy: `Exploring` | `Approved` | `Parked` | `Implemented`)*  
> **Category:** Platform UX — Episode Playback Control  
> **Interactive Prototype:** [preview.html](./preview.html)  
> **Backlog Reference:** [ideas.md — Idea 11](../ideas.md)

---

## 1. Problem & UX Goal
Both Rare Ocean Episodes (`~90–112 s` across 4 chapters) and Hero Diver foraging/sleep dives (`Surface → Descent → Hunt/Sleep → Ascent`) run linearly. Learners or teachers wanting to revisit a specific beat (e.g., *Osedax* bone-worms in Ch 3 of Whale Fall, or `Hunt`/`Ascent` during a Sperm Whale dive) previously had to restart from the beginning.

## 2. Visual System & Layout Blueprint
- **Zero-Clutter In-Place Integration**: Reuses the existing 4-node `#phase-stepper` inside the bottom Story Card (`#story-card`), directly above the active chapter or phase's headline and narrative paragraph—adding **zero** extra HUD panels or screen footprint.
- **4 Interactive Segments Across Both Modes**:
  - Each `.phase-step` keeps its clean dot-and-label layout, is clickable and keyboard-focusable (`role="button"`, `tabindex="0"`) on both **Rare Ocean Episodes** (`Ch 1`–`Ch 4`, tooltip `Ch N · M:SS · Key N`) and **Hero Diver** expeditions (`Surface` / `Descent` / `Hunt|Sleep` / `Ascent`, tooltip `Step N · <Label> · Key N`).
  - Clicking any segment (or pressing `Enter`/`Space` on focus) calls `seekEpisodeToChapter(...)` or `seekDiverToStep(...)` deterministically, stops stale narration (`narrator.stop()`, resets trip cue dedup), snaps camera depth cleanly, resets trip progress, and syncs the Story Dock immediately.
- **Keyboard Shortcuts**: Keys `1`–`4` jump directly to Steps/Chapters 1–4; `[` / `]` step backward/forward one step or chapter (guarded against active text inputs and modifier keys).

```mermaid
stateDiagram-v2
    [*] --> PlayingChapter: Episode Running
    PlayingChapter --> DeterministicSeek: Click Story Stepper or Press 1-4 / [ ]
    DeterministicSeek --> PlayingChapter: Re-seed Episode State + Sync Story Dock + Stop Stale Audio
```

## 3. Implemented Architecture
- `ts/episodes.ts`: `getEpisodeChapterStartSec(episodeId, chapterIndex)` and `formatEpisodeTimestamp(sec)`.
- `ts/simEngine.ts`: `seekEpisodeToChapter(state, chapterIndex, env, runtime, options)` and `getDiverPhaseStepIndex` / `seekDiverToStep(state, stepIndex, env, runtime, options)` (re-seeding from `0 s` and stepping deterministically to the target chapter or dive phase while preserving `orca_wave_wash` outcome, planned foraging stops, dive mode, and `xrayMode`).
- `ts/ui/controllers.ts`: `HudController._syncPhaseStepper()` equips `.phase-step` with interactive accessibility attributes and `data-tooltip` during episodes.
- `index.html`, `styles.css`, `ts/app.ts`, `tests/simulation.test.ts`: Click/keyboard seek wiring, `#shortcuts-popover` entry, icon-only `#btn-exit-cinema` Cinema Mode restore button, and unit tests.
