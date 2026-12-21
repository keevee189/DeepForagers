# Micro-Spec: Canvas type-scale guard test (`canvas-type-scale-guard`)
- **Status:** Implemented (archived 2026-12-21; was Approved — Vijay, 2026-12-14: "type-scale as recommended", decisions a–d below)
- **Suitability:** local-ok — one test-only file plus a small JSON baseline; no production code changes.
- **Track:** Test-only (guard for `rules/standards/canvas-callouts-spec.md` §1 typography)
- **Source:** [`plans/fixes/shipped/xray-pill-followup/DESIGN.md`](../../shipped/xray-pill-followup/DESIGN.md) Decision Log (2026-12-07, "moved to the canvas type-scale fix"); `known-text-leaks` `/check-ui` deferred item (1).

## Decisions (2026-12-14, Vijay accepted all recommendations)
- **a. Scale:** allowed canvas font sizes are `9.5, 10, 10.5, 11, 11.5, 12, 12.5, 13` px, plus `30` px (large Tier 4 numerals). Hard floor `9.5` px.
- **b. Tiering:** not checked yet. The test checks set membership and the floor only.
- **c. Existing violations:** frozen in a baseline file that may only shrink. Each one becomes its own later fix.
- **d. Computed sizes:** template-string fonts (`` ctx.font = `...${x}px` ``) and fonts set from variables are skipped for now.

## Goal
`npm test` fails when new canvas text uses a font size outside the agreed scale.

## Background & evidence
Canvas fonts are set as `<something>.font = '<weight> <size>px <family>'` across `ts/`. On `4c3bae1` a scan with the regex `/\.font\s*=\s*(['"])([^'"\n]*?)\1/g` finds 62 literal sites with a `px` size; 6 are off the scale:
- `ts/render/episodes/cetaceanPack.ts`: `9px` ×1
- `ts/render/episodes/sensoryReef.ts`: `9px` ×1, `9.2px` ×1, `9.6px` ×1, `8.8px` ×1, `8.6px` ×1

## Allowed files
1. New `tests/canvas-type-scale.test.ts`.
2. New `tests/fixtures/canvas-font-baseline.json`, exactly:
   `{ "ts/render/episodes/cetaceanPack.ts": { "9px": 1 }, "ts/render/episodes/sensoryReef.ts": { "9px": 1, "9.2px": 1, "9.6px": 1, "8.8px": 1, "8.6px": 1 } }`

## Failing test first
`tests/canvas-type-scale.test.ts` (`node:test`, `node:assert/strict`, `node:fs`, `node:path`; resolve the repo root the same way `tests/standards-sync.test.ts` does):
1. Walk every `.ts` file under `ts/` (recursive). Use forward-slash relative paths like `ts/render/x.ts` as keys.
2. Apply the regex above; skip matches with no `(\d+(?:\.\d+)?)px`. Count per file per size string (`"9px"`).
3. Assert at least 50 literal sites were found (guards against a broken regex silently passing).
4. For each off-scale size in each file: `count <= baseline[file]?.[size] ?? 0`, with a message naming the file, the size and the allowed set.
5. Assert every baseline entry still has `count >= 1`. A fixed site must be removed from the baseline, so the list only shrinks.

Write the test first without the JSON file: it must fail (missing baseline / 6 violations). Then add the JSON and see it pass.

## Acceptance
```bash
npm run build:tests && node --test dist-test/tests/canvas-type-scale.test.js
npm run typecheck && npm test
```

## Out of scope
Changing any font size in `ts/` (each baseline entry is a later fix), template-string or variable fonts, tier mapping, and editing `rules/standards/canvas-callouts-spec.md` (adding the scale to the standard is a separate change by a bigger model, because of the Living Directory Rule in `AGENTS.md`).

## Stop-and-ask triggers
- The scan finds a different set of off-scale sites than the 6 listed (code changed since `4c3bae1`): report the list, don't edit the baseline to match silently.
- Fewer than 50 literal sites found.
- Any need to touch a file outside the two above.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm test` | PASS (489/489) | 2026-12-14 | all suites green, 2 new test cases |
| `/check-code 20261214 plans/fixes/micro/canvas-type-scale-guard` | PASS | 2026-12-14 | Reviewed 5903d33; guard proven: fails without baseline (6 sites), flags a new 8 px font and a stale entry; Must-Fix: 0; deferred: duplicated scan loop (see `test-helpers`), redundant `num === 30`, one-line baseline JSON |
| `/check-ui` | N/A — test-only, nothing shipped changes | | |
