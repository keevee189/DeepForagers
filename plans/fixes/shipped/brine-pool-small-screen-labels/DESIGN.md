# Fix Spec: Brine Pool small-screen spotlight pill overlap (`brine-pool-small-screen-labels`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-30 | `"1"`, to *"Type 1 if you want to approve 3156 (`brine-pool-small-screen-labels`) as Ready."* (Salt shock! choice: **B** — hide `"Salt shock!"` on small phones when it overlaps `BRINE`/`OCEAN`; earlier 2026-12-30 answer: *"only hide the spotlight labels that cover the OCEAN or BRINE card on small phones. Leave the cards as they are. The part about medium phones is already fixed, so take it off the card."*; earlier 2026-12-27 `--qualify S`: *"ok. my understanding was to drop it for iphone se(small screens) , adjust it to be a bit more left aligned for medium size (iphone 16) and leave it as is for big screens(iphone 16 pro)"*) |
| 2a — Build & Polish | Implemented | 2026-12-30 | `brinePool.ts` registers `seaCard` & `brineCard` via `rctx.addSceneExclusion` (already wired in `episodesShared.ts`/`renderer.ts`) and gates/excludes `shockSplash` on small phones against `seaCard`, `brineCard`, and `symRect`. Proof moved to `tests/exhaustive/brine-pool-small-screen-labels.test.ts` and `proof.txt` removed. |
| 2b — Checkpoint & Review | Implemented | 2026-12-30 | Commit (`fix(brine-pool-small-screen-labels): implemented`) |
| Archived | Implemented | 2026-12-30 | Merged into `20261230-feature` via `bug-run --fix` |

- **Track:** `Track B — Visual / Simulation / Retrofit`
- **Governing standards (if Track B):** [`canvas-callouts-spec.md`](../../rules/standards/canvas-callouts-spec.md)
- **Source:** `20261227-bugs-2` F1
- **Bug ID:** G.261227203156
- **Player impact:** `blocked · on opening · clears itself · some players`
- **Size:** `S · brinePool.ts card rects passed to SceneLabelManager exclusions (no card layout change)`
- **Prepared:** 2026-12-30, antigravity, at `8c4f618b`
- **Suggestion:** approve (includes `"Salt shock!"` Option **B**; `OCEAN`/`BRINE` cards unchanged; `852×393` already fixed)
- **Proof:** unit test (`plans/fixes/brine-pool-small-screen-labels/proof.txt`), fails at `8c4f618b`: `AssertionError [ERR_ASSERTION]: 568x320: expected OCEAN card ({"x":416,"y":114,"w":130,"h":54}) in scene exclusions, got []`.
- **Branch:** `daily_feature`

## 1. Problem & Root Cause
On small phones (`568×320`, `360×640`, `375×667`), Brine Pool spotlight pills overlap the right-hand compact X-Ray cards (`OCEAN` / `BRINE`) because `ts/renderer.ts:1694-1701` builds `spotlightExclusions` from `shownCanvasExclusions`, `mantaSpotlightExclusions`, `bluefinEngineCardRects`, and `activeDivePanel`, **without** the `seaCard` and `brineCard` rects computed in `ts/render/episodes/polarAbyssal/brinePool.ts:878-894` (`brinePoolXrayCardLayout()`).

Confirmed sightings on `20261230-feature`:
- `568×320`, chapter 2, 11.5 s: `"165 PSU Density Wall"` (`brine_density_wall`) covers the start of the `BRINE` card (`x=315..463` vs `card x=416..546` in `SceneLabelManager` simulation).
- `360×640`, chapter 2, 2 s: `"Carcass Bounces on Brine!"` (`brine_buoyancy_bounce`) lies over the `OCEAN` card (also seen at `375×667` in `20261228-bugs-1`).
- `667×375`: clear — label must stay visible.

Note on medium phones (`852×393` / `874×402`): already fixed in `4e0f63e9f` (`fix(brine-boxes-cut-off-phone): implemented`) — both sizes render unclipped compact `OCEAN` / `BRINE` cards with clear spotlights, so medium-phone card layout is **removed** from this card.

Note on `"Salt shock!"` (chapter 3, 4 s, `360×640` and `375×667`): **not** a spotlight pill (`ts/sim/episodeSpotlights.ts`). It is a kinetic splash badge drawn at `(viewportWidth * 0.5, 100)` via `drawCuttlefishKineticBadge(...)` in `ts/render/episodes/polarAbyssal/brinePool.ts:869`, passing only `shownCanvasExclusions(ep, viewportWidth, viewportHeight)` (missing `seaCard` / `brineCard`). **Included per user choice B (2026-12-30):** hide `"Salt shock!"` on small phones when it overlaps the `BRINE` (or `OCEAN`) card.

## 2. Proposed Fix & Files Touched
**Leave `OCEAN` / `BRINE` card sizing and placement unchanged, and do not use `hideBadgeOnPhones`** (which uses `isCompactCanvas(width, height)` and would hide the label on every sideways phone including `667×375`, `852×393`, and `874×402`).

