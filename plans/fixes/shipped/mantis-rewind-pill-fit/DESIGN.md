# Fix Spec: Mantis Shrimp rewind pill text overflows box (`mantis-rewind-pill-fit`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-28 | Vijay: *"approve"* (`bug-run --prepare 3`: approved single-file font-fit fix in `mantisShrimpStrikeCard.ts`, `proof.txt`, and must-run tests) |
| 2a — Build & Polish | Implemented | 2026-12-28 | `bug-run` (`20261228-bugs-2`) |
| 2b — Checkpoint & Review | PASS (2026-12-28, plans/code_reviews/20261228_fixes_check/report.md) | 2026-12-28 | Commit (`fix(mantis-rewind-pill-fit): implemented`): `b8f497f8` |
| Archived | Implemented | 2026-12-28 | Moved to `plans/fixes/shipped/mantis-rewind-pill-fit/` |

- **Track:** `Track B — Visual / Simulation / Retrofit`
- **Governing standards (if Track B):** [`canvas-callouts-spec.md`](../../rules/standards/canvas-callouts-spec.md)
- **Source:** `20261226-low-seabeds` F4
- **Player impact:** `looks wrong · on opening · clears itself · everyone`
- **Size:** `S · fit phase badge font in mantisShrimpStrikeCard.ts`
- **Branch:** `daily_feature`
- **Prepared:** 2026-12-28, antigravity, at `611602c3`
- **Suggestion:** approve, clean single-file font-fit fix with failing unit proof
- **Proof:** unit test (`tests/exhaustive/mantis-rewind-pill-fit.test.ts`), fails at `611602c3`: 7 phase badges overflow the 132 px pill (worst: `"↺ REWINDING 2.7 MS STRIKE…"` 148.2 px > 124 px max)

![REWINDING 2.7 MS STRIKE touches box edges in STRIKE & STRAIN card](shots/mantis-rewind-pill-fit-landscape.jpg)
*844×390 · `/?episode=mantis_shrimp_strike&chapter=3` · 7 s · `437ecda` · 2026-12-27 (reconfirmed at `611602c3`, 6 s, on `844×390` and `1280×800`)*

