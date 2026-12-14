# Fix Spec: Procedural Spine Kinematics & X-Ray Coupling — Wave B (`hero-25d-v2-wave-b`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` (or `plans/features/<id>/DESIGN.md`) with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in the active folder after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/` or `plans/features/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-13 | *"Ok. Fix spec approved"* — Scoped to shared `ts/render/spine25d.ts` + Sperm Whale (`whale`) and Elephant Seal (`seal`) on branch `20261213-hero-25d-v2-wave-b`. |
| 2a — Build & Polish | Done | 2026-12-13 | Implemented `ts/render/spine25d.ts` + Sperm Whale & Elephant Seal wiring; tuned cetacean wavelength/damping on live feedback (*"definitely more natural. ready for review"*). |
| 2b — Checkpoint & Review | Done | 2026-12-14 | Commit (`fix(hero-25d-v2-wave-b): implemented`): `b83fc0a`; `/check-code` & `/check-ui` both `PASS`. |
| Archived | Done | 2026-12-14 | *"verified archive the fix"* — Moved to `plans/fixes/shipped/hero-25d-v2-wave-b/`. |

- **Track:** `Track B — Visual / Simulation / Retrofit`
- **Governing standards (if Track B):** [`dimensional-rendering-spec.md`](../../../rules/standards/dimensional-rendering-spec.md), [`x-ray-spec.md`](../../../rules/standards/x-ray-spec.md), [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md), [`episode-pacing-and-continuity-spec.md`](../../../rules/standards/episode-pacing-and-continuity-spec.md)

---

## 1. Problem & Root Cause

In [`hero-25d-v2`](../shipped/hero-25d-v2/DESIGN.md), Wave A + Item 1b added turn-rate roll banking, local-space skin grain, pitch-aware rim lighting, bioluminescent bounce, Voronoi caustics, seafloor contact shadows, and spring-damper prey appendages. However, the **primary diver torsos** (`drawSpermWhale` at `ts/render/divers.ts:502` and `drawElephantSeal` at `ts/render/divers.ts:1044`) still draw their main hull as a rigid local-space path with a single pivot hinge at the rear peduncle/hind-flippers.

During sharp dive pitch transitions (`FLUKING`, `HUNTING`, `REPOSITIONING`) and sustained cruising strokes, a single rear hinge makes the torso read stiffer than the surrounding 2.5D water column and dynamic prey.

At the same time, naive full-body sine-wave skinning introduces two hazards:
1. **Biomechanical distortion:** A bull Sperm Whale (`~17 m`) has a rigid anterior spermaceti/thoracic region (front `~55–60%`), flexing primarily through the lumbar/peduncle region and curving gently into turns. An Elephant Seal swims via lateral pelvic sweep rather than vertical dolphin undulations. Rigid-bodied divers (`penguin`, `leatherback`) must not receive torso spine waves at all.
2. **X-Ray & callout drift:** Every diver's X-Ray glass shell, skeleton, internal organs, `projectDiverPoint` pill anchors (`ts/render/divers.ts:140`), and `SpotlightAnchor` dots assume rigid `(lx, ly)` local coordinates. Deforming only the outer skin would cause organs and callout leader dots to drift outside the body in X-Ray mode.

---

## 2. Proposed Fix & Files Touched

### Design Approach: Shared `SpineField` (`12–14` nodes) + `sampleSpine(spine, lx, ly)`
Rather than discarding the hand-crafted anatomical silhouettes (spermaceti head, overhanging bull proboscis, jawline, scars), build a lightweight shared spine kinematics module **`ts/render/spine25d.ts`** that evaluates a `12`-node spine chain in local diver space and exposes a single pure coordinate warp `sampleSpine(spine, lx, ly) -> { x, y, tangentRad }`:

1. **Species-accurate stiffness profile (`SpineProfile`):**
   - **Cetacean (`whale`):** Anterior `55%` (`lx > -12`) is stiff (`amp = 0` for swimming wave; gentle `turnCurvature` arc during pitch changes so the whole body curves smoothly into turns). Posterior `45%` (`lx <= -12` through peduncle/fluke) ramps smoothly with a traveling dorsoventral wave (`C^1` continuous Hermite/smoothstep ramp).
   - **Phocid (`seal`):** Anterior chest/neck (`lx > -6`) stays grounded with subtle turn-arc bend; posterior lumbar/pelvic region (`lx <= -6`) applies subtle lateral-foreshortening/torsion cues + gentle pelvic sweep synchronized with the hind flippers.
   - **Rigid / Exempt:** `penguin` and `leatherback` keep identity `sampleSpine` (no torso bend).
