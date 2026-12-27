# Fix Spec: Vertical Migration: the water line runs through the small card on phones (`migration-water-over-card`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-27 | *"Yes, both"*, *"Yes, write them"* (`bug-run --qualify`) |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(migration-water-over-card): implemented`): |
| Archived | Pending | | |

- **Track:** `Track B — Visual / Simulation / Retrofit`
- **Governing standards:** [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md)
- **Source:** `20261225-bugs-1` F2
- **Player impact:** blocked · on opening · stays · some players
- **Size:** M · drawing order in the shared renderer
- **Prepared:** 2026-12-27, claude, at fa9759e

![The water line crosses out the text of the card](shots/migration-water-over-card-phone.jpg)
*`390×844` · `/?episode=dvm&xray=1` · from 65 s · picture from the finding, seen again at `fa9759e`, 2026-12-27*

## 1. Problem & Root Cause
In the Great Vertical Migration on upright phones, the water line is drawn over the `Time` / `Belly glow` card at the top right, so its text looks crossed out (65 to 105 s). Seen again on 2026-12-27 at `390×844` and `412×915`, at 65 and 90 s. Sideways phones are fine.
- Cause: `ts/renderer.ts` step 10 (`_drawSurfaceWaves`) runs after the story has drawn its card (`ts/render/episodes/polarAbyssal/dvm.ts`, part 8).

## 2. Proposed Fix & Files Touched
**Decided** (2026-12-27, --qualify): the card is drawn on top of the water. Vijay: *"Yes, both"*, *"Yes, write them"*. The approval covers only this.

- Part 8 of the story (the card, nothing else) is drawn after step 10 of the renderer. Its place, look and fading stay the same.
- Only this story: the order for every other story and dive stays as it is.
- Files: `ts/render/episodes/polarAbyssal/dvm.ts`, `ts/renderer.ts`.

## What this change can break
- **Stories:** `dvm`
- **Elsewhere:** `ts/renderer.ts` is shared: the order of drawing in the other stories must not change
- **Sound and smoothness:** no, only place, order or visibility of something already drawn

## Must-run tests
- A unit test that records the drawing order: in `dvm`, the card comes after the water line. Fails today.
- `390×844` and `412×915`, `/?episode=dvm&xray=1`, 65 and 90 s: no line runs through the card, and its text can be read.
- `844×390` and `1280×800`, the same moments: as before. Another story with water in view (`brinicle`), `390×844`: as before.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
N/A — no routing or state change

### Track B — Visual, Simulation & Standards Retrofit
- [ ] **Applicable `rules/standards/*.md` invariants:** Every touched standard's checklist items verified ($C^0$ seam continuity, narration headroom (`≥ 1.5 s` floor, `≥ 3.0 s` for new or widened episodes), `state.time` ambient motion, live-HUD pill clearance via `exclusions`, Tier A/B/C 3D shading + crowd sprite caching, `1 - 0.74 * xa` X-Ray fade).
- [ ] **Factual claims & telemetry:** Any new/changed copy or numbers are backed by verified sources (matching the episode's Science Claims Table if present).

### Track C — Process / Tooling (replaces A and B)
N/A — app code

## Also fixed
*(Leave empty. The reviews add what they fixed beyond this spec, and the next reviewer checks every row.)*
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | | | |
| Trial (`Process / Tooling` only; replaces the browser check and `/check-ui`) | | | Command, commit, expected vs. actual; repeated by the reviewer |
| Local checkpoint commit (`fix(migration-water-over-card): implemented`) | | | Clean git tree before review |
| `/check-code <base-branch> plans/fixes/migration-water-over-card` | | | Reviewed sha; Must-Fix resolved and re-checked to `PASS`; deferred items |
| `/check-ui plans/fixes/migration-water-over-card <base-branch> <url>` (whenever shipped files changed; else `N/A — nothing shipped changed`) | | | Fresh build; Must-Fix resolved and re-checked to `PASS` |
