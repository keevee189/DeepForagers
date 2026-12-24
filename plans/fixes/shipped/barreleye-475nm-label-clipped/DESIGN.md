# Micro-Spec: The "475nm" label is cut off at the edge of the Emerald Lens picture (`barreleye-475nm-label-clipped`)
- **Status:** Implemented (2026-12-24), built and reviewed in [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md)
- **Suitability:** needs bigger model — the result needs a look on screen
- **Track:** B (Visual)
- **Source:** found while preparing `barreleye-lens-compact`, 2026-12-23, and seen again in its `/check-ui` (not counted), in the bug run `20261223-bugs-2`; was there before, not caused by that fix
- **Player impact:** looks wrong · on opening · stays · some players
- **Attached to:** `quick-fixes-20261224`

## Goal
`475nm` can be seen whole inside the round Emerald Lens picture on every screen.

## Background & evidence
- With X-Ray on, the left tip of the "4" is cut off by the edge of the disc on landscape phones, tablets and desktop (`/?episode=barreleye_thief&chapter=3&xray=1&test=true`). The word can still be read. Upright phones are fine since `barreleye-lens-compact`.
- **Cause:** `drawBarreleyeEpisode` (`ts/render/episodes/sensoryReef/barreleyeThief.ts`, section 5) draws the label from `cx - 54`, 52 px below the centre of a disc with radius 74. The disc is only about 52 px wide to the left at that height.
- No picture yet. **Likely fix, not tried:** start the label a few pixels further right. The numbers are also in the test *"keeps the Emerald Lens inset off the barreleye on upright phones (barreleye-lens-compact)"* in `tests/sim-hud-xray.test.ts`.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-24 | 680 of 680, as part of [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md) |
| `/check-code 20261223` | PASS | 2026-12-24 | As part of [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md): reviewed 46c1fd8, fixes verified at 54fe401 |
| `/check-ui plans/fixes/quick-fixes-20261224 20261223 http://localhost:8124` | PASS | 2026-12-24 | As part of [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md): reviewed 46c1fd8, fixes verified at 0cd5a8c |
