# Micro-Spec: A smoke test for the manta's spotlight badge (`manta-spotlight-badge-smoke-test`)
- **Status:** Abandoned — 2026-12-24, Vijay: *"Rest you can "let them go""*. An extra test only.
- **Suitability:** needs bigger model — a browser test in `tests/ui/smoke.ui.ts`
- **Track:** Test-only
- **Source:** `manta-spotlight-badge-covers-cards /check-code 2026-12-23 (Should-Fix S1)`, in the bug run `20261223-bugs-1`; caused by that fix, which added the untested lines
- **Player impact:** not a bug

## Goal
An automated test fails if the renderer stops keeping the manta's badges off the telemetry card and the close-up.

## Background & evidence
- `ts/renderer.ts`, `_drawPhenomenonSpotlight`: one line adds `mantaSpotlightExclusions` to the badge's obstacles, another leaves out a badge that does not fit (`fits: false`). If either is removed, every unit test stays green.
- The repo has no harness that builds `OceanRenderer`, so a unit test would need a new one. Suggested by the review: a small case in `tests/ui/smoke.ui.ts`, when that file is next touched.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| `/check-code <base-branch> plans/fixes/micro/manta-spotlight-badge-smoke-test` | | | |
| `/check-ui` | | | |
