# Micro-Spec: 9.2px font → 9.5 px in `drawMantisTelemetryCard` (`font-floor-mantis-phase-badge`)
- **Status:** Implemented (archived 2026-12-21; Vijay: "verified archive it"; was Approved — Vijay, 2026-12-14: "fix spec approved for specs-2")
- **Suitability:** local-ok — one font string plus one baseline entry; the type-scale guard test is the failing test.
- **Track:** B (Visual) — `canvas-callouts-spec.md` §1 typography, type scale approved 2026-12-14 in [`canvas-type-scale-guard`](../canvas-type-scale-guard/DESIGN.md)
- **Depends on:** `canvas-type-scale-guard` landed (it adds `tests/canvas-type-scale.test.ts` and `tests/fixtures/canvas-font-baseline.json`). If either file is missing, stop.
- **Batch:** one of 6 same-shaped `font-floor-*` cards, also used to measure local-agent KV caching. Keep the change exactly this size.

## Goal
Raise the upper-case phase badge (`ep.phaseLabel`) on the mantis shrimp telemetry card (`mantis_shrimp_strike`) to the 9.5 px floor and remove its baseline entry.

## Background & evidence
`ts/render/episodes/sensoryReef.ts:3548`, in `drawMantisTelemetryCard`: `ctx.font = '800 9.2px Nunito, sans-serif';` (9.2px is below the 9.5 px floor). Search for the function name if the line moved.

## Allowed files
1. `ts/render/episodes/sensoryReef.ts`: only the font string(s) named here, to `'800 9.5px Nunito, sans-serif'`.
2. `tests/fixtures/canvas-font-baseline.json`: lower `"ts/render/episodes/sensoryReef.ts"` → `"9.2px"` by 1; delete the key at 0, and the file entry when it becomes empty.

## Failing test first
Edit the baseline first, then run the guard: `tests/canvas-type-scale.test.ts` must fail, naming `sensoryReef.ts` and `9.2px`. Then change the font: it passes. Record the failing run in your summary.

## Acceptance
```bash
npm run build:tests && node --test dist-test/tests/canvas-type-scale.test.js
npm run typecheck && npm test
```

## Out of scope
Any other font, size, colour, position or layout value; other baseline entries.

## Stop-and-ask triggers
- The baseline does not list `9.2px` for `sensoryReef.ts`, or the line no longer matches.
- The badge width is `boxW`: if the longest `phaseLabel` could overflow at 9.5 px, stop and list the labels.

## Builder notes

### C5 — literal `800` font weight
Not fixed. The allowed files list only permits changing the specific font string on line 3517 and updating the baseline JSON. Extracting `800` to a named constant would require creating a new constant in a file outside the allowed list (e.g. `episodesShared.ts`). Justification: `800` is a standard CSS `font-weight` value (extra-bold), not a magic number. It is used consistently across the entire codebase as a raw literal. No existing pattern of font-weight constants exists anywhere in the project. Creating one here would add complexity without benefit since the value is not configurable and is universally understood by developers familiar with typography.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm test` | PASS (583 pass, 0 fail) | 2026-12-21 | Verified at `b1eb623` |
| Visual check (bigger model, once for the whole batch) | PASS | 2026-12-21 | Antigravity (:8129) at `b1eb623`, 1280×800 & 390×844: `1.0× REAL SPEED • 2.7 MS!` fits inside pill (tight ~1–2 px right padding on mobile, no overflow), 0 errors |
| `/check-code 20261221 plans/fixes/micro/font-floor-mantis-phase-badge` | PASS | 2026-12-21 | Reviewed `416d4fd` + `6edd5a4` against `b1eb623` (`mantisShrimpStrikeCard.ts:161` = `800 9.5px`, baseline `{}`); `canvas-type-scale.test.ts` 2/2 pass; Must-Fix: 0; deferred: none |
