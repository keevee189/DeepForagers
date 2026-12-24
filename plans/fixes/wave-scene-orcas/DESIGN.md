# Fix Spec: Wave scene, room for the orcas (`wave-scene-orcas`)

Less land, more water between the seal's ice and the coast, and a camera that follows the orcas.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | | *"Spec approved"* → `Implementation Ready` + commit `spec(wave-scene-orcas): approved` |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(wave-scene-orcas): implemented`): |
| Archived | Pending | | |

- **Track:** `Both`
- **Governing standards:** [`episode-pacing-and-continuity-spec.md`](../../../rules/standards/episode-pacing-and-continuity-spec.md), [`dimensional-rendering-spec.md`](../../../rules/standards/dimensional-rendering-spec.md) §3.5, [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md)
- **Source:** Vijay's phone log, 2026-12-24: bugs 4 and 5, idea 3
- **Player impact:** looks wrong · on opening · stays · some players
- **Build after:** step 2 of `phone-view`, which handles turning the phone for every story

![Top: opened upright, then turned, land fills 40 %. Bottom: opened sideways](shots/wave-scene-orcas-landscape.webp)
*`844×390` · Orca Wave-Washing, start of chapter 4 · 2026-12-24*

## 1. Problem & Root Cause
1. **Too much land after turning.** The ice edge is fixed when the story opens: `fastIceEdgeX = max(290, 85 % of the width − anchorX)` (`ts/episodes/orcaWaveWash.ts:254`). Opened upright and then turned, land fills about 40 % of the width; opened sideways 13 to 15 %. `phone-view` moves the story's centre on turning, but this edge is measured from that centre and stays wrong.
2. **Too little water by the coast.** The seal's ice sits at a fixed 46 px, 146 px to each side, so only about 60 px of water are left at `844×390`. When chapter 4 starts, the orcas are drawn on top of the coast, also when opened sideways.
3. **The camera stands still.** Upright, half of the orcas are outside the left edge in chapter 2.

## 2. Proposed Fix
1. **The ice edge belongs to the screen of now.** It is worked out again on every change of size. The seal, bubbles and labels that use it move with it. Land takes at most 20 % of a sideways screen.
2. **More water:** the seal's ice moves away from the coast, so that the gap is about twice as wide. The orcas' start, the wave and their turn shift with it. The seal's escape in chapter 4 needs a new timing, since its way gets longer.
3. **Orcas stay in the water:** a limit keeps each whole orca, not just its centre, off the coast, in chapters 3 and 4 and for both endings.
4. **The camera follows the orcas:** it eases after the middle of the group. Near the coast the 20 % limit wins, so the group may drift off the middle there. It jumps nowhere, not at chapter changes and not in the side view of chapter 1.
5. **Upright, a sideways drag looks around** within a limit, and the view eases back to the orcas after letting go. A short tap still opens fact cards, and an up or down drag does nothing new. Not on desktop.

**Picture first:** before the build goes on to 4 and 5, Vijay sees items 1 to 3 at `844×390` and `390×844`. Moving the ice also shortens the orcas' run-up on the left.

Only this story. The others have little land; they are only centered again after turning, in `phone-view`.

**Files:** `ts/episodes/orcaWaveWash.ts`, `ts/render/episodes/cetaceanPack/orcaWaveWash.ts` and `orcaWaveWashActors.ts`, `ts/episodes/featureWorldPos.ts`, `ts/render/hitTest.ts`, `ts/ui/episodeChapterStory.ts`, `ts/sim/episodeUpdate.ts`, `ts/app.ts`, `ts/app/bindings.ts` (drag).

## Must-run tests
- `tests/sim-legacy-episodes.test.ts`: after turning from `390×844` to `844×390`, land takes at most 20 % of the width. Fails today.
- Same file: at every step of chapters 2 to 4, for two and three passes and both endings, no orca reaches the ice edge. Fails today.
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
| Picture of items 1 to 3, seen by Vijay | | | |
| Real phone, by Vijay (turning, dragging) | | | |
| Local checkpoint commit (`fix(wave-scene-orcas): implemented`) | | | |
| `/check-code <base-branch> plans/fixes/wave-scene-orcas` | | | |
| `/check-ui plans/fixes/wave-scene-orcas <base-branch> <url>` | | | |

## Decision Log
- 2026-12-24 · Bug 4 · Land at most about 20 %, and more water by the seal's ice · Vijay: *"the ice the seal is on can be a bit farther from land so that there is space between the ice and land"*
- 2026-12-24 · Bug 5, idea 3 · Camera follows the orcas, limited drag upright · Vijay: *"agree here"*, *"agreed"*
