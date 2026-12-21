# Micro-Spec: Bluefin X-ray pills stay off the wave crest (`bluefin-waterline-pill-clearance`)
- **Status:** Implemented (archived 2026-12-21; Vijay: "only the ones that were fully shipped have to be archived")
- **Suitability:** needs bigger model — touches the shared renderer and `DiverRenderContext`, and the result must be checked by eye in the browser.
- **Track:** B (Visual) — `canvas-callouts-spec.md` §2, `x-ray-spec.md` pills
- **Source:** [`plans/fixes/ui-issues/20261209/report.md`](../../ui-issues/20261209/report.md) item 1 (screenshots there).

## Goal
Near the surface, Bluefin Tuna X-ray pills (`Rete (+10–20°C)`, `Ram Gills (24/7 swim)`) are never struck through by the animated wave line.

## Background & evidence
Draw order: the hero and its pills are drawn first (`drawBluefinTuna` → `drawBluefinTunaOrganLabels`, `ts/render/divers.ts:4135`, which calls `renderLabelPills(..., exclusions)`). Then step 10 in `ts/renderer.ts:2660-2668` calls `this._drawSurfaceWaves(ctx, width, surfaceY, …)` on top. `surfaceY` is computed in the render pass (`ts/renderer.ts:2134`). `layoutXrayOrganPills` (`ts/render/hudLayout.ts:231`) already pushes pills out of `exclusions` rects (below / above first).
Chosen fix (the report's second option): give the pill layout a full-width waterline band as one more exclusion. Moving the wave pass would change every hero's surfacing look, so it is not used.

## Allowed files
1. `ts/render/hudLayout.ts`: add
   `export function waterlineBandRect(viewportWidth: number, surfaceY: number | null | undefined): HudRect | null` → `null` when `surfaceY` is `null`, `undefined` or not finite; otherwise `{ x: 0, y: surfaceY - 16, w: viewportWidth, h: 32 }`.
2. `ts/render/divers.ts`: add `surfaceY?: number | null;` to `DiverRenderContext` (mutable, like `turnRateRad`); in `drawBluefinTunaOrganLabels` push `waterlineBandRect(rctx.width, rctx.surfaceY)` into `exclusions` when non-null.
3. `ts/renderer.ts`: set `this.diverRenderCtx.surfaceY = surfaceY;` next to `this.diverRenderCtx.turnRateRad = …` (around line 2578).
4. New test file `tests/waterline-pills.test.ts`.

## Failing test first
`tests/waterline-pills.test.ts`:
- `waterlineBandRect(1280, 200)` deep-equals `{ x: 0, y: 184, w: 1280, h: 32 }`; `waterlineBandRect(1280, null) === null`.
- Two pills whose slots sit on `y = 200` at 1280×800, run through `layoutXrayOrganPills(..., { exclusions: [band] })`: every placed pill satisfies `pillHitsRect(...) === false` against the band.

Fails today: `waterlineBandRect` is not exported.

## Acceptance
```bash
npm run build:tests && node --test dist-test/tests/waterline-pills.test.js
npm run typecheck && npm run build && npm test
```
Then, on your own port (8124 for Claude), open `/?diver=bluefin_tuna` at 1280×800 and `&chapter=1` at 390×844, press `X`, and screenshot ~2 s in near 18 m: no wave line through any pill.

## Out of scope
Other heroes (leatherback, beaked whale) even if they show the same overlap: note them, don't fix. Wave drawing, pill style, the Thermal Engine card.

## Stop-and-ask triggers
- Pills pushed above the waterline end up in the sky band or off the top of the HUD band, or pills vanish.
- `surfaceY` is not in scope where the hero is drawn.
- The same strike-through is seen on another hero (report; widen only on approval).

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| `/check-code 20261214 plans/fixes/micro/bluefin-waterline-pill-clearance` | PASS | 2026-12-14 | Reviewed 5903d33 (fix 859a682); Must-Fix: 0; deferred: test nits (`isFinite` → `Number.isFinite`, literal 8 → `HUD_PILL_PAD`) |
| `/check-ui plans/fixes/micro/bluefin-waterline-pill-clearance 20261214 http://localhost:8124/` | PASS | 2026-12-14 | Reviewed 5903d33 (built from 5903d33); X-Ray pills about 20 px clear of the waterline from 18 m down, at 1280×800 and 390×844; Must-Fix: 0; deferred: none |
