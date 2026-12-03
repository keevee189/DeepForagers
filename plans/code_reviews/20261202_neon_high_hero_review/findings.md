# DeepForagers (Living Ocean Atlas) — Architecture, Performance & Modularity Review

- **Date:** 2026-12-02
- **Scope:** Read-only audit of all 25 TypeScript modules (`~65.6k LOC`), `styles.css` (`5,485 LOC`), `index.html` (`737 LOC`), compiled `dist/` (`2.18 MB` across 24 JS files), `audio/narration/` (`102 MB` across 112 `.wav` files), and live runtime inspection of `http://localhost:8123/`.
- **Status:** Findings recorded for future ideation & improvement planning (no production files modified).

---

## Executive Summary & Live Runtime Snapshot (`http://localhost:8123/`)

### Overall Assessment
The core engineering foundation is unusually disciplined for a canvas-heavy web application:
- A genuinely pure, zero-DOM simulation core (`ts/simEngine.ts`, `ts/episodes.ts`, `ts/divers.ts`, `ts/data.ts`, `ts/steering.ts`, `ts/content.ts`, `ts/pwa.ts`).
- A unidirectional `stepSimulation(state, dt, env, runtime) -> SimEvent[]` boundary decoupling physics from audio, narration, and DOM updates.
- Strict TypeScript (`strict`, `noImplicitAny`, `strictNullChecks`, `noUnusedLocals`, `noUnusedParameters`).
- A security-hardened static + SSE proxy server (`ts/server.ts`).
- Strong automated invariants in `tests/` (`narration.test.ts`, `simulation.test.ts`, `pwa.test.ts`, `routing.test.ts`, `chat.test.ts`, `trajectory.test.ts`).

However, scaling from an early prototype to **5 Hero Divers + 18 Rare Ocean Episodes** inside flat horizontal layer files has created four structural pressures:
1. **Monolithic layer files** (`73%` of all LOC concentrated in 7 files) and **12-file shotgun surgery** per new episode or diver.
2. **Unbundled 2.39 MB initial download** on the landing page (all 18 episodes eagerly loaded).
3. **Concrete 60Hz vs. 120Hz behavioral bugs** (16 unscaled per-frame probabilistic spawners, unscaled lerp terms, `dt` clamp mismatches).
4. **Main-loop & GPU/compositor bottlenecks** (live 120Hz ocean rendering behind full-screen `backdrop-filter: blur(11px)` on the landing page, rAF write→read layout thrashing, non-composited CSS animations, and 129 uncached `create*Gradient` allocations per frame in `ts/render/episodes.ts`).

### Live Inspection Metrics (`http://localhost:8123/`, viewport `1015×1050`)
> Note: Live browser inspection ran via Playwright without guest-JS `page.evaluate`, so network requests, DOM/canvas dimensions, and ~2.5–3.0 s HUD polling cadences were directly measured, while per-frame rAF deltas and JS heap stats were audited statically.

- **Cold Landing Load (`/`):**
  - `200 OK`, **0 console errors/warnings**.
  - **27 network requests**, **2,391,680 B (~2.39 MB)** known `content-length` across 26 static responses (+ 1 chunked JSON `/api/health`):
    - `document`: 1 (`/` — `39,662 B`)
    - `stylesheet`: 1 (`/styles.css?v=59` — `115,599 B`)
    - `script` (ES modules): **22 files = 2,176,779 B (~2.18 MB)** (`dist/app.js?v=81` + 21 imports; largest: `dist/render/episodes.js` `539,928 B`, `dist/episodes.js` `366,366 B`, `dist/simEngine.js` `241,481 B`, `dist/app.js?v=81` `171,368 B`, `dist/renderer.js` `160,522 B`).
    - `font`: 2 (`outfit-latin.woff2` `32,292 B` + `plus-jakarta-sans-latin.woff2` `27,348 B` = `59,640 B`).
    - `audio`: 0 on landing (lazy-loaded per diver/episode).
  - **DOM & Canvases:** `972` DOM nodes; `4` `<canvas>` elements (`#ocean-canvas` visible at `1015×1050`; `#expedition-globe-canvas` and 2 others hidden on landing).
