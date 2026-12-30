# Fix Spec: Indo-Pacific map pin overlap between Bluefin Tuna and Thresher (`atlas-indo-pacific-pin-overlap`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-28 | Vijay (`--qualify S`, 2026-12-27): *"option 1"* (fix properly: nudge pin/label placement). Approved after `bug-run --prepare`, together with dropping `brinicle-panel-above-animals`: *"ok. both are approved"* |
| 2a — Build & Polish | Implemented | 2026-12-29 | `bug-run --fix` (`20261229-bugs-1`) |
| 2b — Checkpoint & Review | PASS (2026-12-29, plans/code_reviews/20261229_fixes_check/report.md) | 2026-12-29 | Commit (`fix(atlas-indo-pacific-pin-overlap): implemented`): `f552c5fb` |
| Archived | Archived (PASS (2026-12-29, plans/code_reviews/20261229_fixes_check/report.md)) | 2026-12-29 | Merged directly into `20261229-feature` by `bug-run --fix` |

- **Track:** `Track A — UI / Routing / State`
- **Source:** `20261227-bugs-1-check` F2
- **Bug ID:** G.261227203209
- **Player impact:** `blocked · using a feature · stays · some players`
- **Size:** `S · one check in the spacing of the pins`
- **Branch:** `daily_feature`
- **Prepared:** 2026-12-28, claude, at `3835580f`
- **Suggestion:** approve, one small change in one function, tried out: the two pins come apart and no other region changes
- **Proof:** unit test (`tests/exhaustive/atlas-indo-pacific-pin-overlap.test.ts`), fails at `3835580f`: at `773×360` *"Bluefin Tuna circle and Thresher circle overlap by 17×20 px"* and *"Bluefin Tuna name and Thresher circle overlap by 39×20 px"*, 21 such overlaps on 11 map sizes. With a trial fix it passed

![Thresher pin covers part of Bluefin Tuna pin and name](shots/atlas-indo-pacific-pin-overlap-landscape.webp)
*861×384 · `/?atlas=indo_pacific`, scrolled 130 px · `437ecda` · 2026-12-27*

![On a computer too: the Thresher pin covers the first letters of Bluefin Tuna](shots/atlas-indo-pacific-pin-overlap-desktop.webp)
*`1280×800` · `/?atlas=indo_pacific&test=true` · all the time · `3835580f` · 2026-12-28*

## 1. Problem & Root Cause
On the Indo-Pacific map, the Thresher's pin covers part of the Bluefin Tuna's pin and the first letters of its name. A tap where they overlap opens the Thresher.

**Still there at `3835580f`,** on every map at least 700 px wide, not only on a sideways phone: seen at `844×390`, `861×384`, `1024×600` and `1280×800`. Upright phones are fine (`390×844`): narrow maps space their pins in another way.

**How a player gets there:** the wide World View has no button for this region. They open it on an upright phone and then turn the phone (tried: `390×844` to `844×390`), or use the link `/?atlas=indo_pacific`. So `Player impact` now says *using a feature*, not *on opening*.

**Cause:** `computeAtlasClusterLayout()` in `ts/atlasMap.ts`, step *"2b. Wide maps"* (the loop `for (let iter = 0; iter < 42; iter++)`, line 938). Each round first pushes pins that are too close apart, then moves pins that are outside the map to its edge, and stops if nothing was **pushed**. The Bluefin Tuna's real place (Japan) is above this map: 79 px above its top edge on a `788×360` map. So in round 1 no pins are close, nothing is pushed, the Tuna is then moved down to the edge, right onto the Thresher, and the loop stops without looking again.

## 2. Proposed Fix & Files Touched
**Decided** (2026-12-27, --qualify): Fix properly — nudge the Indo-Pacific pin/label placement so both pins are visible and cleanly tappable (*"option 1"*). The approval covers only this.

**The fix:** in that loop, moving a pin back inside the map also counts as a move. Where the loop limits `item.x` and `item.y` to the map, set `moved = true` if either value changed. The next round then sees the Tuna on top of the Thresher and pushes them apart with the spacing that is there already. No place is written in by hand.

