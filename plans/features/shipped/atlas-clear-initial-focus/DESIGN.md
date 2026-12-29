# Feature Spec: Center-Outward Clear Initial Focus on Atlas (`atlas-clear-initial-focus`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Feature Spec | Implemented | 2026-12-29 | Vijay: *"yes. go ahead"* (approves `DESIGN.md` as drafted) |
| 2a — Build & Polish | DONE | 2026-12-29 | Vijay: *"sure. it is ok. i approve."* |
| 2b — Checkpoint & Review | PASS | 2026-12-29 | Commit `c1a2a070` (`feat(atlas-clear-initial-focus): implemented`), built by Gemini Helium (Medium) |
| Archived | DONE | 2026-12-29 | Archived to `plans/features/shipped/atlas-clear-initial-focus/` via `/ship-build` |

- **Track:** `Track A — UI / Routing / State`
- **Source:** Vijay during `bug-run --qualify` discussion of `C.261228224221` (2026-12-29) — deliberate UX improvement to avoid initial focus scaling over a neighbor in crowded Atlas views

## 1. Problem & Root Cause
On the Living Ocean Atlas (World View and zoomed regions), initial focus is always assigned to the marker closest to the viewport center via `pickCenterAtlasTarget()` in `ts/atlasMap.ts:1326`. In crowded regions such as `americas_hawaii` at `1280×800`, the central marker is the **Gulf & Florida** cluster orb, whose focused CSS transform (`transform: scale(1.14)` in `styles/07-atlas.css:678`) expands its count badge over the start of the neighboring **"Beaked Whale"** label pill on first render.

When focus moves away to another marker, the overlap goes away and **"Beaked Whale"** is fully readable. Rather than forcing layout separation changes across every region for a focus-only overlap, initial focus should start at the center and pick the first marker with enough room around it that its focused scale does not cover a neighbor.

