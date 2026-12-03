# Fix Spec: Hero X-Ray Inspect Zoom (2×) Missing (`hero-inspect-zoom`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until it's signed off (*"Fix spec approved"*). Keep it in `plans/fixes/<id>/` after implementation until it's verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixed/<id>/`).

> **Logged 2026-12-03 for evaluation on 2026-12-04.** Not yet investigated: only the code pointers below have been found.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | 2026-12-03 | User: *"In the foraging experience, when we zoom in on the hero, we zoomed him/her 2x so that their internals can be seen clearly. That went missing all together."* Logged as a work item for tomorrow: *"add it as a work item in our fixes directory for evaluation for tomorrow"* |
| Implemented | Pending | | Commit (`fix(hero-inspect-zoom): implemented`): |
| Archived | Pending | | |

- **Track:** `Both` *(to confirm)*. Track A for the pause, hover and latch state that triggers the zoom; Track B for the rendering (X-Ray spec, callout pill clearance at 2×).
- **Governing standards (Track B):** [`x-ray-spec.md`](../../../rules/standards/x-ray-spec.md), [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md).

## 1. Problem & Root Cause
**What the user sees:** in Hero Diver (foraging) dives, inspecting the hero used to ease the hero to **2× magnification**, so the X-Ray internals were clearly visible. It no longer happens at all.

**Expected behavior (from code):** the zoom triggers when the dive is **paused**, **X-Ray is on**, and the hero is **hovered or the inspect is latched**.

**Code pointers (not yet diagnosed):**
- `ts/data.ts:1480` `computeHeroInspectTargetZoom(paused, xrayMode, hoveredKind, inspectLatched)` returns `2.0` only if `paused && xrayMode && (hoveredKind === 'hero' || inspectLatched)`.
- `ts/data.ts:1495` `stepHeroInspectZoom()` eases between 1 and 2.
- `ts/app.ts:2949–2960`: the per-frame call in `_loop`, outside the `!paused` block. It sets `state.heroInspectZoom`.
- Resets to 1: `ts/app.ts:1370` (`startNewTrip`) and `ts/app.ts:3245`.
- Rendering:
  - `ts/renderer.ts:236` and `:823` (hero scale × zoom);
  - `:834` and `:1018` (inverse-scaled strokes);
  - `:1620` (inspect zoom for pills).

**Hypotheses to check first (cheapest first):**
1. One of the trigger inputs no longer reaches the function: `state.hoveredTarget.kind` is never `'hero'` while paused, `heroInspectLatched` is never set, or the hover-pause path (`pausedByHeroHover`) changed.
2. The zoom value is computed but the renderer no longer applies it, for example because hero scale is now taken from another path.
3. Today's changes are possible regressors:
   - X-Ray pill clamp against live HUD rects (`9ed16b7`, `d13d735`);
   - the Sailfish Stage 2 renderer work (`d7ea924` onward);
   - the soundscape fix's `_loop` edit (`acf3e4c`, which added `_syncSoundscape` inside the `!paused` block; unlikely).

   `git log -S heroInspect` and a `git bisect` across recent day branches would narrow this down quickly.

**Missing guard:** no test seems to cover the end-to-end trigger (pause + X-Ray + hover → zoom → 2× render). Whatever the root cause, the fix should add one.

## 2. Proposed Fix & Files Touched
*To be written after diagnosis (2026-12-04).*

## 3. Track Checklists
*To be completed before coding.*

### Track A — UI, Routing & State Edge Cases
- [ ] **Omitted vs. explicit inputs (tri-state):**
- [ ] **Idempotency & re-entry:**
- [ ] **History & focus hygiene:**

### Track B — Visual, Simulation & Standards Retrofit
- [ ] **Applicable `rules/standards/*.md` invariants:** X-Ray 5-layer look at 2×; pill clearance and anti-overlap at 2×.
- [ ] **Factual claims & telemetry:** N/A, unless copy changes.

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Live browser check (`1280×800` & `390×844`; pause + X-Ray + hover hero → 2× zoom; un-hover/unpause → 1×) | | | |
| Local checkpoint commit (`fix(hero-inspect-zoom): implemented`) | | | Clean git tree before review |
| `/grill-this <base-branch>` (plus `/audit-me` if UX/visuals changed significantly) | | | Must-fix items resolved? |
