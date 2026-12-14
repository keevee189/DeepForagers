# Fix Spec: Hydrothermal Vents Opening Camera Framing (`hydrothermal-opening-framing`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` (or `plans/features/<id>/DESIGN.md`) with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in the active folder after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/` or `plans/features/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-13 | Vijay: "lets quickly take care of it in a new dev branch" |
| 2a — Build & Polish | Approved | 2026-12-13 | Vijay: "2a approved" |
| 2b — Checkpoint & Review | PASS | 2026-12-13 | Commit (`fix(hydrothermal-opening-framing): implemented`): `59d1cf1` → `4c8b695`; `/check-code` PASS, `/check-ui` PASS |
| Archived | Archived | 2026-12-13 | Vijay: "verfied, archive the fix" |

- **Track:** `Track B — Visual / Simulation / Retrofit`
- **Governing standards (if Track B):** [`episode-pacing-and-continuity-spec.md`](../../../rules/standards/episode-pacing-and-continuity-spec.md), [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md)

## 1. Problem & Root Cause
In `hydrothermal` (Ocean Vents episode), the first 10–15 seconds show mostly empty dark water above the sulfide chimneys:
- `ts/simEngine.ts:1288-1308` sets `seafloorDepth = 2400`, starts the hero at `depth = 2240` (160 m above the seafloor), and initializes `cameraDepth = 2320`.
- `stepEpisodeCamera()` (`ts/simEngine.ts:6118-6120`) computes `Math.min(2360, Math.max(2280, w.depth + 14))`, so while `w.depth` is `2240 m` at start, `cameraDepth` clamps to `2280 m` (120 m above the seafloor).
- At `4.5 px/m`, `2400 - 2280 = 120 m` places the seafloor `540 px` below viewport center—off-screen on `412 px` landscape phones and behind the story dock on `800 px` desktop—until the diver descends ~10–15 s later.

## 2. Proposed Fix & Files Touched
- Start `hydrothermal` with a lower opening `cameraDepth` (or a quick 2–3 s pan down from `2315 m → 2350 m`) and closer hero starting depth (`~2315–2325 m`) so the glowing sulfide chimneys and volcanic rift crack are visible above the story dock from the opening seconds across desktop, portrait, and landscape phone viewports.
- **Files touched:** `ts/simEngine.ts` (initial `hydrothermal` state & `stepEpisodeCamera`), `ts/render/episodes/polarAbyssal.ts` (anchor chimney bases deeper into the volcanic seabed ridge), `tests/simulation.test.ts` (opening framing / camera depth invariant).

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
`N/A — pure simulation camera framing; no UI, routing, or overlay state changes.`

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Applicable `rules/standards/*.md` invariants:** $C^0$ camera continuity across Chapter 1 → Chapter 2 transition (no depth jump), `state.time` ambient motion preserved, canvas callouts clear HUD on desktop and mobile.
- [x] **Factual claims & telemetry:** N/A — no new copy or scientific numbers (`2,400 m` seafloor depth unchanged).

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS (458/458) | 2026-12-13 | Added `Hydrothermal opening camera framing` unit test |
| Live browser check (`1280×800`, `390×844`, `915×412` on `?episode=hydrothermal`) | PASS | 2026-12-13 | Chimneys, rift floor, plumes, and Yeti crabs cleanly framed within ~2.2 s across all 3 viewports; 0 console/network errors |
| Local checkpoint commit (`fix(hydrothermal-opening-framing): implemented`) | `59d1cf1` → `4c8b695` | 2026-12-13 | Clean git tree before review |
| `/check-code 20261213 plans/fixes/hydrothermal-opening-framing` | PASS | 2026-12-13 | Reviewed `59d1cf1`, fixes verified at `4c8b695`; deferred: none |
| `/check-ui plans/fixes/hydrothermal-opening-framing 20261213 http://localhost:8123` | PASS | 2026-12-13 | Reviewed `59d1cf1`, fixes verified at `4c8b695` (`1280×800`, `390×844`, `915×412`; 0 network errors); deferred: none |
