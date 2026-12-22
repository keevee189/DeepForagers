# Micro-Spec: Smaller "Emerald Lens" inset on phones (`barreleye-lens-compact`)
- **Status:** Needs decision — re-checked 2026-12-19: the radius change as approved would clip the inset's own labels (see *Re-check 2026-12-19*). Was Approved — Vijay, 2026-12-14: "fix spec approved for specs-2".
- **Suitability:** needs bigger model until the decision below is made (visual placement judgment). Pulled from the local-agent benchmark.
- **Track:** B (Visual) — `canvas-callouts-spec.md` §2 (Tier 4 content may shrink on compact viewports)
- **Source:** [`plans/weekly_checks/20261207/report.md`](../../../weekly_checks/20261207/report.md) Must-Fix 3 (second half). Still open on `19cb474`.
- **Player impact:** blocked · on opening · stays · some players

## Re-check 2026-12-19 (at `8374bfb`)
- **Still reproduces.** Screenshot at 390×844, `?test=true&episode=barreleye_thief&chapter=3&xray=1`: the Emerald Lens disc sits on `FLUID SHIELD DOME` (the label reads "FLUID SHIELD DO"). Desktop 1280×800 is clean.
- **Paths moved:** the drawer is now `ts/render/episodes/sensoryReef/barreleyeThief.ts` (`drawBarreleyeEpisode` at `:37`; inset at `:471-560`, the three geometry lines at `:473-476`). `ts/render/episodes/sensoryReef.ts` is now a 6-line barrel.
- **`isCompactCanvas` is not imported** in `barreleyeThief.ts` (stop-and-ask trigger 1). It lives in `ts/render/hudLayout.ts:98`, so the import is `../../hudLayout.js`.
- **The inset contents assume `r = 74`** (stop-and-ask trigger 2): the two eye ellipses at `cx ± 18, cy - 24`, the stalks to `cy + 34`, and the `475nm` / `FILTER` labels at `(cx - 54, cy + 52)` / `(cx + 10, cy + 52)`, all inside a clip of radius `r - 2`. At `r = 56` the clip half-width at `y = +52` is about 19 px, so both labels would be cut away.
- **`r = 56` alone probably does not clear the label:** the disc's left edge only moves from x≈218 to x≈232 at the same `cy`.

**Options (Vijay to pick):**
1. **Move the inset on phones (recommended):** keep `r = 74` and its contents; on `isCompactCanvas` place it bottom-right, just above the Story Dock (≈ `cy = h - dockInset - 26 - r`), where the 390×844 frame is empty below the fish. No font changes.
2. **Shrink everything:** scale the clipped interior by `r / 74` with `r = 62`, so inner labels land at 11.5 × 62/74 ≈ 9.6 px (just above the 9.5 px floor). Clears less.
3. **Hide the inset on phones:** the main canvas already shows the green filter cone.

## Goal
On phones (`isCompactCanvas(w)`, `w ≤ 640`) the barreleye "THROUGH THE EMERALD LENS" picture-in-picture inset uses radius 56 instead of 74.

## Background & evidence
`drawBarreleyeEpisode` in `ts/render/episodes/sensoryReef.ts:519-525` *(as of `19cb474`; now `sensoryReef/barreleyeThief.ts:473-476`, see Re-check)* (section "5. X-Ray Circular … Split PiP Inset"): `const r = 74;` unconditionally, then `cx` / `globeClearCy` / `cy` from the viewport. At 390×844 a 148 px disc covers about 38 % of the width and sits on `FLUID SHIELD DOME` and the `GIMBAL LOCK` badge. `isCompactCanvas` is already imported from `../hudLayout.js` in this file.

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
