# Counter-Critique & Urgent Fixes — 2026-11-30 Code Review

> **In response to:** [`claude_review.md`](./claude_review.md) (authored at commit `6e56756`)
> **Audited against:** commit `34ae53f` (post Episodes 12–13 & narration story-clock update), fixes applied on branch `20261201_code_review_urgent_fixes`
> **Scope:** Independent first-principles audit of Claude's readability, performance, and correctness findings, plus the urgent corrective actions landed immediately.

---

## 1. Agreements (and Where Reality Was Worse)

1. **Dual episode-setup paths (`§3.1` / Action #1) — Highest Urgency, Strongly Agree.**
   - Claude caught `brine_pool.targetDepth` drifting (`1800` in `ts/app.ts` vs. `1806` in `ts/simEngine.ts`).
   - Direct code inspection revealed **worse drift already live in production** whenever a user clicked a chapter button (`seekEpisodeToChapter` rebuilds state via `createEpisodeTripState`):
     - `brine_pool` was missing its hero branch in `ts/simEngine.ts` and fell through to the `hydrothermal` `else` branch (`depth: 2240`, `x: anchorX - 245`, `angle: 0.55`, `oxygen: 78`, `bpm: 9` instead of `depth: 1800`, `x: -360`, `angle: 0`, `oxygen: 88`).
     - `barreleye_thief` differed on `lungVolume` (`0.4` vs. `0.92`) and `oxygen` (`92` vs. `96`).
     - Episodes added *after* the review immediately drifted too: `iguana_cold_dive` (`bpm: episode.heartBpm` vs. `computeTargetBpm(0)`) and `swordfish_bullet_time` (`bpm: 60` vs. `computeTargetBpm(0)`).
   - Unifying `_startEpisodeTrip` onto `createEpisodeTripState` eliminates this entire bug class and ensures tests exercise the exact setup path run by the app.

2. **Duplicate `EpisodeFeatureId` union (`§1.3` / Action #6) — Strongly Agree.**
   - The same 34-member string union was duplicated verbatim in `ts/types.ts` (`HoveredTarget`) and `ts/renderer.ts` (`PortraitTarget`). Extracting one shared `EpisodeFeatureId` type is a zero-risk win.

3. **Hard-coded episode/diver counts (`§1.4` / Action #5) — Agree.**
   - Hard-coded counts in comments and test names (`144`, `6`, `5`, `12`) and manually enumerated episode arrays in tests drift every time a new episode ships; deriving from `EPISODE_CATALOG` / `DIVER_SPECS` removes that friction.

4. **Measure frame times before optimizing canvas rendering (`§2.2` / Action #4) — Agree.**
   - An opt-in `?perf=1` frame-time overlay (p50/p95/max) is the right prerequisite before optimizing gradients on low-end tablets.

5. **Thin pure tests for `app.ts` coordination glue (`§3.2` / Action #9) — Agree.**
   - Follow the existing pure-helper pattern in `ts/narrator.ts` (`clampEpisodeDtForNarration`, `stepCompleteChimeWait`) rather than mocking the DOM/Canvas to test `DeepForagersApp` directly.

---

## 2. Counter-Agreements & Pushbacks

1. **Single "one module per episode" registry (`§1.1` / Action #2) — Push Back on Architecture.**
   - Claude's symptom diagnosis is accurate — since `6e56756`, `ts/render/episodes.ts` grew from ~5.5k to **7,293 lines** and `ts/episodes.ts` from ~4.5k to **5,724 lines**.
   - **Why the proposed single-module shape breaks a core invariant:** Putting `render` and `hitTest` (`CanvasRenderingContext2D`) in the same module as `meta`, `setup`, `create`, `step`, and `chatChips` violates the repo's **zero-DOM Pure Core** boundary (`ts/server.ts` and Node unit tests import pure core modules without browser/Canvas dependencies).
   - **PWA precache caveat:** Splitting 12 episodes into 12–24 files before automating `SHELL_PRECACHE_URLS` adds 12–24 extra cold-install HTTP fetches and manual entries in `ts/pwa.ts`.
   - **Recommended alternative:** Keep the Pure Core / Browser Shell split via **two lightweight registries** — `ts/episodes/<slug>.ts` (pure logic, setup, spotlights, story cards, HUD labels, chat chips) and `ts/render/episodes/<slug>.ts` (Canvas render, hit-test, portrait) — migrated incrementally after build-time cache versioning lands.

2. **Auto-generating `SHELL_CACHE` (`§3.3` / Action #3) — Build-Hygiene Pushback + Missed Live Bug.**
   - **Build hygiene:** Do not rewrite git-tracked `ts/pwa.ts` during `npm run build` (which makes `git status` dirty after every build). Stamp a generated version into `dist/` post-`tsc` instead.
   - **Missed live bug (`AUDIO_CACHE`):** `ts/sw.ts` (`handleAudio`) is strictly **cache-first** (*"Clips are immutable once generated"*), and `AUDIO_CACHE` was still `deepforagers-audio-v1`. Commit `34ae53f` overwrote `audio/narration/barreleye_thief_ch0.wav` and `audio/narration/bubble_net_ch3.wav` in place without bumping `AUDIO_CACHE`, meaning returning installed PWA clients would keep playing the old overrunning clips indefinitely. Additionally, `styles.css?v=` and `dist/app.js?v=` remain manually duplicated between `index.html` and `ts/pwa.ts`.

3. **Repeated narration fetches / Service Worker 404 hypothesis (`§3.4` / Action #8) — Disagree with Diagnosis.**
   - Direct inspection refutes the hypothesis that the Service Worker alters `404` responses:
     - `ts/server.ts` (`handleStaticRequest`) returns an explicit HTTP `404`.
     - `ts/sw.ts` (`handleAudio`) returns `networkResponse` untouched when `!response.ok`.
     - `ts/narrator.ts` (`_loadClip`) both deduplicates concurrent requests via `pendingClipLoads` and permanently caches `404` misses in `clipCache`.
   - Repeated network entries observed during development were most likely DevTools' normal page-fetch + SW-passthrough pair or distinct `ch0`–`ch3` chapter requests. No SW bug to fix here.

4. **Static gradient (`89`) and `ctx.save/restore` (`213`) totals (`§2.2`) — Overstated Risk.**
   - Summing across all 12 mutually-exclusive episodes exaggerates per-frame work; only one episode renders at a time (~15–20 `save/restore` pairs and ~5–10 gradients per frame). Only **per-particle allocations inside hot loops** (e.g., per-puff radial gradients) and per-frame dynamic `fillText` merit profiling on low-end tablets.

5. **Renaming `state.whale` → `state.hero` (`§1.3` / Action #7) — Low Priority.**
   - Mildly misleading name, but TypeScript enforces type safety everywhere; a repo-wide mechanical rename adds `git blame` churn for minimal bug-prevention value. Defer until touched opportunistically.

---

## 3. Fixes Made (Branch `20261201_code_review_urgent_fixes`)

The top three urgent/high-ROI items were implemented immediately (**−434 net lines** across 9 files):

1. **Unified Episode Setup (`ts/simEngine.ts`, `ts/app.ts`) + Parity Tests (`tests/simulation.test.ts`):**
   - Refactored `createEpisodeTripState` in `ts/simEngine.ts` into an exhaustive `switch (episodeId)` as the single source of truth shared by app startup, `seekEpisodeToChapter`, and tests.
   - Fixed live setup/seek drift for `brine_pool` (`targetDepth: 1800`, `1800 m` hero state), `barreleye_thief` (`lungVolume: 0.4`, `oxygen: 92`), `iguana_cold_dive` (`bpm: episode.heartBpm`), `swordfish_bullet_time` (`bpm: 60`), and explicit `penguinLeopardDodge: null` clearing.
   - Refactored `DeepForagersApp._startEpisodeTrip` in `ts/app.ts` to delegate state construction to `createEpisodeTripState` (removing 12 redundant factory imports and ~370 lines of duplicated setup).
   - Expanded `tests/simulation.test.ts` to test chapter seeking across **all** episodes in `EPISODE_CATALOG`, assert chapter-0 seek preserves setup fields identically, and lock in regression assertions for the four drifted episodes.

2. **PWA Audio & Shell Cache Bump (`ts/pwa.ts`, `index.html`):**
   - Bumped `AUDIO_CACHE` (`deepforagers-audio-v1` → `deepforagers-audio-v2`) so installed PWA clients evict stale pre-`34ae53f` `barreleye_thief_ch0.wav` and `bubble_net_ch3.wav` clips.
   - Bumped `SHELL_CACHE` (`deepforagers-shell-v84` → `deepforagers-shell-v85`) and `dist/app.js?v=81`.

3. **Deduplicated `EpisodeFeatureId` & Removed Hard-Coded Counts (`ts/types.ts`, `ts/renderer.ts`, `ts/episodes.ts`, `tests/simulation.test.ts`, `tests/trajectory.test.ts`):**
   - Exported one `EpisodeFeatureId` union from `ts/types.ts` and reused it in `HoveredTarget` and `PortraitTarget` (`ts/renderer.ts`).
   - Removed hard-coded episode/diver counts from comments and test titles and derived episode lists directly from `EPISODE_CATALOG` in `tests/simulation.test.ts` and `tests/trajectory.test.ts`.

### Verification
- `npm run typecheck` — **PASS**
- `npm run build` — **PASS**
- `npm test` — **160 / 160 PASS** (30 suites)

### Remaining Follow-Up Priority Order
1. **Build-time cache versioning** (stamp `dist/` without dirtying tracked `ts/pwa.ts`, covering shell + audio hashes).
2. **Split-core Episode Registry** (`ts/episodes/<slug>.ts` + `ts/render/episodes/<slug>.ts`), starting with the next new episode.
3. **`?perf=1` frame-time overlay** & **pure `app.ts` coordinator tests** as needed.