- **Active Hero Diver (`?diver=whale`):**
  - `200 OK`, **0 console errors**, `972` DOM nodes.
  - Audio fetched on demand: `launch_whale.wav` (`771,868 B`), `hunt_whale_benthic.wav` (`718,108 B`), `hunt_whale_pelagic.wav` (`862,108 B`).
  - X-Ray On vs. Off showed no noticeable HUD cadence difference under IPC polling (`50–52 ms` median Playwright IPC read latency).
  - *Minor friction observed:* An initial click on `X-Ray Physiology: On` during early descent left `aria-pressed="true"` unchanged; a subsequent click at `807 m` in Hunt phase toggled cleanly to `Off`.
- **Active Rare Ocean Episodes (`?episode=mantis_shrimp_strike`, `?episode=hammerhead_breath_hold`):**
  - `200 OK`, **0 console errors**, `972` DOM nodes.
  - Audio fetched: `mantis_shrimp_strike_ch0.wav` (`1,390,108 B`), `hammerhead_breath_hold_ch0.wav` (`1,286,960 B`).
  - *Two minor UI glitches observed:*
    1. In `hammerhead_breath_hold` Ch 1–2, the left `THERMAL THERMOS` summary card truncates its status line with `...` (`Ch 2 · Living Thermos (Gills Sealed) • Core...`).
    2. Hovering/clicking episode chapter buttons displays a dark tooltip (`Ch 3 • 1:03 • Key 3`) that overlaps the chapter header line directly above the timeline bar.

---

## 1. Architecture Soundness

### 1.1 Pure Core vs. Browser Shell Boundary
Auditing all "Pure Core" modules from `ARCHITECTURE.md` for accidental browser/DOM references (`window.`, `document.`, `CanvasRenderingContext2D`, `HTMLCanvasElement`, `HTMLElement`, `localStorage`, `performance.now`):
- **Strictly Clean (Zero DOM):** `ts/content.ts`, `ts/divers.ts`, `ts/data.ts`, `ts/episodes.ts`, `ts/steering.ts`, `ts/simEngine.ts`, `ts/pwa.ts`.
- **Minor Boundary Crossings:**
  - `ts/types.ts` (2 `window.` references in JSDoc/types), `ts/routing.ts` (1 `window.` reference in comments).
  - `ts/chatContext.ts` (`localStorage`: 1 reference).
  - `ts/geoMap.ts` & `ts/atlasMap.ts` (`CanvasRenderingContext2D`: 4 references each) — pure math/projection/polygon data and `CanvasRenderingContext2D` painting live in the same files rather than separating pure projection/state from canvas painting.

### 1.2 Discriminated Unions vs. Flat Bags (`ts/types.ts`)
- **Good:** `EpisodeState` (`ts/types.ts:1639-1657`) is an 18-member discriminated union, giving strong compile-time type narrowing per episode.
- **Strain:**
  - `SimulationState.whale` (`ts/app.ts:241`, `ts/types.ts:2020-2063`) still names the active hero `whale` for penguins, seals, and narwhals.
  - `HeroState` (`ts/types.ts:354-383`) is a flat bag mixing shared kinematics with species-specific optional fields (`spermacetiCool`, `vasoconstriction`, `whiskerGlow`, `spleenContraction`, `trillGlow`, `tuskPulse`, `sleepHemisphere`, `plumageAirCoat`, `microBubbleBoost`, `penguinPose`, `penguinAirLiftPx`, `penguinEyesClosed`).

### 1.3 God-Controller (`ts/app.ts`, `3,775 LOC`)
`DeepForagersApp` (`ts/app.ts`) mixes too many orthogonal concerns:
- `requestAnimationFrame` scheduling & dirty tracking
- URL routing & `popstate` / `history` synchronization
- Service Worker registration & build-version reload checks
- Click-trail buffer sampling
- Wildlife spawning
- Mini-globe DOM & canvas sizing sync
- Narration queue, chapter hold timing, and completion chime wait
- **69 `ep.kind ===` branches** (including a **612-line** `_announceEpisodeChapter` at `ts/app.ts:1750-2361`)