## 2. Proposed Fix & Files Touched
**Algorithm (center-outward clear initial focus):**
1. If `targets.length === 0`, return `null`. If `targets.length === 1`, return `targets[0].id`.
2. Sort all eligible `targets` by squared distance from the viewport center `(viewWidth / 2, viewHeight / 2)` ascending (deterministic tie-break by `id`).
3. For each candidate in that order, compute its **focused** footprint by reusing the existing marker footprint helpers in `ts/atlasMap.ts` — `atlasWideMarkerFootprint(kind, label)` when `viewWidth >= NARROW_ATLAS_WIDTH_PX` (`700 px`), else `atlasNarrowMarkerFootprint(kind, label)` — inflated for the CSS focus scale:
   - `pin` disc: `scale(1.22)` (`styles/07-atlas.css:546`)
   - `orb` cluster: `scale(1.14)` (`styles/07-atlas.css:678`)
   *(If `kind` / `label` are omitted on a caller's minimal `AtlasNavTarget`, default to `'pin'` and `''` so existing tests stay compatible.)*
4. Check whether the candidate's focused footprint overlaps any other visible target's resting footprint. Return the **first** candidate with zero overlaps.
5. **Fallback** (if every candidate overlaps at least one neighbor, e.g., on an ultra-tight viewport): return the candidate with the largest minimum edge-to-edge clearance across all other targets (ties broken by closest to center, then `id`).

**Unchanged overrides:**
- Returning from a zoomed cluster (`this.returnClusterFocusId` in `ts/ui/controllers/expeditionAtlas.ts:796-806`) still restores focus to that cluster's orb.
- Active search (`_collectActiveNavTargets`) still filters `targets` first, so this picks the closest-to-center clear match among search results.

**Files to modify:**
- `ts/atlasMap.ts`:
  - Extend `AtlasNavTarget` with optional `readonly kind?: 'pin' | 'orb'` and `readonly label?: string`.
  - Populate `kind` and `label` in `collectAtlasNavTargets()`.
  - Update `pickCenterAtlasTarget(targets, viewWidth, viewHeight)` (keeping the same exported name and parameter list, or exporting the footprint helper used inside it) to implement the center-outward clearance scan with sparsest-clearance fallback.
- `tests/atlasMap.test.ts`:
  - Keep existing `pickCenterAtlasTarget` tests passing.
  - Add unit tests covering: (a) clear center target stays selected, (b) crowded center target is skipped for the next outward clear target, (c) fallback when all targets overlap picks the one with largest minimum clearance (with center/id tie-breaks), (d) single-target and empty lists, and (e) cluster orb (`scale(1.14)`) vs. pin (`scale(1.22)`) footprint inflation.
- `ts/ui/controllers/expeditionAtlas.ts`:
  - No call-site signature change required if `collectAtlasNavTargets()` provides `kind` and `label` and `pickCenterAtlasTarget()` keeps its 3-argument signature. Verify both call sites (`line 513` and `line 830`) receive populated targets.
- `REQUIREMENTS.md`:
  - One short sentence under Expedition Atlas noting that initial focus picks the closest-to-center marker whose focused highlight clears neighboring markers (falling back to the sparsest marker when every marker crowds a neighbor).

## Decision Log
- **2026-12-29 (Spec draft):** Pick the closest-to-center marker whose focused footprint clears all neighboring resting footprints, walking outward to the periphery, with a sparsest-clearance fallback (rejected: always picking the globally sparsest marker, because that tends to select an edge outlier even on uncrowded maps).
- **2026-12-29 (Spec draft):** Reuse `atlasWideMarkerFootprint()` / `atlasNarrowMarkerFootprint()` inflated by the actual CSS focus scales (`1.22` pin, `1.14` orb) rather than introducing a separate distance heuristic.
- **2026-12-29 (Spec draft):** Keep `returnClusterFocusId` and active-search filtering unchanged.
- **2026-12-29 (Adversarial review round 2, S1 & S3):** Pass optional `narrowLabel` on `AtlasNavTarget` (used when `viewWidth < 700`) and include `5 px` focus-ring padding (`styles/07-atlas.css:550-554`, `:682-686`) in the clearance check. Vijay: *"fix now"*.

## What this change can break
- **Stories:** none (Atlas only).
- **Elsewhere:** Initial focused marker on Atlas World View and all regional maps (`americas_hawaii`, `indo_pacific`, `euro_africa`, `peninsula_scotia`, `ross_sea`, `california_current`, `gulf_florida`), plus initial keyboard focus after opening Atlas or clearing/updating search. Returning from a zoomed region must still focus that region's orb.
- **Sound and smoothness:** no (runs only when initial focus is chosen, not per frame).

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** Omitted `kind`/`label` on `AtlasNavTarget` default safely to `'pin'` / `''`; no `localStorage` or toggle state is touched.
- [x] **Idempotency & Re-Entry:** `_ensureFocusedTarget()` still preserves an existing valid `this.focusedTargetId`, and `returnClusterFocusId` still restores the exited cluster's orb.
- [x] **History & Focus Hygiene:** Focus selection changes only which marker gets `.is-focused` on initial pick; no browser history entries are added and arrow-key navigation is unchanged.
- [x] **Panel-Swap Consistency:** N/A — does not swap floating panels.

### Track B — Visual, Simulation & Standards Retrofit
N/A — Atlas marker initial focus selection only; no episode rendering, X-Ray, narration, or 2.5D simulation code is touched.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-29 | Full run at `6b825af5`: 871/871 unit tests pass (`0 of 64` browser tests; whole suite runs in `/check-daily`) |
| Live browser check (`1280×800`, `390×844`, `852×393`; Atlas `americas_hawaii`, `peninsula_scotia` & World View; arrow keys & Esc from cluster) | PASS | 2026-12-29 | 0 overlaps, 0 console/page errors; own temp port `37729` (stopped after run); results: `.reports/atlas-clear-initial-focus/results.md` |
| Local checkpoint commit (`feat(atlas-clear-initial-focus): implemented`) | DONE | 2026-12-29 | `c1a2a070` (review fixes: `ecea5eb4`, `6b825af5`) |
| `/check-code 20261229-feature` | PASS | 2026-12-29 | By Antigravity (Gemini Neon High). Reviewed c5f76696, fixes verified at 6b825af5; standards read: 1 of 7, not x-ray, canvas-callouts, episode-pacing-and-continuity, high-speed-replay, dimensional-rendering, episode-soundscape; fixed: M1, S1, S2, S3; listed: N2 |
| `/check-ui plans/features/atlas-clear-initial-focus 20261229-feature http://127.0.0.1:32879` | PASS | 2026-12-29 | By Antigravity (Gemini Neon High). Reviewed c5f76696, fixes verified at 6b825af5; fixed: S1, S3; listed: none; results: .reports/shots/20261229-atlas-clear-initial-focus-check-ui-r3 |
