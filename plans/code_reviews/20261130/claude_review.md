# Codebase Critique & Corrective Actions — 2026-11-30

> **Author:** Claude (code review session, 30 Nov 2026)
> **Scope:** Readability, performance (animation fluidity & computation), and correctness of the Living Ocean Atlas / DeepForagers webapp at commit `6e56756` (branch `20261130`).
> **Method:** Static review of `ts/` and `tests/`, grep-based measurements, and a Node benchmark of the pure simulation step. Rendering was **not** timed (see §2.2).

---

## Summary

The foundations are better than most projects of this size: a DOM-free, deterministic simulation core; strict TypeScript (`strict`, `noUnusedLocals`, `noUnusedParameters`); and 146 passing tests over the core. The main weakness is **how features are added**: every episode is threaded by hand through roughly a dozen files, which is where both readability and correctness are starting to slip. The single most important finding is that **the app and the tests use two different episode-setup paths that have already drifted apart** (§3.1).

---

## 1. Readability

### What works
- Clear split between the pure core (`types`, `episodes`, `simEngine`, `steering`, `data`, `geoMap`, `atlasMap`) and the browser shell (`app`, `renderer`, `render/*`, `ui/controllers`).
- Episode steppers (`create…State` / `step…Episode`) are easy to follow and are pure functions of `elapsed`.
- Physics helpers carry useful doc comments with the formulas.

### Issues

**1.1 Episode dispatch is scattered (highest readability cost).**
Branch counts on `episodeId === …` / `ep.kind === …` / `episodeKind === …` per file:

| File | Branches |
| :--- | ---: |
| `ts/simEngine.ts` | 85 |
| `ts/app.ts` | 72 |
| `ts/renderer.ts` | 24 |
| `ts/episodes.ts` | 23 |
| `ts/ui/controllers.ts` | 20 |
| `ts/chatContext.ts` | 19 |

Many of these are nested ternaries up to ~10 levels deep (e.g. `cameraDepth`, `sonarLabel`, `seafloorDepth` in `createEpisodeTripState`; mission-card labels in `HudController`; completion-summary labels in `app.ts`). Adding Episode 11 (Blue Whale) required edits in ~13 files and ~40 branch points.

**1.2 Very large files and functions.**
- Files: `render/episodes.ts` (~5.5k lines), `simEngine.ts` (~5.1k), `episodes.ts` (~4.5k), `app.ts` (~3.4k), `renderer.ts` (~3.3k).
- Functions of roughly 400–700 lines, e.g. `updateEpisode` in `simEngine.ts` (~680), `_startEpisodeTrip` in `app.ts` (~400), and several `draw…Episode` functions in `render/episodes.ts` (400–700).

**1.3 Misleading or duplicated names and types.**
- `state.whale` holds whichever hero diver is active (seal, narwhal, penguin…).
- `pxPerMeter = 4.5` is repeated as a literal / local constant across modules instead of one shared constant.
- The `HoveredTarget` `featureId` union is duplicated in `ts/types.ts` and `ts/renderer.ts`; both must be edited for every new clickable feature.

**1.4 Hard-coded counts in comments and test names drift.**
Found and fixed today: "all 96 Rare Episode feature anchors", "13-experience cycle", "full 10-item loop", an `episodes.ts` header listing 6 of 9 episodes, and stale counts in `ARCHITECTURE.md` / `README.md` / `package.json`. Some doc comments also use marketing tone ("Breathtaking…", emoji), which makes the real technical explanation harder to spot.

---

## 2. Performance

### 2.1 Simulation — measured, healthy

Node benchmark of `stepSimulation` at `dt = 1/60` for a full run of each episode:

| Episode | Avg / step | Worst step |
| :--- | ---: | ---: |
| brinicle | 8.7 µs | 1.12 ms |
| hydrothermal | 5.5 µs | 0.56 ms |
| whalefall | 6.7 µs | 1.00 ms |
| dvm | 7.3 µs | 1.61 ms |
| bubble_net | 7.4 µs | 0.76 ms |
| orca_wave_wash | 8.5 µs | 1.47 ms |
| brine_pool | 17.2 µs | 2.24 ms |
| barreleye_thief | 4.6 µs | 0.62 ms |
| thresher_whip | 4.3 µs | 0.50 ms |
| blue_whale_gulp | 6.5 µs | 0.81 ms |

That is ~0.1% of a 16.7 ms frame; worst-case spikes are most likely JIT/GC. *Caveat:* `createEpisodeTripState` spawns no wildlife, so episode steering load is not included here. Steering itself (`applyMarineCollisionAvoidance`) reuses scratch buffers and runs an O(n²) pairwise pass over ~30 creatures, which is cheap.

### 2.2 Rendering — reviewed, not measured

Rendering could not be timed fairly in this session: the hidden browser pane throttles `requestAnimationFrame` and stalls synchronous canvas readback.