### 1.4 Unbundled ESM + Service Worker Version-Skew Hazard (`ts/pwa.ts`, `ts/sw.ts`)
- Only `/dist/app.js?v=81` and `/styles.css?v=59` carry `?v=` cache-busting query params (`ts/pwa.ts:10-45`, `index.html:735`), while the 21 sub-modules imported by `app.js` use bare URLs (`/dist/simEngine.js`, etc.).
- Under `handleShell` stale-while-revalidate (`ts/sw.ts:93-118`), a deployment that forgets to manually bump `SHELL_CACHE` (already manually incremented to **`deepforagers-shell-v95`** at `ts/pwa.ts:7`) can pair a fresh `app.js` with stale cached sub-modules.
- `SHELL_PRECACHE_URLS` duplicates versioned and unversioned entries (`/styles.css` + `/styles.css?v=59`, `/dist/app.js` + `/dist/app.js?v=81`), triggering 34 `{ cache: 'reload' }` fetches (`~2.5 MB` uncompressed) during SW `install` (`ts/sw.ts:24-31`).

### 1.5 Server & Documentation Gaps (`ts/server.ts`, `ARCHITECTURE.md`)
- `ts/server.ts` (`726 LOC`) is security-conscious (allowlisted static prefixes, dotfile/traversal rejection, API key redaction, payload limits, rate limiting, `res.on('close')` SSE abort), **but**:
  - Buffers entire static files into Node heap via `await fs.readFile(fullPath)` (`ts/server.ts:382`) rather than streaming.
  - Sends **zero HTTP compression** (`gzip`/`brotli`) for 2.3+ MB of JS/CSS/HTML.
  - Sets no `Cache-Control` or `ETag` headers on `dist/*`, `styles.css`, or `audio/*` (`ts/server.ts:326-335` only sets them on `fonts/`, `icons/`, `index.html`, `manifest.webmanifest`, `sw.js`, `pwa.js`).
- `ARCHITECTURE.md` and `package.json` still reference "twelve Rare Ocean Episodes", whereas **18** Rare Ocean Episodes are currently implemented.

---

## 2. Performance Audit (60Hz `16.67 ms` vs. 120Hz `8.33 ms` Frame Budget)

### 2.1 Critical 60Hz vs. 120Hz Frame-Rate Bugs

#### A. 16 Unscaled Per-Frame `rng() < p` Spawners (`ts/simEngine.ts`)
Neither `state.particles` (`ts/simEngine.ts:1248-1293`) nor `state.popups` (`ts/simEngine.ts:554-562`) has a length cap. While newer episode code scales probabilities by `dt` (e.g. `ts/simEngine.ts:1783, 1788, 1886`), **16 sites** in core diver phases use raw per-frame probabilities—doubling spawn rate at 120Hz (and 4× at 240Hz):

