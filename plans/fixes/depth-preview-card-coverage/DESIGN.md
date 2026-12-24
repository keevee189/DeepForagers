# Fix Spec: Depth preview card covers neighboring icons (`depth-preview-card-coverage`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | | *"Spec approved"* → `Implementation Ready` + commit `spec(depth-preview-card-coverage): approved` |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(depth-preview-card-coverage): implemented`): |
| Archived | Pending | | |

- **Status:** Exploring
- **Track:** `Track A — UI / Routing / State`
- **Source:** `plans/features/shipped/depth-column-explorer/DESIGN.md` `/check-ui` 2026-12-22 (Should-Fix S1)
- **Player impact:** looks wrong · using a feature · stays · everyone
- **Attached to:** `depth-view-preview`

## 1. Problem & Root Cause
In the Atlas `Depth` view, the shared preview card hides many other icons while it is open.

- **Repro:** open `/`, click `Depth`, hover any icon at `834×1194`. The card covers `4–26` of the 32 icons, against `0–13` at `1280×800`. On the `Atlas` map at `1280×800` it covers `0–5` markers.
- **Not blocked:** sliding the mouse sideways reaches every neighbor in the row (94 of 94 pairs at `1280×800` and `834×1194`), and `Esc` or a click on open water closes the card.
- **Cause:** the column is only about `378 px` tall on a portrait tablet, the card is `320 px` wide and up to about `285 px` tall, and the icons sit in dense rows. `computeAtlasPreviewCardPosition` (`ts/atlasMap.ts:1043`) already picks the least-covering of 12 spots beside the icon, but none of them is free. `_positionCard` in `ts/ui/depthColumn.ts` calls it.

## 2. Proposed Fix & Files Touched
Open decision for Vijay. Options:
1. **Compact card in Depth on tablets** (recommended): title, depth and launch button only; the description stays on larger screens.
2. **Dock the card** in the free strip at the right of the column, where the zone names are.
3. **Accept it:** the card is temporary and every icon stays reachable.

Likely files: `ts/ui/depthColumn.ts`, `styles/10-depth-column.css`, `tests/ui/depthColumnContract.ts`.

## 3. Track Checklists
Complete the active track(s) before coding; mark an unused track `N/A — <reason>`.

### Track A — UI, Routing & State Edge Cases
- [ ] **Omitted vs. Explicit Inputs (Tri-State):** Omitted optional flags (`null`/`undefined`) preserve existing user state (`localStorage`, active toggles) rather than resetting to `false`.
- [ ] **Idempotency & Re-Entry:** Firing a route, action, or `popstate` for the *already active* experience preserves in-flight state (chapter, elapsed progress).
- [ ] **History & Focus Hygiene:** Subsidiary/overlay transitions avoid flooding browser history and move focus out of newly hidden elements.
- [ ] **Panel-Swap Consistency:** When an action swaps one floating panel for another, align anchor offsets (`bottom`/`right`), surface tone, and width transitions.

### Track B — Visual, Simulation & Standards Retrofit
- [ ] **Applicable `rules/standards/*.md` invariants:** Every touched standard's checklist items verified ($C^0$ seam continuity, narration headroom (`≥ 1.5 s` floor, `≥ 3.0 s` for new or widened episodes), `state.time` ambient motion, live-HUD pill clearance via `exclusions`, Tier A/B/C 3D shading + crowd sprite caching, `1 - 0.74 * xa` X-Ray fade).
- [ ] **Factual claims & telemetry:** Any new/changed copy or numbers are backed by verified sources (matching the episode's Science Claims Table if present).

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | | | |
| Local checkpoint commit (`fix(depth-preview-card-coverage): implemented`) | | | Clean git tree before review |
| `/check-code <base-branch> plans/fixes/depth-preview-card-coverage` | | | Reviewed sha; Must-Fix resolved and re-checked to `PASS`; deferred items |
| `/check-ui plans/fixes/depth-preview-card-coverage <base-branch> <url>` (whenever shipped files changed; else `N/A — nothing shipped changed`) | | | Fresh build; Must-Fix resolved and re-checked to `PASS` |
