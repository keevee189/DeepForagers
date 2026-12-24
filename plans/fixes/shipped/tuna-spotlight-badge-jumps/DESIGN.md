# Micro-Spec: The tuna's spotlight badge jumps between places (`tuna-spotlight-badge-jumps`)
- **Status:** Implemented (2026-12-24), built and reviewed in [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md)
- **Suitability:** needs bigger model — `placeSpotlightBadge` is shared by every episode and dive
- **Track:** B (Visual) — `canvas-callouts-spec.md` §2
- **Source:** `manta-spotlight-badge-covers-cards /check-ui 2026-12-23` (seen, not counted), in the bug run `20261223-bugs-1`; was there before: the base build does the same
- **Player impact:** looks wrong · on opening · stays · everyone
- **Attached to:** `quick-fixes-20261224`

## Goal
While a spotlight shows, its badge keeps its place or moves smoothly.

## Background & evidence
- Bluefin tuna dive, `390×844`, X-Ray on (`/?diver=bluefin_tuna&xray=1&test=true`, first 40 s): the "Prey Capture Struggle" badge changes place 4 to 7 times per show, while its ring moves away. The same count with and without the manta fix.
- **Likely cause, not confirmed:** `placeSpotlightBadge` (`ts/render/hudLayout.ts`) works out the place anew for every frame and does not remember the last one.
- Not seen at `1280×800`. Other dives were not checked for this.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-24 | 680 of 680, as part of [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md) |
| `/check-code 20261223` | PASS | 2026-12-24 | As part of [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md): reviewed 46c1fd8, fixes verified at 54fe401 |
| `/check-ui plans/fixes/quick-fixes-20261224 20261223 http://localhost:8124` | PASS | 2026-12-24 | As part of [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md): reviewed 46c1fd8, fixes verified at 0cd5a8c |
