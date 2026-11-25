# DeepForagers — Architectural Meta-Critique & Master Improvement Plan

## Goal Description

Evaluate [plans/Claude_code_review_feedback_1.md](file:///home/antigravity_users/work/DeepForagers/plans/Claude_code_review_feedback_1.md) through the lens of a principal architect, perform an unflinching self-audit across **Correctness, 60 FPS Performance, Modularity/Quality, and Test Coverage** (the areas outside Claude's modularity-only scope), and define a pragmatic, staged engineering plan calibrated to our feature roadmap.

---

## Part 1: Critique of Claude's Critique

### Where Claude Is Spot-On (High-Signal Hits)
1. **Missing `DiverProfile` Single Source of Truth (`§4.2`, `§6.1`)**: Claude's strongest finding. Spreading 4 species across ~280 `isSeal / isWeddell / isNarwhal` ternaries isn't merely hard to read—our deeper audit below proves it has **already caused live species bugs** in `_updateHunting` (Weddell & Narwhal inheriting Sperm Whale jaw offsets and `"bull whale"` victory text). Adding a 5th diver (Episode 3's Humpback Whale) without fixing this will multiply those bugs.
2. **DOM-Coupled `SpermWhaleApp` Prevents Simulation Trajectory Testing (`§4.1`, `§6.2`)**: Accurate and consequential. Because `_updateDescending`, `_updateHunting`, and `_updateRepositioning` live inside a 5,227-line DOM controller ([ts/app.ts](file:///home/antigravity_users/work/DeepForagers/ts/app.ts#L281)), our 75 unit tests only test leaf helpers—leaving multi-phase transitions (where the seal altitude jump lives) untested.
3. **Evolutionary Naming Debt (`§4.5`, `§6.7`)**: Fair critique. `WhaleState` / `state.whale` holding seal spleen contraction and narwhal tusk pulses, `SpermWhaleApp`, and unprefixed `computeTargetBpm` are leftovers from the original single-whale prototype.

### Where Claude's Proposals Have Architectural Traps (What I Would Do Differently)

> [!WARNING]
> Adopting several of Claude's suggestions literally (`§6.1`, `§6.3–6.5`, `§4.4`) would introduce **layer violations** and **unbundled HTTP/PWA regressions**.

1. **Trap #1 — Putting `draw(ctx, ...)` Inside `DiverProfile` (`§6.1`) Breaks Model/View Separation**:
   - Claude praises `chatContext.ts` and `pwa.ts` for having zero DOM dependencies, then proposes putting `draw(ctx: CanvasRenderingContext2D, ...)` directly inside `DiverProfile`.
   - **Why that hurts**: `DiverProfile` must be imported by the pure simulation engine and Node unit tests. Bundling 250 lines of Canvas 2D bezier artwork into each profile couples physics to rendering.
   - **Better Design**: Split pure **`DiverSpec`** (`ts/divers.ts` — kinematics, physiology, sensor strategy, story copy; zero DOM/Canvas imports) from **`DIVER_RENDERERS: Record<DiverSpecies, DiverDrawFn>`** (`ts/render/divers.ts`). TypeScript's exhaustive `Record<DiverSpecies, ...>` still gives compile-time enforcement on both sides when adding a 5th diver.
2. **Trap #2 — Exploding 13 Files into 30+ Micro-Modules (`§6.3–6.5`) Ignores Our Unbundled ES Module & PWA Pipeline**:
   - Because Claude declared *"Build config, tests and assets are out of scope"*, it missed that DeepForagers ships **native unbundled ES modules** (`tsc` 1-to-1 `ts/*.ts` → `dist/*.js`) over Node `http` and precaches every file explicitly in `SHELL_PRECACHE_URLS` ([ts/pwa.ts](file:///home/antigravity_users/work/DeepForagers/ts/pwa.ts#L7-L32)).
   - Splitting into 29 creature files + 4 diver files + 10 UI/content files creates an **HTTP waterfall** on cold load and makes manual `SHELL_PRECACHE_URLS` fragile (one missed import breaks offline mode).
   - **Better Design**: Target **coarse-grained, high-cohesion modules (~15–18 files total, ~300–1,000 lines each)** — e.g., table-driven `CREATURE_DRAWERS: Record<WildlifeKind, CreatureDrawFn>` inside 1–2 grouped render files rather than 29 tiny files, plus an automated test in `tests/pwa.test.ts` asserting every emitted `dist/**/*.js` module is in `SHELL_PRECACHE_URLS`.
3. **Trap #3 — Over-Indexing on Procedural Art / Easing Literals (`§4.4`)**:
   - Claude flags ~69 decimal literals in `_updateHunting`. Naming **shared physical contracts** (`SEAFLOOR_FLARE_BAND_M = 55`, `SHELF_APPROACH_SPEED_PX = 135`) is critical for correctness; hoisting local procedural animation harmonics (`Math.sin(t * 11.3) * 42`) into 60 top-of-file constants makes animation code *harder* to tune and read, not easier.
4. **Trap #4 — Generic/Union Over-Engineering of `WhaleState` (`§3.#9`)**:
   - Turning `HeroState` into a discriminated union by species forces narrowing across every shared system (camera, HUD, collision envelopes). Keep universal kinematics/vitals flat on `HeroState` and move species-specific organ channels into a flat `traits` sub-object.

---

## Part 2: Principal Self-Audit — Real Bugs & Bottlenecks Claude Missed

Because Claude only scored readability, it missed **5 concrete correctness bugs** and **4 real 60 FPS performance bottlenecks** currently in our code:

### A. Correctness & Security Findings

1. **[HIGH] Multi-Cause Seal Altitude Jump / Upward Teleport ([ts/app.ts](file:///home/antigravity_users/work/DeepForagers/ts/app.ts#L3899-L3923), [ts/data.ts](file:///home/antigravity_users/work/DeepForagers/ts/data.ts#L2065-L2127))**:
   - **Instant Unclamped Floor Snap**: In `_updateDescending` (L3613), `_updateRepositioning` (L3919), and `_updateHunting` (L4381), `w.depth = Math.min(w.depth, floorGuard.maxSafeDepth)` clamps `w.depth` **instantly in a single frame with no vertical velocity cap** whenever `maxSafeDepth` ends up shallower than `w.depth`.
   - **Speed Mismatch Outrunning Bathymetry**: At L4557, `appendBathymetryTransition` spaces rising shelf ramps assuming `horizSpeed = 135 px/s`, but `_updateRepositioning` (L3897) swims at **`165 px/s`** (`approachingShelf`)—so the seal horizontally outruns its own vertical climb and hits the shallow shelf early, triggering an upward `Math.min` snap!
   - **Unsorted Bathymetry Mutation**: In `appendBathymetryTransition` (L2071), if a hunt ends before `w.x` reaches the previous bathymetry node's `x` (e.g., via the `s.phaseTimer >= 12` timeout at L3986), `pushNode(fromX, startFloor)` sees `fromX <= prev.x + 1` and **mutates the future node's depth in place** instead of trimming nodes ahead of `fromX`—warping the seafloor beneath the diver.
2. **[MEDIUM] Species Bugs in `_updateHunting` ([ts/app.ts](file:///home/antigravity_users/work/DeepForagers/ts/app.ts#L4283-L4504))**:
   - L4283 computes `const mouthOffset = isSeal ? 76 : 102;` — forgetting `weddell` (`noseX = +68`) and `narwhal` (`noseX = +145`). Weddell seals catch thrashing prey ~34 px out in empty water ahead of their snout, while Narwhals catch prey behind their tusk base.
   - L4498–4503 only branches on `isSeal ? 'bull elephant seal' : 'bull whale'`, so **Weddell Seals and Arctic Narwhals are called `"our bull whale"`** in the catch-complete story banner!
3. **[MEDIUM] Permanent Silent Cache Poisoning & Async Priority Race in Narrator ([ts/narrator.ts](file:///home/antigravity_users/work/DeepForagers/ts/narrator.ts#L553-L600))**:
   - In `_loadClip` (L580–584), if `speak()` runs before `AudioContext` is initialized (or during a momentary offline blip), `this.clipCache.set(clipPath, null)` **permanently caches `null`** for the rest of the session, disabling `.wav` studio narration for that cue until reload.
   - Between `speak()` calling `this.stop()` (`isSpeaking = false`, L553) and async `fetch` + `decodeAudioData` finishing (`_setSpeaking(true)`, L622), `this.isSpeaking` sits `false` for 50–250 ms—allowing a subsequent `standard` cue to preempt and cancel an in-flight `major` cue!
4. **[MEDIUM] Service Worker `{ ignoreSearch: true }` Serves Stale Versioned Assets ([ts/sw.ts](file:///home/antigravity_users/work/DeepForagers/ts/sw.ts#L78), [ts/server.ts](file:///home/antigravity_users/work/DeepForagers/ts/server.ts#L290-L298))**:
   - `handleShell` falls back to `cache.match(request, { ignoreSearch: true })`, so requesting `styles.css?v=30` while the previous SW still controls the page matches cached `styles.css?v=29` and returns stale CSS! (This caused the unstyled HUD screenshot earlier.) Meanwhile `server.ts` sets no `Cache-Control` or `ETag` on `.css` / `.js`.
5. **[LOW-MEDIUM] Rate-Limiter Spoofing & Unbounded IP Map ([ts/server.ts](file:///home/antigravity_users/work/DeepForagers/ts/server.ts#L164-L170), [ts/chatContext.ts](file:///home/antigravity_users/work/DeepForagers/ts/chatContext.ts#L429))**:
   - `getClientIp` trusts `X-Forwarded-For` unconditionally (allowing trivial rate-limit bypass via spoofed headers when not behind a trusted proxy), and `SlidingWindowRateLimiter.hits` never prunes idle IP keys.

### B. 60 FPS Performance Findings

1. **60 Hz Unconditional DOM & SVG Polyline Churn ([ts/app.ts](file:///home/antigravity_users/work/DeepForagers/ts/app.ts#L3120-L3122))**:
   - `_updateHUD()` runs every `requestAnimationFrame`—**even while paused**—writing `.textContent` and `.style.*` across ~28 DOM nodes and regenerating the 240-node `buildDiveProfilePoints` string 60 times/sec even though `diveTraceDepths` updates at `~2.8 Hz`.
2. **Per-Frame Canvas Gradient Allocations & `shadowBlur` Compositing ([ts/renderer.ts](file:///home/antigravity_users/work/DeepForagers/ts/renderer.ts#L256-L460))**:
   - Every frame allocates dozens of `CanvasGradient` instances across background, god-rays, seafloor, diver organs, slipstreams, and 20+ visible creatures, plus multiple `ctx.shadowBlur = 10..22` passes on a 2× HiDPI canvas (expensive software/GPU blur in 2D Canvas). Also redraws at 60 FPS when paused and idle.
3. **GC Churn in Collision Avoidance ([ts/steering.ts](file:///home/antigravity_users/work/DeepForagers/ts/steering.ts#L695-L709))**:
   - `applyMarineCollisionAvoidance` allocates 7 new arrays + `N` envelope objects every single frame (`~450+` heap allocations/sec at 60 Hz) instead of reusing preallocated scratch buffers.
4. **Main-Thread Noise Buffer Synthesis on Every SFX ([ts/audio.ts](file:///home/antigravity_users/work/DeepForagers/ts/audio.ts#L57-L66))**:
   - `_createNoiseBuffer` allocates and `Math.random()`-fills up to 88,000 floats synchronously on the UI thread every time a splash, spout, bubble flush, vent rumble, or glide cue plays—instead of sharing one cached 2 s noise `AudioBuffer`.

---

## Part 3: Target Architecture & Phased Improvement Plan

```mermaid
flowchart TD
    subgraph PureCore["Pure Testable Core (Zero DOM / Zero Canvas)"]
        Types["ts/types.ts<br/>HeroState + Shared Contracts"]
        Divers["ts/divers.ts<br/>DIVER_SPECS (Whale, Seal, Weddell, Narwhal, +Humpback)"]
        Physics["ts/physics.ts<br/>Ocean, Physiology, Bathymetry & Glide"]
        Content["ts/content.ts<br/>Catalogs, Milestones, Story & Narration Scripts"]
        Sim["ts/simEngine.ts<br/>stepSimulation(state, dt) -> SimEvent[]"]
        Chat["ts/chatContext.ts"]
        PwaRules["ts/pwa.ts"]
    end

    subgraph BrowserShell["Browser View, Audio & UI Controllers"]
        App["ts/app.ts (~650 LOC Orchestrator)"]
        Hud["ts/ui/hud.ts (Dirty-Checked DOM)"]
        Drawers["ts/ui/overlays.ts (Fact, Gemini, Guide)"]
        Ren["ts/render/renderer.ts + divers.ts + creatures.ts + episodes.ts"]
        Audio["ts/audio.ts (Cached Noise + Envelope Helper)"]
        Narr["ts/narrator.ts"]
    end

    Types --> Divers & Physics & Content & Sim
    Divers & Physics & Content --> Sim
    Sim --> App
    App --> Hud & Drawers & Ren & Audio & Narr
    Divers --> Ren
```

### Track 1 — Surgical Correctness, Security & Quick-Win Performance *(Small, Zero Churn — Recommended Soon)*
Can be done in 1–2 focused commits **before or alongside** Option B/D without moving files around:
- **[MODIFY] `ts/data.ts` & `ts/app.ts` (Fix Seal Altitude Jump + Species Hunt Bugs)**:
  - Unify `SHELF_APPROACH_SPEED_PX` between `appendBathymetryTransition` and `_updateRepositioning`.
  - In `appendBathymetryTransition`, truncate any stale future bathymetry nodes with `node.x > fromX` before anchoring at `fromX` so `nodes` stays strictly monotonic in `x`.
  - Replace hard `w.depth = Math.min(w.depth, floorGuard.maxSafeDepth)` snaps in `_updateDescending` / `_updateRepositioning` / `_updateHunting` with bounded smooth clearance steering (plus invariant assertions that `appendBathymetryTransition` never places floor above `fromDiverDepth + clearance`).
  - Fix `_updateHunting` `mouthOffset` and catch-complete story copy for all 4 divers (`whale`, `seal`, `weddell`, `narwhal`).
- **[MODIFY] `ts/narrator.ts` & `ts/audio.ts` (Audio Reliability & Main-Thread Perf)**:
  - Never cache `null` in `clipCache` when `ctx` is uninitialized; reserve `isPendingSpeak` synchronously before `await _loadClip` so `standard` cues cannot cancel in-flight `major` cues; deduplicate concurrent clip fetches.
  - Cache a single reusable 2-second noise `AudioBuffer` in `OceanAudio.init()` and add a concise `_playFilteredNoise` / `_playToneSweep` helper.
- **[MODIFY] `ts/sw.ts`, `ts/server.ts`, `ts/chatContext.ts` (Cache Correctness & Proxy Hardening)**:
  - Only use `{ ignoreSearch: true }` in `sw.ts` when `request.url` has **no** `?v=` query parameter, so version-bumped `?v=31` assets always fetch fresh on cache miss.
  - Trust `X-Forwarded-For` in `server.ts` only when `TRUST_PROXY=1` is configured, and add periodic stale-key pruning to `SlidingWindowRateLimiter`.
- **[MODIFY] `ts/app.ts` & `ts/steering.ts` (60 FPS Hot-Path Wins)**:
  - Dirty-check HUD values + cache `diveTracePoints` string (recomputing only when `diveTraceDepths` mutates); skip canvas re-render & HUD writes when paused and idle (`heroInspectZoom` settled, no hover change).
  - Reuse module-scoped scratch buffers in `applyMarineCollisionAvoidance` (`0` per-frame array allocations).

---

### Track 2 — `DiverSpec` Registry & Pure `stepSimulation` Extraction *(Medium — Best Right Before Episode 3 Humpback)*
- **[NEW] `ts/divers.ts` (`DIVER_SPECS: Record<DiverSpecies, DiverSpec>`)**:
  - Consolidates rates, stroke frequencies, baseline/target BPM, lung collapse curves, `negativeBuoyancyDepthM`, mouth/nose offsets, belly clearance, sensor strategy, milestones, and catch/return story copy for all 4 divers in one ~350-line pure file.
  - Renames `WhaleState` → `HeroState` (`state.whale` → `state.hero`) and `SpermWhaleApp` → `DeepForagersApp`.
- **[NEW] `ts/simEngine.ts`**:
  - Extracts `_updateBreaching`, `_updateFluking`, `_updateDescending`, `_updateHunting`, `_updateRepositioning`, `_updateSleeping`, `_updateAscending`, `_updateSurfacing` into pure `stepSimulation(state, dt)` emitting typed `SimEvent[]` (`narrate`, `popup`, `sfx`, `story`).

---

### Track 3 — Coarse-Grained UI & Renderer Split + Canvas Gradient/Glow Caching *(Larger Refactor — Best After Current Feature Wave Stabilizes)*
- **Split `ts/app.ts`** into `ts/ui/hud.ts`, `ts/ui/geminiDrawer.ts`, `ts/ui/overlays.ts` (Fact Card + Field Guide using safe DOM builders instead of `innerHTML` templates), and `ts/pwaLifecycle.ts`, shrinking `app.ts` from ~5,200 lines to ~650 lines.
- **Split `ts/renderer.ts`** into `ts/render/renderer.ts` (scene pipeline + cached ocean/vignette gradients + pre-rendered soft glow sprites replacing expensive per-creature `ctx.shadowBlur`), `ts/render/divers.ts` (shared `withDiverTransform` + X-Ray pill layout), `ts/render/creatures.ts` (`Record<WildlifeKind, CreatureDrawFn>`), and `ts/render/episodes.ts`.
- **Split `ts/data.ts` & `ts/narrator.ts` scripts** into `ts/physics.ts` and `ts/content.ts` while keeping total `dist/` module count <= 18 files and adding an automated `dist/` ↔ `SHELL_PRECACHE_URLS` completeness test.

---

### Track 4 — High-Value Test Coverage Expansion
1. **Full-Dive Trajectory Invariant Tests (`tests/trajectory.test.ts`)**: Step all 4 divers × (`typical`, `deep`, `sleep`, multi-stop benthic→pelagic & pelagic→benthic) for `0..180 s` at `dt = 1/60` and `dt = 0.05` (2× speed), asserting:
   - Zero single-frame upward/downward teleports (`|Δdepth| <= maxPhaseVerticalSpeed * dt + ε`).
   - Zero seabed belly penetrations (`hero.depth <= localFloor - bellyClearance`).
   - Guaranteed termination in `COMPLETE` within bounded simulated time (no infinite `REPOSITIONING` stalls).
2. **Narrator & Service Worker Tests (`tests/narrator.test.ts`, `tests/pwa.test.ts`)**:
   - Uninitialized `AudioContext` retry (no `null` cache poisoning) + async `major` cue protection against `standard` preemption.
   - Versioned `?v=` asset cache-miss behavior in `sw.ts` + automatic check that every compiled browser module in `dist/` is listed in `SHELL_PRECACHE_URLS`.
3. **Hit-Test Parity Tests**: Verify hero/prey/creature click hitboxes match `getHeroScreenPosition` (including `2×` X-Ray zoom and vertical whale sleep offset).

---

## Verification Plan

### Automated Verification (Per Track)
```bash
npm run typecheck && npm run build && npm test
```
- Zero TypeScript errors across all 4 `tsconfig*.json` configs.
- Zero frame-loop heap allocations in `steering.ts` and zero `|Δdepth|` spikes across 1,000+ simulated multi-stop dives in `tests/trajectory.test.ts`.

### Manual Verification
- Profile a 60-second dive in Chrome DevTools Performance tab: confirm `< 4 ms` frame time on 2× HiDPI, zero GC sawtooth from steering/HUD, and near-0% CPU when paused.
