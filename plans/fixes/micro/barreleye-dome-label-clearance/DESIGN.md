# Micro-Spec: Barreleye dome label vs. Gimbal badge (`barreleye-dome-label-clearance`)
- **Status:** Approved — Vijay, 2026-12-14: "fix spec approved for specs-2"
- **Suitability:** needs bigger model — the label is drawn in hero-local, inspect-zoomed coordinates, so turning it into a screen rect for exclusions needs judgment, and the badge placement is shared code.
- **Track:** B (Visual) — `canvas-callouts-spec.md` §2 (Tier 3 badges never overlap Tier 1/2 labels)
- **Source:** [`plans/weekly_checks/20261207/report.md`](../../../weekly_checks/20261207/report.md) Must-Fix 3 (first half). Still open on `19cb474`.
- **Player impact:** blocked · on opening · clears itself · everyone · with barreleye-lens-compact

## Re-check 2026-12-19 (at `8374bfb`)
Paths moved: the labels are drawn in `ts/render/episodes/sensoryReef/barreleyeThief.ts:440-466` (`domeLabelY` / `pitchLabelY` at `:449-450`); `getEpisodeCanvasExclusions` is now `ts/episodes/canvasExclusions.ts:17` (still no `barreleye_thief` branch; `ts/episodes.ts` is a 39-line barrel); `placeSpotlightBadge` is still in `ts/render/hudLayout.ts`. At 390×844 the visible clash today is the Emerald Lens inset over the dome label (see `barreleye-lens-compact`, now Needs decision); the badge was not on screen in the 6 s sample. Allowed files below now mean `canvasExclusions.ts` and `barreleyeThief.ts`.

## Goal
In `barreleye_thief` chapter 3 the `GIMBAL LOCK 90° → 0°!` spotlight badge never covers the `FLUID SHIELD DOME` X-Ray label, at 1280×800 and 390×844.

## Background & evidence
- `drawBarreleyeEpisode`, `ts/render/episodes/sensoryReef.ts:495-513`: `FLUID SHIELD DOME` and the `EYE PITCH …` label are drawn at local `(18, domeLabelY)` / `(18, pitchLabelY)` inside the hero transform, scaled by `inv = 1 / heroInspect.s`.
- `getEpisodeCanvasExclusions` (`ts/episodes.ts:9860`) has no `barreleye_thief` branch, so badge and pill placement do not know about either label or the Emerald Lens inset.
- Badge placement is `placeSpotlightBadge` (`ts/render/hudLayout.ts`).

## Proposed direction (to confirm before building)
Add a pure `barreleyeLabelRects(ep, w, h)` that projects the two label boxes (and the lens disc's bounding box from `barreleyeLensGeometry`, once that card lands) to screen space with the same transform the drawer uses, return them from `getEpisodeCanvasExclusions` for `barreleye_thief`, and check that `placeSpotlightBadge` honours those exclusions. Test: at the chapter 3 seek, the placed badge rect does not intersect the dome label rect at both viewports.

## Allowed files
`ts/episodes.ts`, `ts/render/episodes/sensoryReef.ts`, a new test. Touching `ts/render/hudLayout.ts` (`placeSpotlightBadge`) is a stop-and-ask: it is shared by every episode.

## Acceptance
```bash
npm run typecheck && npm run build && npm test
```
Plus a live check of `?episode=barreleye_thief&chapter=3&xray=1` at both viewports, on the builder's own port.

## Depends on
`barreleye-lens-compact` (it provides `barreleyeLensGeometry`).

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| `/check-code <base-branch> plans/fixes/micro/barreleye-dome-label-clearance` | | | |
| `/check-ui plans/fixes/micro/barreleye-dome-label-clearance <base-branch> <url>` | | | |
