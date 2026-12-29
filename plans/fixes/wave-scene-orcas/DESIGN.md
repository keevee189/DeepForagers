# Fix Spec: Wave scene, room for the orcas (`wave-scene-orcas`)

More water between the seal's ice and the coast, orcas that stay off the land, and a camera that follows them.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-25 | Vijay: *"yes three are approved too"* |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(wave-scene-orcas): implemented`): |
| Archived | Pending | | |

- **Track:** `Both`
- **Governing standards:** [`episode-pacing-and-continuity-spec.md`](../../../rules/standards/episode-pacing-and-continuity-spec.md), [`dimensional-rendering-spec.md`](../../../rules/standards/dimensional-rendering-spec.md) §3.5, [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md)
- **Source:** Vijay's phone log, 2026-12-24: bugs 4 and 5, idea 3. The first half of bug 4, too much land after turning, is solved by `phone-view`
- **Bug ID:** C.261224173302
- **Player impact:** looks wrong · on opening · stays · some players
- **Attached to:** `story-camera`
- **Build after:** nothing left. `phone-view` is merged (`15fcf95`), and every point below was checked against it

![Two moments of chapter 4: the four orcas lie across the coast](shots/wave-scene-orcas-landscape.webp)
*`844×390` · Orca Wave-Washing, chapter 4, ending with the capture · `15fcf95` · 2026-12-24*

![Chapter 2 upright: the orcas are cut off at the left edge](shots/wave-scene-orcas-phone.webp)
*`390×844` · chapter 2 · `15fcf95` · 2026-12-24*

## 1. Problem & Root Cause
1. **Too little water by the coast.** The ice edge is 290 px right of the story's centre, on every phone (`computeOrcaFastIceEdgeX`). In chapter 2 the seal's ice ends at 192 px, so there is less water than one orca is long.
2. **Orcas on the land.** In a run through the whole story, an orca's centre reaches the ice edge (290) in the ending with the escape, and goes 48 px past it (338) in the ending with the capture.
3. **The camera stands still.** Upright, half of the orcas are outside the left edge in chapter 2.

## 2. Proposed Fix
1. **Land stays small:** at most 20 % of a sideways screen, also after turning. Measured now: about 13 % at `844×390`, opened sideways or turned. This only needs a test, so that it stays like that.
2. **More water:** the seal's ice moves away from the coast, so that the gap is about twice as wide. The orcas' start, the wave and their turn shift with it. The seal's escape in chapter 4 needs a new timing, since its way gets longer.
3. **Orcas stay in the water:** a limit keeps each whole orca, not just its centre, off the coast, in chapters 3 and 4 and for both endings.
4. **The camera follows the orcas:** it eases after the middle of the group. Near the coast the 20 % limit wins, so the group may drift off the middle there. It jumps nowhere, not at chapter changes and not in the side view of chapter 1.
5. **Upright, a sideways drag looks around** within a limit, and the view eases back to the orcas after letting go. A short tap still opens fact cards, and an up or down drag does nothing new. Not on desktop.

**Picture first:** before the build goes on to 4 and 5, Vijay sees items 2 and 3 at `844×390` and `390×844`. Moving the ice also shortens the orcas' run-up on the left.

On narrow sideways phones (`667×375` and `568×320`) the edge is at or beyond the right side of the screen, so the coast the seal escapes to can hardly be seen. The new place of the ice has to work there too; the camera helps in chapter 4.

Only this story.

**Files:** `ts/episodes/orcaWaveWash.ts`, `ts/render/episodes/cetaceanPack/orcaWaveWash.ts` and `orcaWaveWashActors.ts`, `ts/episodes/featureWorldPos.ts`, `ts/render/hitTest.ts`, `ts/ui/episodeChapterStory.ts`, `ts/sim/episodeUpdate.ts`, `ts/sim/refitEpisode.ts` (camera and drag start again after turning), `ts/app.ts`, `ts/app/bindings.ts` (drag).

## Must-run tests
- `tests/sim-legacy-episodes.test.ts`: at every step of chapters 2 to 4, for two and three passes and both endings, no part of an orca reaches the ice edge. Fails today.
- Same file: opened sideways and after turning, land takes at most 20 % of the width.
- Same file: camera and orcas move without jumps, across chapters too.
- `390×844`, `844×390`, `1280×800`, X-Ray on and off: tapping an orca, the seal and the ice opens the right card, also while the view is dragged.
- Upright, `390×844`: at least three of the four orcas are in view through chapter 2.

## Track Checklists
### Track A — UI, Routing & State
- [ ] **Idempotency & Re-Entry:** turning keeps chapter and time; a replay starts with the view on the orcas.
- [ ] **History & Focus Hygiene:** a drag opens nothing and adds no history entry.
- [ ] **Omitted Inputs, Panel-Swap:** N/A.

### Track B — Visual & Simulation
- [ ] **Applicable invariants:** no jumps at chapter changes; narration still fits; spotlights, labels and taps use the camera; `is25dScene` stays.
- [ ] **Factual claims:** none change. The ice breaks and shrinks as today.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Live browser check | | | |
| Picture of items 2 and 3, seen by Vijay | | | |
| Real phone, by Vijay (turning, dragging) | | | |
| Local checkpoint commit (`fix(wave-scene-orcas): implemented`) | | | |
| `/check-code <base-branch> plans/fixes/wave-scene-orcas` | | | |
| `/check-ui plans/fixes/wave-scene-orcas <base-branch> <url>` | | | |

## Decision Log
- 2026-12-24 · Bug 4 · Land at most about 20 %, and more water by the seal's ice · Vijay: *"the ice the seal is on can be a bit farther from land so that there is space between the ice and land"*
- 2026-12-24 · After `phone-view` · Land after turning is solved there; water, orcas on land and the camera stay here
- 2026-12-24 · Bug 5, idea 3 · Camera follows the orcas, limited drag upright · Vijay: *"agree here"*, *"agreed"*
- 2026-12-25 · Spec approved · Vijay: *"yes three are approved too"*
