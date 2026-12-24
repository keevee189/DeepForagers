# Micro-Spec: A direct test for the boxes along a tilted label (`barreleye-label-boxes-test`)
- **Status:** Implemented (2026-12-24), built and reviewed in [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md)
- **Suitability:** local model
- **Track:** Test-only
- **Source:** `barreleye-dome-label-clearance /check-code 2026-12-23 (Should-Fix S1)`, in the bug run `20261223-bugs-2`; caused by that fix, which added the function
- **Player impact:** not a bug
- **Attached to:** `quick-fixes-20261224`

## Goal
An automated test fails if `tiltedLabelRects` puts one big box around a tilted label instead of several small ones along its letters.

## Background & evidence
- `tiltedLabelRects` (`ts/render/episodesShared.ts`) can be changed to one box per label and every test in `tests/sim-hud-xray.test.ts` stays green. With one box, two badges are left out for part of the time at `320×568`.
- Suggested by the review: one box at angle 0, several at -0.73, and the empty corners of the label's outer box not covered.
- `barreleye-lens-opacity-test` is about the same test file: do both together.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-24 | 680 of 680, as part of [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md) |
| `/check-code 20261223` | PASS | 2026-12-24 | As part of [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md): reviewed 46c1fd8, fixes verified at 54fe401 |
| `/check-ui plans/fixes/quick-fixes-20261224 20261223 http://localhost:8124` | PASS | 2026-12-24 | As part of [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md): reviewed 46c1fd8, fixes verified at 0cd5a8c |