## 1. Problem & Root Cause
In `mantis_shrimp_strike`, the `"STRIKE & STRAIN"` Tier 4 side card (`drawMantisTelemetryCard()` in `ts/render/episodes/sensoryReef/mantisShrimpStrikeCard.ts`, lines 155–162) draws its bottom status pill at `bx + 10` with width `boxW - 20 = 132 px` (inside `mantisTelemetryCardRect()`'s `boxW = 152` in `ts/render/episodesShared.ts`, lines 912–918) and renders `ep.phaseLabel.toUpperCase()` at a fixed `'800 9.5px Nunito, sans-serif'` with no `measureText()` check, no font-size adjustment, and no `maxWidth` cap.

`computeMantisShrimpKinematics()` in `ts/episodes/mantisShrimpStrike.ts` sets `phaseLabel` up to 26 characters — most visibly `'↺ Rewinding 2.7 ms Strike…'` (Beat 3b, ~148 px at 9.5 px bold Nunito), which overflows both edges of the 132 px pill on `844×390` and `1280×800` at 6 s into chapter 3. Other Chapter 3–4 labels (`'1.0× Real Speed • 2.7 ms!'`, `'↺ 500× Slow-Mo • 23 m/s'`, `'↺ Hit #2 • 4,700°C Flash'`, `'Live • Shell Shattered'`, `'Bouligand Armor Intact'`) also graze or exceed the padded inner width.

Widening `mantisTelemetryCardRect()` (`boxW = 152`) is avoided because `tests/sim-hud-xray.test.ts` enforces that every Tier 4 card clears `.voice-qa-panel` on landscape phones (`667×375`, `844×390`, `915×412`) and sibling cards are `144–154 px` wide.

## 2. Proposed Fix & Files Touched
- `ts/render/episodes/sensoryReef/mantisShrimpStrikeCard.ts` (`drawMantisTelemetryCard`, lines 155–162):
  - Widen the inner status pill slightly within the existing 152 px card from `bx + 10, boxW - 20` (`132 px`) to `bx + 8, boxW - 16` (`136 px`), keeping clean clearance inside the 14 px rounded card border.
  - Before calling `ctx.fillText`, measure `const badgeText = ep.phaseLabel.toUpperCase()` at `9.5 px` (`'800 9.5px Nunito, sans-serif'`). If `ctx.measureText(badgeText).width > innerMaxW` (where `innerMaxW = badgeW - 12 = 124 px`, giving `≥ 6 px` horizontal padding on each side), scale the font size down proportionally (`Math.max(7.5, Math.floor((9.5 * innerMaxW / measuredW) * 2) / 2)`) and set `ctx.font = \`800 ${fitPx}px Nunito, sans-serif\``.
  - Pass `innerMaxW` as the 4th (`maxWidth`) argument to `ctx.fillText(badgeText, bx + boxW * 0.5, badgeY + 14, innerMaxW)` as a hard overflow guard.

**Out of scope:** changing `mantisTelemetryCardRect()` width (`boxW = 152`) in `ts/render/episodesShared.ts`, shortening `ep.phaseLabel` strings in `ts/episodes/mantisShrimpStrike.ts` (shared with `ts/ui/controllers/hud.ts` and `ts/app.ts`), or changing other episodes' telemetry cards.

## What this change can break
- **Stories:** `mantis_shrimp_strike` (status badge legibility if font scales too small on long labels; pill border touching card corner if inset is too small)
- **Elsewhere:** no — `drawMantisTelemetryCard()` is used only by `mantis_shrimp_strike` (upright phone uses the compact card in `ts/render/sideCards.ts`, which omits the badge)
- **Sound and smoothness:** no — one `measureText()` call per frame inside an existing side card

## Must-run tests
- `npm run test:exhaustive -- tests/exhaustive/mantis-rewind-pill-fit.test.ts` (from `plans/fixes/mantis-rewind-pill-fit/proof.txt`): verifies every Mantis phase badge across chapters 1–4 fits inside the pill with `≥ 4 px` padding per side and the pill stays inside the card at `844×390` and `1280×800`.
- Live visual check at `844×390` and `1280×800` on `/?episode=mantis_shrimp_strike&chapter=3` at 5 s (`1.0× REAL SPEED`), 6 s (`↺ REWINDING 2.7 MS STRIKE…`), and 8 s (`↺ 500× SLOW-MO`): badge text cleanly padded inside pill with no clipping or cramped glyphs.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
N/A — side card badge typography fit only.

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Applicable `rules/standards/*.md` invariants:** keeps Tier 4 side-card typography legible in bundled `Nunito` without changing `mantisTelemetryCardRect()` exclusions under `canvas-callouts-spec.md`.
- [x] **Factual claims & telemetry:** no numeric or factual changes.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS (2026-12-28, plans/code_reviews/20261228_fixes_check/report.md) | 2026-12-28 | Run before `do merge --tested` |
| `npm run test:exhaustive -- tests/exhaustive/mantis-rewind-pill-fit.test.ts` | PASS | 2026-12-28 | Passed in `bug-run` (`b8f497f8`) |
| Live browser check (`844×390`, `1280×800`, `390×844`) | PASS | 2026-12-28 | `desktop-006s.jpg`, `landscape-006s.jpg`, `phone-006s.jpg` |
| Local checkpoint commit (`fix(mantis-rewind-pill-fit): implemented`) | Done | 2026-12-28 | `b8f497f8` |
| `/check-code <base-branch> plans/fixes/mantis-rewind-pill-fit` | PASS (2026-12-28, plans/code_reviews/20261228_fixes_check/report.md) | 2026-12-28 | Checked by `/check-daily` with all fixes of the day |
| `/check-ui plans/fixes/mantis-rewind-pill-fit <base-branch> <url>` | PASS (2026-12-28, plans/code_reviews/20261228_fixes_check/report.md) | 2026-12-28 | Checked by `/check-daily` with all fixes of the day |

## Decision Log
- 2026-12-28 · Approved single-file pill width + `measureText()` font-fit fix in `ts/render/episodes/sensoryReef/mantisShrimpStrikeCard.ts`, `proof.txt`, and must-run tests · Vijay: *"approve"*
