# Micro-Spec: 8.6px font → 9.5 px in `drawElectricRayTelemetryCard` (`font-floor-ray-card-labels`)
- **Status:** Implemented (archived 2026-12-21; Vijay: "verified archive it"; was Approved — Vijay, 2026-12-14: "fix spec approved for specs-2")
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
| Guard test failing baseline (C3) | CANNOT REPRODUCE | 2026-12-14 | CODE ALREADY FIXED: `sensoryReef.ts:5924` has `700 9.5px Outfit, sans-serif` (not `8.6px` as DESIGN.md §Background claims at line 5989). The code change from `8.6px` → `9.5px` was already applied in a prior round. Baseline `canvas-font-baseline.json` already lists `9.5px` for `sensoryReef.ts`. Guard test passes because `9.5` is in `ALLOWED_SIZES`. |
| Visual check (bigger model, once for the whole batch) | PASS | 2026-12-21 | Antigravity (:8129) at `b1eb623`, 1280×800 & 390×844: `BIOELECTRIC SCOPE` labels sit cleanly above `11px` values, 0 errors |
| `/check-code 20261221 plans/fixes/micro/font-floor-ray-card-labels` | PASS | 2026-12-21 | Reviewed `e9f26f3` + `b4bd332` against `b1eb623` (`electricRayBattery.ts:152` = `700 9.5px`, baseline `{}`); `canvas-type-scale.test.ts` 2/2 pass; Must-Fix: 0; deferred: none |
| C11: type-scale constant | Documented | 2026-12-14 | No shared type-scale constant exists in application code. The type scale is enforced by the guard test `tests/canvas-type-scale.test.ts` (`ALLOWED_SIZES` set: `['9.5','10','10.5','11','11.5','12','12.5','13','30']`). `9.5` is in `ALLOWED_SIZES`, so the hardcoded `9.5px` is on the approved type scale. The DESIGN.md Track line's reference to "type scale approved 2026-12-14 in `canvas-type-scale-guard`" is accurate — the guard test IS the shared enforcement mechanism, not a runtime import. Hardcoded value is acceptable because (1) it matches an approved type-scale value, (2) the guard test will flag any future off-scale sizes, and (3) adding a runtime constant would add indirection without runtime benefit for a compile-time font-size string. |
