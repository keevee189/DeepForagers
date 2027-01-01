# Fix Spec: A new badge and the label it replaces are drawn over each other (`label-swap-overlap`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2027-01-01 | *"Approve 1007"*: the generic rule in section 2, with its proof and must-run tests |
| 2a — Build & Polish | Pending | | Trigger: `bug-run --fix 1007` |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(label-swap-overlap): implemented`): |
| Archived | Pending | | |

- **Track:** `Track B — Visual / Simulation / Retrofit`
- **Governing standards:** [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md)
- **Source:** plans/fixes/findings/20261226-low-seabeds C.261226171007 (`low-seabeds` /check-ui N1)
- **Bug ID:** C.261226171007
- **Player impact:** blocked · on opening · clears itself · everyone
- **Size:** S · one place in `ts/render/sceneLabels.ts`
- **Prepared:** 2027-01-01, claude, at `02cc6388`
- **Suggestion:** approve
- **Branch:** `daily_feature`
- **Proof:** unit, fails at `02cc6388`, 3 of 5: an old label is drawn over the new one when a badge pushes it out, when it leaves by itself and another takes its place, and when a label changes its own text. The other 2 guard the soft fade and pass today

![Left: today, two texts over each other. Right: with the fix, only the new badge](shots/label-swap-overlap-desktop.webp)
*1280×800 · `/?episode=mantis_shrimp_strike&chapter=4&xray=1` · 4 s · left today, right with the fix below (scratch copy) · `02cc6388` · 2027-01-01*

## 1. Problem & Root Cause
In Mantis Shrimp, chapter 4, "16-Ch Eyes • 3 Pseudopupils" and "Spiral Armor: Zero Fractures!" are drawn in the same place for half a second, and neither can be read.

**Cause:** `SceneLabelManager.update()` (`ts/render/sceneLabels.ts`) fades every old label out over 0.5 s (`LABEL_SWAP_FADE_SEC`), also when a new label fades in at the same time and place. This happens in three ways: all 4 places are taken and a badge pushes an older label out (Mantis Shrimp), a label leaves by itself and another takes its place, or a label changes its own text ("Gills: OPEN" to "Gills: SEALED"). The last two are shown by the unit test only, not seen on screen.

**Where it shows:** all stories and dives share this code. Seen only in Mantis Shrimp. One chapter each of Swordfish, Hammerhead and Cuttlefish, looked at on desktop, did not show it at the moments checked.

## 2. Proposed Fix & Files Touched
**Decided** (2027-01-01, in a talk with pictures): a label fades out only if nothing is waiting for its place; otherwise it goes at once. Vijay: *"Take the fade out"*, then *"If the label were to disappear by itself, a fade out might be ok. But if there is a waiting label, it has go to immediately. that might be the generic fix, if we still want to maintain some magic in the animation."* The approval covers only this.

- `ts/render/sceneLabels.ts`, at the end of `update()`, right before `for (const ex of this._exiting)`. Nothing else in the logic changes:
  ```ts
  // A label fades out only while its place stays empty: once another label is drawn there, it is gone at once.
  this._exiting = this._exiting.filter((ex) => !placedBoxes.some((r) => pillHitsRect(ex.lastLx, ex.lastLy, ex.bw, ex.bh, r, 0)));
  ```
  Correct the comments that speak of a cross-fade: at the top of the file, at `alpha`, and at the eviction in step 4.
- `REQUIREMENTS.md`, *Calm Text Labels*: in "(`≥ 3 s` before eviction, scene labels first then ranked organ order, `0.5 s` cross-fade)", replace "`0.5 s` cross-fade" by "labels fade in and out over `0.5 s`, but an old label goes at once when another takes its place".
- `rules/standards/canvas-callouts-spec.md` §3 rule 4: replace "and `0.5 s` cross-fade" by "; the old words go at once, the new ones fade in over `0.5 s`".
- `tests/exhaustive/label-swap-overlap.test.ts`: move `proof.txt` here in the fix commit.
- `tests/scene-labels.test.ts`: two tests describe the old fade and fail with the fix (the other 799 unit tests pass):
  - *evicts scene labels before X-Ray organs …*: at the swap `scene1` is not drawn, instead of fading.
  - *keeps placement mode locked … (M1)*: the last part needs a label that still fades out, such as one that is no longer requested.

**Tried in a scratch copy:** no overlap at 3.7 to 4.3 s on `1280×800`, `390×844` and `375×667`; the badge keeps its usual place.

**Rejected:** leaving the eyes label out of chapter 4. On desktop the badge was then not shown, and on phones it moved away from its circle.

**Out of scope:** whether chapter 4 needs four organ labels so close together (Vijay, 2027-01-01: *"all 4 cards were about something in a small vicinity"*). Four labels are what makes a new badge push one out; this fix stops the overlap either way.

**Could go wrong:** in every story and dive, a replaced label now vanishes at once, and for a moment its place is nearly empty. A fading label also goes at once if a neighbor moves over it.

## What this change can break
- **Stories:** `mantis_shrimp_strike`
- **Elsewhere:** labels in all stories and dives (shared code)
- **Sound and smoothness:** no, one label less is drawn for half a second

## Must-run tests
- `tests/exhaustive/label-swap-overlap.test.ts`: no old label is drawn over a new one (pushed out, left by itself, changed text); a label still fades if nothing takes its place
- `tests/scene-labels.test.ts`: the two tests above, corrected
- Mantis Shrimp, chapter 4, X-Ray on, 3.7 to 4.3 s, at `1280×800`, `390×844` and `375×667`: only "Spiral Armor: Zero Fractures!" in that place

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
N/A — no routing, panels or saved state.

### Track B — Visual, Simulation & Standards Retrofit
- [ ] **Applicable `rules/standards/*.md` invariants:** label places, HUD clearance and the 4-label limit stay as they are.
- [ ] **Factual claims & telemetry:** N/A — no text changes.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Local checkpoint commit (`fix(label-swap-overlap): implemented`) | | | Clean git tree before review |
| `/check-code <base-branch> plans/fixes/label-swap-overlap` | | | |
| `/check-ui plans/fixes/label-swap-overlap <base-branch> <url>` | | | |
