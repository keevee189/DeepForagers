# Micro-Spec: 9.6px font → 9.5 px in `drawMantaRicochetLens` (`font-floor-manta-lens-caption`)
- **Status:** Implemented (archived 2026-12-21; Vijay: "verified archive it"; was Approved — Vijay, 2026-12-14: "fix spec approved for specs-2")
- **Suitability:** local-ok — one font string plus one baseline entry; the type-scale guard test is the failing test.
- **Track:** B (Visual) — `canvas-callouts-spec.md` §1 typography, type scale approved 2026-12-14 in [`canvas-type-scale-guard`](../canvas-type-scale-guard/DESIGN.md)
- **Depends on:** `canvas-type-scale-guard` landed (it adds `tests/canvas-type-scale.test.ts` and `tests/fixtures/canvas-font-baseline.json`). If either file is missing, stop.
- **Batch:** one of 6 same-shaped `font-floor-*` cards, also used to measure local-agent KV caching. Keep the change exactly this size.

## Goal
Raise the caption `0.5 mm gaps catch 0.2 mm prey via inertia bounce` under the manta filter lens (`manta_ricochet`). 9.6 is not on the scale; the nearest allowed size is 9.5 (0.1 px smaller, no layout risk) to the 9.5 px floor and remove its baseline entry.

## Background & evidence
`ts/render/episodes/sensoryReef.ts:5427`, in `drawMantaRicochetLens`: `ctx.font = '700 9.6px Nunito, sans-serif';` (9.6px is below the 9.5 px floor). Search for the function name if the line moved.

## Allowed files
1. `ts/render/episodes/sensoryReef.ts`: only the font string(s) named here, to `'700 9.5px Nunito, sans-serif'`.
2. `tests/fixtures/canvas-font-baseline.json`: lower `"ts/render/episodes/sensoryReef.ts"` → `"9.6px"` by 1; delete the key at 0, and the file entry when it becomes empty.

## Failing test first
Edit the baseline first, then run the guard: `tests/canvas-type-scale.test.ts` must fail, naming `sensoryReef.ts` and `9.6px`. Then change the font: it passes. Record the failing run in your summary.

## Acceptance
```bash
npm run build:tests && node --test dist-test/tests/canvas-type-scale.test.js
npm run typecheck && npm test
```

## Out of scope
Any other font, size, colour, position or layout value; other baseline entries.

## Stop-and-ask triggers
- The baseline does not list `9.6px` for `sensoryReef.ts`, or the line no longer matches.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm test` | PASS (504 pass, 0 fail) | 2026-12-14 | |
| Visual check (bigger model, once for the whole batch) | PASS | 2026-12-21 | Antigravity (:8129) at `b1eb623`, 1280×800 (X-Ray Off): caption fits cleanly inside lens box, 0 errors; pre-existing 390×844 issue noted (Ch 3 lens inset extends behind `HANIFARU TELEMETRY` card, unrelated to `9.6→9.5px` shrink) |
| `/check-code 20261221 plans/fixes/micro/font-floor-manta-lens-caption` | PASS | 2026-12-21 | Reviewed `f88251e` against `b1eb623` (`mantaRicochet.ts:504` = `700 9.5px`, baseline `{}`); `canvas-type-scale.test.ts` 2/2 pass; Must-Fix: 0; Should-Fix → manta-lens-mobile-telemetry-overlap |
