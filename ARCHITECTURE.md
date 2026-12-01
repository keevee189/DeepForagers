# Living Ocean Atlas — Architecture Guide

> Concise 1-page contributor map covering modules, coordinate conventions, dive state flow, and verification commands.

---

## 1. High-Level Module Graph

```mermaid
flowchart TD
    subgraph PureCore["Pure Simulation & Content Core (Zero DOM)"]
        Types["ts/types.ts"]
        Content["ts/content.ts"]
        Divers["ts/divers.ts"]
        Data["ts/data.ts"]
        Episodes["ts/episodes.ts"]
        GeoMap["ts/geoMap.ts"]
        Steering["ts/steering.ts"]
        Sim["ts/simEngine.ts"]
        ChatCtx["ts/chatContext.ts"]
        Pwa["ts/pwa.ts"]
    end

    subgraph BrowserShell["Browser Canvas, Audio & UI"]
        App["ts/app.ts"]
        Controllers["ts/ui/controllers.ts"]
        Renderer["ts/renderer.ts"]
        RenSub["ts/render/divers.ts<br/>ts/render/creatures.ts<br/>ts/render/episodes.ts"]
        Audio["ts/audio.ts + ts/narrator.ts"]
        Client["ts/chatClient.ts + ts/hitHistory.ts + ts/icons.ts"]
    end

    subgraph RuntimeInfra["Worker & Unified Backend"]
        Sw["ts/sw.ts -> dist/sw.js"]
        Server["ts/server.ts -> dist-server/server.js"]
    end

    Types --> Content & Divers & Data & Episodes & GeoMap & Steering & Sim & Renderer & Controllers
    Content --> Data & Audio
    Divers & Data & Episodes & Steering --> Sim
    Sim -->|SimEvent[]| App
    App --> Controllers & Renderer & Audio & Client & GeoMap
    Renderer --> RenSub
    Pwa --> Sw & App
    ChatCtx --> Server & Controllers
    Divers --> Server
```

---

## 2. Module Responsibilities

