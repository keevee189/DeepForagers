# Fix Spec: Hammerhead: "GILLS SEALED" while the label still says "Gills: OPEN" (`hammerhead-gills-tag-early`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Abandoned | 2026-12-27 | Vijay: *"Yes, abandon it"*, agreed: Not a bug: tag and label change about 0.7 s apart while the gills close. The new text labels have since made the banner wait for the closed gills, like the label; read in the code, not checked in the app |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(hammerhead-gills-tag-early): implemented`): |
| Archived | Pending | | |

- **Track:** `Track B — Visual / Simulation / Retrofit`
- **Governing standards:** [`canvas-callouts-spec.md`](../../../../rules/standards/canvas-callouts-spec.md)
- **Source:** `20261224-quick-fixes-20261224` F3
- **Player impact:** blocked · on opening · clears itself · everyone
- **Prepared:** 2026-12-25, claude, at b1fd979

![The tag says GILLS SEALED, the label Gills: OPEN](shots/hammerhead-gills-tag-early-phone.jpg)
*`390×844` · `/?episode=hammerhead_breath_hold&chapter=2&xray=1` · about 4.5 s · `b1fd979` · 2026-12-25*

## 1. Problem & Root Cause
For about half a second in chapter 2 the tag says "GILLS SEALED • THERMOS LOCKED", while the X-Ray label and the side card still say the gills are open. On phones and desktop.
- Cause: `ts/render/episodes/pelagicHunters/hammerheadBreathHold.ts`. The tag starts at a fixed time (`storyT >= 27.5`, line 970); label and card wait until the gills are nearly shut (`ep.gillOpenAmount < 0.35`, lines 49, 158 and 297).
- Low priority.

## 2. Proposed Fix & Files Touched
**Decided** (2026-12-25, --qualify): tag, label and side card change at the same moment. Vijay: *"Yes, drop and write"*. The approval covers only this.

- The tag also waits for `isSealed`. It still ends at 33.5 s. Label and card stay as they are: they follow the gills that are drawn.
- Files: `ts/render/episodes/pelagicHunters/hammerheadBreathHold.ts`.

## Must-run tests
- `tests/sim-hud-xray.test.ts` (or the story's own test): from 27 to 34 s in small steps, the tag is never drawn while the label says "Gills: OPEN". Fails today.
- `390×844` and `1280×800`, chapter 2 from 4 to 6 s, X-Ray on: tag, label and card agree in every picture, and the tag does appear.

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
| Local checkpoint commit (`fix(<id>): implemented`) | | | Clean git tree before review |
| `/check-code <base-branch> plans/fixes/<id>` | | | Reviewed sha; Must-Fix resolved and re-checked to `PASS`; deferred items |
| `/check-ui plans/fixes/<id> <base-branch> <url>` (whenever shipped files changed; else `N/A — nothing shipped changed`) | | | Fresh build; Must-Fix resolved and re-checked to `PASS` |