2. **Continuous `state.time` motion & $C^0$ chapter continuity:**
   - Spine wave phase advances smoothly from `state.time` / `whale.swimPhase` and turn curvature derives from the already-smoothed `whale.turnBankRad` / angular velocity (`ts/renderer.ts`), guaranteeing zero boundary blips across chapter jumps.
3. **Single-Source X-Ray & Callout Alignment (`sampleSpine`):**
   - Route `projectDiverPoint` (`ts/render/divers.ts:140`) through an optional active `SpineState` (or compute `sampleSpine` from the diver's `SpineState`) so X-Ray organ pill anchors, mouth/prey capture coordinates (`ts/renderer.ts:2458`), and `SpotlightAnchor` dots (`ts/renderer.ts:263`) track the exact deformed spine.
   - Route the diver's outer skin contour (subdivided along `lx` segments), dorsal caustics clip, skin grain clip, articulated vertebrae/ribcage, and internal organs (`drawWhaleOrgans`, `drawSealOrgans`) through the same `sampleSpine(spine, lx, ly)` helper.

### Planned Files to Touch
- `ts/render/spine25d.ts` *(new)* — Pure `SpineConfig`, `SpineNode[]` (`12–14` nodes), `buildDiverSpine(...)`, and `sampleSpine(spine, lx, ly)` evaluator (zero per-frame heap allocations when reusing a scratch buffer or small fixed array).
- `ts/types.ts` — Optional `spineState` / `turnCurvature` fields on `HeroState` if needed across renderer + `projectDiverPoint`.
- `ts/render/divers.ts` — Wire `sampleSpine` into `projectDiverPoint`, `drawSpermWhale` (contour, vertebrae, organs, caustics/grain clip), and `drawElephantSeal` (contour, vertebrae, organs).
- `ts/renderer.ts` — Update smoothed turn curvature on `HeroState` and pass to `projectDiverPoint` / diver draw calls.
- `tests/spine25d.test.ts` *(new)* — Unit tests verifying:
  - Rigid anterior invariance (`sampleSpine` anterior nose/chest stiffness),
  - $C^0$ / smoothstep continuity across the thoracic-to-lumbar transition,
  - X-Ray coupling invariant (`sampleSpine` applied to organ anchors matches deformed skin centerline at the same `lx`),
  - Zero-bend identity for rigid species.

---

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
`N/A — Pure visual/kinematic rendering enhancement in ts/render/ and ts/renderer.ts; no routing, URL state, or UI overlay changes.`

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Applicable `rules/standards/*.md` invariants:**
  - `dimensional-rendering-spec.md`: Smooth spine flexion preserves 2.5D shading, local-space skin grain, and zero live `ctx.filter` blur.
  - `x-ray-spec.md`: X-Ray glass shell, vertebrae, organs, and `1 - 0.74 * xa` skin fade stay locked to the deformed spine via `sampleSpine(s)`.
  - `canvas-callouts-spec.md`: `projectDiverPoint` uses `sampleSpine` so all X-Ray pill anchors and `SpotlightAnchor` dots remain inside the deformed silhouette.
  - `episode-pacing-and-continuity-spec.md`: Wave phase driven by continuous `state.time` / smoothed angular velocity; $C^0$ continuous across all chapter boundaries.
- [x] **Factual claims & telemetry:** No new copy, narration, or numerical telemetry claims added; locomotion profiles match cetacean (dorsoventral lumbar/peduncle) and phocid (posterior pelvic) biomechanics.

---

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-13 | 465/465 tests passed across 68 suites (includes 5 new `tests/spine25d.test.ts` cases + `pwa.test.ts`). |
| Live browser check (`1280×800` & `390×844`) | PASS | 2026-12-13 | Verified `whale` & `seal` normal + X-Ray (`X`) modes on `1280×800` and `390×844`; zero console/page errors. |
| Local checkpoint commit (`fix(hero-25d-v2-wave-b): implemented`) | Done | 2026-12-14 | `b83fc0a` (clean git tree before review) |
| `/check-code 20261213` | PASS | 2026-12-14 | Reviewed `b83fc0a`; Must-Fix: 0; deferred: none |
| `/check-ui plans/fixes/hero-25d-v2-wave-b 20261213 http://127.0.0.1:8126` | PASS | 2026-12-14 | Reviewed `b83fc0a` (built from `b83fc0a`); Must-Fix: 0; deferred: none |