| Location | Condition & Action | 60Hz → 120Hz Impact |
|---|---|---|
| `ts/simEngine.ts:2933` | `if (rng() < 0.35) emitBubbles(..., 2)` | 42 → 84 bubbles/s |
| `ts/simEngine.ts:2947` | `if (p > 0.35 && rng() < 0.32) emitSplash + emitBubbles` | 77 → 154 particles/s |
| `ts/simEngine.ts:3894` | `if (rng() < 0.06) addPopup(..., '🧠💤')` | 3.6 → 7.2 popups/s |
| `ts/simEngine.ts:3909` | `if (rng() < 0.06) addPopup(..., '💤')` | 3.6 → 7.2 popups/s |
| `ts/simEngine.ts:3926` | `if (w.penguinEyesClosed && rng() < 0.055) addPopup(..., '💤')` | 3.3 → 6.6 popups/s |
| `ts/simEngine.ts:3939` | `if (rng() < 0.08) addPopup(..., '💤')` | 4.8 → 9.6 popups/s (~22 concurrent `measureText` popups) |
| `ts/simEngine.ts:3955` | `if (rng() < 0.055) addPopup(..., '💤')` | 3.3 → 6.6 popups/s |
| `ts/simEngine.ts:4079` | `if (!prey.caught && rng() < 0.28) emitBubbles(..., 1)` | 17 → 34 bubbles/s |
| `ts/simEngine.ts:4163` | `if (motion.kickSilt && rng() < 0.25) emitSiltCloud(..., 2)` | 30 → 60 particles/s |
| `ts/simEngine.ts:4209` | `if (benthic.isLunging && rng() < 0.26) emitSiltCloud(..., 3)` | 47 → 94 particles/s |
| `ts/simEngine.ts:4364` | `if (struggleLevel !== 'none' && rng() < 0.28) emitSparkles(..., 3)` | 50 → 101 glow particles/s |
| `ts/simEngine.ts:4367` | `if (s.seafloorDepth !== null && rng() < 0.26) emitSiltCloud(..., 3)` | 47 → 94 particles/s |
| `ts/simEngine.ts:4708` | `if (rng() < 0.78) emitBubbles(..., 2)` | **94 → 187 bubbles/s** (~400 live Boyle bubbles = ~1,200 draw calls/frame) |
| `ts/simEngine.ts:4872` | `if (u < 0.6 && rng() < 0.55) emitSplash(..., 2)` | 66 → 132 particles/s |
| `ts/simEngine.ts:4885` | `if (rng() < 0.48) emitSplash(..., 2)` | 58 → 115 particles/s |
| `ts/simEngine.ts:4915` | `if (w.depth > 2.2 && rng() < 0.28) emitBubbles(..., 2)` | 34 → 67 bubbles/s |

*(Note: lines `3477, 3491, 3538, 4067` are inside `if (s.sonarTimer <= 0)` and are properly timer-gated.)*

#### B. Frame-Rate-Dependent Lerp/Damping & `dt` Bugs
1. **Unscaled per-frame lerp term in Orca Wave-Wash (`ts/episodes.ts:2136-2138`):**
   ```ts
   orca.x += (surgeStartX - orca.x) * Math.min(1, dt * 6 + r * 0.4);
   orca.y += (laneY - orca.y) * Math.min(1, dt * 6 + r * 0.4);
   orca.z += (-1.0 - orca.z) * Math.min(1, dt * 5 + r * 0.4);
   ```
   `r * 0.4` is added per frame without multiplying by `dt`, doubling convergence speed at 120Hz.
2. **X-Ray crossfade `renderDt` lower clamp (`ts/renderer.ts:1108-1111`):**
   `Math.min(0.08, Math.max(0.008, (nowMs - this.lastRenderTime) / 1000))` floors `renderDt` at `0.008` (125Hz), speeding up X-Ray crossfades on 144Hz–240Hz panels.
3. **147 linear Euler `Math.min(1, dt * k)` smoothers** instead of `1 - Math.exp(-k * dt)`:
   - `ts/simEngine.ts`: 126 occurrences (rates up to `k = 10` at `L5716`, `k = 9` at `L4868, 4882`, `k = 8` at `L4335, 4629`).
   - `ts/episodes.ts`: 16 occurrences (e.g. `L2106, 2557-2662, 3277, 3365, 3493`).
   - `ts/steering.ts`: 3 occurrences (`L1032, 1178, 1181`), `ts/geoMap.ts`: 1 (`L577`), `ts/renderer.ts`: 1 (`L1111`).
   - At `2×` speed or frame drops (`dt = 0.10`), `Math.min(1, dt * 10)` snaps instantaneously to `1.0` instead of `1 - e^-1 ≈ 0.632`. (By contrast, `stepHeroInspectZoom` in `ts/data.ts:1506` and `ts/steering.ts:1001` properly use `1 - Math.exp(...)`.)
4. **Missing lower clamp on `rawDt` (`ts/app.ts:2890`):**
   `const rawDt = Math.min(0.05, (now - this.lastFrame) / 1000);` — `this.lastFrame` is seeded with `performance.now()` (`ts/app.ts:344`), which can slightly precede the first rAF vsync timestamp `now`, making `rawDt` negative on frame 1.
