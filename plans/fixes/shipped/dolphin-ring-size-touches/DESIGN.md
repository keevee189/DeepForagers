# Fix Spec: Dolphin, small numbers card: "Ring Size" touches its value (`dolphin-ring-size-touches`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-28 | Vijay (`bug-run --qualify`), asked whether to write cards and tests for three bugs with the fixes shown: *"Only A and B"* |
| 2a — Build & Polish | Implemented | 2026-12-29 | `bug-run --fix` (`20261229-bugs-1`) |
| 2b — Checkpoint & Review | PASS (2026-12-29, plans/code_reviews/20261229_fixes_check/report.md) | 2026-12-29 | Commit (`fix(dolphin-ring-size-touches): implemented`): `4750f232` |
| Archived | Archived (PASS (2026-12-29, plans/code_reviews/20261229_fixes_check/report.md)) | 2026-12-29 | Merged directly into `20261229-feature` by `bug-run --fix` |

- **Track:** `Track B — Visual / Simulation / Retrofit`
- **Governing standards:** [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md)
- **Source:** `20261229-prepare` C.261228223258
- **Bug ID:** C.261228223258
- **Player impact:** `looks wrong · on opening · stays · some players`
- **Size:** `S · one width in one file`
- **Branch:** `daily_feature`
- **Prepared:** 2026-12-28, claude, at `90b6837e`
- **Proof:** unit test (`tests/exhaustive/dolphin-ring-size-touches.test.ts`), fails at `90b6837e`: 2 px between "Ring Size" and "Whipped (~x.x m)", at least 10 are needed. With a trial fix (190 px wide) it passed

![The small card on an upright phone: Ring Size and Whipped (~3.5 m) run into each other](shots/dolphin-ring-size-touches-phone.webp)
*390×844 · `/?episode=dolphin_mud_ring&chapter=2&xray=1` · 17 s · 2026-12-28*

## 1. Problem & Root Cause
On upright phones the small card shows "Ring SizeWhipped (~3.5 m)" as one word, from about 10 s into chapter 2 until chapter 3 (seen at 390×844 and 360×740).

`smallSideCard()` in `ts/render/sideCards.ts` makes this card 178 px wide. In the app's font the label is 49 px and the value 103 px wide; with 12 px of padding on each side, 2 px are left between them.

## 2. Proposed Fix & Files Touched
**Decided** (2026-12-28, --qualify): make this small card a little wider. Vijay: *"Only A and B"* (this is A). The approval covers only this.

- In the case `dolphin_mud_ring`, `w: 190` instead of `178`: a gap of 14 px. The words stay, and so do the other stories' cards.

**Files:** `ts/render/sideCards.ts`

## What this change can break
- **Stories:** the Mud-Ring Dolphin, upright phones
- **Elsewhere:** no
- **Sound and smoothness:** no

## Must-run tests
- `npm run test:exhaustive -- tests/exhaustive/dolphin-ring-size-touches.test.ts` (from `proof.txt`)
- 390×844 and 360×740, chapter 2 at 16 s: a clear gap, and the card ends 14 px from the right edge as before. Tap it: the big card opens and closes as before.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
N/A — nothing but what is drawn.

### Track B — Visual, Simulation & Standards Retrofit
- [ ] **Applicable `rules/standards/*.md` invariants:** the card stays inside the screen, and nothing new lies under it.
- [ ] **Factual claims & telemetry:** N/A — no fact changes.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-29 | Proof & full unit suite green |
| Live browser check (`1280×800` & `390×844`) | PASS (2026-12-29, plans/code_reviews/20261229_fixes_check/report.md) | 2026-12-29 | After-fix shots captured by bug-builder |
| Local checkpoint commit (`fix(dolphin-ring-size-touches): implemented`) | DONE | 2026-12-29 | `4750f232` |
| `/check-code 20261229-feature plans/fixes/shipped/dolphin-ring-size-touches` | PASS (2026-12-29, plans/code_reviews/20261229_fixes_check/report.md) | 2026-12-29 | Merged directly into `20261229-feature` |
| `/check-ui plans/fixes/shipped/dolphin-ring-size-touches 20261229-feature <url>` | PASS (2026-12-29, plans/code_reviews/20261229_fixes_check/report.md) | 2026-12-29 | Merged directly into `20261229-feature` |
