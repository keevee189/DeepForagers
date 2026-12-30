# Fix Spec: Dolphin, sideways phone: labels cover the mud bank sign (`dolphin-mud-bank-sign-covered`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-28 | Vijay (`bug-run --qualify`), asked whether to write cards and tests for three bugs with the fixes shown: *"Only A and B"* |
| 2a — Build & Polish | Implemented | 2026-12-29 | `bug-run --fix` (`20261229-bugs-1`) |
| 2b — Checkpoint & Review | PASS (2026-12-29, plans/code_reviews/20261229_fixes_check/report.md) | 2026-12-29 | Commit (`fix(dolphin-mud-bank-sign-covered): implemented`): `165d74a5` |
| Archived | Archived (PASS (2026-12-29, plans/code_reviews/20261229_fixes_check/report.md)) | 2026-12-29 | Merged directly into `20261229-feature` by `bug-run --fix` |

- **Track:** `Track B — Visual / Simulation / Retrofit`
- **Governing standards:** [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md)
- **Source:** `20261229-prepare` C.261228223259
- **Bug ID:** C.261228223259
- **Player impact:** `looks wrong · on opening · stays · some players`
- **Size:** `S · one condition in one file, and one old test`
- **Branch:** `daily_feature`
- **Prepared:** 2026-12-28, claude, at `90b6837e`
- **Proof:** unit test (`tests/exhaustive/dolphin-mud-bank-sign-covered.test.ts`), fails at `90b6837e`: 2 of 3 checks, the sign is drawn at 844×390 and 568×320. With a trial fix all 3 passed. The third (other screens stay as they are) passes today and must stay green

![Sideways phone: two labels lie over the edges of the sign CARBONATE MUD BANK](shots/dolphin-mud-bank-sign-covered-landscape.webp)
*844×390 · `/?episode=dolphin_mud_ring&chapter=2&xray=1` · 17 s · 2026-12-28*

## 1. Problem & Root Cause
On sideways phones with X-Ray on, the labels "Melon" and "Lungs" lie over the upper corners of the sign "CARBONATE MUD BANK · 0.6 M". One picture every 2 s showed "Melon" over it all the way through chapters 1 and 2 (about 80 s), and "Lungs" for most of that time. With X-Ray off, the spotlight label "Carbonate Mud Bank (< 1 m)" covers it in chapter 1 (5 s).

`drawDolphinMudRingEpisode()` (`ts/render/episodes/cetaceanPack/dolphinMudRing.ts`) draws the sign itself, in the sand. The labels come later, on top, and don't know about it. Every other screen leaves the sign out with X-Ray on; sideways phones kept it, because it was thought to be clear of the labels there (`phone-view`, feature check S2).

## 2. Proposed Fix & Files Touched
**Decided** (2026-12-28, --qualify): leave the sign out on sideways phones; the card beside it already shows the depth. Vijay: *"Only A and B"* (this is B). The approval covers only this.

- Draw the sign only if `!short`, and with X-Ray off as today. Then remove what only served the sideways place: the `short` cases for `ly` and the line to the sign, and the comment above them.
- **An old test expects the sign:** in `tests/scene-room.test.ts` (*leaves out only what is shown twice …*) the last line, `mudBank(844, 390, 1)`, becomes `false`, with a new message. Change nothing else there.

**Files:** `ts/render/episodes/cetaceanPack/dolphinMudRing.ts`, `tests/scene-room.test.ts`

## What this change can break
- **Stories:** the Mud-Ring Dolphin, chapters 1 and 2
- **Elsewhere:** no
- **Sound and smoothness:** no

## Must-run tests
- `npm run test:exhaustive -- tests/exhaustive/dolphin-mud-bank-sign-covered.test.ts` (from `proof.txt`)
- `tests/scene-room.test.ts` (part of `npm test`), changed as named above.
- 844×390, chapters 1 and 2 at 9 s, X-Ray on and off: no sign in the sand, and the card at the right shows "Bank Depth".
- 1280×800 and 390×844, chapter 1, X-Ray off: the sign still shows.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
N/A — nothing but what is drawn.

### Track B — Visual, Simulation & Standards Retrofit
- [ ] **Applicable `rules/standards/*.md` invariants:** `canvas-callouts-spec.md`: no label over another.
- [ ] **Factual claims & telemetry:** N/A — no fact changes.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-29 | 3/3 proof, 862/862 unit tests pass |
| Live browser check (`1280×800` & `390×844`) | PASS (2026-12-29, plans/code_reviews/20261229_fixes_check/report.md) | 2026-12-29 | After-fix shots captured by bug-builder |
| Local checkpoint commit (`fix(dolphin-mud-bank-sign-covered): implemented`) | DONE | 2026-12-29 | `165d74a5` |
| `/check-code 20261229-feature plans/fixes/shipped/dolphin-mud-bank-sign-covered` | PASS (2026-12-29, plans/code_reviews/20261229_fixes_check/report.md) | 2026-12-29 | Merged directly into `20261229-feature` |
| `/check-ui plans/fixes/shipped/dolphin-mud-bank-sign-covered 20261229-feature <url>` | PASS (2026-12-29, plans/code_reviews/20261229_fixes_check/report.md) | 2026-12-29 | Merged directly into `20261229-feature` |
