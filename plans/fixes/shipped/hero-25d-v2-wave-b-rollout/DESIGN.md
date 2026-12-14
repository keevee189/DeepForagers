# Fix Spec: Procedural Spine Kinematics Rollout — Remaining Swimming Divers (`hero-25d-v2-wave-b-rollout`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` (or `plans/features/<id>/DESIGN.md`) with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in the active folder after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/` or `plans/features/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-13 | *"fix spec approved"* — Scoped to `weddell_seal`, `narwhal`, `beaked_whale`, `bluefin_tuna` on branch `20261213-hero-25d-v2-wave-b-rollout`. |
| 2a — Build & Polish | Done | 2026-12-13 | Implemented `weddell`, `narwhal`, `beaked_whale`, `bluefin_tuna` spine rollout; Vijay verified live (*"verified. it looks good."*). |
| 2b — Checkpoint & Review | Done | 2026-12-14 | Commit (`fix(hero-25d-v2-wave-b-rollout): implemented`): `fa3b2cb`; `/check-code` & `/check-ui` both `PASS`. |
| Archived | Done | 2026-12-14 | *"verified archive the fix"* — Moved to `plans/fixes/shipped/hero-25d-v2-wave-b-rollout/`. |

- **Track:** `Track B — Visual / Simulation / Retrofit`
- **Governing standards (if Track B):** [`dimensional-rendering-spec.md`](../../../rules/standards/dimensional-rendering-spec.md), [`x-ray-spec.md`](../../../rules/standards/x-ray-spec.md), [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md), [`episode-pacing-and-continuity-spec.md`](../../../rules/standards/episode-pacing-and-continuity-spec.md)

---

## 1. Problem & Root Cause

[`hero-25d-v2-wave-b`](../shipped/hero-25d-v2-wave-b/DESIGN.md) built the shared 12-node procedural spine engine (`ts/render/spine25d.ts`) and proved it on **Bull Sperm Whale (`whale`)** and **Southern Elephant Seal (`seal`)** with unified `sampleSpine(spine, lx, ly)` X-Ray and callout coupling.

The remaining 4 swimming Hero Divers in `ts/render/divers.ts` still return `active: false` from `buildDiverSpine` and draw rigid local-space hulls with single rear hinges:
1. **Weddell Seal (`weddell_seal`)** — `drawWeddellSeal` (`ts/render/divers.ts:1564`)
2. **Arctic Narwhal (`narwhal`)** — `drawNarwhal` (`ts/render/divers.ts:2007`)
3. **Cuvier's Beaked Whale (`beaked_whale`)** — `drawBeakedWhale` (`ts/render/divers.ts:3573`)
4. **Atlantic Bluefin Tuna (`bluefin_tuna`)** — `drawBluefinTuna` (`ts/render/divers.ts:4132`)

*(Rigid-bodied divers **`penguin`** and **`leatherback`** remain intentionally exempt with identity `sampleSpine`.)*

---

## 2. Proposed Fix & Files Touched

Extend `SPINE_PROFILES` in `ts/render/spine25d.ts` with species-accurate biomechanical parameters for each of the 4 remaining swimming Hero Divers, and wire `sampleSpine` / `spineMoveTo` / `spineQuadTo` / `spineCubicTo` / `spineLineTo` into their skin, caustics/grain clips, rear propulsion hinges, X-Ray glass shells, organs, and `projectDiverPoint` label anchors:

1. **Weddell Seal (`weddell_seal`) — Phocid profile:**
   - Grounded anterior chest/head; subtle posterior pelvic sweep (`waveAmpPx ~ 2.6`, `waveFreqSpatial ~ 0.018`, `turnArcPx ~ 5.5`) synchronized with hind flippers; zeroed when sleeping.
   - Wire `drawWeddellSeal`, `drawWeddellOrgans`, and `drawWeddellOrganLabels`.
2. **Arctic Narwhal (`narwhal`) — Cetacean profile:**
   - Rigid anterior skull, spiral tusk, and thorax; long-wavelength lumbar/peduncle C-arc (`waveAmpPx ~ 3.4`, `waveFreqSpatial ~ 0.016`, `turnArcPx ~ 6.5`), unified peduncle/fluke wave (`0.55×` damped fluke rotation), zeroed during vertical sleep.
   - Wire `drawNarwhal`, `drawNarwhalOrgans`, and `drawNarwhalOrganLabels`.