### Pure Core (`dist/` compiled browser ES modules, also runnable directly in Node tests)
- [types.ts](file:///home/antigravity_users/work/DeepForagers/ts/types.ts) — Shared domain types (`SimulationState`, `HeroState`, `TripPlan`, `EpisodeState`, `CreatureInstance`, `WildlifeKind`).
- [content.ts](file:///home/antigravity_users/work/DeepForagers/ts/content.ts) — Static zone definitions, prey & wildlife catalogs, adaptation cards, coda patterns, and documentary narration scripts (`NARRATION_CUES`).
- [divers.ts](file:///home/antigravity_users/work/DeepForagers/ts/divers.ts) — Exhaustive `DIVER_SPECS` registry for `whale`, `seal`, `weddell`, `narwhal`, and `penguin` (physiology curves, envelopes, story banners, milestones, starter chips).
- [data.ts](file:///home/antigravity_users/work/DeepForagers/ts/data.ts) — Hydrostatic pressure, temperature inversion, buoyancy glide physics, continuous continental-slope bathymetry, and randomized multi-stop trip planner (`pickRandomTrip`).
- [episodes.ts](file:///home/antigravity_users/work/DeepForagers/ts/episodes.ts) — Physics and 4-chapter progressions for **Antarctic Brinicle**, **Hydrothermal Black Smokers**, **Abyssal Whale Fall**, **The Great Vertical Migration**, **Humpback Bubble-Net Feeding**, **Antarctic Orca Wave-Washing** (aerial view), **Abyssal Brine Pool** ("The Underwater Lake"), **Deep-Sea Barreleye Fish**, **Pelagic Thresher Shark**, **Blue Whale — The Biggest Gulp on Earth**, **Galápagos Marine Iguana — The Sun-Powered Cold-Current Diver** (piecewise Newtonian body-temperature model), and **Swordfish — Bullet-Time at Midnight** (eye-heater temperature model and a pure elapsed → scene-time slow-motion warp), plus `computeDiveProgress`.
- [atlasMap.ts](file:///home/antigravity_users/work/DeepForagers/ts/atlasMap.ts) — Pure Equal-Earth flat world projection, regional habitat clustering (Antarctic Peninsula, Ross Sea, California Current, Gulf of Mexico & Florida Straits), auto-spiderfy marker layout, and canvas painter for the landing-page Expedition Atlas (Idea 15).
- [geoMap.ts](file:///home/antigravity_users/work/DeepForagers/ts/geoMap.ts) — Pure 3D orthographic mini-globe math (`slerpVec3`, Sutherland–Hodgman `z >= 0` front-hemisphere clipping with circular limb stitching), 33 bundled offline landmass polygons, fly-to state machine, and on-demand canvas painter (`renderGeoGlobe`).
- [steering.ts](file:///home/antigravity_users/work/DeepForagers/ts/steering.ts) — Reusable-buffer marine collision avoidance, lateral escape corridors, and brinicle/vent hazard evasion.
- [simEngine.ts](file:///home/antigravity_users/work/DeepForagers/ts/simEngine.ts) — Pure headless simulation step (`stepSimulation(state, dt, env, runtime) -> SimEvent[]`) driving all dive phases, episodes, wildlife, coda beats, and particles.
- [chatContext.ts](file:///home/antigravity_users/work/DeepForagers/ts/chatContext.ts) — Gemini system instruction builder, starter chips, payload validation, and sliding-window IP rate limiter.
- [pwa.ts](file:///home/antigravity_users/work/DeepForagers/ts/pwa.ts) — `SHELL_CACHE` version, `SHELL_PRECACHE_URLS` manifest (1-to-1 parity with compiled `dist/`), and SW request classification.

### Browser View, Audio & Controllers
- [renderer.ts](file:///home/antigravity_users/work/DeepForagers/ts/renderer.ts) — `OceanRenderer` painter’s-order pipeline, cached ocean/sky/vignette gradients, offscreen glow sprite cache, seafloor contour, portrait thumbnails, and `hitTestScene`.
- [divers.ts](file:///home/antigravity_users/work/DeepForagers/ts/render/divers.ts) — Body, flipper, and X-Ray organ rendering + viewport-clamped organ pills for all 5 divers.
- [creatures.ts](file:///home/antigravity_users/work/DeepForagers/ts/render/creatures.ts) — Target prey renderer (`drawPrey`), bioluminescent burglar-alarm rings, and exhaustive `CREATURE_RENDERERS` table across all 29 wildlife kinds.
- [episodes.ts](file:///home/antigravity_users/work/DeepForagers/ts/render/episodes.ts) — Dedicated visual stages for all 12 Rare Ocean Episodes (including the ~75° aerial stage for Episode 6, the two-liquid halocline caldera for Episode 7, the glass-domed barreleye for Episode 8, the sky/ocean split thresher stage for Episode 9, the articulated-jaw, ballooning-pouch blue whale for Episode 11, the split-waterline lava-shore close-up with a thermal X-Ray marine iguana for Episode 12, and the vertical-tracking 500 m dive with cold-eye vs bullet-time vision passes for Episode 13).
- [controllers.ts](file:///home/antigravity_users/work/DeepForagers/ts/ui/controllers.ts) — `HudController` (dirty-checked DOM telemetry & cached dive trace) and `OverlaysController` (Fact Card, Polar Field Guide, Gemini Sidekick streaming & Web Speech Read Aloud), and `ExpeditionAtlasController` (landing-page atlas markers, cluster zoom, preview cards & list view).
- [audio.ts](file:///home/antigravity_users/work/DeepForagers/ts/audio.ts) & [narrator.ts](file:///home/antigravity_users/work/DeepForagers/ts/narrator.ts) — Web Audio synth (cached 2 s white-noise buffer + master SFX ducking bus) and hybrid Gemini TTS / Web Speech narrator.
- [chatClient.ts](file:///home/antigravity_users/work/DeepForagers/ts/chatClient.ts), [hitHistory.ts](file:///home/antigravity_users/work/DeepForagers/ts/hitHistory.ts), [icons.ts](file:///home/antigravity_users/work/DeepForagers/ts/icons.ts) — SSE `/api/chat` client, 1 s swept click-trail buffer, and inline SVG icon set.
- [app.ts](file:///home/antigravity_users/work/DeepForagers/ts/app.ts) — `DeepForagersApp` lifecycle coordinator binding DOM events, PWA updates, trip setup, wildlife spawning, `requestAnimationFrame` loop, and `SimEvent[]` dispatch.

### Worker & Server
- [sw.ts](file:///home/antigravity_users/work/DeepForagers/ts/sw.ts) — Service Worker compiled independently to `dist/sw.js` (`WebWorker` lib).
- [server.ts](file:///home/antigravity_users/work/DeepForagers/ts/server.ts) — Single-port Node.js HTTP server (`dist-server/server.js`) serving strictly allowlisted static assets + `/api/health` and `/api/chat` SSE proxy.

---

## 3. Conventions & State Flow
- **Coordinates**: Horizontal `worldX` in CSS pixels (camera left edge = `cameraX`); vertical `depth` in meters (`0 m` = water surface, positive downward), mapped via `depthToScreenY(..., pxPerMeter = 4.5)`; simulation deltas `dt` in clamped seconds (`<= 0.05 s`).
- **Dive State Machine**: `IDLE -> BREACHING -> BREATHING -> FLUKING -> DESCENDING -> (HUNTING <-> REPOSITIONING | SLEEPING) -> ASCENDING -> SURFACING -> COMPLETE`.
- **Verification**: Always run `npm run build` before `npm test` because `tests/pwa.test.ts` asserts exact 1-to-1 parity between compiled `dist/**/*.js` modules and `SHELL_PRECACHE_URLS` in `ts/pwa.ts`:
  ```bash
  npm run typecheck && npm run build && npm test
  ```
