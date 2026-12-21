# Micro-Spec: 9px font → 9.5 px in `drawDolphinMudRingEpisode` (`font-floor-dolphin-card-labels`)
- **Status:** Implemented (archived 2026-12-21; Vijay: "verified archive it"; was Approved — Vijay, 2026-12-14: "fix spec approved for specs-2")
- **Suitability:** local-ok — one font string plus one baseline entry; the type-scale guard test is the failing test.
- **Track:** B (Visual) — `canvas-callouts-spec.md` §1 typography, type scale approved 2026-12-14 in [`canvas-type-scale-guard`](../canvas-type-scale-guard/DESIGN.md)
- **Depends on:** `canvas-type-scale-guard` landed (it adds `tests/canvas-type-scale.test.ts` and `tests/fixtures/canvas-font-baseline.json`). If either file is missing, stop.
- **Batch:** one of 6 same-shaped `font-floor-*` cards, also used to measure local-agent KV caching. Keep the change exactly this size.

## Goal
Raise the row keys (`k`) on the dolphin hunt card (`dolphin_mud_ring`). The value line right below uses `layout.mob ? '800 9px Nunito, sans-serif' : '800 10px Nunito, sans-serif'`: the guard cannot see that 9 px (it is a ternary, decision d), so also change its mobile branch to `'800 9.5px Nunito, sans-serif'` to the 9.5 px floor and remove its baseline entry.

## Background & evidence
`ts/render/episodes/cetaceanPack.ts:6239`, in `drawDolphinMudRingEpisode`: `ctx.font = '700 9px Nunito, sans-serif';` (9px is below the 9.5 px floor). Search for the function name if the line moved.

## Allowed files
1. `ts/render/episodes/cetaceanPack.ts`: only the font string(s) named here, to `'700 9.5px Nunito, sans-serif'`.
2. `tests/fixtures/canvas-font-baseline.json`: lower `"ts/render/episodes/cetaceanPack.ts"` → `"9px"` by 1; delete the key at 0, and the file entry when it becomes empty.

## Failing test first
Edit the baseline first, then run the guard: `tests/canvas-type-scale.test.ts` must fail, naming `cetaceanPack.ts` and `9px`. Then change the font: it passes. Record the failing run in your summary.

## Acceptance
```bash
npm run build:tests && node --test dist-test/tests/canvas-type-scale.test.js
npm run typecheck && npm test
```

## Out of scope
Any other font, size, colour, position or layout value; other baseline entries.

## Stop-and-ask triggers
- The baseline does not list `9px` for `cetaceanPack.ts`, or the line no longer matches.
- Any need to change more than these two font strings.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm test` | PASS (504 pass, 0 fail) | 2026-12-14 | |
| Visual check (bigger model, once for the whole batch) | PASS | 2026-12-21 | Antigravity (:8129) at `b1eb623`, 1280×800 & 390×844: `MUD-RING HUNT` keys & values clean, 0 errors |
| `/check-code 20261221 plans/fixes/micro/font-floor-dolphin-card-labels` | PASS | 2026-12-21 | Reviewed `1d0cb5c` against `b1eb623` (`dolphinMudRing.ts:848,851` = `9.5px`, baseline `{}`); `canvas-type-scale.test.ts` 2/2 pass; Must-Fix: 0; deferred: none |
