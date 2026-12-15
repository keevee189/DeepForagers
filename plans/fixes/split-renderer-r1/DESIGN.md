# Fix Spec: Split renderer.ts, round 2 phase R1: draw layers out of `OceanRenderer` (`split-renderer-r1`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-15 | Vijay (2:02 PM ET): "ok. yes. let me approve it and you can commit the changes." |
| 2a — Build & Polish | Complete | 2026-12-15 | R1a–R1d built in 4 commits (`14967a0`..`956c919`); ready for Neon check-code/live-smoke & Claude deps gate |
| 2b — Checkpoint & Review | Pending | | |
| Archived | Pending | | |

- **Track:** `Track B` — pure refactor, zero behavior change.
- **Follows:** [`split-giant-files`](../shipped/split-giant-files/DESIGN.md). All of its §2 contract (moves only, no renamed exports, import rules, 1,600-line cap), its §4 stop triggers, its §5 done-check and its M1–M6 must-updates apply here unchanged.
- **Branch:** `20261215-split-renderer-r1`, cut from `20261215-refactor-plan`; refactor-plan (with phase 9 and the archive) merged in on 2026-12-15. Ready to build.
- **Builder / reviewer:** Hydrogen builds, Neon reviews. Claude does a narrow final gate on the `deps` wiring (§3), as for phase 5.
- **Later (not this spec):** R2 = collapse the ~15 copy-pasted episode pipelines at the top of `_renderFrame` (~465 lines) into one table. That is a dedupe, not a move, and needs per-episode screenshot comparison, so it gets its own spec.

## 1. Problem & Root Cause
After phase 5, `ts/renderer.ts` is 3,933 lines, almost all the `OceanRenderer` class. Most of it is self-contained `_draw*` layer methods that are each called once from `_renderFrame` and use few or no `this` members (measured at `40fe7a7`; class bodies are unchanged since):

| Method | Lines | `this` members used |
| :--- | ---: | :--- |
| `_drawSkyAndSurface` | 369 | `birds`, `icebergs`, `snowflakes`, `cachedSkyGrad`, `cachedSkyGradKey`, `_getCachedGradient`, `_drawGlowSprite` |
| `_drawSurfaceWaves` | 126 | none |
| `_drawFastIceCeiling` | 135 | `xrayAlpha` |
| `_drawGodRays` | 52 | none |
| `_drawSeafloor` | 339 | `_getCachedGradient`, `depthToY` |
| `_drawLeatherbackHudCallouts` | 66 | `_hudLayout` |
| `_drawBluefinThermalEngineCard` | 46 | `_hudLayout` |
| `_drawSonarCone`, `_drawNarwhalLaserCone`, `_drawBeakedSonarCone` | 26 each | `xrayAlpha` |
| `_drawPenguinMicroBubbleRibbons` | 45 | none |
| `_drawPenguinLeopardSeal` | 130 | none |
| `_drawBluefinSchoolmates` | 47 | `depthToY`, `xrayAlpha` |
| `_drawPreyAcousticEcho` | 27 | `_drawGlowSprite` |
| `_drawLoggingPodCompanions` | 114 | `prefersReducedMotion` |
| `_drawThermoclineBand` | 87 | `_getCachedGradient`, `depthToY`, `xrayAlpha` |
| `_drawSonarWaves` | 81 | `depthToY` |
| `_drawMarineSnow` | 55 | `depthToY`, `marineSnow` |
| `_drawDepthMarkers` | 44 | `cachedZoneLineGrad`, `cachedZoneLineWidth`, `depthToY` |

## 2. Proposed Fix & Files Touched
Four groups, one commit each, in this order (lowest risk first). Each method becomes a free function with the **same parameters plus a leading `deps: LayerDeps`**. Its body changes only `this.x` → `deps.x`. The class keeps a one-line wrapper per method (`private _drawSeafloor(...a) { drawSeafloor(this._layerDeps, ...a); }` with the real parameter list), so **`_renderFrame` stays byte-identical**.

| Commit | New file | Moves | ≈ lines |
| :--- | :--- | :--- | ---: |
| R1a | `ts/render/heroOverlays.ts` | leatherback callouts, bluefin engine card, sonar / narwhal / beaked cones, penguin ribbons, penguin leopard seal, bluefin schoolmates, prey acoustic echo, logging pod companions | ~555 |
| R1b | `ts/render/seafloor.ts` | `_drawSeafloor` | ~340 |
| R1c | `ts/render/waterColumn.ts` | `_drawThermoclineBand`, `_drawSonarWaves`, `_drawMarineSnow`, `_drawDepthMarkers` | ~270 |
| R1d | `ts/render/surfaceLayers.ts` | `_drawSkyAndSurface`, `_drawSurfaceWaves`, `_drawFastIceCeiling`, `_drawGodRays` | ~690 |

