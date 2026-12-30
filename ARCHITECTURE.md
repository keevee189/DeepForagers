# Living Ocean Atlas — Architecture Guide

> Concise 1-page contributor map covering modules, coordinate conventions, dive state flow, and verification commands.

---

## 0. Quick Lookup: Surface → Files

| Surface / Subsystem | Primary TypeScript File(s) | CSS Sheet | Topic Test File(s) |
| :--- | :--- | :--- | :--- |
| **Base Shell, Tokens & Timeline Rail** | `ts/app.ts`, `ts/app/domCache.ts` | `styles/01-base-shell.css` | `tests/routing.test.ts`, `tests/file-size-budget.test.ts` |
| **Ocean Reel Screensaver** | `ts/screensaver.ts`, `ts/app/screensaver.ts` | `styles/01-base-shell.css` | `tests/screensaver.test.ts` |
| **Quick Tour Modal** | `ts/quickTour.ts`, `ts/ui/quickTourModal.ts` | `styles/01-base-shell.css` | `tests/quick-tour.test.ts` |
| **Top Bar & Mobile Telemetry Strip** | `ts/app/settings.ts`, `ts/ui/controllers/hud.ts` | `styles/02-top-bar-popovers.css` | `tests/sim-hud-xray.test.ts` |
| **Settings, Controls & Shortcuts Popovers** | `ts/app/settings.ts`, `ts/app/keyboard.ts` | `styles/02-top-bar-popovers.css` | `tests/sim-hud-xray.test.ts` |
| **Left/Right HUD & X-Ray Pill Layout** | `ts/ui/controllers/hud.ts`, `ts/ui/controllers/hudLayout.ts`, `ts/render/hudLayout.ts` | `styles/03-hud-globe.css` | `tests/sim-hud-xray.test.ts`, `tests/exhaustive/waterline-pills.test.ts` |
| **Expedition Mini-Globe Card** | `ts/geoMap.ts`, `ts/ui/controllers/hud.ts` | `styles/03-hud-globe.css` | `tests/sim-atlas-navigation.test.ts` |
| **Bottom Story Dock & Story Archive** | `ts/ui/controllers/hud.ts`, `ts/ui/episodeChapterStory.ts` | `styles/04-story-dock-modals.css` | `tests/exhaustive/story-title-gap.test.ts`, `tests/exhaustive/storyGhostPath.test.ts` |
| **Expedition Complete & Summary Modals** | `ts/app/completeModal.ts`, `ts/ui/controllers/overlays.ts` | `styles/04-story-dock-modals.css` | `tests/sim-spotlights-phase2.test.ts` |
| **Creature Fact Card & Animal Coins** | `ts/ui/controllers/overlays.ts`, `ts/ui/sceneText.ts` | `styles/05-fact-card-chat.css` | `tests/animalCardKameLoop.test.ts`, `tests/exhaustive/creatureCoinIcons.test.ts` |
| **Gemini Sidekick Chat Drawer & History** | `ts/ui/controllers/overlays.ts`, `ts/chatClient.ts`, `ts/chatContext.ts`, `ts/chatHistory.ts`, `ts/ui/chatHistoryUi.ts` | `styles/05-fact-card-chat.css` | `tests/chat.test.ts`, `tests/chatHistory.test.ts` |
| **Polar Field Guide Modal** | `ts/ui/controllers/overlays.ts`, `ts/content.ts` | `styles/06-field-guide-responsive.css` | `tests/exhaustive/field-guide-tag.test.ts` |
| **Expedition Atlas (Landing Map)** | `ts/atlasMap.ts`, `ts/ui/controllers/expeditionAtlas.ts`, `ts/app/routing.ts` | `styles/07-atlas.css` | `tests/exhaustive/atlasMap.test.ts`, `tests/sim-atlas-navigation.test.ts` |
| **Kame & Ask Out Loud Voice Dock** | `ts/voiceDock.ts`, `ts/liveVoiceClient.ts`, `ts/icons.ts` | `styles/08-voice-landscape.css` | `tests/kame-hold-controller.test.ts`, `tests/exhaustive/kame-hold-stages.test.ts`, `tests/exhaustive/kame-hold-hint.test.ts`, `tests/kame-voice-test-mode.test.ts` |
| **Voice API, Budget & Hygiene** | `ts/server.ts`, `ts/voiceDock.ts`, `ts/liveVoiceClient.ts` | `styles/08-voice-landscape.css` | `tests/ask-out-loud-api.test.ts`, `tests/ask-out-loud-budget.test.ts`, `tests/voice-hygiene.test.ts` |
| **Landscape Phone Responsive Rules** | `ts/ui/controllers/hudLayout.ts`, `ts/app/settings.ts` | `styles/08-voice-landscape.css` | `tests/sim-hud-xray.test.ts` |
| **Ocean Field Passport & Explorer Menu** | `ts/passportStore.ts`, `ts/ui/passportModal.ts`, `ts/ui/passportWiring.ts`, `ts/ui/stampArt.ts` | `styles/09-passport-quiz.css` | `tests/passportStore.test.ts` |
| **Quiz Modal & Question Banks** | `ts/ui/quizModal.ts`, `ts/quizData.ts`, `ts/quizzes/*.ts` | `styles/09-passport-quiz.css` | `tests/quizData.test.ts` |
| **Hero Divers (Sim & Render)** | `ts/divers.ts`, `ts/sim/hero*.ts`, `ts/render/divers.ts`, `ts/render/heroOverlays.ts` | — | `tests/sim-hero-divers.test.ts`, `tests/hero-inspect-zoom.test.ts`, `tests/trajectory.test.ts` |
| **Rare Ocean Episodes (Sim)** | `ts/episodes/*.ts`, `ts/episodeData.ts`, `ts/episodePhysics.ts`, `ts/sim/episode*.ts` | — | `tests/sim-episodes-early.test.ts`, `tests/sim-episodes-late.test.ts`, `tests/sim-episode-telemetry.test.ts`, `tests/sim-legacy-episodes.test.ts`, `tests/exhaustive/episode-physics.test.ts` |
| **Rare Ocean Episodes (Render & 2.5D)** | `ts/render/episodes.ts`, `ts/render/episodes/*/*.ts`, `ts/render/depth25d.ts`, `ts/render/spine25d.ts` | — | `tests/depth25d.test.ts`, `tests/exhaustive/spine25d.test.ts`, `tests/canvas-type-scale.test.ts`, `tests/dedupe-render-chrome.test.ts` |
| **Spotlights & High-Speed Replay** | `ts/sim/episodeSpotlights.ts`, `ts/render/hudLayout.ts` | — | `tests/sim-spotlights.test.ts`, `tests/sim-spotlights-phase2.test.ts`, `tests/exhaustive/replay-pill-top.test.ts`, `tests/exhaustive/replay-badge-below-pill.test.ts`, `tests/exhaustive/real-speed-badge.test.ts` |
| **Audio, Narration & Soundscape** | `ts/audio.ts`, `ts/narrator.ts`, `ts/soundscape.ts` | — | `tests/narration.test.ts`, `tests/soundscape.test.ts`, `tests/sim-audio-narration.test.ts` |
| **PWA, Service Worker & Node Server** | `ts/pwa.ts`, `ts/sw.ts`, `ts/server.ts` | `styles/01-base-shell.css`–`09-passport-quiz.css` | `tests/pwa.test.ts`, `tests/chat.test.ts` |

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
- [types.ts](ts/types.ts) — Shared domain types (`SimulationState`, `HeroState`, `TripPlan`, `EpisodeState`, `CreatureInstance`, `WildlifeKind`).
- [content.ts](ts/content.ts) — Static zone definitions, prey & wildlife catalogs, adaptation cards, coda patterns, and documentary narration scripts (`NARRATION_CUES`).
- [divers.ts](ts/divers.ts) — Exhaustive `DIVER_SPECS` registry for `whale`, `seal`, `weddell`, `narwhal`, and `penguin` (physiology curves, envelopes, story banners, milestones, starter chips).
- [data.ts](ts/data.ts) — Hydrostatic pressure, temperature inversion, buoyancy glide physics, continuous continental-slope bathymetry, and randomized multi-stop trip planner (`pickRandomTrip`).
- [episodeData.ts](ts/episodeData.ts) & [episodeFeatureFacts.ts](ts/episodeFeatureFacts.ts) — `EPISODE_CATALOG`, `EPISODE_SPOTLIGHT_KEYS_BY_EPISODE`, `EPISODE_SUB_FEATURE_FACTS`, and `getEpisodeFeatureFact` (type-only dependencies on `types.ts`).
- [episodes.ts](ts/episodes.ts) — Pure re-export barrel for `episodeData`, `episodeFeatureFacts`, and `ts/episodes/*`.
- [episodes/](ts/episodes/) — Shared episode physics math (`shared.ts`), narration-fitted story clocks (`storyClock.ts`), dive/episode progress (`progress.ts`), cross-episode dispatchers (`canvasExclusions.ts`, `featureWorldPos.ts`, `telemetry.ts`), and 24 per-episode deterministic state factories & 4-chapter steppers.
- [atlasMap.ts](ts/atlasMap.ts) — Pure Equal-Earth flat world projection, regional habitat clustering (Antarctic Peninsula, Ross Sea, California Current, Gulf of Mexico & Florida Straits), auto-spiderfy marker layout, and canvas painter for the landing-page Expedition Atlas (Idea 15).
- [geoMap.ts](ts/geoMap.ts) — Pure 3D orthographic mini-globe math (`slerpVec3`, Sutherland–Hodgman `z >= 0` front-hemisphere clipping with circular limb stitching), 33 bundled offline landmass polygons, fly-to state machine, and on-demand canvas painter (`renderGeoGlobe`).
- [steering.ts](ts/steering.ts) — Reusable-buffer marine collision avoidance, lateral escape corridors, and brinicle/vent hazard evasion.
- [simEngine.ts](ts/simEngine.ts) — Pure headless simulation coordinator (`stepSimulation`, seek helpers, target camera depth) and re-export barrel for `ts/sim/*`.
- [sim/](ts/sim/) — Modular simulation core (`runtime`, `tripState`, `effects`, `episodeSpotlights`, `episodeUpdate`, `heroSurface`, `heroDescent`, `heroForaging`, `wildlife`).
- [chatContext.ts](ts/chatContext.ts) — Gemini system instruction builder, starter chips, payload validation, and sliding-window IP rate limiter.
- [pwa.ts](ts/pwa.ts) — `SHELL_CACHE` version, `SHELL_PRECACHE_URLS` manifest (1-to-1 parity with compiled `dist/`), and SW request classification.

