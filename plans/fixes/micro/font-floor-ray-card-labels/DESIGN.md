# Micro-Spec: 8.6px font → 9.5 px in `drawElectricRayTelemetryCard` (`font-floor-ray-card-labels`)
- **Status:** Approved — Vijay, 2026-12-14: "fix spec approved for specs-2"
- **Suitability:** local-ok — one font string plus one baseline entry; the type-scale guard test is the failing test.
- **Track:** B (Visual) — `canvas-callouts-spec.md` §1 typography, type scale approved 2026-12-14 in [`canvas-type-scale-guard`](../canvas-type-scale-guard/DESIGN.md)
- **Depends on:** `canvas-type-scale-guard` landed (it adds `tests/canvas-type-scale.test.ts` and `tests/fixtures/canvas-font-baseline.json`). If either file is missing, stop.
- **Batch:** one of 6 same-shaped `font-floor-*` cards, also used to measure local-agent KV caching. Keep the change exactly this size.

## Goal
Raise the row labels (`r.label`) on the electric ray telemetry card (`electric_ray_battery`); row pitch is 35.5 px, the value below them stays 11 px to the 9.5 px floor and remove its baseline entry.

## Background & evidence
`ts/render/episodes/sensoryReef.ts:5989`, in `drawElectricRayTelemetryCard`: `ctx.font = '700 8.6px Outfit, sans-serif';` (8.6px is below the 9.5 px floor). Search for the function name if the line moved.

## Allowed files
1. `ts/render/episodes/sensoryReef.ts`: only the font string(s) named here, to `'700 9.5px Outfit, sans-serif'`.
2. `tests/fixtures/canvas-font-baseline.json`: lower `"ts/render/episodes/sensoryReef.ts"` → `"8.6px"` by 1; delete the key at 0, and the file entry when it becomes empty.

## Failing test first
Edit the baseline first, then run the guard: `tests/canvas-type-scale.test.ts` must fail, naming `sensoryReef.ts` and `8.6px`. Then change the font: it passes. Record the failing run in your summary.

## Acceptance
```bash
npm run build:tests && node --test dist-test/tests/canvas-type-scale.test.js
npm run typecheck && npm test
```

## Out of scope
Any other font, size, colour, position or layout value; other baseline entries.

## Stop-and-ask triggers
- The baseline does not list `8.6px` for `sensoryReef.ts`, or the line no longer matches.
- If a label would now touch its 11 px value line (12.5 px below), stop.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm test` | PASS (typecheck EXIT=0, 502 pass / 2 fail — 2 pre-existing PWA `dist/` failures unrelated to this font fix) | 2026-12-14 | Guard test: 2/2 pass. Full suite: 502/504 pass. |
| Visual check (bigger model, once for the whole batch) | | | 1280×800 and 390×844 |
| `/check-code <base-branch> plans/fixes/micro/font-floor-ray-card-labels` | | | |
