# Fix Spec: Passing animals cover the small panel in Whale Fall and Hydrothermal Vents (`small-panel-above-animals`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-29 | Vijay (`bug-run --qualify S`), asked *"OK to fix 3757 this way, with that new unit test?"*: *"OK, fix 3757"* |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(small-panel-above-animals): implemented`): |
| Archived | Pending | | |

- **Track:** `Track B — Visual / Simulation / Retrofit`
- **Governing standards:** [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md)
- **Source:** `20261229-prepare` C.261228223757
- **Bug ID:** C.261228223757
- **Player impact:** `blocked · on opening · clears itself · some players`
- **Size:** `S · one line in one file`
- **Branch:** `daily_feature`
- **Prepared:** 2026-12-29, claude, at `82366214`
- **Proof:** unit test (`tests/exhaustive/small-panel-above-animals.test.ts`, draws whole frames), fails at `82366214` for Whale Fall, Hydrothermal Vents and Bubble Net: *"animals are painted after the small panel, so over it, in 60 of 60 pictures"* (38 of 38 in one of them). The Brinicle passes, because it is right already. With the trial fix all 4 pass

![Sideways phone: a red anemone over the panel in Whale Fall, a small fish over the panel at the vents](shots/small-panel-above-animals-landscape.webp)
*844×390 · `/?episode=whalefall&chapter=2&xray=1` at 8 s, `/?episode=hydrothermal&chapter=2&xray=1` at 16 s*

## 1. Problem & Root Cause
On sideways phones, animals swim over the small numbers panel. In Whale Fall, chapter 2, a red anemone covers part of "Scavengers" from about 5 to 12 s; at the vents, chapter 2, a small fish covers the "Vent" row from about 15 to 17 s. Seen again on 2026-12-29 at `e5ba3654`.

`render()` in `ts/renderer.ts` calls `drawPhoneOnlySmallCard()` right after the story is drawn (end of step 6.75), before the wildlife (step 7 and later). Only the Brinicle has its call later, in step 11.6, after the animals and the vignette (added with `low-seabeds`).

## 2. Proposed Fix & Files Touched
**Decided** (2026-12-29, --qualify): draw the panel after the animals in the other stories too, so that they pass behind it. Vijay: *"OK, fix 3757"*. The approval covers only this.

- Remove the call at the end of step 6.75 (the line with `state.episode.kind !== 'brinicle'`).
- Step 11.6: `if (state.episode && !this.cinemaMode)` instead of only for the Brinicle, and the comment to match.
- The other call, in the shared drawing of the stories that return early, is right already: leave it.

**Files:** `ts/renderer.ts`

**Tried in a scratch copy:** pictures of Whale Fall, Vents, Migration, Bubble Net, Brine Pool, Barreleye, Thresher and Blue Whale (chapters 1 to 3, sideways and upright, at 3, 6, 8 and 16 s) before and after. The eight pairs sideways and four pairs upright with the largest differences were looked at: animals pass behind the panel, and nothing else changed. The panel's text is slightly brighter, because the vignette no longer lies on it. Accepted by Vijay with the fix.

## What this change can break
- **Stories:** `whalefall`, `hydrothermal`, `bubble_net` (they have passing animals); `brine_pool`, `barreleye_thief`, `thresher_whip`, `blue_whale_gulp` (same line, no passing animals)
- **Elsewhere:** no. The panel shows only on phones; labels, spotlights and splash words are still drawn after it
- **Sound and smoothness:** no, the same drawing at another moment

## Must-run tests
- `npm run test:exhaustive -- tests/exhaustive/small-panel-above-animals.test.ts` (from `proof.txt`)
- 844×390: Whale Fall, chapter 2, 5 to 12 s, and Hydrothermal Vents, chapter 2, 15 to 17 s: every letter of the panel can be read while an animal passes behind it
- 390×844: the same two stories, and Brinicle, chapter 2, on 844×390: the panel as before

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
N/A — nothing but the order of drawing.

### Track B — Visual, Simulation & Standards Retrofit
- [ ] **Applicable `rules/standards/*.md` invariants:** the panel stays below labels, spotlights and splash words, and is not drawn in cinema mode.
- [ ] **Factual claims & telemetry:** N/A — no text changes.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Live browser check (`1280×800` & `390×844`) | | | |
| Local checkpoint commit (`fix(small-panel-above-animals): implemented`) | | | |
| `/check-code <base-branch> plans/fixes/small-panel-above-animals` | | | |
| `/check-ui plans/fixes/small-panel-above-animals <base-branch> <url>` | | | |