Result: `renderer.ts` ≈ 2,100 lines (−1,850).

**`LayerDeps` (in `ts/render/layerDeps.ts`, type only):** `xrayAlpha`, `hudLayout`, `prefersReducedMotion`, `depthToY(d, cam, ppm)`, `getCachedGradient(key, factory)`, `drawGlowSprite(...)`, `birds`, `icebergs`, `snowflakes`, `marineSnow`, and the gradient caches (`cachedSkyGrad`, `cachedSkyGradKey`, `cachedZoneLineGrad`, `cachedZoneLineWidth`). Each group adds only the members it needs.

## 3. The one rule that matters (state ownership)
The class builds `_layerDeps` **once** in the constructor, using **live accessors** for everything:
- **Values that change** (`xrayAlpha`, `_hudLayout`, `prefersReducedMotion`, and the 4 gradient-cache fields, which the methods *write*): `get`/`set` pairs onto the class field, exactly as phase 5 did for `xrayAlpha`.
- **Methods** (`depthToY`, `_getCachedGradient`, `_drawGlowSprite`): arrow functions, so `this` stays bound.
- **Arrays** (`birds`, `icebergs`, `snowflakes`, `marineSnow`): getters, not copies, in case `resize()` or a reset replaces them. The builder checks for `this.birds =`, `this.icebergs =` and similar outside the constructor, and reports what it finds.

Copying any of these once is the bug that a test wouldn't catch: caches would stop updating, X-Ray fades would freeze, or the HUD layout would go stale after a resize.

## 4. Must-updates, guards, done-check
- M1 to M6 as in the parent spec: +5 files precached, `SHELL_CACHE` +1 per commit, `renderer.ts` cap lowered per commit, module-boundaries rule "`ts/render/{heroOverlays,seafloor,waterColumn,surfaceLayers,layerDeps}.ts` never import `renderer.ts`", `ARCHITECTURE.md` lines, Global Churn rows in weekly `CONFIG.md`.
- **Move check:** removed vs added lines differ only by imports, `this.` → `deps.` swaps (reported with counts per member) and the wrapper/deps code. `_renderFrame` and the constructor are byte-identical apart from the one `_layerDeps` line.
- **Live smoke (both sizes, zero errors):** a polar hero with sky, icebergs and birds (narwhal or weddell) through the surface, X-Ray on and off; a seafloor dive (elephant seal benthic); leatherback and bluefin (HUD callouts, engine card, schoolmates); penguin through the leopard-seal ascent; a resize mid-dive (cache + HUD layout freshness); beaked whale sonar; one offline reload.
- **Stop triggers:** the parent's S1 to S8, plus: any `this.` member not in the §1 table, a member that is reassigned outside the constructor and can't be a getter, or any change needed to `_renderFrame`.

## 5. Track Checklists
### Track A
`N/A — no routing or state change.`
### Track B
- [x] Zero behavior change (§4 move check).
- [x] Standards unchanged: draw order untouched, because `_renderFrame` is byte-identical.

## 6. Verification & Review Record
| Commit | sha | Tests | Move check | Live smoke | check-code | Claude deps gate | Sizes after |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| R1a | `14967a0` | 507/507 (79 suites) | PASS (9 `this.`→`deps.` swaps; `_renderFrame` byte-identical; ctor +1 `_layerDeps` line) | Pending (Neon) | Pending (Neon) | Pending (Claude) | `renderer.ts` 3,530 (cap 3600), `layerDeps.ts` 26, `heroOverlays.ts` 576 |
| R1b | `5646b6f` | 507/507 (79 suites) | PASS (2 `this.`→`deps.` swaps; `_renderFrame` & ctor byte-identical) | Pending (Neon) | Pending (Neon) | Pending (Claude) | `renderer.ts` 3,210 (cap 3300), `seafloor.ts` 347 |
| R1c | `b7a87bb` | 507/507 (79 suites) | PASS (14 `this.`→`deps.` swaps; `_renderFrame` & ctor byte-identical) | Pending (Neon) | Pending (Neon) | Pending (Claude) | `renderer.ts` 3,001 (cap 3100), `waterColumn.ts` 280 |
| R1d | `956c919` | 507/507 (79 suites) | PASS (12 `this.`→`deps.` swaps; `_renderFrame` byte-identical vs `cb91e82`) | Pending (Neon) | Pending (Neon) | Pending (Claude) | `renderer.ts` 2,371 (cap 2450), `surfaceLayers.ts` 692, `layerDeps.ts` 70 |
