# Fix Spec: X-Ray labels hop, or still overlap, when a landscape phone is crowded (`xray-labels-tight-landscape`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-26 | Solved by `text-labels` (signed off at `6b0e4b8`) |
| 2a — Build & Polish | Done | 2026-12-26 | Solved by `text-labels` |
| 2b — Checkpoint & Review | PASS | 2026-12-26 | `/check-code 20261225 plans/features/shipped/text-labels` PASS; solved by `text-labels` (0 jumps at `667×375`, `844×390`, `874×402`) |
| Archived | Implemented | 2026-12-26 | Archived with `text-labels` per Vijay |

- **Track:** Track B — Visual / Simulation / Retrofit
- **Governing standards:** [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md) §2 rules 1 and 3, [`x-ray-spec.md`](../../../rules/standards/x-ray-spec.md) §4
- **Source:** `gannet-landscape-telemetry-overlap` `/check-code` 2026-12-22 (Should-Fix S1) and `/check-ui` 2026-12-22 (Should-Fix S1)
- **Player impact:** looks wrong · on opening · stays · some players
- **Attached to:** `text-labels`
- **After `phone-view` (2026-12-24):** still there in part: sideways phones now hide the readouts and the heart label, but the X-Ray labels stay crowded

![The Lungs label covers the start of the Sealed Nostrils label](shots/xray-labels-tight-landscape-landscape.jpg)
*`568×320` · `/?episode=gannet_plunge_dive&test=true&mockVoice=1`, hold `K` · while Kame is listening, chapter 1 · `6f8096c` · 2026-12-22*

## 1. Problem & Root Cause
Seen in Cape Gannet, but the code is shared by every X-Ray story and Hero Diver.

1. **Labels hop.** `844×390`, chapter 1, X-Ray on, just let it play: labels jump more than 25 px between two frames about 16 times in 20 s (4 before the Gannet fix, when two labels overlapped in about half the frames). At `667×375` it is 17 (5 before).
   - Cause: `layoutXrayOrganPills()` (`ts/render/hudLayout.ts`) works out every frame from scratch. When labels cannot be stacked, `separateStackedPills()` moves one to the *nearest* free spot, and which spot is nearest changes as the animal bobs.
2. **Some overlaps remain on very small screens.** At `568×320` with the voice panel open, `Lungs` covers the start of `Sealed Nostrils` (picture).
   - Likely cause, not proven: the fallback only tries spots beside, above and below other labels, not beside HUD cards, so it can miss a free one.
   - In 200,000 random layouts, some overlaps were left only at `667×375` and `390×844`, and never more than before.

## 2. Proposed Fix & Files Touched
To decide with the user. Options so far:
- **Keep the last spot while it is still free** (suggested). The layout function is pure today, so the renderer would pass in the previous positions; pausing, chapter jumps and resizing must clear them.
- **Ease labels to their new spot** instead of jumping. Simpler to look at, but a label may cross another one on the way.
- **Hide the least important label** when there is no room.

For problem 2, also try spots beside the obstacles.

Already tried and dropped: moving whichever label is nearer (36 hops), and making row changes cost a lot (the label flew far from the animal).

- **Files likely touched:** `ts/render/hudLayout.ts`, `ts/render/episodesShared.ts`, `ts/render/divers.ts`, `tests/sim-hud-xray.test.ts`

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
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-26 | 802/802 tests passed (solved by `text-labels`) |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | PASS | 2026-12-26 | `npm run test:ui` 62/62 passed (solved by `text-labels`, signed off at `6b0e4b8`) |
| Local checkpoint commit (`fix(xray-labels-tight-landscape): implemented`) | N/A | 2026-12-26 | Solved by `text-labels` (`6b0e4b8`) |
| `/check-code 20261225 plans/fixes/xray-labels-tight-landscape` | PASS | 2026-12-26 | Solved by `text-labels` (`6b0e4b8`), signed off by Claude Opus 5.6 |
| `/check-ui plans/fixes/xray-labels-tight-landscape 20261225 http://localhost:8129/` | PASS | 2026-12-26 | Solved by `text-labels` (`6b0e4b8`), 0 jumps at `667×375`, `844×390`, `874×402` |
