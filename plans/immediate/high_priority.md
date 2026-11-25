# DeepForagers — High-Priority Code Cleanup Queue (Small → Large)

> Curated cleanup and refactoring backlog distilled from [Carbon_meta_critique_of_claude_code_feedback.md](../Carbon_meta_critique_of_claude_code_feedback.md), [Claude_code_review_feedback_1.md](../Claude_code_review_feedback_1.md), and [code_readability_and_comments_plan.md](../code_readability_and_comments_plan.md).
>
> *Scope note: Phase 5 product roadmap features in [FUTURE_EPISODES.md](../FUTURE_EPISODES.md) are intentionally excluded here so we focus purely on correctness, security, 60 FPS performance, modularity, and test coverage.*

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

## Tier 5 — Visual & UX Polish

- [x] **13. Crisp `2×` X-Ray Inspect Stroke Scaling, Tight Glows & Badge Spacing** *(~35 LOC)*
  - **Files**: `ts/renderer.ts` *(or `ts/render/divers.ts` after Item 12)*
  - **Scope**: Inverse-scale diver/organ `lineWidth` values during `heroInspectZoom` (`2×`) so contours, ribs, whiskers, and vessels stay razor-sharp instead of doubling in thickness; tighten organ/halo glow sprite radii under zoom (optionally bumping cached glow sprites to `128×128`); and offset the `X-RAY INSPECT • 2×` badge downward (~20 px) so it never touches the `♥ bpm` callout pill.

- [x] **14. Wait for Narration Commentary to Finish Before Showing Completion Modal** *(refined: non-blocking end state + glowing clickable brand hero pill)*
  - **Files**: `index.html`, `styles.css`, `ts/app.ts`, `ts/pwa.ts`
  - **Scope**: Keep completed dives and episodes in their live end state without auto-popping `#complete-overlay` (so narration finishes naturally), highlight the clickable top-left `#btn-brand` pill with `.is-complete-ready` glow on `COMPLETE` to invite the next experience click, add close `×` / `Esc` dismissal to `#welcome-overlay` and `#complete-overlay`, and allow clicking `#btn-brand` mid-session to open `#welcome-overlay`.

---

## Per-Item Workflow

1. Tackle one numbered item at a time in small, reviewable diffs.
2. Run full verification after each item (building before testing so `dist/` parity checks use freshly compiled output):
   ```bash
   npm run typecheck && npm run build && npm test
   ```
3. Check off the completed item in this file and commit cleanly before moving to the next item.
