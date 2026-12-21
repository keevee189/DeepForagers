# Micro-Spec: 9px font → 9.5 px in `igDrawThermometer` (`font-floor-iguana-thermometer`)
- **Status:** Implemented (archived 2026-12-21; Vijay: "verified archive it"; was Approved — Vijay, 2026-12-14: "fix spec approved for specs-2")
- **Suitability:** local-ok — one font string plus one baseline entry; the type-scale guard test is the failing test.
- **Track:** B (Visual) — `canvas-callouts-spec.md` §1 typography, type scale approved 2026-12-14 in [`canvas-type-scale-guard`](../canvas-type-scale-guard/DESIGN.md)
- **Depends on:** `canvas-type-scale-guard` landed (it adds `tests/canvas-type-scale.test.ts` and `tests/fixtures/canvas-font-baseline.json`). If either file is missing, stop.
- **Batch:** one of 6 same-shaped `font-floor-*` cards, also used to measure local-agent KV caching. Keep the change exactly this size.

## Goal
Raise the rotated `TURN BACK` label on the iguana's body-temperature thermometer (`iguana_cold_dive`) to the 9.5 px floor and remove its baseline entry.

## Background & evidence
`ts/render/episodes/sensoryReef.ts:1846`, in `igDrawThermometer`: `ctx.font = '800 9px system-ui, -apple-system, sans-serif';` (9px is below the 9.5 px floor). Search for the function name if the line moved.

## Allowed files
1. `ts/render/episodes/sensoryReef.ts`: only the font string(s) named here, to `'800 9.5px system-ui, -apple-system, sans-serif'`.
2. `tests/fixtures/canvas-font-baseline.json`: lower `"ts/render/episodes/sensoryReef.ts"` → `"9px"` by 1; delete the key at 0, and the file entry when it becomes empty.

## Failing test first
Edit the baseline first, then run the guard: `tests/canvas-type-scale.test.ts` must fail, naming `sensoryReef.ts` and `9px`. Then change the font: it passes. Record the failing run in your summary.

## Acceptance
```bash
npm run build:tests && node --test dist-test/tests/canvas-type-scale.test.js
npm run typecheck && npm test
```

## Out of scope
Any other font, size, colour, position or layout value; other baseline entries.

## Stop-and-ask triggers
- The baseline does not list `9px` for `sensoryReef.ts`, or the line no longer matches.
- The text is rotated −90° along the thermometer: if `TURN BACK` at 9.5 px would run past the thermometer tube, stop.

## Builder notes
- **C5 (font-weight constant):** Not fixed. The allowed files scope `sensoryReef.ts` to "only the font string(s) named here" (the 9px → 9.5px swap). Creating a new `FONT_WEIGHT_800` constant is outside that scope. If the `800` literal should be constantized, the allowed files need to be expanded to permit a new const declaration.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm test` | PASS | 2026-12-14 | 504 pass, 0 fail |
| Visual check (bigger model, once for the whole batch) | PASS | 2026-12-21 | Antigravity (:8129) at `b1eb623`, 1280×800 & 390×844: rotated `TURN BACK` fits cleanly inside `BODY HEAT` card, 0 errors |
| `/check-code 20261221 plans/fixes/micro/font-floor-iguana-thermometer` | PASS | 2026-12-21 | Reviewed `96c2b01` + `1054b1d` against `b1eb623` (`iguanaColdDive.ts:1237` = `800 9.5px`, baseline `{}`); `canvas-type-scale.test.ts` 2/2 pass; Must-Fix: 0; deferred: none |
