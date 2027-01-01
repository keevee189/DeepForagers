# Fix Spec: A new badge and the label it replaces are drawn over each other (`label-swap-overlap`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | | *"Spec approved"* → `Implementation Ready` + commit `spec(label-swap-overlap): approved` |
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
- **Proof:** unit, fails at `02cc6388`: *"labels drawn over the badge at 3.5 s"*, actual `['16-Ch Eyes']`, expected `[]`

![Left: today, two texts over each other. Right: with the fix, only the new badge](shots/label-swap-overlap-desktop.webp)
*1280×800 · `/?episode=mantis_shrimp_strike&chapter=4&xray=1` · 4 s · left today, right with the fix below (scratch copy) · `02cc6388` · 2027-01-01*

## 1. Problem & Root Cause
In Mantis Shrimp, chapter 4, "16-Ch Eyes • 3 Pseudopupils" and "Spiral Armor: Zero Fractures!" are drawn in the same place for half a second, and neither can be read.

**Cause:** when all 4 label places are taken, `SceneLabelManager.update()` (`ts/render/sceneLabels.ts`, the eviction in step 4) gives the place of an older label to the new badge. It fades the old one out and the new one in **at the same time and place** (`LABEL_SWAP_FADE_SEC`, 0.5 s).

**Where it shows:** all stories and dives share this code. Seen only in Mantis Shrimp. One chapter each of Swordfish, Hammerhead and Cuttlefish, looked at on desktop, did not show it at the moments checked.

## 2. Proposed Fix & Files Touched
**Decided** (2027-01-01, in a talk with pictures): *"Take the fade out"*. The approval covers only this.

A label that gives its place to a new one disappears at once. The new one still fades in. **One exception:** if the new badge finds no room after all, the old label fades out as today, so that it does not blink.

- `ts/render/sceneLabels.ts`, the eviction in step 4: move the `this._exiting.push({ id: victim.id, … })` into the branch where the new label was not placed: `if (!placed) { this._exiting.push(…); continue; }`. Correct the comment there and the one at the top of the file (*"with a 0.5 s cross-fade (briefly 5 during swap)"*).
- `REQUIREMENTS.md`, *Calm Text Labels*: in "(`≥ 3 s` before eviction, scene labels first then ranked organ order, `0.5 s` cross-fade)", replace `0.5 s` cross-fade by "the old label leaves at once, the new one fades in over `0.5 s`".
- `tests/exhaustive/label-swap-overlap.test.ts`: move `proof.txt` here in the fix commit.
- `tests/scene-labels.test.ts`: three tests describe the old fade and fail with the fix (the other 798 unit tests pass):
  - *caps active labels at 4 …*: at the swap 4 labels are drawn, none fading. Name and comment too.
  - *evicts scene labels before X-Ray organs …*: at the swap `scene1` is not drawn, instead of fading.
  - *keeps placement mode locked … (M1)*: the last part needs a label that still fades out, such as one that is no longer requested.

**Tried in a scratch copy:** no overlap at 3.7 to 4.3 s on `1280×800`, `390×844` and `375×667`; the badge keeps its usual place.

**Rejected:** leaving the eyes label out of chapter 4. On desktop the badge was then not shown, and on phones it moved away from its circle.

**Out of scope:** a label that changes its own text (such as "Gills: OPEN" to "Gills: SEALED") has the same double fade in the code. `canvas-callouts-spec.md` §3 rule 4 asks for it. Not looked at on screen.

**Also out of scope:** whether chapter 4 needs four organ labels so close together (Vijay, 2027-01-01: *"all 4 cards were about something in a small vicinity"*). Four labels are what makes a new badge push one out; this fix stops the overlap either way.

**Could go wrong:** in every story and dive, a replaced label now vanishes at once, and for a moment its place is nearly empty.

## What this change can break
- **Stories:** `mantis_shrimp_strike`
- **Elsewhere:** labels in all stories and dives (shared code)
- **Sound and smoothness:** no, one label less is drawn for half a second

## Must-run tests
- `tests/exhaustive/label-swap-overlap.test.ts`: no label is drawn over a new badge; the old label still fades if the badge finds no room
- `tests/scene-labels.test.ts`: the three tests above, corrected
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
