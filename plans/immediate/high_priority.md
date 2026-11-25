# DeepForagers — High-Priority Code Cleanup Queue (Small → Large)

> Curated cleanup and refactoring backlog distilled from [Carbon_meta_critique_of_claude_code_feedback.md](../Carbon_meta_critique_of_claude_code_feedback.md), [Claude_code_review_feedback_1.md](../Claude_code_review_feedback_1.md), and [code_readability_and_comments_plan.md](../code_readability_and_comments_plan.md).
>
> *Scope note: Phase 5 product roadmap features in [FUTURE_EPISODES.md](../FUTURE_EPISODES.md) are intentionally excluded here so we focus purely on correctness, security, 60 FPS performance, modularity, and test coverage.*

---

## Tier 1 — Tiny / Very Low Complexity *(Minutes Each)*

- [x] **1. Service Worker `?v=` Cache Fix + `dist/` Precache Parity Test** *(~25 LOC)*
  - **Files**: `ts/pwa.ts`, `ts/sw.ts`, `tests/pwa.test.ts`
  - **Scope**: Guard `{ ignoreSearch: true }` in `handleShell` so versioned `?v=` requests never match stale cached CSS/JS, bump `SHELL_CACHE`, and add an automated test checking every compiled browser module in `dist/` is listed in `SHELL_PRECACHE_URLS`.

- [x] **2. Server `TRUST_PROXY` Hardening + Rate-Limiter Idle Pruning** *(~30 LOC)*
  - **Files**: `ts/server.ts`, `ts/chatContext.ts`, `tests/chat.test.ts`
  - **Scope**: Read `X-Forwarded-For` in `getClientIp` only when `trustProxy` / `TRUST_PROXY=1` is enabled, add periodic idle-key pruning to `SlidingWindowRateLimiter`, and test both.

- [x] **3. Zero-Alloc Scratch Buffers in Collision Avoidance** *(~25 LOC)*
  - **Files**: `ts/steering.ts`
  - **Scope**: Reuse module-scoped scratch arrays and update `BoundingEllipse` objects in-place inside `applyMarineCollisionAvoidance()` to eliminate per-frame GC churn.

- [ ] **4. Shared Cached Noise Buffer in Audio** *(net ~−30 LOC)*
  - **Files**: `ts/audio.ts`
  - **Scope**: Cache one 2-second white-noise `AudioBuffer` per `AudioContext` and consolidate the 6 filtered-noise SFX (`playSpout`, `playSplash`, `playBubbleFlush`, `playIceCrack`, `playVentRumble`, `playGlideEngage`) through a shared `_playFilteredNoise()` helper.

---

## Tier 2 — Small / Low Complexity

- [ ] **5. Narrator Cache-Poisoning & Async `major`-Cue Priority Race** *(~45 LOC)*
  - **Files**: `ts/narrator.ts`, `tests/simulation.test.ts`
  - **Scope**: Stop caching `null` when `AudioContext` isn't ready or on transient network errors (only cache permanent HTTP `404` misses), deduplicate concurrent fetches, and block `standard` cues from preempting in-flight `major` cues.

- [ ] **6. Bounded Floor-Clearance Steering + Weddell/Narwhal Hunt Fixes** *(~80 LOC)*
  - **Files**: `ts/data.ts`, `ts/app.ts`, `tests/simulation.test.ts`
  - **Scope**: Share `SHELF_APPROACH_SPEED_PX`, replace instant `w.depth = Math.min(w.depth, maxSafeDepth)` snaps with bounded `applySafeFloorClearance()`, fix Weddell/Narwhal `mouthOffset` and catch-complete story text, and add unit tests.

- [ ] **7. Dirty-Checked HUD, Cached SVG Sparkline & Paused-Idle Sleep** *(~75 LOC)*
  - **Files**: `ts/app.ts`, `ts/renderer.ts`
  - **Scope**: Skip unchanged DOM writes in `_updateHUD()`, cache `buildDiveProfilePoints()` output, and skip idle `render()` / `_updateHUD()` passes while paused once `heroInspectZoom` and X-Ray crossfade settle.

---

## Tier 3 — Medium Complexity

- [ ] **8. Renderer Gradient Caching & `shadowBlur` Reduction**
  - **Files**: `ts/renderer.ts`
  - **Scope**: Cache static/viewport gradients and replace expensive 2× HiDPI `ctx.shadowBlur` passes with pre-rendered glow sprites while preserving visual parity.

- [ ] **9. Route/Steering Decomposition & Hit-Test Parity Tests**
  - **Files**: `ts/server.ts`, `ts/steering.ts`, `tests/`
  - **Scope**: Split `createAppServer` into focused route handlers (`handleHealth`, `handleChat`, `serveStatic`), break `applyMarineCollisionAvoidance` into named stages, and add hit-test parity tests (including `2×` X-Ray zoom and vertical sleep).

---

## Tier 4 — Large / Overnight Jobs

- [ ] **10. `DiverSpec` Registry (`ts/divers.ts`) + Legacy Naming Cleanup**
  - **Files**: `ts/divers.ts`, `ts/types.ts`, `ts/app.ts`, `ts/data.ts`, `ts/renderer.ts`, `ts/narrator.ts`, `ts/pwa.ts`
  - **Scope**: Consolidate ~280 scattered `isSeal / isWeddell / isNarwhal` branches into `DIVER_SPECS: Record<DiverSpecies, DiverSpec>`; rename `WhaleState` → `HeroState`, `SpermWhaleApp` → `DeepForagersApp`, and `computeTargetBpm` → `computeWhaleTargetBpm`.

- [ ] **11. Pure `stepSimulation` Extraction (`ts/simEngine.ts`) + Full-Dive Trajectory Tests**
  - **Files**: `ts/simEngine.ts`, `ts/app.ts`, `ts/pwa.ts`, `tests/trajectory.test.ts`
  - **Scope**: Extract dive phase updates into pure `stepSimulation(state, dt)` emitting typed `SimEvent[]`, and test all 4 divers × all dive modes (`0..180 s`) for zero depth teleports, zero seafloor penetrations, and guaranteed `COMPLETE` termination.

- [ ] **12. Coarse-Grained UI, Renderer & Content Split + `ARCHITECTURE.md`**
  - **Files**: `ts/app.ts`, `ts/renderer.ts`, `ts/data.ts`, `ts/narrator.ts`, `ts/pwa.ts`, `ARCHITECTURE.md`
  - **Scope**: Split UI controllers, renderer modules (`divers`, table-driven `creatures`, `episodes`), and static content/scripts while keeping total browser modules ≤ ~18 (verified by Item 1's `dist/` precache parity test), and add a concise 1-page `ARCHITECTURE.md` plus inline `"why"` comments in dense blocks.

---

## Per-Item Workflow

1. Tackle one numbered item at a time in small, reviewable diffs.
2. Run full verification after each item (building before testing so `dist/` parity checks use freshly compiled output):
   ```bash
   npm run typecheck && npm run build && npm test
   ```
3. Check off the completed item in this file and commit cleanly before moving to the next item.
