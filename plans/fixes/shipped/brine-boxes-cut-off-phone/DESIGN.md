# Fix Spec: Brine pool: two info boxes run off the right edge on phones (`brine-boxes-cut-off-phone`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-27 | *"looks good on iphone pro in landscape mode"*, *"the card is too big for iphone SE"*, *"Yes, write them"* (`bug-run --qualify`) |
| 2a — Build & Polish | Complete | 2026-12-27 | Implemented in `bug-run` (`20261227-bugs-2`) |
| 2b — Checkpoint & Review | PASS (2026-12-27, plans/code_reviews/20261227_fixes_check/report.md) | 2026-12-27 | Commit `4e0f63e` |
| Archived | Archived | 2026-12-27 | `plans/fixes/shipped/brine-boxes-cut-off-phone/` (`20261227-bugs-2`) |

- **Track:** `Track B — Visual / Simulation / Retrofit`
- **Governing standards:** [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md), [`x-ray-spec.md`](../../../rules/standards/x-ray-spec.md)
- **Source:** `20261226-wrap` F2
- **Player impact:** blocked · on opening · stays · some players
- **Size:** M · place and text for every phone size, two boxes with lines
- **Prepared:** 2026-12-27, claude, at fa9759e

![Both boxes run off the right edge](shots/brine-boxes-cut-off-phone-landscape.webp)
*`667×375` (iPhone SE) · `/?episode=brine_pool&chapter=2`, X-Ray on · 6 s, all of chapter 2 · `989e7bc` · 2026-12-27*

## 1. Problem & Root Cause
In the brine pool story, with X-Ray on (the default), the boxes "OCEAN SEAWATER (ABOVE FRONTIER)" and "ANOXIC BRINE LAKE · SALT BEATS HEAT" run off the right edge on sideways phones (`844×390`, `667×375`, `568×320`), so their ends can't be read. On upright phones both are completely off the screen, and only their dotted lines show, leading to nothing. At `910×420` they fit. Vijay saw it on the iPhone SE size, 2026-12-27.
- Cause: `ts/render/episodes/polarAbyssal/brinePool.ts`, part 10. `rightPanelX = Math.max(centerX + 132, …)`: the boxes never start further left than 132 px right of the pool's middle, whatever room is left, and their width comes from the long texts.

## 2. Proposed Fix & Files Touched
**Decided** (2026-12-27, --qualify): the long texts stay wherever they fit, and short ones show only where they don't. Not "on phones": a big iPhone Pro sideways keeps the long ones. Vijay: *"looks good on iphone pro in landscape mode"*, *"the card is too big for iphone SE"*, *"Yes, write them"*. The approval covers only this.

- **Do the long boxes fit?** They do if they end at least 6 px before the right edge at the place they have today. Then nothing changes.
- **If not, short boxes:** two short lines each, "OCEAN" / "35 PSU · O₂ OK" and "BRINE" / "165 PSU · 0% O₂", with the same live values as today. They are as narrow as their text, and end at least 12 px before the right edge, also upright, where they start further left than today.
- The dotted lines end at the boxes. The boxes stay clear of the "Salt" card, the top bar and Kame, through `brinePoolXrayCardRects` as today.
- Files: `ts/render/episodes/polarAbyssal/brinePool.ts`, `tests/side-cards-phone.test.ts`.

## What this change can break
- **Stories:** `brine_pool`
- **Elsewhere:** no
- **Sound and smoothness:** no, only place, order or visibility of something already drawn

## Must-run tests
- `tests/side-cards-phone.test.ts`: at `568×320`, `667×375`, `844×390`, `375×667` and `390×844` both boxes are fully inside the screen and don't touch each other or the "Salt" card. Fails today.
- The same file: at `932×430` and `1280×800` the long texts and their places are the same as today.
- `667×375`, `844×390`, `375×667` and `390×844`, chapter 2 at 2, 6, 12 and 20 s, X-Ray on: both boxes can be read in full, each line leads to its box, and Kame covers neither.
- `1280×800` and `932×430`, chapter 2, X-Ray on: as before. X-Ray off: no boxes.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
N/A — no routing or state change

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Applicable `rules/standards/*.md` invariants:** Every touched standard's checklist items verified ($C^0$ seam continuity, narration headroom (`≥ 1.5 s` floor, `≥ 3.0 s` for new or widened episodes), `state.time` ambient motion, live-HUD pill clearance via `exclusions`, Tier A/B/C 3D shading + crowd sprite caching, `1 - 0.74 * xa` X-Ray fade).
- [x] **Factual claims & telemetry:** Any new/changed copy or numbers are backed by verified sources (matching the episode's Science Claims Table if present).

- **Found:** At 375×667 (ch 2, 2 s) and 568×320 (ch 2, 12 s), transient spotlight pills ("Carcass Bounces on Brine!", "165 PSU Density Wall") briefly overlap the short OCEAN/BRINE X-Ray cards because spotlight placement does not exclude brine pool X-Ray cards; was there before

### Track C — Process / Tooling (replaces A and B)
N/A — app code

## Also fixed
*(Leave empty. The reviews add what they fixed beyond this spec, and the next reviewer checks every row.)*
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-27 | 848/848 passing (`tests/side-cards-phone.test.ts` updated) |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | PASS | 2026-12-27 | `shots.mjs` verified phones (`390×844`, `375×667`, `844×390`, `667×375`, `568×320`), `932×430`, `1280×800` |
| Trial (`Process / Tooling` only; replaces the browser check and `/check-ui`) | | | Command, commit, expected vs. actual; repeated by the reviewer |
| Local checkpoint commit (`fix(brine-boxes-cut-off-phone): implemented`) | Complete | 2026-12-27 | `4e0f63e` |
| `/check-code <base-branch> plans/fixes/brine-boxes-cut-off-phone` | PASS (2026-12-27, plans/code_reviews/20261227_fixes_check/report.md) | 2026-12-27 | Merged into `20261227-feature` via `20261227-bugs-2` |
| `/check-ui plans/fixes/brine-boxes-cut-off-phone <base-branch> <url>` (whenever shipped files changed; else `N/A — nothing shipped changed`) | PASS (2026-12-27, plans/code_reviews/20261227_fixes_check/report.md) | 2026-12-27 | Merged into `20261227-feature` via `20261227-bugs-2` |
