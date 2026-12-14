# Micro-Spec: Smaller "Emerald Lens" inset on phones (`barreleye-lens-compact`)
- **Status:** Approved — Vijay, 2026-12-14: "fix spec approved for specs-2"
- **Suitability:** local-ok — extract one pure geometry helper, change one radius on compact viewports; table-driven test.
- **Track:** B (Visual) — `canvas-callouts-spec.md` §2 (Tier 4 content may shrink on compact viewports)
- **Source:** [`plans/weekly_checks/20261207/report.md`](../../../weekly_checks/20261207/report.md) Must-Fix 3 (second half). Still open on `19cb474`.

## Goal
On phones (`isCompactCanvas(w)`, `w ≤ 640`) the barreleye "THROUGH THE EMERALD LENS" picture-in-picture inset uses radius 56 instead of 74.

## Background & evidence
`drawBarreleyeEpisode` in `ts/render/episodes/sensoryReef.ts:519-525` (section "5. X-Ray Circular … Split PiP Inset"): `const r = 74;` unconditionally, then `cx` / `globeClearCy` / `cy` from the viewport. At 390×844 a 148 px disc covers about 38 % of the width and sits on `FLUID SHIELD DOME` and the `GIMBAL LOCK` badge. `isCompactCanvas` is already imported from `../hudLayout.js` in this file.

## Allowed files
1. `ts/render/episodes/sensoryReef.ts`: add, above `drawBarreleyeEpisode`:
   ```ts
   /** Screen geometry of the barreleye "Through the Emerald Lens" X-Ray inset. */
   export function barreleyeLensGeometry(viewportWidth: number, viewportHeight: number): { cx: number; cy: number; r: number }
   ```
   It returns `r = isCompactCanvas(viewportWidth, viewportHeight) ? 56 : 74`, and `cx`, `cy` computed by the three existing lines unchanged (they already use `r`). In the drawer, replace those lines with `const { cx, cy, r } = barreleyeLensGeometry(viewportWidth, viewportHeight);`.
2. New `tests/barreleye-lens.test.ts`.

## Failing test first
`tests/barreleye-lens.test.ts` imports `barreleyeLensGeometry` from `../ts/render/episodes/sensoryReef.js` and asserts:
- `r === 74` at 1280×800 and `r === 56` at 390×844;
- desktop `cx` and `cy` at 1280×800 equal today's values (compute them by hand from the three lines: no visual change on desktop);
- at 390×844 the disc stays inside the viewport (`cx - r ≥ 0`, `cx + r ≤ 390`, `cy + r + 18 ≤ 844` for the caption).
Fails today: the export does not exist. Record the failing run in your summary.

## Acceptance
```bash
npm run build:tests && node --test dist-test/tests/barreleye-lens.test.js
npm run typecheck && npm test
```

## Out of scope
Inset contents (split view, caption text and font), the dome label and badge overlap (card `barreleye-dome-label-clearance`), adding the inset to exclusions.

## Stop-and-ask triggers
- `isCompactCanvas` is not imported in the file, or the three geometry lines differ from the ones quoted.
- Anything inside the inset is drawn with hard-coded offsets that assume `r = 74` (list them; don't rescale them by guesswork).

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm test` | | | |
| Visual check `?episode=barreleye_thief&chapter=3&xray=1` at 390×844 and 1280×800 (bigger model) | | | |
| `/check-code <base-branch> plans/fixes/micro/barreleye-lens-compact` | | | |
