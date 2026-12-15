# Fix Spec: Break the chunkies: phased split of the giant source files (`split-giant-files`)

> One spec, nine build phases plus a guard phase. Antigravity builds one phase at a time. Gemini Neon runs `/check-code` on each phase. Claude comes back only when a phase hits a **stop trigger** (§4). This replaces the Dec 14 three-step draft on branch `20261214-split-giant-files` (74d4447), which covered phases 1 to 3 only.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-15 | Vijay: "fix spec approved" (10:33 AM ET). Builder/reviewer split and day plan agreed in thread. |
| 2a — Build & Polish | Done | 2026-12-15 | Phases 0–9 built, one phase per branch (§3.0); final gates by Claude/Neon |
| 2b — Checkpoint & Review | Done | 2026-12-15 | Phases 0–9 committed per phase (`fix(split-giant-files): phase <N> <what>`); final gates by Claude/Neon |
| Archived | Done | 2026-12-15 | Vijay: "all verified and dev branch merged to refactor-plan. you can archive the plan now" |

- **Track:** `Track B — Visual / Simulation / Retrofit`. This is a pure refactor, so behavior must not change at all.
- **Governing standards:** none change. Every `rules/standards/*.md` invariant must hold before and after each phase, because no logic changes.
- **Builder / reviewer split (Vijay, Dec 15):** Hydrogen builds and Neon reviews phases 0, 1, 2, 3, 7 and 9 (Low complexity). Neon builds and Hydrogen reviews phases 4, 5, 6 and 8 (Medium). Whoever builds a phase never reviews it. For phases 0–3 on `20261215-refactor-plan-phase-0-3`, Hydrogen implements each phase as its own commit and runs `typecheck`, `build`, `npm test`, and the §5 move check per phase (plus `npm run test:ui` after phase 3); Neon runs the combined final `/check-code`, port-8129 live smoke, offline check, and `/check-ui` after phase 3. Plan through Fri Dec 18. From Friday the pairing becomes Neon and Opus. **Not** opencode/Qwen, which stays paused until the last phase lands (Vijay, Dec 14).
- **Reviewer:** `/check-code` by the model that didn't build the phase. `/check-ui` is replaced by the live smoke in §5.

## 0. Phase overview (ETA = rough guess for an Antigravity build plus Neon `/check-code` and the live smoke)
| Phase | Main work theme | Lines moved | ETA | Complexity |
| :--- | :--- | ---: | :--- | :--- |
| 0 | Guard tests (import rules, file-size caps) and baseline sizes | 0 | 1–2 h | Low |
| 1 | `sensoryReef.ts` → 6 episode files + barrel | ~6,900 | 2–3 h | Low |
| 2 | Data tables out of `episodes.ts` → `episodeData.ts` | ~1,730 | 1 h | Low |
| 3 | `cetaceanPack.ts` → 5 episode files (orca in 2) + barrel | ~6,200 | 2–3 h | Low |
| 4 | `episodes.ts` physics → 24 episode files + shared / storyClock / progress | ~9,800 | 1 day | Medium (helpers must move first, or files import each other in a loop) |
| 5 | `renderer.ts` free helpers, hit test, portrait (`this.` → `deps.`) | ~2,370 | 3–4 h | Medium |
| 6 | `simEngine.ts` → 9 files in `ts/sim/` | ~6,000 | 4–6 h | Medium (many private functions gain `export`) |
| 7 | Cross-episode dispatchers out of `episodes.ts` | ~1,200 | 1–2 h | Low |
| 8 | `app.ts` chapter story + wildlife spawn (host interface) | ~950 | 3–4 h | Medium–High (only phase touching class state) |
| 9 | `pelagicHunters` / `deepTinyLife` / `polarAbyssal` → episode files | ~10,400 | 4–6 h | Low (same recipe as phase 1) |

## 1. Problem & Root Cause
The local agent (Qwen 35B via opencode) pays for every line it reads. On Dec 14, one read of `sensoryReef.ts` cost about 9,700 prompt tokens to find about 40 lines. The hot files grew one episode at a time and were never split. Sizes on `main` = `20261215` = `40fe7a7`:

| File | Lines | Shape |
| :--- | ---: | :--- |
| `ts/episodes.ts` | 13,281 | data tables, 24 episode physics blocks, 4 cross-episode dispatchers |
| `ts/render/episodes/sensoryReef.ts` | 6,887 | 6 episode drawers |
| `ts/simEngine.ts` | 6,612 | runtime, spotlights, `updateEpisode` (1,118 lines), hero-dive phases, wildlife |
| `ts/renderer.ts` | 6,249 | free helpers (1,140), `OceanRenderer` class, `renderEntityPortrait` (1,231) |
| `ts/render/episodes/cetaceanPack.ts` | 6,216 | 5 episode drawers |
| `ts/app.ts` | 5,188 | one class; `_bindEvents` 772, `_announceEpisodeChapter` 771 |
| `ts/render/divers.ts`, `ts/ui/controllers.ts`, `render/episodes/{pelagicHunters,deepTinyLife,polarAbyssal}.ts` | 4,482 / 4,388 / 3,991 / 3,906 / 2,501 | next tier (phase 9 covers the 3 render families) |

**Why it is safe:** the 5 render family files are lazy chunks loaded only by `ts/render/episodes.ts` (`await import('./episodes/<family>.js')` then `Object.assign(episodeDrawers, …)`). A family file that becomes a barrel (`export * from './<family>/<ep>.js'`) keeps the loader, `episodeDrawers` and `tests/episodes-chunk-loader.test.ts` unchanged. None of the giant files has top-level `let` state (checked), so moving functions moves no shared mutable state. The single exception is `app.ts` (class fields), which is handled in phase 8. The static server serves `dist/` by prefix (`ts/server.ts:98`), so nested folders need no server change.

