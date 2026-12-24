# Fix Spec: X-Ray labels jump to the far side of the voice panel on landscape phones (`xray-labels-across-voice-panel`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | | *"Spec approved"* → `Implementation Ready` + commit `spec(xray-labels-across-voice-panel): approved` |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(xray-labels-across-voice-panel): implemented`): |
| Archived | Implemented | 2026-12-24 | Built and reviewed in [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md) |

- **Track:** Track B — Visual / Simulation / Retrofit
- **Governing standards:** [`canvas-callouts-spec.md`](../../../../rules/standards/canvas-callouts-spec.md) §2 rules 1 and 3, [`x-ray-spec.md`](../../../../rules/standards/x-ray-spec.md) §4
- **Source:** `gannet-landscape-telemetry-overlap` `/check-ui` 2026-12-22 (Should-Fix S2)
- **Player impact:** looks wrong · unusual steps · stays · some players
- **Attached to:** `quick-fixes-20261224`

![Brain & Nerves and Coiled Tentacles sit right of the voice panel, far from the cuttlefish on the left](shots/xray-labels-across-voice-panel-landscape.jpg)
*`844×390` · `/?episode=cuttlefish_hypnosis&test=true&mockVoice=1`, hold `K` · while Kame answers, chapter 1 · `e2fc618` · 2026-12-22*

## 1. Problem & Root Cause
On landscape phones, the voice panel opens in the middle of the screen (`x = 308–668` at `844×390`), so that the story's side card stays readable. In Cuttlefish, the labels `Brain & Nerves` and `Coiled Tentacles` then land right of the panel, about 450 px from the animal, and their dashed lines run underneath it.

- Cause: `layoutXrayOrganPills()` (`ts/render/hudLayout.ts`, `resolveObstacles`) pushes a label out of an obstacle by the shortest move, even when that puts the obstacle between the label and its organ.
- Seen in Cuttlefish. Any story with an animal left of the panel can do it.
- Related, and part of the same choice: in Electric Ray (`electric_ray_battery`) the panel covers much of the ray while Kame listens or answers.

## 2. Proposed Fix & Files Touched
To decide with the user. Options so far:
- **Prefer spots on the organ's side** of an obstacle, and only cross it when nothing else is free (suggested).
- **Hide a label** whose line would run under the voice panel, until the conversation ends.
- **Make the panel lower or smaller** on landscape phones, which would also uncover more of the Electric Ray.

- **Files likely touched:** `ts/render/hudLayout.ts`, `tests/sim-hud-xray.test.ts`; for the last option, `styles/08-voice-landscape.css`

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
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-24 | 680 of 680, as part of [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md) |
| `/check-code 20261223` | PASS | 2026-12-24 | As part of [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md): reviewed 46c1fd8, fixes verified at 54fe401 |
| `/check-ui plans/fixes/quick-fixes-20261224 20261223 http://localhost:8124` | PASS | 2026-12-24 | As part of [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md): reviewed 46c1fd8, fixes verified at 0cd5a8c |