5. **Clamped `dt` mismatch in `ts/steering.ts:1291`:**
   `const dt = Math.min(0.05, Math.max(0, ctx.dt));` caps creature simulation at `0.05 s` even when `app.ts:2894` passes `dt = rawDt * speedMultiplier` (up to `0.10 s` at `2×` speed), desynchronizing wildlife speed from hero speed. Positional overlap nudges (`ts/steering.ts:891-907, 1075, 1112, 1156`) are also applied raw per frame without `dt`.

### 2.2 Main-Loop, Layout Thrashing & Compositor Bottlenecks
1. **Live 120Hz Ocean Rendering Behind the Landing Page:**
   - On startup (`started = false, paused = false`, `ts/app.ts:145-146`), `_loop` (`ts/app.ts:2893-2959`) still runs `_update`, `stepSpotlight`, `_recordClickTrail`, full 2× DPR `renderer.render(state)`, and `hud.updateHUD` every frame **behind** `#welcome-overlay`, which simultaneously applies `backdrop-filter: blur(11px)` across 100% of the viewport (`styles.css:2676`).
2. **Always-Hot `rAF` & Closure Allocation:**
   - `ts/app.ts:2976` unconditionally schedules `requestAnimationFrame((t) => this._loop(t))` even when `paused && !renderDirty && !hudDirty && !geoGlobe.needsPaint`, allocating a new arrow closure every frame.
3. **Forced Synchronous Layout (Write → Read Thrashing) Inside `rAF`:**
   - **Mini-globe (`ts/app.ts:2953 → 2962 → 2982`):** `hud.updateHUD()` writes DOM, then `_syncGlobeCanvasSize()` immediately calls `globeCanvasBtn.getBoundingClientRect()` every frame while `geoGlobe.needsPaint` is true.
   - **Landing Atlas (`ts/ui/controllers.ts:2349 → 2517 → 2729`):** `syncLayout` reads `atlasMapWrap.getBoundingClientRect()`, queries and writes `style.left`/`style.top` on pins/clusters, then immediately reads `card.offsetWidth`/`card.offsetHeight` every zoom/pan frame.
   - **Unthrottled `mousemove` (`ts/app.ts:922-956`):** Calls `canvas.getBoundingClientRect()` and `_hitTestCanvas()` on every raw pointer event (120–1000Hz mice) instead of caching rect on resize and coalescing to rAF.
4. **Per-Frame Non-Composited DOM & CSS Paint Storms:**
   - `ts/ui/controllers.ts:920` mutates `episodeProgressFill.style.width` with an unrounded float every frame (paired with `will-change: width` at `styles.css:108`) instead of `transform: scaleX(...)`. Same pattern on vitals bars/marker (`ts/ui/controllers.ts:671-753`).
   - **34 `backdrop-filter: blur(...)` declarations** in `styles.css` sit over the live 2× DPR canvas (~7.7–8.3M px/frame on Retina = ~1B px/sec at 120Hz), forcing GPU re-blurring on every canvas repaint. `.overlay.hidden` (`styles.css:2635`) only sets `opacity: 0; pointer-events: none` without `visibility: hidden` or `display: none`.
   - **4 infinite non-composited `box-shadow` `@keyframes`**: `geminiFabBreath` (`styles.css:3563-3601`, active 100% of the time on `.gemini-fab`), `atlas-pulse` (`L5426`), `glideNeonPulse` (`L1725`), and `brandCompletePulse` (`L507`).
5. **Per-Frame Click-Trail GC Churn (`ts/app.ts:2450-2487`, `ts/hitHistory.ts:80-85`):**
   - `_recordClickTrail(now)` allocates fresh arrays and entry objects every frame *before* `ClickTrailBuffer`'s 50 ms throttle discards 5 of 6 frames at 120Hz (and copies accepted entries again with `entries.map(e => ({ ...e }))`).

