# Fix Spec: Split the hot files (refactor round 2)

| Field | Value |
| :--- | :--- |
| Status | Implemented (archived 2026-12-18). Approved 2026-12-15. |
| Track | B (refactor, no behavior change) |
| Parent | `../split-giant-files/DESIGN.md`, `../split-renderer-r1/DESIGN.md` |
| Branch | Built on `20261218-split-hotties-impl` (cut from `20261218-passport-full-rollout`), merged back into `20261218-passport-full-rollout` |
| Builders | Hydrogen for the mechanical phases, Neon for the judgment phases; Claude (Opus) does the final gate when Neon builds |

## 1. Why these files

Round 1 broke up the episode giants. The files still over 1,600 lines are shared files, so Vijay's rule for this round (Dec 15) is: **start with the lowest-hanging fruit among the files our work touches most; leave rarely touched big files to the big models.**

Commits touching each file on `main` from Nov 20 to Dec 14 (675 commits total; full report in `scratch/claude/20261215-size-review/report.md`):

| File | Lines now | Commits | In scope? |
| :--- | ---: | ---: | :--- |
| `tests/simulation.test.ts` | 9,506 | 126 (in 44% of code commits) | **Yes (H1)** |
| `ts/ui/controllers.ts` | 4,388 | 109 (most in the last 14 days) | **Yes (H2)** |
| `ts/app.ts` | 4,436 | 128 | **Yes (H3)** |
| `ts/renderer.ts` | 2,371 | 103 | **Yes (H4, renderer R2)** |
| chatContext / types / data / audio / content | 1,800–2,600 | 36–58 | No. Edited mostly as episode registry rows; revisit with data tables later |
| `ts/render/divers.ts` | 4,482 | 29 | No (rarely touched) |
| `ts/divers.ts`, `ts/render/creatures.ts` | 2,267 / 2,597 | 22 / 15 | No (rarely touched) |

Measure first: the Dec 16 Qwen rerun of the 2 known cards should confirm this order before H1 starts.

## 2. Contract (same as round 1)

- Moves only. No behavior change, no renames of exported symbols, no new features.
- Every old import path keeps working: the old file becomes an `export *` barrel where anything imports it.
- New files stay at or under 1,600 lines (tests: see H0).
- One commit per phase, each green on typecheck + full `npm test`.
- Builder never reviews their own phase.
- Must-updates per phase: precache list + `SHELL_CACHE` bump (ts/ only), size budget, boundary rules, weekly `CONFIG.md`, `ARCHITECTURE.md`, and the claims-scan path list in the thresher block (it hardcodes `ts/app.ts`, so H3 must extend it).

## 3. Phases

### H0. Guards (Low, ~20 min, Hydrogen → Neon)
- Extend `tests/file-size-budget` to walk `tests/` too, with a test-file cap (proposed 2,000) and a temporary entry for `simulation.test.ts` that H1 removes.
- Add boundary rules for the new folders (below) so they can't import back into their barrels or `app.ts`.

### H1. Split `simulation.test.ts` by topic (Low, ~45 min, Hydrogen → Neon)
44 top-level `describe` blocks, 241 tests, no shared mutable state, no hooks. `npm test` already globs `dist-test/tests/*.test.js`, so new files run automatically.
- `tests/helpers/simFixtures.ts`: the only 3 shared helpers (`makeTestWhale`, `makeTestCreature`, `makeHitTestState`).
- About 10 files under `tests/sim/` (or `tests/sim-*.test.ts` if the glob must stay flat): core physics (~1,600), per-episode (~1,950, may split in two), atlas/globe/navigation (~1,250), spotlights (~1,170), audio + narration (~690), legacy brinicle/hydrothermal (~650), HUD/X-Ray/callouts (~560), hero divers (~490), catalog/registries (~390), review guardrails (~330).
- Each file imports only what its blocks use (the 396-line import header goes away).
- **Done-check:** the sorted list of `it()` names is identical before and after, the test count stays 241, and the claims-scan and `render/divers.ts` path reads still resolve.

### H2. Split `ui/controllers.ts` by controller (Low, ~40 min, Hydrogen → Neon)
Four classes that never reference each other and share only the `DomRefs` interface. No module-level state.
- `ui/controllers/domRefs.ts` (interface, ~230), `hud.ts` (`HudController`, ~930), `overlays.ts` (`OverlaysController`, ~1,425), `expeditionAtlas.ts` (`ExpeditionAtlasController`, ~1,430), `hudLayout.ts` (`HudLayoutObserver` + `measureHudLayout`, ~180).
- `ui/controllers.ts` becomes an `export *` barrel (importers: `app.ts`, `episodeChapterStory.ts`, 2 tests).
- **Done-check:** move check (sorted removed/added lines match apart from imports), and a light check-ui of the story dock, Gemini drawer, field guide and atlas.