### Browser View, Audio & Controllers
- [renderer.ts](ts/renderer.ts) — `OceanRenderer` painter’s-order pipeline, cached ocean/sky/vignette gradients, offscreen glow sprite cache, seafloor contour, and re-exports for portrait/hit-test/scene-math helpers.
- [sceneMath.ts](ts/render/sceneMath.ts), [hitTest.ts](ts/render/hitTest.ts), [portrait.ts](ts/render/portrait.ts) — Pure 2.5D scene projection & inspect-zoom math (`sceneMath`), canvas hit-testing (`hitTest`), and mini-canvas thumbnail rendering (`portrait`).
- [layerDeps.ts](ts/render/layerDeps.ts), [heroOverlays.ts](ts/render/heroOverlays.ts), [seafloor.ts](ts/render/seafloor.ts), [waterColumn.ts](ts/render/waterColumn.ts), [surfaceLayers.ts](ts/render/surfaceLayers.ts) — Live-accessor `LayerDeps` contract (`layerDeps`), hero overlay drawers (`heroOverlays`), continental-slope/hydrothermal seafloor (`seafloor`), water-column markers/marine snow/thermocline/sonar waves (`waterColumn`), and sky/surface/fast-ice/god-rays layers (`surfaceLayers`).
- [divers.ts](ts/render/divers.ts) — Body, flipper, and X-Ray organ rendering + viewport-clamped organ pills for all 5 divers.
- [creatures.ts](ts/render/creatures.ts) — Target prey renderer (`drawPrey`), bioluminescent burglar-alarm rings, and exhaustive `CREATURE_RENDERERS` table across all 29 wildlife kinds.
- [episodes.ts](ts/render/episodes.ts) — Dedicated visual stages for all 12 Rare Ocean Episodes (including the ~75° aerial stage for Episode 6, the two-liquid halocline caldera for Episode 7, the glass-domed barreleye for Episode 8, the sky/ocean split thresher stage for Episode 9, the articulated-jaw, ballooning-pouch blue whale for Episode 11, the split-waterline lava-shore close-up with a thermal X-Ray marine iguana for Episode 12, and the vertical-tracking 500 m dive with cold-eye vs bullet-time vision passes for Episode 13).
- [sensoryReef/](ts/render/episodes/sensoryReef/) — Per-episode renderers for the Sensory Reef family (`barreleyeThief`, `iguanaColdDive`, `cuttlefishHypnosis`, `mantisShrimpStrike` + card, `mantaRicochet`, `electricRayBattery`, plus `shared`).
- [cetaceanPack/](ts/render/episodes/cetaceanPack/) — Per-episode renderers for the Cetacean Pack family (`bubbleNet`, `orcaWaveWash` + `orcaWaveWashActors`, `blueWhaleGulp`, `gannetPlungeDive`, `dolphinMudRing`).
- [pelagicHunters/](ts/render/episodes/pelagicHunters/) — Per-episode renderers for the Pelagic Hunters family (`thresherWhip`, `swordfishBulletTime`, `hammerheadBreathHold`, `sailfishInvisibleSword`).
- [deepTinyLife/](ts/render/episodes/deepTinyLife/) — Per-episode renderers for the Deep Tiny Life family (`octopusLongWatch`, `humboldtSquidDoubleLife`, `larvaceanMucusPalace`, `coralSpawning`, plus `shared`).
- [polarAbyssal/](ts/render/episodes/polarAbyssal/) — Per-episode renderers for the Polar & Abyssal family (`brinicle`, `hydrothermal`, `whalefall`, `dvm`, `brinePool`, plus `shared`).
- [controllers.ts](ts/ui/controllers.ts) — Pure re-export barrel for `ts/ui/controllers/*`.
- [controllers/](ts/ui/controllers/) — Shared `DomRefs` interface (`domRefs`), `HudController` (`hud`: dirty-checked DOM telemetry, story dock & cached dive trace), `OverlaysController` (`overlays`: Fact Card, Polar Field Guide, Gemini Sidekick streaming & Web Speech Read Aloud), `ExpeditionAtlasController` (`expeditionAtlas`: landing-page atlas markers, cluster zoom, preview cards & list view), and `HudLayoutObserver` (`hudLayout`: live HUD clearance measurement for X-Ray pills).
- [audio.ts](ts/audio.ts) & [narrator.ts](ts/narrator.ts) — Web Audio synth (cached 2 s white-noise buffer + master SFX ducking bus) and hybrid Gemini TTS / Web Speech narrator.
- [chatClient.ts](ts/chatClient.ts), [hitHistory.ts](ts/hitHistory.ts), [icons.ts](ts/icons.ts) — SSE `/api/chat` client, 1 s swept click-trail buffer, and inline SVG icon set.
- [app.ts](ts/app.ts) — `DeepForagersApp` lifecycle coordinator owning central state, PWA updates, trip setup, wildlife spawning, `requestAnimationFrame` loop, and `SimEvent[]` dispatch.
- [app/](ts/app/) — Modular app-wiring helpers bound via live `host` interfaces: DOM lookup & startup cache (`domCache`), Ocean Reel screensaver & touch prompt (`screensaver`), settings/popovers/top-bar chrome (`settings`), URL routing & Landing Home teardown (`routing`), DOM/canvas event bindings (`bindings`), global keyboard shortcuts (`keyboard`), dive & episode wildlife casting (`wildlife`), and the Expedition Complete summary overlay (`completeModal`).
- [episodeChapterStory.ts](ts/ui/episodeChapterStory.ts) — Chapter-announcement story card, narration cue, SFX, and popup dispatcher (`announceEpisodeChapter`).

### Worker & Server
- [sw.ts](ts/sw.ts) — Service Worker compiled independently to `dist/sw.js` (`WebWorker` lib).
- [server.ts](ts/server.ts) — Single-port Node.js HTTP server (`dist-server/server.js`) serving strictly allowlisted static assets + `/api/health` and `/api/chat` SSE proxy.

---

## 3. Conventions & State Flow
- **Coordinates**: Horizontal `worldX` in CSS pixels (camera left edge = `cameraX`); vertical `depth` in meters (`0 m` = water surface, positive downward), mapped via `depthToScreenY(..., pxPerMeter = 4.5)`; simulation deltas `dt` in clamped seconds (`<= 0.05 s`).
- **Dive State Machine**: `IDLE -> BREACHING -> BREATHING -> FLUKING -> DESCENDING -> (HUNTING <-> REPOSITIONING | SLEEPING) -> ASCENDING -> SURFACING -> COMPLETE`.
- **Verification**: Always run `npm run build` before `npm test` because `tests/pwa.test.ts` asserts exact 1-to-1 parity between compiled `dist/**/*.js` modules and `SHELL_PRECACHE_URLS` in `ts/pwa.ts`:
  ```bash
  npm run typecheck && npm run build && npm test
  ```