### 2.3 Canvas 2D Rendering Hot-Path Costs
- **DPR & Clear:**
  - `#ocean-canvas` (`ts/renderer.ts:864, 950`), `#atlas-canvas` (`ts/ui/controllers.ts:2354`), and portraits (`ts/renderer.ts:3045`) cap DPR at `2`; `#expedition-globe-canvas` (`ts/app.ts:2981`) caps at `2.5`.
  - Redundant full-screen `ctx.clearRect(0, 0, width, height)` (`ts/renderer.ts:1104`) before an opaque full-canvas ocean/backdrop fill.
- **184 `create*Gradient` Calls (`129` Uncached in `ts/render/episodes.ts` Alone):**
  - `EpisodeRenderContext` (`ts/renderer.ts:899-904`) does not expose `getCachedGradient`.
  - `ts/render/episodes.ts` has **81 `createLinearGradient` + 48 `createRadialGradient` = 129 uncached calls**, with **46 inside `for` loops** (god-rays, clouds, spout mist, ink puffs, fish schools).
  - `ts/render/creatures.ts:276, 342` allocate identical static local-space gradients 5× per fish school per frame despite `rctx.getCachedGradient` being available.
  - `ts/renderer.ts` has ~10 per-frame uncached gradients (god-rays `L2065`, iceberg keels `L1879`, fast ice `L1983, 1999`, thermocline `L2421`, seafloor `L2844`, spotlight lens `L2659`, sonar cones `L2208, 2252`, inspect dim `L1578`).
- **Remaining `shadowBlur` Hotspots:**
  - `ctx.filter` is properly unused (`0` calls). Most glows use `_drawGlowSprite` (`ts/renderer.ts:980-1028`).
  - **2 per-frame episode hotspots remain:** Electric Ray X-Ray heart (`ts/render/episodes.ts:13500-13501`) and Hammerhead X-Ray heart (`ts/render/episodes.ts:14563-14564`, which mutates `ctx.shadowBlur = 10 * hb` every frame, defeating blur caches). Plus `ts/geoMap.ts:792-793` during globe transitions.
- **`measureText` (27 sites) & `ctx.font` Switches (93 sites):**
  - `ts/render/episodes.ts` has 23 `measureText` calls and 84 `ctx.font =` switches (e.g., `drawXrayOrganPills` at `L227-230` re-measures fixed labels and allocates 2 arrays every frame).
  - `ts/render/divers.ts:141` and `ts/renderer.ts:1638, 2692, 2783` also re-measure static/badge text every frame.
- **Unbatched Particle Draw Loops & Array Allocations:**
  - `_drawMarineSnow` (`ts/renderer.ts:2131-2183`): 135 particles = 135 `hsla()`/`rgba()` string allocations + 150–180 draw calls/frame.
  - `_drawSkyAndSurface` (`ts/renderer.ts:1764-1941`): 55 unbatched snowflake arcs, 48 DVM star string allocations, and per-frame cloud/mountain literal array allocations.
  - `_drawDepthMarkers` (`ts/renderer.ts:2089-2098`): allocates `markers` array and sets `ctx.font` every frame even when off-screen.

### 2.4 Audio & Narration Memory (`ts/audio.ts`, `ts/narrator.ts`)
- `audio/narration/` holds **112 uncompressed PCM `.wav` files = 102 MB** (`0.72–1.39 MB` each).
- `DocumentaryNarrator.clipCache` (`ts/narrator.ts:203, 477`) caches decoded Float32 `AudioBuffer`s indefinitely with **no LRU/size cap** and **no next-chapter prefetch**.
- `OceanAudio._setupAmbient()` (`ts/audio.ts:147-164`) keeps its looping Web Audio graph running indefinitely when disabled/paused instead of suspending `AudioContext`.

---

## 3. Modularity & Scaling Friction