### H3. Slim `app.ts` (Medium-High, ~2–3 h, Neon → Opus gate)
One class with 92 methods, ~83 fields and 1,380 `this.` uses. Use round 1's phase-8 host pattern (functions take a typed `host` with live getters/setters, no copied state). Do it in sub-commits, each stopping on trigger S1 if a method needs more than its listed `this.` members.
- **H3a `_cacheDOM` → `app/domCache.ts`** (231). Pure DOM queries that return the refs; lowest risk, so it goes first.
- **H3b screensaver/reel → `app/screensaver.ts`** (~430).
- **H3c settings/popovers → `app/settings.ts`** (~360) and **routing/landing → `app/routing.ts`** (~270).
- **H3d `_bindEvents` → `app/bindings.ts`** (772; the ~290-line keydown handler goes to `app/keyboard.ts`). The highest risk, because listeners close over `this`, so it goes last, and it can be dropped from the round if H3a–c already land `app.ts` near 2,600.
- **H3e (added 2026-12-18 at 2b, see Decision Log)** `_spawnWildlife` + `_spawnEpisodeWildlife` → `app/wildlife.ts` (~200) and `_showCompleteModal` → `app/completeModal.ts` (~190), same live-host pattern, to bring `app.ts` inside the target.
- Target: `app.ts` about 2,400–2,600 lines. The constructor, `startNewTrip` and `_buildStoryBeatMeta` stay.
- **Done-check:** move check per sub-commit, claims-scan list extended, full check-ui including keyboard shortcuts, settings, screensaver, landing and deep links.

### H4. Renderer R2: dedupe the episode pipelines (Medium, ~1.5–2 h, Neon → Opus gate)
`_renderFrame` holds 15 early-return episode pipelines (~460 lines). Five are near-identical (≤7 lines differ), seven differ by ~17 lines, and three (larvacean, orca, dolphin) have real extras.
- Add one `drawEpisodePipeline(spec)` helper with per-episode hooks. Convert the 5 near-identical ones first, then the 7 via options. The 3 with extras keep custom hooks.
- Leave the 9-arm in-flow dispatch (~125 lines) alone this round.
- Target: `renderer.ts` about 1,950 lines.
- **This is the only phase that changes code shape rather than moving it.** Done-check = before/after screenshots of all 15 episodes at the same timestamp (desktop + phone), pixel-diffed, plus zero console errors.

## 4. Order, size and stop triggers

| Phase | Complexity | Agent ETA | Builder → reviewer |
| :--- | :--- | :--- | :--- |
| H0 guards | Low | ~20 min | Hydrogen → Neon |
| H1 sim test split | Low | ~45 min | Hydrogen → Neon |
| H2 controllers split | Low | ~40 min | Hydrogen → Neon |
| H3 app.ts (a–d) | Medium-High | ~2–3 h | Neon → Opus |
| H4 renderer R2 | Medium | ~1.5–2 h | Neon → Opus |

H0–H2 could plausibly land in one morning; H3 and H4 take a day with gates. Stop triggers S1–S8 from round 1 apply unchanged. New: **S9**, any screenshot diff in H4 beyond anti-aliasing noise stops the phase.

## 5. Expected result

| File | Now | After |
| :--- | ---: | ---: |
| `tests/simulation.test.ts` | 9,506 | ~10 files, largest ~1,950 or less |
| `ts/ui/controllers.ts` | 4,388 | barrel; largest piece ~1,430 |
| `ts/app.ts` | 4,436 | ~2,400–2,600 |
| `ts/renderer.ts` | 2,371 | ~1,950 |

## 6. Questions (defaults taken with approval; Vijay can override)
1. Test-file cap: **2,000** (per-episode test file may stay whole).
2. H3d (`_bindEvents`): **only if** H3a–c leave `app.ts` above ~2,600.
3. H4: **in this round**, after H3.
4. Branch: `20261215-refactor-plan`. Start: next week, after the Dec 16 Qwen measurement.

## 7. Sign-off log
| Stage | Status | Date | Notes |
| :--- | :--- | :--- | :--- |
| Proposal | Exploring | 2026-12-15 | Drafted from the size + churn review |
| Fix Spec | Approved | 2026-12-15 | Vijay (3:21 PM ET): "lets make it a "fix" plan. I approve it. we can use the same branch" |
| 2a Build | Done | 2026-12-18 | Carbon built H0–H4 on `20261218-split-hotties-impl` (H0 2b39235 … H4 26993c7) |
| 2b Verify | PASS | 2026-12-18 | Claude: one whole-branch review (see Decision Log and §9) |
| Archived | Done | 2026-12-18 | Vijay: "ok. great verified, archive the fix" |

