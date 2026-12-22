# Micro-Spec: Sperm Whale Step 3 spotlight ring clears `Spermaceti • Cooled` pill (`whale-spotlight-ring-pill-touch`)
- **Status:** Abandoned — 2026-12-22, Vijay: *"Drop it"*. The ring crosses the `Spermaceti • Cooled` label only while the spotlight has faded that label out, so nothing readable is covered (checked at `1280×800` on `cf87242`).
- **Suitability:** needs bigger model — visual X-Ray/spotlight overlap check on desktop `1280×800`.
- **Track:** B (Visual) — `canvas-callouts-spec.md` §2, `x-ray-spec.md`
- **Source:** `cinematic-radiographic-fidelity` `/check-ui` 2026-12-19 (`T1` Should-Fix).

## Goal
On `1280×800` Bull Sperm Whale Step 3 (`Hunt`), when the `Spermaceti Wax Cooling` spotlight ring is active in X-Ray mode, its dashed cyan ring stays visually clear of the left edge of the `Spermaceti • Cooled` upright museum pill.

## Background & evidence
Observed during `/check-ui` (`T1`) on `http://localhost:8129/?diver=whale&test=true` at `1280×800`, Step 3 (`Hunt`, ~729 m, Twilight Zone) with X-Ray ON (`x`). The dashed spotlight ring slightly crosses the left edge of the `Spermaceti • Cooled` museum pill.

## Allowed files
1. `ts/render/divers.ts` (`drawSpermWhale` / organ pill anchor offsets) or `ts/render/hudLayout.ts` (spotlight ring exclusion).
2. Targeted unit test under `tests/`.

## Failing test first
Confirm the spotlight ring bounds and `Spermaceti • Cooled` pill rect do not overlap in the Sperm Whale Step 3 X-Ray layout.

## Acceptance
```bash
npm run typecheck && npm run build && npm test
```
Verify visually at `1280×800` on `/?diver=whale&test=true`, Step 3 (`Hunt`), X-Ray ON (`x`), with the `Spermaceti Wax Cooling` spotlight active: dashed cyan ring clears the `Spermaceti • Cooled` pill.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| `/check-code` | | | |
| `/check-ui` | | | |
