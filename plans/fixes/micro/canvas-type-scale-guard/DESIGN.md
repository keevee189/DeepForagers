# Micro-Spec: Canvas type-scale guard test (`canvas-type-scale-guard`)
- **Status:** Needs decision — no agreed canvas type scale exists yet beyond Tier 1 pills.
- **Suitability:** needs bigger model — the scale is a design decision, and a source-scan of ~130 `ctx.font` sites (some templated) needs judgment.
- **Track:** Test-only (guard), feeding the deferred "canvas type-scale fix"
- **Source:** [`plans/fixes/shipped/xray-pill-followup/DESIGN.md`](../../shipped/xray-pill-followup/DESIGN.md) Decision Log (2026-12-07, "moved to the canvas type-scale fix"); `known-text-leaks` `/check-ui` deferred item (1).

## Goal
A test that fails when canvas text is set in a font size outside the agreed scale for its tier.

## What the standard says today (`rules/standards/canvas-callouts-spec.md` §1 table)
- **Tier 1 organ pills:** fixed — `700 12px Nunito` (`W > 640`), `700 11.5px Nunito` (`W ≤ 640`), via `xrayPillMetrics()` in `ts/render/hudLayout.ts:67`. Already single-sourced.
- **Tier 2 environment callouts:** "same dark-navy pill / Nunito typography" — no size given.
- **Tier 3 story-beat badges:** `800 11–13px Nunito / Outfit` — a range, not a scale.
- **Tier 4 telemetry cards:** no size; only "type never goes below its desktop size" on phones (§2 rule 2).

## Evidence (literal `ctx.font = '…px'` strings in `ts/`, 2026-12-14)
`11.5px` ×17, `9.5px` ×16, `12px` ×12, `10px` ×12, `13px` ×11, `11px` ×10, `10.5px` ×8, `12.5px` ×7, `30px` ×2, `9px` ×2, and one each of `9.6 / 9.2 / 8.8 / 8.6px`. About 130 `ctx.font` assignments in all; 10 are template strings with computed sizes, and many use variables, so a regex only sees part of them.

## Questions for Vijay (blocking)
1. **The scale:** which sizes are allowed? A proposal to react to: Tier 1 `12 / 11.5`; Tier 2 `11.5 / 11`; Tier 3 `11–13` in `0.5` steps; Tier 4 labels `9.5–10.5`, values `12–13`; big hero numerals (`30px`) allowed only in Tier 4. Is there a hard floor (e.g. nothing under `9.5px`, which would flag the `8.6–9.2px` sites)?
2. **Tiering:** a scan can't tell which tier a `ctx.font` belongs to. Accept a per-file or per-function allowlist, or require a shared `canvasFont(tier, role, W)` helper first (a refactor, not a micro-spec)?
3. **Existing violations:** fail now and fix in the same change, or start with a frozen baseline allowlist that may only shrink?
4. **Computed sizes:** ignore template-string fonts, or require them to go through the helper?

## Once decided (sketch, to be finalized into a normal card)
- Allowed files: `tests/canvas-type-scale.test.ts` (+ a baseline JSON fixture under `tests/fixtures/` if Q3 = baseline), and the standard's §1 table.
- Failing test first: scan `ts/**/*.ts` for `ctx.font = '…'`/`"…"`, parse `(\d+(\.\d+)?)px`, assert each is in the agreed set or listed in the baseline.
- Acceptance: `npm run build:tests && node --test dist-test/tests/canvas-type-scale.test.js`, then `npm run typecheck && npm run build && npm test`. A new standard rule also needs `tests/standards-sync.test.ts` to stay green (AGENTS.md Living Directory Rule).

## Stop-and-ask triggers
Any build work before the 4 questions above are answered and recorded here.
