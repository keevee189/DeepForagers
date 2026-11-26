# DeepForagers — High-Priority Code Cleanup Queue (Small → Large)

> Curated cleanup and refactoring backlog distilled from [Carbon_meta_critique_of_claude_code_feedback.md](../Carbon_meta_critique_of_claude_code_feedback.md), [Claude_code_review_feedback_1.md](../Claude_code_review_feedback_1.md), and [code_readability_and_comments_plan.md](../code_readability_and_comments_plan.md).
>
> *Scope note: Phase 5 product roadmap features in [FUTURE_EPISODES.md](../FUTURE_EPISODES.md) are intentionally excluded here so we focus purely on correctness, security, 60 FPS performance, modularity, and test coverage.*

---

## Tier 4 — Large / Overnight Jobs

- [x] **10. `DiverSpec` Registry (`ts/divers.ts`) + Legacy Naming Cleanup**
  - **Files**: `ts/divers.ts`, `ts/types.ts`, `ts/app.ts`, `ts/data.ts`, `ts/renderer.ts`, `ts/narrator.ts`, `ts/pwa.ts`
  - **Scope**: Consolidate ~280 scattered `isSeal / isWeddell / isNarwhal` branches into `DIVER_SPECS: Record<DiverSpecies, DiverSpec>`; rename `WhaleState` → `HeroState`, `SpermWhaleApp` → `DeepForagersApp`, and `computeTargetBpm` → `computeWhaleTargetBpm`.

- [x] **11. Pure `stepSimulation` Extraction (`ts/simEngine.ts`) + Full-Dive Trajectory Tests**
  - **Files**: `ts/simEngine.ts`, `ts/app.ts`, `ts/pwa.ts`, `tests/trajectory.test.ts`
  - **Scope**: Extract dive phase updates into pure `stepSimulation(state, dt)` emitting typed `SimEvent[]`, and test all 4 divers × all dive modes (`0..180 s`) for zero depth teleports, zero seafloor penetrations, and guaranteed `COMPLETE` termination.

- [x] **12. Coarse-Grained UI, Renderer & Content Split + `ARCHITECTURE.md`**
  - **Files**: `ts/app.ts`, `ts/renderer.ts`, `ts/data.ts`, `ts/narrator.ts`, `ts/pwa.ts`, `ARCHITECTURE.md`
  - **Scope**: Split UI controllers, renderer modules (`divers`, table-driven `creatures`, `episodes`), and static content/scripts while keeping total browser modules ≤ ~18 (verified by Item 1's `dist/` precache parity test), and add a concise 1-page `ARCHITECTURE.md` plus inline `"why"` comments in dense blocks.

---

## Next Immediate Release — Critical Realism Fix

- [ ] **Horizontal Bottom-Phase Foraging ("Wiggle Dive") & Prey-Specific Hunt Pacing** *(Target: immediately after Item 12)*
  - **Problem**: Divers currently drop steeply (~58° pitch, minimal horizontal travel) straight down to `targetDepth - 14m` and immediately begin hunting a prey spawned `265px` in front of their nose, making deep dives feel V-shaped with an abrupt ~2 s finale instead of realistic deep-sea U/W-shaped foraging runs.
  - **Planned Fix (`ts/simEngine.ts`, `ts/data.ts`, `ts/types.ts`, `tests/trajectory.test.ts`)**:
    1. **Pelagic Level-Out Flare (~70–80 m before target depth)**: Ease pitch smoothly from `~58°` down to `~10°` while ramping horizontal cruise speed so the diver curves gracefully into the target stratum.
    2. **Horizontal `FORAGING / SEARCH` Sub-Phase (~3.5–5.5 s before lock-on)**: Cruise horizontally across scrolling water/seabed with subtle vertical foraging wiggles (`±8–22 m`) and species-authentic search cues (Sperm Whale/Narwhal sonar sweeps in darkness, Elephant Seal glowing whiskers following shimmering hydrodynamic wake trails, Weddell Seal ice/shelf patrol) before spawning/locking onto prey.
    3. **Prey-Guild-Tailored Terminal Capture (~6.5–12 s total horizontal time)**:
       - Sluggish mesopelagic fish & small glass squid: ~3 s buzz/suction capture after search.
       - Benthic shelf prey (octopus, toothfish, halibut, skates): ~5 s terrain-hugging flush & lunge.
       - Large cephalopods (Colossal/Giant Squid): ~6–7 s jet-burst pursuit with vertical evasion and 90°–180° jaw-alignment roll.
    4. Keep HUD dive profile sparkline displaying authentic U/W-shaped foraging wiggles while keeping total trip duration brisk.

---

## Per-Item Workflow

1. Tackle one numbered item at a time in small, reviewable diffs.
2. Run full verification after each item (building before testing so `dist/` parity checks use freshly compiled output):
   ```bash
   npm run typecheck && npm run build && npm test
   ```
3. Check off the completed item in this file and commit cleanly before moving to the next item.