### 3.1 Monolith Concentration (`73%` of 65,600 LOC in 7 Files)
| File | Lines | Compiled JS | Responsibilities Mixed Together |
|---|---:|---:|---|
| `ts/render/episodes.ts` | **14,711** | `540 KB` | All 18 episode renderers + bespoke duplicated helpers |
| `ts/episodes.ts` | **9,411** | `366 KB` | Catalog + physics + clocks + spotlights + feature coords for all 18 episodes |
| `ts/simEngine.ts` | **5,729** | `241 KB` | All 5 divers' state machines + `updateEpisode` dispatcher |
| `styles.css` | **5,485** | `116 KB` | Entire app theme, HUD, overlays, atlas, Field Guide, Gemini drawer |
| `ts/renderer.ts` | **4,072** | `161 KB` | Scene renderer + `hitTestScene` + 1,030-LOC portrait gallery |
| `ts/app.ts` | **3,775** | `171 KB` | App lifecycle + DOM wiring + chapter narration dispatch |
| `ts/ui/controllers.ts` | **2,826** | `111 KB` | `HudController` + `OverlaysController` + `ExpeditionAtlasController` |

*(Also notable: `tests/simulation.test.ts` is `277 KB` in a single file.)*

### 3.2 Quantified "Shotgun Surgery" & Dispatch Dispersion
- **Adding 1 Rare Ocean Episode** (measured on `hammerhead_breath_hold`): touches **12 source & test files** (`226` symbol references across `types.ts`, `content.ts`, `episodes.ts`, `simEngine.ts`, `app.ts`, `renderer.ts`, `render/episodes.ts`, `ui/controllers.ts`, `chatContext.ts`, `routing.ts`, `tests/simulation.test.ts`, `tests/narration.test.ts`) + `pwa.ts` + WAVs.
- **Adding 1 Hero Diver** (measured on `penguin`): touches **12 TS files** (`87` references, `34` in `simEngine.ts`).
- **Cross-File Branch Counts:**
  - **`169` `ep.kind ===` branches**: `69` in `ts/app.ts`, `47` in `ts/episodes.ts`, `34` in `ts/ui/controllers.ts`, `19` in `ts/simEngine.ts`.
  - **`73` `case <episode>:` branches**: `36` in `ts/simEngine.ts`, `19` in `ts/episodes.ts`, `18` in `ts/app.ts`.
  - **`142` `diver ===` branches**: `92` in `ts/simEngine.ts`, `26` in `ts/data.ts`, `15` in `ts/renderer.ts`, `6` in `ts/app.ts`, `3` in `ts/episodes.ts`.

---

## 4. Code Generality, Hardcoded Values & "Bad Big Blocks"

### 4.1 Top 15 Largest Single Functions
| Lines | Function | Location |
|---:|---|---|
| **1,227** | `drawMantisShrimpStrikeEpisode` | `ts/render/episodes.ts:10936-12162` |
| **1,030** | `renderEntityPortrait` | `ts/renderer.ts:3042-4071` |
| **1,000** | `drawCuttlefishHypnosisEpisode` | `ts/render/episodes.ts:9686-10685` |
| **985** | `updateEpisode` | `ts/simEngine.ts:1753-2737` |
| **808** | `drawGannetPlungeEpisode` | `ts/render/episodes.ts:8535-9342` |
| **793** | `drawElectricRayBatteryEpisode` | `ts/render/episodes.ts:13072-13864` |
| **706** | `drawBrinePoolEpisode` | `ts/render/episodes.ts:3817-4522` |
| **668** | `resolveEpisodeFeatureWorldPos` | `ts/episodes.ts:8629-9296` |
| **631** | `getStarterChips` | `ts/chatContext.ts:291-921` |
| **612** | `_announceEpisodeChapter` | `ts/app.ts:1750-2361` |
| **611** | `drawOrcaWaveWashEpisode` | `ts/render/episodes.ts:3073-3683` |
| **599** | `drawHammerheadBreathHoldEpisode` | `ts/render/episodes.ts:14113-14711` |
| **586** | `render` | `ts/renderer.ts:1089-1674` |
| **558** | `hitTestScene` | `ts/renderer.ts:249-806` |
| **542** | `updateHunting` | `ts/simEngine.ts:3980-4521` |