**Tried in a scratch copy** (sizes are those of the map, not the screen):
- The proof passes on all 11 sizes. At `788×360` the Tuna goes from (462, 36) to (494, 36), the Thresher from (436, 60) to (404, 86).
- In all other regions, on the same 11 sizes, every overlap and the longest shift stay as they were. While the camera zooms into a region, the biggest jump of a pin is the same as before (four sizes).
- Do not move the pins inside once *before* the loop instead: that also separates these two, but on wide maps the Whale then jumps further while the camera zooms into the Antarctic Peninsula (359 px in one step, before 270).

**Files:**
- `ts/atlasMap.ts`: the loop above.
- `tests/sim-atlas-navigation.test.ts`: the test *"keeps the desktop (>= 700 px) Atlas layouts exactly as recorded"* holds the wrong places. In its `indo_pacific` line only these two change: `diver:bluefin_tuna@697.6,48 episode:thresher_whip@611,101`. Add a comment above it that names this fix, as the other re-recorded lines have. All other lines must stay as they are.
- `REQUIREMENTS.md`: in the Expedition Atlas paragraph, one short sentence: on wide maps, a pin whose real place is outside the region's map is moved to its edge and spaced like the others.

**What could go wrong:**
- The Thresher now sits up to about 40 px from its real place, with the usual dotted line to it. This is how moved pins look everywhere.
- The pin that is highlighted at first is the one nearest to the middle. In this region that becomes the Thresher instead of Coral Spawning, seen at `844×390` and `1280×800` from the link. Nothing opens by itself. This is accepted, do not work around it.

**Out of scope:** the Tuna's dotted line leaves the map at the top, as before. In *Americas & Hawaii* on wide maps, the Gulf & Florida badge covers a bit of the "Beaked Whale" name: another cause, listed as C.261228224221 in `plans/fixes/findings/20261229-prepare/findings.md`.

## What this change can break
- **Stories:** none
- **Elsewhere:** the Indo-Pacific map at 700 px and wider: places of the Bluefin Tuna and Thresher pins, the dotted line of the Thresher, the pin highlighted first. The other regions use the same function; their recorded places must not change
- **Sound and smoothness:** no

## Must-run tests
- `npm run test:exhaustive -- tests/exhaustive/atlas-indo-pacific-pin-overlap.test.ts` (from `proof.txt`)
- `tests/sim-atlas-navigation.test.ts`: only the two places named above change.
- `844×390` and `1280×800` · `/?atlas=indo_pacific&test=true`: the pins and names of Bluefin Tuna and Thresher do not touch, and a tap on each opens its own card.
- `390×844` · `/?test=true`, tap Indo-Pacific, then turn to `844×390`: the same. Before the turn, the upright map looks as before.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
- [ ] **Omitted vs. Explicit Inputs (Tri-State):** N/A.
- [ ] **Idempotency & Re-Entry:** N/A.
- [ ] **History & Focus Hygiene:** verify both pins remain keyboard/tap reachable.
- [ ] **Panel-Swap Consistency:** N/A.

### Track B — Visual, Simulation & Standards Retrofit
N/A — atlas map pin layout only.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-29 | Proof & 862/862 unit tests pass |
| Live browser check (`390×844`, `844×390`, `1280×800`) | PASS (2026-12-29, plans/code_reviews/20261229_fixes_check/report.md) | 2026-12-29 | After-fix shots captured by bug-builder |
| Local checkpoint commit (`fix(atlas-indo-pacific-pin-overlap): implemented`) | DONE | 2026-12-29 | `f552c5fb` |
| `/check-code 20261229-feature plans/fixes/shipped/atlas-indo-pacific-pin-overlap` | PASS (2026-12-29, plans/code_reviews/20261229_fixes_check/report.md) | 2026-12-29 | Merged directly into `20261229-feature` |
| `/check-ui plans/fixes/shipped/atlas-indo-pacific-pin-overlap 20261229-feature <url>` | PASS (2026-12-29, plans/code_reviews/20261229_fixes_check/report.md) | 2026-12-29 | Merged directly into `20261229-feature` |