**Goal and measure:** smaller files should mean less wall time per local-agent card. Baseline = Dec 14 rows in `$AGENT_HOME/agents/tools/reports/metrics.csv`. After the last phase, rerun 2 known cards (`replay-pill-top-clamp` and `field-guide-hunter-tag`, reset to their pre-fix commits in a scratch worktree) and compare wall seconds and rounds. This is a measurement, not a gate.

## 2. Contract that holds in every phase (Carbon's "lock the seam first")
1. **Moves only.** A function body changes only in these ways: (a) the `export` keyword is added to a helper that a sibling now imports; (b) import lines; (c) in phases 5 and 8 only, `this.x` becomes `host.x` or a parameter, exactly as listed for that phase. Anything else triggers a stop (§4).
2. **No renamed or removed exports.** Every old import path keeps working, because the old file becomes a barrel that re-exports the moved symbols. Importers outside the phase are not edited.
3. **Import direction (enforced by `tests/module-boundaries.test.ts`, phase 0):**
   - R1: only `ts/render/episodes.ts` imports a render family file, and only through `import()`. No file outside `ts/render/episodes/**` imports anything inside it. This keeps lazy loading.
   - R2: a file inside a split folder never imports its own barrel (e.g. `ts/episodes/*.ts` never imports `../episodes.js`, and `ts/sim/*.ts` never imports `../simEngine.js`). Shared code goes in that folder's `shared.ts`.
   - R3: render family folders never import each other (`render/episodes/sensoryReef/**` doesn't import `render/episodes/cetaceanPack/**`). Shared render code goes in `render/episodesShared.ts`, as it does today.
   - R4: nothing imports `ts/app.ts`.
   - Each phase adds its own rule rows to this test (listed per phase).
4. **State ownership:** module-level constants and caches move with the episode that owns them (e.g. `_sailfishTopViewCache` goes to the sailfish file). No module gets new top-level mutable state.
5. **Naming:** a per-episode file is named after its `RareEpisodeId` in camelCase (`mantis_shrimp_strike` becomes `mantisShrimpStrike.ts`). The physics file and the drawing file for one episode share a name in different folders: `ts/episodes/mantisShrimpStrike.ts` and `ts/render/episodes/sensoryReef/mantisShrimpStrike.ts`.
6. **Size cap:** a new file stays at or under **1,600 lines**. Enforced by `tests/file-size-budget.test.ts` (phase 0).

## 3. Phases

### 3.0 How every phase runs
- **Branch:** `<YYYYMMDD>-split-p<N>` cut from the current day branch (or a batched branch such as `20261215-refactor-plan-phase-0-3` for phases 0–3, one commit per phase), built in the main folder `/home/agent-home/DeepForagers` (no worktree). One commit per phase: `fix(split-giant-files): phase <N> <what>`. Rollback is `git revert <sha>`.
- **Re-measure first.** Line numbers below are at `40fe7a7`. Before moving anything, the builder finds each listed symbol by name and confirms that the block boundaries still match. Drift is expected and fine. A symbol that has moved into a different block, or is missing, is a stop.
- **How to move:** cut whole top-level declarations together with their doc comments, keeping their order. Add each new file's imports and let `tsc` (`noUnusedLocals`) trim them. Never copy-and-keep (no duplicates).
- **Must-update list (M1 to M6), every phase that adds files:**
  - M1 `SHELL_PRECACHE_URLS` in `ts/pwa.ts`: add every new `/dist/...js` (alphabetical within its folder) and bump `SHELL_CACHE` by 1 (`v120` becomes `v121`, and so on). `tests/pwa.test.ts:90` (parity with compiled `dist/`) fails if one is missing.
  - M2 the refuted-claims scan list `tests/simulation.test.ts:4854` (`const files = [...]`): add every new file that holds on-screen copy (listed per phase).
  - M3 `plans/weekly_checks/CONFIG.md` Scoped T Rules: one exact-path row per new per-episode file, mapped to its episode id; `ts/sim/*` files go in Global Churn. Keep the old row for the barrel.
  - M4 `ARCHITECTURE.md` module list: one line per new folder (not per file).
  - M5 `tests/fixtures/file-size-budget.json`: lower the cap of the file that shrank to its new size; new files need no row (default cap 1,600).
  - M6 `tests/module-boundaries.test.ts`: add the phase's rule rows.
  - `tsconfig*.json`: no change expected (`tsconfig.json` globs `ts/**`; `tsconfig.test.json` follows imports). Confirm with `npm run typecheck`.
  - After the phase's PASS, Vijay (or Claude when asked) adds the phase's rows to opencode `precheck.md` C7 in the agents repo (§6). This is not part of the DeepForagers commit.

### Phase 0: guards and baseline (no code moves)
- `tests/module-boundaries.test.ts`: parse `import … from` / `import(…)` specifiers in every `ts/**/*.ts` (regex is enough) and assert R1 to R4. It must pass on `40fe7a7`.
- `tests/file-size-budget.test.ts` + `tests/fixtures/file-size-budget.json`: fail if any `ts/**/*.ts` exceeds its cap. The JSON lists today's 11 files over 1,600 lines at their current counts (plus about 2% headroom, rounded up to the next 50). Every other file gets 1,600. The cap only ever goes down.
- Record the size table from §1 (re-measured) in the Review Record.
- Done when: both tests pass, nothing else changed.

### Phase 1: `sensoryReef.ts` by episode (6,887 → barrel of ≤ 20 lines)
New folder `ts/render/episodes/sensoryReef/`:
| New file | Moves (lines at `40fe7a7`) | ≈ lines |
| :--- | :--- | ---: |
| `barreleyeThief.ts` | `BARRELEYE_*`, `drawBarreleyeEpisode` (71–649) | 600 |
| `iguanaColdDive.ts` | `igThermal`, `IG_*`, `igCubic`, `IgLegPose`, `igLegPose`, `igDrawLeg`, `igDrawIguana`, `igArrow`, `igDrawCrab`, `igLocalToScreen`, `drawIguanaColdDiveEpisode`, `igDrawThermometer` (650–1865) | 1,240 |
| `cuttlefishHypnosis.ts` | `CUTTLEFISH_*`, `drawCuttlefishKelpLayer`, `drawCuttlefishTelemetryCard`, `cuttlefishXrayPillInputs`, `cuttlefishKineticBadgeY`, `drawCuttlefishHypnosisEpisode` (1866–3300, minus the heart shape) | 1,420 |
| `mantisShrimpStrike.ts` | `MANTIS_*`, `drawMantisSeaFans`, `drawMantisTelemetryCard`, `drawMantisShrimpStrikeEpisode` (3301–4883) | 1,600 |
| `mantaRicochet.ts` | `MANTA_*`, `drawReefMantaActor`, `drawMantaRicochetLens`, `drawMantaTelemetryCard`, `drawMantaRicochetEpisode` (4884–5806) | 940 |
| `electricRayBattery.ts` | `RAY_*`, `drawElectricRayTelemetryCard`, `drawElectricRayBatteryEpisode` (5807–6887) | 1,100 |
| `shared.ts` | `drawCuttlefishHeartShape` (1954; the only helper used by two episodes: cuttlefish and mantis) | 40 |
- `sensoryReef.ts` becomes `export * from './sensoryReef/<file>.js'` for the 6 episode files. Not `shared.ts`: nothing outside the file uses the heart shape (checked).
- M1: +7 files. M2: none (drawing code). M3: 6 rows. M6: R3 rows for `sensoryReef/`.
- If `mantisShrimpStrike.ts` exceeds 1,600 after re-measure: move `drawMantisTelemetryCard` to `mantisShrimpStrikeCard.ts`. That is the only allowed extra cut.
- Live smoke (§5): the 6 sensoryReef episodes.

### Phase 2: data tables out of `episodes.ts` (−1,730 lines)
New `ts/episodeData.ts` (`EpisodeFeatureFact`, `EpisodeMeta`, `isPolarEpisode`, `getEpisodeSurfaceZoneName`, `EPISODE_CATALOG`, and `EPISODE_SPOTLIGHT_KEYS_BY_EPISODE`, 1,189 lines) and `ts/episodeFeatureFacts.ts` (`EPISODE_SUB_FEATURE_FACTS`, `getEpisodeFeatureFact`, 592 lines — S4 split approved by Vijay so both stay under 1,600 lines). `episodeData.ts` imports only `types.js` (type-only); `episodeFeatureFacts.ts` imports only `episodeData.js` and `types.js`. Checked: the tables use none of `DIVER_SPECS` or the `hudLayout` helpers.
- `episodes.ts` adds `export * from './episodeData.js'` and `export * from './episodeFeatureFacts.js'`.
- M1: +2. M2: **add `ts/episodeData.ts` and `ts/episodeFeatureFacts.ts`** (they hold the catalog/fact copy). M3: add both to the `group:Deep Stories` row. M6: `episodeData.ts` imports nothing but types; `episodeFeatureFacts.ts` imports only `episodeData.ts` or `types.ts`.
- Live smoke: Atlas home, 2 episode fact cards, 1 spotlight.

### Phase 3: `cetaceanPack.ts` by episode (6,216 → barrel)
New folder `ts/render/episodes/cetaceanPack/`:
| New file | Moves (lines at `40fe7a7`) | ≈ lines |
| :--- | :--- | ---: |
| `bubbleNet.ts` | `drawHumpbackWhale`, `drawBubbleNetEpisode` (63–747) | 700 |
| `orcaWaveWashActors.ts` | `orcaSceneHash`, `drawAerialOrca`, `drawAerialWeddellSeal`, `drawSideProfileWaveInset`, `tracePolygon`, `drawOrganicAntarcticCoast`, `ORCA_POD_HERO`, `ORCA_SEAL_HERO`, `drawSideProfileOrca`, `drawSideProfileSeal` (748–2076) | 1,340 |
| `orcaWaveWash.ts` | `drawOrcaSpyhopSideStage`, `drawOrcaWaveWashEpisode` (2077–3361) | 1,300 |
| `blueWhaleGulp.ts` | `bw*`, `BLUE_WHALE_*`, `drawBlueWhaleBody`, `blueWhaleLungFraction`, `blueWhaleStomachFill`, `drawBlueWhaleOrgans`, `drawBlueWhaleOrganPills`, `drawBlueWhaleGulpEpisode` (3362–4300) | 950 |
| `gannetPlungeDive.ts` | `gn*`, `GANNET_*`, `drawGannetPlungeEpisode`, `gnDrawBallisticTelemetryCard` (4301–5393) | 1,100 |
| `dolphinMudRing.ts` | `drawBottlenoseDolphinActor`, `drawDolphinMudRingEpisode` (5394–6216) | 830 |
- Cross-episode helper check: none found. `orcaWaveWash.ts` imports from `orcaWaveWashActors.ts`; that is the one allowed sibling import.
- Barrel exports the 5 episode files and the actors file (to keep any existing exports reachable).
- M1: +6. M3: 5 rows (+ actors → `orca_wave_wash`). M6: R3 rows.
- Live smoke: the 5 cetaceanPack episodes.

### Phase 4: `episodes.ts` physics by episode (≈ −9,800 lines)
**Order inside the phase (prevents import loops):** first `shared.ts`, `storyClock.ts`, `progress.ts`; then the 24 episode files; then the barrel lines.

New folder `ts/episodes/`:
| New file | Moves (lines at `40fe7a7`) |
| :--- | :--- |
| `shared.ts` | physics math `computeFreezingPointDepressionC` … `computeBlueAttenuation` (1494–1614); cross-episode helpers that are private today and get `export` added: `smoothstep01` (2606), `clamp01` (3375), `smoothRange` + `lerpNum` (4075–4087), `gnClamp`/`gnLerp`/`gnSmoothstep` (6506–6518), `sfClamp`/`sfLerp`/`sfSmooth` (9512–9524). Names unchanged. |
| `storyClock.ts` | `EpisodeStoryClock`, `mapKnots`, `episodeStoryTime`, `episodeElapsedForStory`, `EPISODE_STORY_CLOCKS`, `storyClockDuration` (export it), `getEpisodeStoryTime` (5613–5685) |
| `progress.ts` | `getEpisodeHazard`, `maybePickRareEpisode`, `EpisodeProgressSnapshot`, `getEpisodeChapterStartSec`, `formatEpisodeTimestamp`, `computeEpisodeProgress`, `DiveProgressInput`, `computeDiveProgress` (3239–3453, minus `clamp01`) |
| one file per episode | `brinicle` 1615–1701 · `hydrothermal` 1702–1777 · `whalefall` 1778–1914 · `dvm` 1915–2047 · `bubbleNet` 2048–2298 · `orcaWaveWash` 2299–3238 · `brinePool` 3454–4074 · `barreleyeThief` 4088–4295 · `thresherWhip` 4296–4850 · `blueWhaleGulp` 4851–5189 · `iguanaColdDive` 5190–5599 · `swordfishBulletTime` 5600–5612 + 5686–6154 · `gannetPlungeDive` 6497–7068 · `cuttlefishHypnosis` 7069–7633 · `mantisShrimpStrike` 7634–8252 · `mantaRicochet` 8253–8549 · `electricRayBattery` 8550–9100 · `hammerheadBreathHold` 9101–9458 · `sailfishInvisibleSword` 9459–9859 + 9885–10082 (with `_sailfishTopViewCache`) · `octopusLongWatch` 10083–10504 · `humboldtSquidDoubleLife` 10505–11040 · `larvaceanMucusPalace` 12120–12481 · `coralSpawning` 12482–12798 · `dolphinMudRing` 12799–13281 |
- **Stays in `episodes.ts` until phase 7:** `getEpisodeCanvasExclusions` (9860–9884), `resolveEpisodeFeatureWorldPos` (11041–11955), `EpisodeTelemetrySnapshot` + `getEpisodeTelemetry` + `resolveReplayMode` (11956–12119), plus the import lines and `export * from './episodes/<each>.js'`. Result ≈ 1,250 lines.
- Cross-use found at `40fe7a7` (all covered by `shared.ts` / `storyClock.ts` / `episodeData.ts`): `storyClockDuration`/`getEpisodeStoryTime` (19 episodes), `smoothRange`/`lerpNum` (5), `gn*` (4), `sf*` (octopus, larvacean), `smoothstep01` (barreleye, hammerhead), `clamp01` (brine pool), physics math (brine pool, barreleye), `EPISODE_CATALOG` (progress). Anything else the typecheck finds is a stop, not a reason to add a sibling import.
- Episode files may import `../episodeData.js`, `./shared.js`, `./storyClock.js`, `../divers.js`, `../render/hudLayout.js` (no imports of its own, checked) and `../types.js`. Nothing else.
- M1: +27. M2: add `ts/episodes/*.ts` (glob the folder in the test, or list all 27; the test may read the folder with `fs.readdirSync`, which is the only test logic change allowed). M3: 24 rows. M6: R2 for `ts/episodes/`, plus "episode files import no other episode file".
- Live smoke: one episode per render family plus orca, sailfish and swordfish (the story-clock users with extra state).

### Phase 5: `renderer.ts` free helpers and portrait (≈ −2,370 lines)
- `ts/render/sceneMath.ts`: `is25dScene`, `projectCreature25d`, `lerp`, `lerpColor`, `computeOceanColors`, `computeVignetteAlpha`, `computeSubmergedWhaleY`, `resolveSpotlightScreenPos`, `computeHeroScreenPosition`, `INSPECT_BADGE_FONT`, `computeEpisodeHeroInspectTransform` (127–397), and `getViewportHeroScale` … `depthMarkerLabels` (1141–1268).
- `ts/render/hitTest.ts`: `hitTestScene`, `hitTestSceneUnzoomed` (398–1140). It uses no `this` (checked).
- `ts/render/portrait.ts`: `renderEntityPortrait` becomes `renderEntityPortrait(ctx: PortraitRenderDeps, canvas, target)`, where `PortraitRenderDeps = { creatureRenderCtx, diverRenderCtx, xrayAlpha, roundRect }`. The 18 `this.` uses (5 `_roundRect`, 2 `creatureRenderCtx`, 8 `diverRenderCtx`, 3 `xrayAlpha`) become `deps.`; nothing else in the body changes. The class keeps a one-line `public renderEntityPortrait(canvas, target) { renderEntityPortrait(this._portraitDeps(), canvas, target); }` so `app.ts:370` and `ui/controllers.ts` don't change.
- `renderer.ts` re-exports everything that moved. `_renderFrame` and the other `_draw*` methods stay (draw order is subtle). Result ≈ 3,880 lines; its cap in M5 goes to that.
- M1: +3. M6: `render/portrait.ts` must not import `renderer.ts`.
- Live smoke: one hero dive, 2 episodes, open a Gemini fact card (portrait), click-to-inspect a creature (hit test).

### Phase 6: `simEngine.ts` into `ts/sim/` (6,612 → ≈ 600)
The dependency order was checked at `40fe7a7` and has no cycles: `runtime` → `effects` → `episodeSpotlights` → (`episodeUpdate`, hero phases) → `wildlife` → `simEngine.ts`.
| New file | Moves |
| :--- | :--- |
| `sim/runtime.ts` | `PendingCodaEvent` … `emitSparkles` (137–690): runtime types, `SimEnv`, `SimEvent`, spotlight engine, `addPopup` |
| `sim/tripState.ts` | `createDiveTripState`, `createEpisodeTripState` (691–1355) |
| `sim/effects.ts` | `emitSpout` … `tickCodaEvents` (1356–1624) |
| `sim/episodeSpotlights.ts` | `EpisodeSpotlightBeat`, `EPISODE_SPOTLIGHT_BEATS`, `stepEpisodeChapterSpotlights`, `triggerEpisodeFeatureSpotlight`, `triggerSpotlightOrPopup` (1625–2028) |
| `sim/episodeUpdate.ts` | `updateEpisode` (2029–3146), whole, not split per episode (see §8 Q2) |
| `sim/heroSurface.ts` | `updateBreaching`, `updateBreathing`, `updateFluking`, `emitWakeTrailParticles` (3147–3439), `updateAscending`, `updateSurfacing` (5370–5712) |
| `sim/heroDescent.ts` | `beginForagingCurrentStop`, `beginHuntingCurrentStop`, `checkDescentPhysiologySpotlights`, `checkTelemetrySpotlights`, `updateDescending` (3440–4111) |
| `sim/heroForaging.ts` | `updateForaging`, `updateRepositioning`, `updateSleeping`, `updateHunting` (4112–5236), `updatePenguinLeopardSeal` (5237–5369) |
| `sim/wildlife.ts` | `updateEffects`, `updateWildlife` (5713–6068) |
| stays in `simEngine.ts` | `computeTargetCameraDepth`, seek functions, `getDiverPhaseStepIndex`, `stepSimulation` (6069–6612) + re-exports |
- Private functions that another `sim/` file now calls get `export`. Signatures don't change.
- M1: +9. M3: `ts/sim/*` in Global Churn. M6: R2 for `ts/sim/`, plus "`sim/runtime.ts` and `sim/effects.ts` import no other `sim/` file except `runtime`".
- Live smoke: one full hero dive (surface → descend → forage → ascend), the penguin dive with the leopard seal, 2 episodes with chapter seeks.

### Phase 7: cross-episode dispatchers out of `episodes.ts` (≈ 1,250 → ≈ 60, barrel only)
- `ts/episodes/featureWorldPos.ts`: `resolveEpisodeFeatureWorldPos` (whole, including its `findNearest` closure).
- `ts/episodes/telemetry.ts`: `EpisodeTelemetrySnapshot`, `getEpisodeTelemetry`, `resolveReplayMode`.
- `ts/episodes/canvasExclusions.ts`: `getEpisodeCanvasExclusions`.
- These three are the only `ts/episodes/` files allowed to import many episode files. M6 records that.
- M1: +3. M2: add `telemetry.ts` if its labels are on-screen copy (they are: HUD telemetry strings), or rely on the phase 4 folder glob. M3: the three go in the `group:Deep Stories` row.
- Live smoke: spotlights in 3 episodes, the telemetry HUD in 3 episodes, sailfish top-view exclusions on a phone size.

### Phase 8: `app.ts` (5,188 → ≈ 3,950)
`app.ts` is the only giant file with instance state, so this phase moves only code that reads a few fields.
- **8a** `ts/ui/episodeChapterStory.ts`: `_announceEpisodeChapter` (2700–3470) becomes `announceEpisodeChapter(host: ChapterStoryHost, chapter)`, where `ChapterStoryHost = { state, hud, audio, narrate(cue), addPopup(...), emitSparkles(...) }` (the only members the body uses: `hud` ×97, `_addPopup` ×21, `_emitSparkles` ×3, `state`, `audio`, `_narrate`). The method stays as a one-line wrapper. **M2: add this file** (it holds all chapter copy). If the runtime-text catalog or the `text-review` tool lists source files, add it there too.
- **8b** `ts/episodes/wildlifeSpawn.ts`: `_spawnEpisodeWildlife` (2577–2699) and `_spawnWildlife` (3471–3529), as functions taking the fields they read. Do this only if they read 3 or fewer `this` members; otherwise skip 8b and note it (that is not a stop).
- **Not in this spec:** `_bindEvents` (772 lines) and the screensaver/reel-prompt cluster (4758–5188), because both own instance state. They get a follow-up spec once phases 1 to 7 show how much the agent wall time improved (§8 Q3).
- M1: +1 or +2. M6: the new files don't import `app.ts` (R4 already covers this).
- Live smoke: 3 episodes through all 4 chapters (chapter story cards, popups and sparkles), hero dive wildlife, replay from the complete modal.

### Phase 9: the other 3 render families (same recipe as phase 1)
`pelagicHunters.ts` (3,991), `deepTinyLife.ts` (3,906), `polarAbyssal.ts` (2,501) → `render/episodes/<family>/<episodeId>.ts` + barrel. There is no design work. The builder makes the table the same way as phase 1 (episode banners, then the cross-use check from §4 S3). This phase can run any time after phase 1, including between other phases.

## 4. Stop triggers (return to Claude, or to Vijay for a scope call)
The builder stops, commits nothing, and writes a short note in the Review Record when:
- **S1** a move needs a body change beyond §2.1 (a logic edit, a renamed export, a changed signature other than phases 5 and 8).
- **S2** an import cycle appears (runtime `ReferenceError` / TDZ at load, or a needed import from the file's own barrel), or a needed import breaks R1 to R4.
- **S3** a helper is used by two or more new files and isn't listed in this spec's `shared.ts` rows. Moving it to that folder's `shared.ts` is allowed **once per phase**. A second one is a stop.
- **S4** a new file is still over 1,600 lines after the planned moves (except where the phase names one fallback cut).
- **S5** any test fails other than a path-list test named in M1 to M6. Never edit a test's expectations to get green.
- **S6** anything in the live smoke looks or sounds different, or the console shows a new error.
- **S7** the same `/check-code` Must-Fix fails twice (existing AGENTS.md rule).
- **S8** a listed symbol is missing or sits in a different block than the table says.

## 5. Done-check per phase
| Check | Pass condition |
| :--- | :--- |
| `npm run typecheck && npm run build && npm test` | all green, same test count as before plus phase 0's tests |
| Move check | `git diff <base> -M --stat` shows the old file shrinking and new files growing. `git diff <base> -U0 -- ts/` removed lines minus added lines, ignoring `import`/`export … from` lines and §2.1 edits, is empty. (Sort both sides and `diff` them.) |
| Size | `tests/file-size-budget.test.ts` passes with the lowered cap, and every new file is ≤ 1,600 |
| Lazy loading | `tests/episodes-chunk-loader.test.ts` and `tests/module-boundaries.test.ts` pass. In the browser Network tab on first load, no `render/episodes/*` request appears until an episode starts. |
| Offline | after one online visit, reload offline: the phase's episodes still start (service worker serves the new files) |
| Live smoke | Antigravity's server on **8129**, at `1280×800` and `390×844`, for the episodes listed in the phase, chapters 1 to 4: zero console errors, nothing looks different. Run `npm run test:ui` too if Playwright's browser is installed. |
| Review by the non-builder model: `/check-code <day-branch> plans/fixes/split-giant-files` | `PASS`, with the phase number in the row |
| `/check-ui` | `N/A — pure move; covered by the live smoke` |

## 6. opencode `precheck.md` C7 (agents repo, after each phase's PASS)
Today C7 flags (b) "any import from one `ts/render/episodes/*` file to another". After phase 1 this rule would wrongly flag the allowed `<family>/<ep>.ts → <family>/shared.ts` import. New C7 wording:
> FLAG any new import that (a) points into `ts/app.ts`; (b) crosses render families (`ts/render/episodes/<A>/**` → `<B>/**`) or reaches into `ts/render/episodes/**` from outside it; (c) goes from a file in a split folder to its own barrel (`ts/episodes/*` → `ts/episodes.ts`, `ts/sim/*` → `ts/simEngine.ts`, `render/episodes/<A>/*` → `render/episodes/<A>.ts`); (d) goes from one `ts/episodes/<episode>.ts` to another; (e) is not mentioned in the spec. Run `tests/module-boundaries.test.ts` and FLAG failures.
Apply (b) and (c) after phase 1, and (d) after phase 4. This is in Qwen's pipeline, which is paused, so it can be batched and applied before Qwen restarts.

## 7. Track Checklists
### Track A — UI, Routing & State Edge Cases
`N/A — no routing, state or DOM behavior changes; code moves only.`
### Track B — Visual, Simulation & Standards Retrofit
- [ ] **Zero behavior change:** §2.1 and the move check in §5.
- [ ] **Standards invariants unchanged:** no logic moves between call sites.
- [ ] **Factual claims:** none added. The claims scan still covers every file with on-screen copy (M2 rows in phases 2, 4, 7, 8).

## 8. Questions for Vijay (defaults apply if unanswered)
1. **Builder:** Neon only (Dec 14 rule), or may Hydrogen do the moves with Neon reviewing? **Decided (Vijay, Dec 15):** see the Builder / reviewer split line at the top.
2. **Dispatchers (phases 6 and 7):** move `updateEpisode` and `resolveEpisodeFeatureWorldPos` whole (this spec), or later break them into a per-episode registry so each episode's logic lives in its own file? *Default: whole. A registry changes code shape and needs its own design. Revisit only if the metrics say the 1,100-line files still hurt.*
3. **app.ts depth:** stop at 8a/8b (≈ 3,950 lines), with `_bindEvents` and the screensaver cluster in a later spec? *Default: yes.*
4. **Order:** 0 → 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8, with 9 slotted in whenever a day is light? *Default: yes. Phase 4 must follow 2; phase 7 must follow 4.*

## 9. Verification & Review Record (one row block per phase)
| Phase | Branch / sha | Tests | Move check | Live smoke (8129) | `/check-code` (reviewer) | Notes / sizes after |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 0 | `20261215-refactor-plan-phase-0-3` (`975a78c`) | 507/507 (79 suites) | n/a | n/a | PASS (Neon P0–P3) | 18 files > 1,600 lines baselined (`92,993` total `ts/` lines); `episodes.ts` 13,281 · `sensoryReef.ts` 6,887 · `simEngine.ts` 6,612 · `renderer.ts` 6,249 · `cetaceanPack.ts` 6,216 · `app.ts` 5,188 |
| 1 | `20261215-refactor-plan-phase-0-3` (`a8c2688`) | 507/507 (79 suites) | clean (only `export` on 2 helpers) | PASS (6/6 sensoryReef @ 1280×800 + mobile 390×844, 0 errors) | PASS (Neon P0–P3) | `sensoryReef.ts` 6,887 → 6; 8 files in `sensoryReef/` (max 1,462 in `mantisShrimpStrike.ts`; used `mantisShrimpStrikeCard.ts` fallback); `hero-inspect-zoom.test.ts` updated to recursive `readdirSync` |
| 2 | `20261215-refactor-plan-phase-0-3` (`f4a7dc7`) | 507/507 (79 suites) | clean (`[]` / `[]`) | PASS (Atlas + Fact Card + Field Guide, 0 errors) | PASS (Neon P0–P3) | `episodes.ts` 13,281 → 11,514; `episodeData.ts` 1,189 + `episodeFeatureFacts.ts` 592 (S4 split approved by Vijay) |
| 3 | `20261215-refactor-plan-phase-0-3` (`78d576c` + fixes) | 507/507 (79 suites); `test:ui` skipped (no Playwright browser) | clean (only `export` on 10 `orcaWaveWashActors` syms) | PASS (5/5 cetaceanPack @ 1280×800 + mobile 390×844, 0 errors) | PASS (Neon: reviewed `78d576c`, 2 test-guard Must-Fixes resolved & re-checked) | `cetaceanPack.ts` 6,216 → 6; 6 files in `cetaceanPack/` (max 1,343 in `orcaWaveWashActors.ts`) |
| 4 | `20261215-refactor-plan-phase-4` (Neon build) | 507/507 (79 suites) | clean (only `export` on 11 planned helpers) | PASS (6/6 episodes @ 1280×800 + sailfish mobile 390×844, 0 errors) | PASS (Claude Opus, final gate: reviewed `b5d61d7`, fix verified at `250cb3d`; Must-Fix: 0; Should-Fix fixed: claims scan now asserts ≥ 27 `ts/episodes/*.ts` files; deferred: none) | `episodes.ts` 11,514 → 1,175 (cap `1200`); 27 files in `ts/episodes/` (max 938 in `orcaWaveWash.ts`); `SHELL_CACHE` `v123` → `v124`. Targeted `/check-ui` (Claude, port 8124, 2026-12-15): PASS — `cuttlefish_hypnosis` & `humboldt_squid_double_life` @ 390×844, `octopus_long_watch` @ 844×390, `brine_pool` & `sailfish_invisible_sword` @ 1280×800, CH 1→4 + X-Ray, 0 console/page errors; offline reload served all 27 `/dist/episodes/*.js` from SW cache `v124` (only miss: narration WAV, not precached by design). Not run: 60 Hz sampling, audio metering, baseline pixel compare. |
| 5 | `20261215-refactor-plan-phase-5` (`6923275`, Hydrogen build) | 507/507 (79 suites) | clean (only imports, `INSPECT_BADGE_FONT` export, 18 `deps.` swaps, `_portraitDeps` + wrapper; `_renderFrame`/`_draw*` byte-identical) | PASS (`/?diver=whale` unzoomed + 2× zoomed hit-test, diver `#gemini-portrait` with X-Ray preserved, `thresher_whip` / `cuttlefish_hypnosis` / `orca_wave_wash` / `mantis_shrimp_strike` CH 1→4 @ 1280×800, `sailfish_invisible_sword` & `cuttlefish_hypnosis` @ 390×844, 0 errors) | PASS (Neon: reviewed `6923275`; Must-Fix: 0; deferred: none) | `ts/renderer.ts` 6,249 → 3,933 (cap `4050`); 3 files in `ts/render/`: `sceneMath.ts` (395), `hitTest.ts` (785), `portrait.ts` (1,277); `SHELL_CACHE` `v124` → `v125`. Targeted `/check-ui` (Neon, port 8129, 2026-12-15): PASS (0 console/network errors; 60 Hz, audio metering, browser offline toggle, and creature-target `#gemini-portrait` offline button not exercisable in runner). |
| 6 | `20261215-refactor-plan-phase-6` (Neon build) | 507/507 (79 suites) | clean (`[]` / `[]`; 30 private functions gained `export`; all 22 `simEngine.ts` exports preserved) | PASS (`whale` full 4-phase dive, `penguin` dive + leopard seal, `orca_wave_wash` & `sailfish_invisible_sword` chapter seeks @ 1280×800 & 390×844, 0 errors) | PASS (Claude Opus, final gate: reviewed `fbb71a1` against base `8843aff`; Must-Fix: 0; Should-Fix: 0; deferred: none. Sorted line-bag on `ts/` (excl. `pwa.ts`) differs only in imports, re-exports and `export` on 30 functions; `simEngine.ts` public exports 22 → 22 (none added/removed, compiler-checked); `ts/sim` graph one-way, no file imports `simEngine.ts`, no cycles (`heroForaging` → `heroDescent`/`heroSurface` only); no top-level mutable state (2 readonly tables, one copy each); tests changed only in claims scan (≥ 9 assert), P6 rules, size cap) | `ts/simEngine.ts` 6,612 → 625 (cap `650`); 9 files in `ts/sim/` (max `1,307` in `heroForaging.ts`); `SHELL_CACHE` `v125` → `v126`. Targeted `/check-ui` (Claude, port 8124, headless Chrome, 2026-12-15): PASS — `narwhal` dive seek 2→3→4 to completion with X-Ray on/off during the hunt @ 1280×800, `seal` (elephant seal) natural full dive to completion @ 390×844 with no overflow, `gannet_plunge_dive` seek 4→3→2→1 (scene still moving each time), `dolphin_mud_ring` 1→4 to completion, 0 console/page errors; offline reload served all 9 `/dist/sim/*.js` from SW cache `v126` (only miss: narration WAV, not precached by design). Not run: 60 Hz sampling, audio metering, `test:ui`. |
| 7 | `20261215-refactor-plan-phase-7-8` (`a4d8e2e`, Neon build) | 507/507 (79 suites) | clean (`[]` / `[]`; 0 body changes) | PASS (covered in P7+P8 smoke) | PASS (Neon: reviewed `a4d8e2e`; Must-Fix: 0; deferred: none) | `ts/episodes.ts` 1,175 → 39 (pure barrel, cap `100`); 3 dispatchers in `ts/episodes/`: `canvasExclusions.ts` (40), `featureWorldPos.ts` (949), `telemetry.ts` (175); `SHELL_CACHE` `v126` → `v127` · Claude final gate (`a4d8e2e`): PASS — sorted line-bag empty bar multi-line import names; `episodes.ts` pure 39-line barrel; 3 files precached; `v127` |
| 8 | `20261215-refactor-plan-phase-7-8` (Neon build) | 507/507 (79 suites) | clean (only the 6 `host.*` swaps: `hud` ×97, `addPopup` ×21, `emitSparkles` ×3, `state` ×1, `audio` ×1, `narrate` ×1; `_chapterStoryHost` + wrapper; 8b skipped as `_spawnWildlife` reads 4 `this` members) | PASS (`orca_wave_wash`, `cuttlefish_hypnosis`, `hydrothermal` CH 1→4 + Replay, `/?diver=whale` wildlife + Replay @ 1280×800; `sailfish_invisible_sword` CH 1→4 exclusions @ 390×844; 0 errors) | PASS (Neon P7+P8 `/check-code` + targeted `/check-ui` port 8129; Must-Fix: 0; deferred: none) | `ts/app.ts` 5,188 → 4,434 (cap `4550`); `ts/ui/episodeChapterStory.ts` (785); `SHELL_CACHE` `v127` → `v128` · Claude final gate (`7b4a825`): PASS — every changed line maps to the 6 `host.*` swaps (97/21/3/1/1/1) plus host interface/wrapper; `host.state` is a live getter and the host is rebuilt each call; claims scan covers the new file; 8b skip valid (`_spawnWildlife` reads 4 members); nit fixed: restored `_spawnWildlife` JSDoc; `v128` |
| 9 | `20261215-refactor-plan-phase-9` (`a23fd7f`, `7b44858`, `0977c69`, Hydrogen build) | 507/507 (79 suites) | clean (`[]` / `[]` across all 3 families; `export` only on 4 shared symbols: `OcPt`, `drawOctopusEnvLabel`, `drawOctopusBadge`, `drawPodCompanion`) | PASS (`sailfish_invisible_sword`, `octopus_long_watch`, `whalefall` CH 1→4 + X-Ray @ 1280×800; `humboldt_squid_double_life`, `brine_pool`, `thresher_whip` CH 1 & 3 @ 390×844; 0 console/network errors) | PASS (Claude Opus, final gate: reviewed `0977c69` against base `4b95ce0`; Must-Fix: 0; independently re-ran 507/507, per-commit sorted move check (only import lines + `export` on the 4 shared symbols), 1 copy of each module-level cache, barrels `export *` only, R1–R3 clean, `SHELL_CACHE` v128→v131 (+1 per family), 15 new files precached and served 200, 13 CONFIG rows; light check-ui on 8124: `thresher_whip` + `whalefall` (X-Ray on/off) CH 1→4 @ 1280×800, `octopus_long_watch` + `brine_pool` CH 1→4 @ 390×844, 0 page errors, no overflow; offline reload not runnable (browser pane refuses SW registration); note: two `shared.ts` files (one per family) read as S3 once-per-folder; deferred: none) | `pelagicHunters.ts` 3,991 → 4 (4 files, max 1,260; `v129`), `deepTinyLife.ts` 3,906 → 4 (4 files + `shared.ts`, max 1,309; `v130`), `polarAbyssal.ts` 2,501 → 5 (5 files + `shared.ts`, max 926; `v131`); all 3 barrel caps lowered to `20`; `tests/simulation.test.ts` claims scan updated for `pelagicHunters/*.ts` (`>= 4`) |
| Metrics | | | | | | 2 known cards rerun vs Dec 14 `metrics.csv` |

### Final review summary (archive record)
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `/check-code 20261215-refactor-plan plans/fixes/split-giant-files` | PASS | 2026-12-15 | Every phase 0–9 has a final `PASS` row above (non-builder reviewer; Claude final gate on phases 4, 6, 7–8, 9); Must-Fix: 0 open; deferred: none |
| `/check-ui` | PASS | 2026-12-15 | Pure move; per-phase live smoke plus targeted `/check-ui` on phases 4, 5, 6, 7–8, 9 (rows above); one pre-existing issue logged in [`ui-issues/20261215`](../../ui-issues/20261215/report.md), not a regression |