## 8. Decision Log
| Date | Decision | Approved by |
| :--- | :--- | :--- |
| 2026-12-18 | **One-time exception to per-phase gates:** Carbon built H0–H4, so instead of a separate reviewer gate per phase, Claude runs ONE full `/verify-build` review (`/check-code` + `/check-ui` on `:8124`) over the whole branch `ce563d8..26993c7` (H0–H4). The passport WIP commit `ce563d8` is the review base and is out of scope. | Vijay (agreed via project coordinator, 2026-12-18) |
| 2026-12-18 | **Recorded H3 size deviation (found by 2b `/check-code`):** after H3a–H3d `ts/app.ts` is 2,798 lines, about 200 over the §3 target of ~2,400–2,600, and its size-budget override is 2,850 (`tests/fixtures/file-size-budget.json`). Constructor, `startNewTrip`, `_buildStoryBeatMeta` and the four host builders stay in `app.ts`. Further trimming is left for a later round unless Vijay asks for it now. | Recorded by Claude at 2b; open for Vijay to accept |
| 2026-12-18 | **H3e trim, built and reviewed by Claude:** Vijay asked for another trim ("can we do another trim?") and, with Antigravity out of compute, said "this entire 2b and its fixes for this feature will have to be you". One-time exception to "builder never reviews their own phase": Claude builds H3e as a 2b fix and re-checks it (move check + `/check-ui` re-check on `:8124`). Result: `ts/app.ts` 2,798 → 2,483 lines (budget override 2,520), which resolves the H3 size deviation above. | Vijay, 2026-12-18 |

## 9. Review record (2b, one whole-branch review H0–H4)
| Check | Verdict | Date | Notes |
| :--- | :--- | :--- | :--- |
| `/check-code ce563d8` | PASS | 2026-12-18 | Reviewed d1564e4, fixes verified at eaab396 (deviation recorded in §8; standards + template repointed to `tests/sim-*.test.ts`); deferred: H4 dispatch-table unit test (Should-Fix). First pass (folded into this row): PASS AFTER FIXES — Reviewed d1564e4 (code at 26993c7); Must-Fix: 1 (app.ts 2,798 lines vs ~2,400–2,600 target not recorded in spec); Should-Fix: standards/template still cited deleted `tests/simulation.test.ts`; no unit test pins the H4 dispatch table |
| `/check-ui plans/fixes/split-hotties ce563d8 http://localhost:8124` | PASS | 2026-12-18 | Reviewed eaab396 (built from eaab396); Must-Fix: 0. H4 pixel diff vs a ce563d8 build on :8124 with seeded random + virtual clock: 15 episodes × 1280×800 and 390×844 × t=10 s and t=45 s, all within same-build run-to-run noise (max 0.45 % of pixels; the one 1.1 % phone-iguana diff is the animated DOM Kame button, not the canvas); 0 console/page/network errors; atlas, diver HUD, episode stepper + 1–4/[ ], Space/X/H/?/,/F/S/M, Esc order, settings persistence, fact card, Kame drawer, deep links + Back/Forward, screensaver (V, button, Esc, Back) and phone touch all pass. Pre-existing on ce563d8 too (not this branch): `npm run test:ui` 45/46 (Passport "empty sample stamp" from the passport WIP); orca_wave_wash ~87 % smooth share headless in both builds (narwhal comparison 100 %); M leaves narration audible in both builds. |
| `/check-code ce563d8` (H3e re-check) | PASS | 2026-12-18 | Reviewed c1e5e3e, H3e verified at 32ee0af: normalized move check of `_spawnWildlife`, `_spawnEpisodeWildlife`, `_showCompleteModal` → `ts/app/wildlife.ts`, `ts/app/completeModal.ts` shows only signature/import/host lines; new modules assign no host fields; `allocCreatureUid()` keeps `nextCreatureUid++` order; SHELL_CACHE v153 + 2 precache entries; `ts/app.ts` 2,483 lines (budget 2,520); 536/536 tests. Self-review per Decision Log exception. |
| `/check-ui plans/fixes/split-hotties ce563d8 http://localhost:8124` (H3e re-check) | PASS | 2026-12-18 | Reviewed c1e5e3e, fixes verified at 32ee0af: seeded/virtual-clock runs vs a ce563d8 build for brinicle, whalefall, dvm, bubble_net, hydrothermal, dolphin_mud_ring, narwhal, sleeping sperm whale and penguin: wildlife frames at run-to-run noise (≤ 0.03 %) and all 9 Expedition Complete summaries word-for-word identical; 0 console errors; `npm run test:ui` 45/46 with the same pre-existing passport failure. |