**Good practices already in place:** pre-rendered glow sprites (no `shadowBlur`), cached sky/ocean/vignette gradients, no `ctx.filter`, DPR capped at 2, dirty-checked HUD DOM updates, and the loop sleeps while paused.

**Risks to watch:**
- ~89 gradient-creation sites (`createLinearGradient` 60, `createRadialGradient` 29) across `renderer.ts` + `render/*`, many executed per frame inside loops (e.g. 7 sunbeam gradients per frame in the Thresher stage; one radial gradient per spout puff in the Blue Whale stage).
- ~213 `ctx.save()` / `restore()` pairs and per-frame `fillText` labels.
- Likely fine on a laptop; the first thing to check on low-end tablets, which matters for a kids' exhibit.

---

## 3. Correctness

**3.1 Two episode-setup paths that have already drifted (highest priority).**
- Production starts episodes via `DeepForagersApp._startEpisodeTrip` (`ts/app.ts`).
- Tests and **chapter seeking** use `createEpisodeTripState` (`ts/simEngine.ts`); `seekEpisodeToChapter` rebuilds state from it.
- Consequences: (a) the tests do not exercise the setup that actually runs in the app; (b) jumping to a chapter silently swaps the live state onto the other path.
- Concrete drift: Brine Pool `targetDepth` is **1800** in `app.ts` but **1806** in `simEngine.ts` (where it falls back to `seafloorDepth`). Other fields (hero pose, sonar label, diver choice) are hand-copied in both places and can diverge the same way.

**3.2 `app.ts` has no tests.**
`tests/*.ts` never import `ts/app.js`. Both bugs fixed today (narration lost after switching to 2×, and after pause/play) lived in app ↔ narrator glue.

**3.3 Manual service-worker cache bump.**
`SHELL_CACHE` in `ts/pwa.ts` must be bumped by hand on every shipped change; forgetting it leaves installed clients on stale code. This bit us several times today (v66 → v79).

**3.4 Possible repeated narration fetches (unconfirmed).**
During a Blue Whale run, the same missing `audio/narration/blue_whale_gulp_ch*.wav` was requested many times within ~100 ms, although `DocumentaryNarrator._loadClip` is meant to cache permanent 404s. Hypothesis: the service worker turns a 404 into a non-404 or network error, which the narrator treats as transient and does not cache. Worth confirming now that the clips exist.

**3.5 Determinism — good.**
Randomness is injected (`env.rng`, `rng` parameters); `Math.random` appears only as a default at the edges (8 sites). Episode visuals are pure functions of `elapsed`, which keeps pause, speed, and the chapter jumper exact.

---

## 4. Corrective Actions (prioritized)

| # | Action | Fixes | Effort | Value |
| :--- | :--- | :--- | :--- | :--- |
| 1 | **Single episode-setup function** used by the app, `seekEpisodeToChapter`, and tests (move `_startEpisodeTrip`'s per-episode setup into `createEpisodeTripState` and have the app call it, keeping app-only concerns like wildlife spawning and audio cues in the app). Add a test that seeking preserves setup fields. | §3.1 drift and test gap | Small–medium | High |
| 2 | **Episode module registry**: one module per episode exporting `meta`, `setup` (camera, depths, hero pose, sonar label), `create`, `step`, `render`, `hitTest`, `storyCards`, `hudLabels`, `chatChips`, `spotlights`. Core code iterates the registry instead of branching. | §1.1, §1.2, §1.3 | Large (do incrementally, one episode at a time) | Very high |
| 3 | **Auto-generate `SHELL_CACHE`** from a hash of the built `dist/` during `npm run build`. | §3.3 | Small | High |
| 4 | **Dev frame-time overlay** (p50/p95/max, toggled by a hidden key or `?perf=1`), then profile a low-end tablet before optimizing gradients. | §2.2 | Small | Medium |
| 5 | **Remove hard-coded counts** from comments, test names, and docs; derive them from `EPISODE_CATALOG` / `DIVER_SPECS`. | §1.4 | Small | Medium |
| 6 | **Single `featureId` source of truth**: export one `EpisodeFeatureId` union from `types.ts` and reuse it in `renderer.ts`. | §1.3 | Small | Medium |
| 7 | **Rename `state.whale` → `state.hero`** (mechanical, typed rename). | §1.3 | Small–medium | Medium |
| 8 | **Investigate narration re-fetching** with the service worker active. | §3.4 | Small | Low–medium |
| 9 | **Thin app tests**: extract narration/speed/pause coordination from `app.ts` into a small pure controller and unit-test it (as was done for `narrator.ts` today). | §3.2 | Medium | Medium |

**Suggested order:** 1 → 3 → 6 → 5 (quick wins that remove known bug sources), then 4 to get real frame data, then 2 incrementally as new episodes are added (e.g. build Episode 10 *Giant Larvacean* as the first registry module).
