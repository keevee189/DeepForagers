# Design Document — Idea 11: In-Place Story Card Chapter & Phase Jumper

> **Idea ID:** `idea-11-chapter-jumper`  
> **Status:** `Implemented` *(Taxonomy: `Exploring` | `Approved` | `Parked` | `Implemented`)*  
> **Category:** Platform UX — Episode & Dive Playback Control  
> **Interactive Prototype:** [preview.html](./preview.html)  
> **Backlog Reference:** [ideas.md — Idea 11](../../../episodes/shipped/ideas.md)

---

## 1. Problem & UX Goal
Both Rare Ocean Episodes (`~90–112 s` across 4 chapters) and Hero Diver foraging/sleep dives (`Surface → Descent → Hunt/Sleep → Ascent`) run linearly. Learners or teachers wanting to revisit a specific beat (e.g., *Osedax* bone-worms in Ch 3 of Whale Fall, or `Hunt`/`Ascent` during a Sperm Whale dive) previously had to restart from the beginning.

## 2. Visual System & Layout Blueprint
- **Zero-Clutter In-Place Integration**: Reuses the existing 4-node `#phase-stepper` inside the bottom Story Card (`#story-card`), directly above the active chapter or phase's headline and narrative paragraph—adding **zero** extra HUD panels or screen footprint.
- **Readable Typography & Pill Affordance**:
  - `.phase-step` uses **`font-size: 0.8rem` (`~12.8px` / `~9.6pt`)**, `gap: 5px`, `padding: 2px 6px`, and a **`7px × 7px` `.step-dot`** (`.phase-stepper` `gap: 6px`), with subtle hover background (`rgba(56, 232, 255, 0.12)`) and cyan dot glow.
  - `.story-card` uses `overflow: visible` (with `.story-spotlight-bar` carrying `overflow: hidden; border-radius: 18px 18px 0 0`) so frosted `[data-tooltip]::after` tooltips render cleanly above the Story Card without clipping.
- **4 Interactive Segments Across Both Modes**:
  - Each `.phase-step` is clickable and keyboard-focusable (`role="button"`, `tabindex="0"`) on both **Rare Ocean Episodes** (`Ch 1`–`Ch 4`, tooltip `Ch N · M:SS · Key N`) and **Hero Diver** expeditions (`Surface` / `Descent` / `Hunt|Sleep` / `Ascent`, tooltip `Step N · <Label> · Key N`).
  - **Keyboard Shortcuts**: Keys `1`–`4` jump directly to Steps/Chapters `1`–`4`; `[` / `]` step backward/forward one step or chapter (guarded against active text inputs and modifier keys).
- **Icon-Only Cinema Mode Restore (`#btn-exit-cinema`)**: Removes visible `"Show HUD"` text and `<kbd>H</kbd>` badge, rendering a compact `38px × 38px` (`border-radius: 12px`) frosted-glass eye icon button in the top-right corner with `data-tooltip="Show HUD · H"`.

## 3. Phase & Audio Synchronization Invariants

```mermaid
stateDiagram-v2
    [*] --> Playing: Episode or Hero Diver Active
    Playing --> DeterministicSeek: Click Story Stepper or Press 1-4 / [ ]
    DeterministicSeek --> Playing: Re-seed + Step to Canonical Phase + Sync Story & Audio
```

- **Rare Ocean Episodes (`seekEpisodeToChapter`)**: Re-seeds from `0 s` and steps in `0.25 s` ticks to `getEpisodeChapterStartSec(episodeId, chapterIndex)`, preserving `orca_wave_wash` outcome and `xrayMode`, resetting frozen creatures on backward seeks, snapping `cameraDepth`, re-arming chapter spotlights, and emitting `announce_episode_chapter`.
- **Hero Foragers (`seekDiverToStep`)**: Preserves planned `foragingStops`, `isSleepDive`, `sleepDepth`, `xrayMode`, and `spottedThisTrip`, re-seeds at `t = 0`, and fast-forwards to the exact target phase & canonical narration cue:
  - **Step 1 (`Surface`)**: `0 m` (`BREACHING` / `BREATHING`) + `spec.narration.launchCue`.
  - **Step 2 (`Descent`)**: `DESCENDING` + first descent milestone adaptation cue (`getFirstDescentMilestoneCue`).
  - **Step 3 (`Hunt` / `Sleep`)**: Fast-forwards past pre-hunt `FORAGING` directly to `HUNTING` (with target prey visible) + `getHuntCueId(...)`, or `SLEEPING` + `spec.narration.sleepCue`.
  - **Step 4 (`Ascent`)**: `ASCENDING` + `getReturnCueId(diver, isSleepDive)`.

## 4. Implemented Architecture
- `ts/episodes.ts`: `getEpisodeChapterStartSec(episodeId, chapterIndex)` and `formatEpisodeTimestamp(sec)`.
- `ts/simEngine.ts`: `seekEpisodeToChapter`, `getDiverPhaseStepIndex`, `getFirstDescentMilestoneCue`, `hasReachedTargetStep`, and `seekDiverToStep`.
- `ts/ui/controllers.ts`: `HudController._syncPhaseStepper()` equips `.phase-step` with interactive accessibility attributes and `data-tooltip` across both Rare Episodes and Hero Divers.
- `index.html`, `styles.css`, `ts/app.ts`, `tests/simulation.test.ts`: Click/keyboard seek wiring, `#shortcuts-popover` entry, enlarged stepper styling, icon-only `#btn-exit-cinema`, and `142 / 142` passing unit tests.