### 4.2 Copy-Paste Helper Proliferation & Duplicated Registries
- **Prefixed duplicate math/drawing helpers** created per-episode in flat namespaces:
  - `bwClamp01`, `igClamp01`, `sfClamp01`, `gnClamp01`, `gnClamp`
  - `bwLerp`, `igLerp`, `sfLerp`, `gnLerp` (duplicated in *both* `ts/episodes.ts` and `ts/render/episodes.ts`), `lerpNum`, `lerp`
  - `orcaSceneHash`, `bwHash`, `igHash`, `sfHash` (duplicated in *both* `ts/episodes.ts` and `ts/render/episodes.ts`)
  - `gnSmoothstep` (duplicated in *both* files), `smoothstep01`
  - `sfPill`, `drawBlueWhaleOrganPills`, `drawXrayOrganPills`
- **Duplicated static registries:** The 18 episodes are manually repeated across `RareEpisodeId` (`ts/types.ts`), `EPISODE_CATALOG` (`ts/episodes.ts`), `VALID_EPISODES` (`ts/routing.ts`), and `VALID_EPISODE_KINDS` (`ts/chatContext.ts`), alongside `NarrationCueId` (`113` lines), `EpisodeFeatureId` (`59` lines), and `EpisodeSpotlightFeatureKey` (`235` lines).
- **CSS Token Under-Use (`styles.css`):** Only **22 CSS custom properties** (`--*`), compared to **502 raw `rgba()` literals**, **186 raw hex literals**, `20` `@media` blocks, and `6` `!important` overrides.
- **Generational Drift:** Early episodes (1–5) vs. newer episodes (11–19) use different patterns (ad-hoc pixel math vs. pure layout structs like `SwordfishLayout`, unscaled vs. `dt`-scaled particles, custom pill renderers vs. shared `drawXrayOrganPills`).

---

## 5. Ideation Tracks for Follow-Up Sessions

1. **Track A — 120Hz Correctness & Frame-Budget Quick Wins (Highest ROI, Lowest Risk)**
   - Convert the 16 unscaled `rng() < p` spawners to `1 - Math.exp(-rate * dt)` + add particle/popup caps; fix `ts/episodes.ts:2136-2138` and `ts/renderer.ts:1108`.
   - Pause/throttle background `#ocean-canvas` while `#welcome-overlay` is visible; sleep `rAF` when paused and settled.
   - Eliminate rAF layout thrashing (`_syncGlobeCanvasSize`, `ExpeditionAtlasController.syncLayout`, `mousemove` rect caching); switch `episodeProgressFill` to `scaleX(...)`; convert `box-shadow` keyframes to `opacity`.
   - Expose `getCachedGradient` on `EpisodeRenderContext`, replace the 2 `shadowBlur` hearts with `drawGlowSprite`, cache `measureText`, and batch marine-snow / snowflake paths.
2. **Track B — Shared Primitives & Single-Source Registries (Low Risk)**
   - Extract `ts/core/math.ts` (`clamp`, `lerp`, `smoothstep`, `expDamp`, `hash`) and `ts/render/primitives.ts` (cached text measurement, shared god-rays, batched particles, unified X-Ray pills).
   - Derive `VALID_EPISODES` / `VALID_EPISODE_KINDS` from one canonical registry.
3. **Track C — Vertical Episode Plugin Architecture + Dynamic Loading (Highest Long-Term Leverage)**
   - Define an `EpisodeModule<TState>` contract (metadata, sim step, chapter announcements, hit-test targets, portrait, renderer, Gemini starter chips) under `ts/episodes/<slug>/`.
   - Dynamically `import()` episodes on launch so the landing page stops downloading/parsing all 18 episodes up front, reducing new-episode touchpoints from **12 files → 1 folder + 1 registry entry**.
4. **Track D — Delivery, Caching & Media Pipeline**
   - Add `gzip`/`brotli`, file streaming, and `Cache-Control`/`ETag` in `ts/server.ts`.
   - Auto-generate the SW precache manifest at build time (or introduce a lightweight bundler like `esbuild`) to eliminate version-skew risk.
   - Transcode `audio/narration/` (`102 MB` raw `.wav`) to Opus/AAC (`~10 MB`) and add an LRU cap + next-chapter prefetch to `DocumentaryNarrator.clipCache`.