- Add an optional `addSceneExclusion?: (rect: HudRect) => void` hook on `EpisodeRenderContext` (`ts/render/episodesShared.ts`), wired in `ts/renderer.ts` to push into `this._pendingSceneExclusions` (which `flushSceneLabelsToCanvas` passes straight to `SceneLabelManager.update`). This keeps the `polarAbyssal` chunk lazy-loaded with zero new static imports in `ts/renderer.ts`.
- In `drawBrinePoolEpisode` (`ts/render/episodes/polarAbyssal/brinePool.ts:868-894`), compute `brinePoolXrayCardLayout(...)` **before** drawing `shockSplash` when `xrayAlpha > 0.04`, and call `rctx.addSceneExclusion?.(seaCard)` and `rctx.addSceneExclusion?.(brineCard)`.
- For `"Salt shock!"` (`shockSplash` at `brinePool.ts:868-870`, user choice **B**): when `xrayAlpha > 0.04` and on small phones (`isCompactCanvas(viewportWidth, viewportHeight)`), skip `drawCuttlefishKineticBadge(...)` if the splash rect overlaps `brineCard` or `seaCard`. (If `drawFrameSplash` / `deferSplash` places the splash elsewhere, pass `[seaCard, brineCard]` or gate directly so `"Salt shock!"` never covers `BRINE`/`OCEAN` on small phones.)
- `SceneLabelManager.chooseEntryPlacement` (`ts/render/sceneLabels.ts:565-590`) then automatically keeps clear labels untouched (e.g. `667×375`, `852×393`, `874×402`), nudges overlapping labels clear of the cards (e.g. `"165 PSU Density Wall"` at `568×320` slides left to `x=260..408`, clearing `BRINE` at `x=416`), or hides the badge cleanly when no clear spot exists (`canvas-callouts-spec.md` §2 rule 4).

Files:
- `ts/render/episodesShared.ts` (optional `addSceneExclusion` on `EpisodeRenderContext`)
- `ts/renderer.ts` (wire `addSceneExclusion` to `this._pendingSceneExclusions`)
- `ts/render/episodes/polarAbyssal/brinePool.ts` (report `seaCard` and `brineCard` when `xrayAlpha > 0.04`)

Out of scope:
- Changing `brinePoolXrayCardLayout()` / `brinePoolXrayCardRects()` card positions or compact/long cutoffs.
- `hideBadgeOnPhones` on `episodeSpotlights.ts`.

## What this change can break
- **Stories:** `brine_pool`
- **Elsewhere:** `addSceneExclusion` is optional and only called by `brinePool.ts`, so no other story or diver changes.
- **Sound and smoothness:** no — pushes 2 rects per frame when X-Ray is on.
- **Side effect to watch:** on `568×320`, sliding `"165 PSU Density Wall"` left keeps it visible; verify it does not collide with the left-side `CH₄ + O₂ → Mussel Symbiosis` pill or the floating carcass/eel.

## Must-run tests
- `tests/exhaustive/brine-pool-small-screen-labels.test.ts` (from `proof.txt`): `drawBrinePoolEpisode` registers `seaCard` and `brineCard` exclusions when X-Ray is on; with them, `SceneLabelManager` keeps `"165 PSU Density Wall"` clear of `BRINE` at `568×320` and still visible/clear at `667×375`.
- `tests/side-cards-phone.test.ts` (existing): `OCEAN` / `BRINE` card geometry unchanged across phone and desktop sizes.
- `568×320` · `/?episode=brine_pool&chapter=2` · 11.5 s: `"165 PSU Density Wall"` does not overlap the `BRINE` card.
- `360×640` and `375×667` · `/?episode=brine_pool&chapter=2` · 2 s: `"Carcass Bounces on Brine!"` does not overlap the `OCEAN` card.
- `667×375` · `/?episode=brine_pool&chapter=2` · 11.5 s: `"165 PSU Density Wall"` stays visible and clear.
- `360×640` and `375×667` · `/?episode=brine_pool&chapter=3` · 4 s: `"Salt shock!"` is hidden when it would overlap the `BRINE` card.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
N/A — canvas exclusion rects only.

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Applicable `rules/standards/*.md` invariants:** respects `canvas-callouts-spec.md` §2 rule 4 (never draw under cards/HUD).
- [x] **Factual claims & telemetry:** no copy or numeric changes.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

- **Found:** On `568×320` at 18 s (chapter 2), `ts/sim/episodeUpdate.ts:289` emits a duplicate `'Salt shock!'` popup that `ts/renderer.ts:1764` passes to `PhoneSplashes` without `this._pendingSceneExclusions` (`seaCard`, `brineCard`, `symRect`), so `PhoneSplashes` draws it top-left overlapping `CH₄ + O₂ → Mussel Symbiosis`; was there before → listed (`G.261230112641`).
- **Found:** On `360×640` and `375×667`, the top edge of `CH₄ + O₂ → Mussel Symbiosis` (`brinePool.ts` `symY = Math.max(92, haloclineY - 216)`) touches the bottom border of the top telemetry strip (`DEPTH / PRESS / TEMP / ZONE`); was there before → listed (`G.261230112642`).

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-30 | 795/795 essential tests + proof test `tests/exhaustive/brine-pool-small-screen-labels.test.ts` green |
| Live browser check (`568×320`, `360×640`, `375×667`, `667×375`) | PASS | 2026-12-30 | `shots.mjs` against worktree server port 33651 (`phone`, `landscape`, `desktop`, plus all 4 card sizes); 0 app errors |
| Local checkpoint commit (`fix(brine-pool-small-screen-labels): implemented`) | PASS | 2026-12-30 | `cf398243` |
| `/check-code <base-branch> plans/fixes/brine-pool-small-screen-labels` | PASS (2026-12-30, plans/code_reviews/20261230_fixes_check/report.md) | 2026-12-30 | |
| `/check-ui plans/fixes/brine-pool-small-screen-labels <base-branch> <url>` | PASS (2026-12-30, plans/code_reviews/20261230_fixes_check/report.md) | 2026-12-30 | |