3. **Cuvier's Beaked Whale (`beaked_whale`) — Cetacean profile:**
   - Rigid anterior rostrum/melon/thorax; long-wavelength lumbar/peduncle C-arc (`waveAmpPx ~ 3.6`, `waveFreqSpatial ~ 0.016`, `turnArcPx ~ 6.8`), unified peduncle/fluke wave (`0.55×` damped fluke rotation).
   - Wire `drawBeakedWhale`, `drawBeakedWhaleOrgans`, and `drawBeakedWhaleOrganLabels` (note: keep `suctionProgress` zoom pivot `mouthPt` in `ts/renderer.ts` aligned via `projectDiverPoint`).
4. **Atlantic Bluefin Tuna (`bluefin_tuna`) — Thunniform profile:**
   - Rigid anterior ~62% fusiform torso/gill/pectoral-groove region; crisp high-efficiency caudal peduncle flexion (`waveAmpPx ~ 3.2`, `waveFreqSpatial ~ 0.018`, `turnArcPx ~ 6.0`) driving the lunate tail fin.
   - Wire `drawBluefinTuna`, `drawBluefinTunaOrgans`, and `drawBluefinTunaOrganLabels`.

### Planned Files to Touch
- `ts/render/spine25d.ts` — Add `weddell_seal`, `narwhal`, `beaked_whale`, and `bluefin_tuna` to `SPINE_PROFILES`.
- `ts/render/divers.ts` — Wire `buildDiverSpine`, `sampleSpine`, and `spine*To` path helpers into `drawWeddellSeal`, `drawNarwhal`, `drawBeakedWhale`, and `drawBluefinTuna` (skin, caustics/grain, X-Ray shell, organs, and organ labels).
- `tests/spine25d.test.ts` — Add unit tests verifying 12-node spine activation, rigid anterior invariance, and $C^0$/tangent continuity for `weddell_seal`, `narwhal`, `beaked_whale`, and `bluefin_tuna` (while `penguin` and `leatherback` remain `active: false`).

---

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
`N/A — Pure visual/kinematic rendering rollout in ts/render/spine25d.ts and ts/render/divers.ts; no routing, URL state, or UI overlay changes.`

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Applicable `rules/standards/*.md` invariants:**
  - `dimensional-rendering-spec.md`: Preserves 2.5D shading, local-space skin grain/caustics, and zero live `ctx.filter` blur.
  - `x-ray-spec.md`: X-Ray glass shell, skeleton, organs, and `1 - 0.74 * xa` skin fade stay locked to the deformed spine via `sampleSpine`.
  - `canvas-callouts-spec.md`: `projectDiverPoint` uses `sampleSpine` so all Tier 1 X-Ray pill anchors and `SpotlightAnchor` dots remain inside the deformed silhouette.
  - `episode-pacing-and-continuity-spec.md`: Wave phase driven by continuous `state.time` / `swimPhase` and smoothed `turnRateRad`; $C^0$ continuous across all chapter boundaries.
- [x] **Factual claims & telemetry:** No new copy, narration, or numerical telemetry claims added; locomotion profiles match phocid (`weddell_seal`), cetacean (`narwhal`, `beaked_whale`), and thunniform (`bluefin_tuna`) biomechanics.

---

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-13 | 466/466 tests passed across 68 suites (includes new rollout tests in `tests/spine25d.test.ts`). |
| Live browser check (`1280×800` & `390×844`) | PASS | 2026-12-13 | Verified `weddell`, `narwhal`, `beaked_whale`, `bluefin_tuna` + `penguin` (exempt) in normal & X-Ray (`X`) modes; zero console/page errors. |
| Local checkpoint commit (`fix(hero-25d-v2-wave-b-rollout): implemented`) | Done | 2026-12-14 | `fa3b2cb` (clean git tree before review) |
| `/check-code 20261213` | PASS | 2026-12-14 | Reviewed `fa3b2cb`; Must-Fix: 0; deferred: none |
| `/check-ui plans/fixes/hero-25d-v2-wave-b-rollout 20261213 http://127.0.0.1:8128` | PASS | 2026-12-14 | Reviewed `fa3b2cb` (built from `fa3b2cb`); Must-Fix: 0; deferred: none |
