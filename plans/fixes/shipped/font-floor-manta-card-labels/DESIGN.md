# Micro-Spec: 8.8px font → 9.5 px in `drawMantaTelemetryCard` (`font-floor-manta-card-labels`)
- **Status:** Implemented (archived 2026-12-21; Vijay: "verified archive it"; was Approved — Vijay, 2026-12-14: "fix spec approved for specs-2")
- **Suitability:** local-ok — one font string plus one baseline entry; the type-scale guard test is the failing test.
- **Track:** B (Visual) — `canvas-callouts-spec.md` §1 typography, type scale approved 2026-12-14 in [`canvas-type-scale-guard`](../canvas-type-scale-guard/DESIGN.md)
- **Depends on:** `canvas-type-scale-guard` landed (it adds `tests/canvas-type-scale.test.ts` and `tests/fixtures/canvas-font-baseline.json`). If either file is missing, stop.
- **Batch:** one of 6 same-shaped `font-floor-*` cards, also used to measure local-agent KV caching. Keep the change exactly this size.

## Goal
Raise the row labels (`r.label`) on the manta telemetry card (`manta_ricochet`); row pitch is 36.5 px, the value below them stays 11 px to the 9.5 px floor and remove its baseline entry.

## Background & evidence
`ts/render/episodes/sensoryReef.ts:5467`, in `drawMantaTelemetryCard`: `ctx.font = '700 8.8px Outfit, sans-serif';` (8.8px is below the 9.5 px floor). Search for the function name if the line moved.

## Allowed files
1. `ts/render/episodes/sensoryReef.ts`: only the font string(s) named here, to `'700 9.5px Outfit, sans-serif'`.
2. `tests/fixtures/canvas-font-baseline.json`: lower `"ts/render/episodes/sensoryReef.ts"` → `"8.8px"` by 1; delete the key at 0, and the file entry when it becomes empty.

## Failing test first
Edit the baseline first, then run the guard: `tests/canvas-type-scale.test.ts` must fail, naming `sensoryReef.ts` and `8.8px`. Then change the font: it passes. Record the failing run in your summary.

## Acceptance
```bash
npm run build:tests && node --test dist-test/tests/canvas-type-scale.test.js
npm run typecheck && npm test
```

## Out of scope
Any other font, size, colour, position or layout value; other baseline entries.

## Stop-and-ask triggers
- The baseline does not list `8.8px` for `sensoryReef.ts`, or the line no longer matches.
- If a label would now touch its 11 px value line (13 px below), stop.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm test` | PASS (504 pass, 0 fail) | 2026-12-14 | Guard test failed on 8.8px → green after fix |
| Visual check (bigger model, once for the whole batch) | PASS | 2026-12-21 | Antigravity (:8129) at `b1eb623`, 1280×800 & 390×844: `HANIFARU TELEMETRY` labels sit cleanly above `11px` values, 0 errors |
| `/check-code 20261221 plans/fixes/micro/font-floor-manta-card-labels` | PASS | 2026-12-21 | Reviewed `bc7dd82` against `b1eb623` (`mantaRicochet.ts:544` = `700 9.5px`, baseline `{}`); `canvas-type-scale.test.ts` 2/2 pass; Must-Fix: 0; deferred: none |
