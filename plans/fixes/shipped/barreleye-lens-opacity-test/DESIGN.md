# Micro-Spec: A test for the hidden Emerald Lens picture (`barreleye-lens-opacity-test`)
- **Status:** Implemented (2026-12-24), built and reviewed in [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md)
- **Suitability:** local model
- **Track:** Test-only
- **Source:** `barreleye-lens-compact /check-code 2026-12-23 (Should-Fix S1)`, in the bug run `20261223-bugs-2`; caused by that fix, which added the untested condition
- **Player impact:** not a bug
- **Attached to:** `quick-fixes-20261224`

## Goal
An automated test fails if badges and pop-ups are kept clear of an Emerald Lens picture that is hidden.

## Background & evidence
- `drawBarreleyeEpisode` (`ts/render/episodes/sensoryReef/barreleyeThief.ts`, section 5) reports the picture's box only while its opacity is over 0.1. Without that condition every test stays green. The condition itself works.
- Suggested by the review: in the `barreleye-lens-compact` test in `tests/sim-hud-xray.test.ts`, also draw at `390×844` with X-Ray 0.08 and expect no box for the picture.
- `barreleye-dome-label-clearance` changes the same condition and test, so look at both again once it is in.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-24 | 680 of 680, as part of [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md) |
| `/check-code 20261223` | PASS | 2026-12-24 | As part of [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md): reviewed 46c1fd8, fixes verified at 54fe401 |
| `/check-ui plans/fixes/quick-fixes-20261224 20261223 http://localhost:8124` | PASS | 2026-12-24 | As part of [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md): reviewed 46c1fd8, fixes verified at 0cd5a8c |
