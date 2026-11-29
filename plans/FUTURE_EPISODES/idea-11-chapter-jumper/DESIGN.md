# Design Document — Idea 11: Rare Episode Chapter Jumper (4-Dot Scrubber & Beat Replay)

> **Idea ID:** `idea-11-chapter-jumper`  
> **Status:** `Exploring` *(Taxonomy: `Exploring` | `Approved` | `Parked` | `Implemented`)*  
> **Category:** Platform UX — Episode Playback Control  
> **Interactive Prototype:** [preview.html](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES/idea-11-chapter-jumper/preview.html)  
> **Backlog Reference:** [FUTURE_EPISODES.md — Idea 11](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES.md#L216-L228)

---

## 1. Problem & UX Goal
Rare Ocean Episodes run linearly for `~90–112 s` across 4 distinct chapters. Learners or teachers wanting to revisit a single favorite beat (e.g., *Osedax* bone-worms in Ch 3 of Whale Fall, or the `15,000`-gal lunge in Bubble-Net Feeding) currently must restart from `0 s`.

## 2. Visual System & Layout Blueprint
- **Placement**: Compact frosted-glass pill (`#episode-chapter-scrubber`) anchored neatly inside the bottom of `#mission-card` (top-left) or floating centered above the Story Dock—visible **only** when `state.episode !== null`, hidden in Cinema Mode (`H`).
- **4 Interactive Chapter Segments**:
  - Each segment shows `Ch 1`–`Ch 4` with a live horizontal fill bar on the active chapter and a pure-CSS frosted tooltip displaying the chapter title (e.g., `Ch 3 • Toxic Plunge`).
  - Clicking any segment calls `seekEpisodeToChapter(state, chapterIdx)` deterministically, cancels stale narration (`narrator.stop()`), syncs the Story Dock immediately, and resets spotlight cooldowns cleanly.
- **Keyboard Shortcuts**: Keys `1`–`4` jump directly to Ch 1–4; `[` / `]` step backward/forward one chapter (guarded against active text inputs).

```mermaid
stateDiagram-v2
    [*] --> PlayingChapter: Episode Running
    PlayingChapter --> DeterministicSeek: Click Ch 1-4 or Press 1-4 / [ ]
    DeterministicSeek --> PlayingChapter: Re-seed Episode State + Sync Story Dock + Stop Stale Audio
```

## 3. Planned Architecture Hook
- `ts/episodes.ts`: Export `seekEpisodeToChapter(state, chapterIndex)` to set `episode.elapsed` to the chapter's canonical start boundary and re-hydrate chapter-dependent geometry/agents deterministically.
- `index.html`, `styles.css`, `ts/ui/controllers.ts`, `ts/app.ts`: Render the 4-segment scrubber pill, bind click/hotkey handlers, and add seek determinism tests in `tests/simulation.test.ts`.
