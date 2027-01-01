# Fix Spec: Atlas focus ring grazes neighbor pill borders (`atlas-focus-ring-pad-scale`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | 2027-01-01 | *"Simple fix — create ready card with unit test proof (scale ring pad by a.s)"* (`--qualify 4630`) |
| 2a — Build & Polish | Pending | | Trigger: `bug-run --fix 4630` |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(atlas-focus-ring-pad-scale): implemented`): |
| Archived | Pending | | |

- **Track:** `Track A — UI / Routing / State`
- **Source:** `atlas-clear-initial-focus` /check-feature S1 (`plans/code_reviews/20261230_atlas-clear-initial-focus_feature_check/report.md`, `987e792c`), finding `G.261230104630`
- **Bug ID:** `G.261230104630`
- **Player impact:** `looks wrong · on opening · stays · everyone`
- **Stuck:** 2027-01-01, proof wrong: 20270101-bugs-1: fix · stuck · proof wrong: after the approved scale-by-a.s fix the narrow-pin case picks below, but the proof still requires clear_west (.reports/bug-run/20270101-bugs-1/atlas-focus-ring-pad-scale-fix.md)
- **Size:** `S · one line in ts/atlasMap.ts plus unit test`
- **Branch:** `daily_feature`
- **Proof:** unit, fails at b20ad74e: pickCenterAtlasTarget picks center pin when neighbor sits 5.52 px outside its 1.22x scaled box (grazed by 6.1 px CSS-scaled ring)

![Marine Iguana gold focus ring grazes Gulf & FL pill border on phone](shots/atlas-focus-ring-pad-scale-phone.jpg)
*390×844 · `/?atlas=americas_hawaii` · initial Atlas load · `b20ad74e` · 2027-01-01*

![Weddell cyan focus ring grazes Penguin pill border on desktop](shots/atlas-focus-ring-pad-scale-desktop.jpg)
*1280×800 · `/?atlas=ross_sea` · initial Atlas load · `b20ad74e` · 2027-01-01*

## 1. Problem & Root Cause
`pickCenterAtlasTarget` (`ts/atlasMap.ts:1323,1350-1360`) adds `ATLAS_FOCUS_RING_PAD_PX = 5` unscaled after multiplying the candidate's footprint by its focus scale `a.s` (`1.22` for pins, `1.14` for cluster orbs). In `styles/07-atlas.css:546-551,678-683`, the outer `box-shadow: 0 0 0 5px` ring is painted inside the CSS-scaled `.atlas-pin-disc` / `.atlas-cluster-orb`, so the rendered ring actually extends `5 * 1.22 = 6.1 px` for pins and `5 * 1.14 = 5.7 px` for cluster orbs.

Because the clearance math underestimates the outer ring by `1.1 px` (pins) / `0.7 px` (orbs), initial focus picks a target whose outer ring grazes a neighbor pill border:
- `390×844` `/?atlas=americas_hawaii`: `Marine Iguana` outer gold ring overlaps `Gulf & FL` pill bottom border.
- `390×844` `/?atlas=california_current`: `Humboldt Squid` outer gold ring grazes `Blue Whale` pill bottom border.
- `1280×800` `/?atlas=ross_sea`: `Weddell` outer cyan ring grazes `Penguin` pill corner.

## 2. Proposed Fix & Files Touched
**Decided** (2027-01-01, --qualify): Simple fix — scale the `5 px` focus-ring padding by `a.s` in `pickCenterAtlasTarget` (`const r = ATLAS_FOCUS_RING_PAD_PX * a.s`). The approval covers only this.

- `ts/atlasMap.ts`: in `pickCenterAtlasTarget`, compute `const r = ATLAS_FOCUS_RING_PAD_PX * a.s;` inside the candidate loop instead of using the unscaled `ATLAS_FOCUS_RING_PAD_PX` constant.
- `tests/exhaustive/atlas-focus-ring-pad-scale.test.ts`: move `proof.txt` here in the fix commit.
- `tests/exhaustive/atlasMap.test.ts`: update the existing narrow-pin clearance fixture at line 80-85 (where `y: 375` assumed unscaled `5 px` = `56.24 px` instead of CSS-scaled `6.1 px` = `57.34 px`; shift to `y: 377` and update the comment to note `6.1 px` scaled ring).

## What this change can break
- **Stories:** none
- **Elsewhere:** Atlas initial focus selection across World View and regional maps (`americas_hawaii`, `california_current`, `ross_sea`, `indo_pacific`, `euro_africa`, `peninsula_scotia`, `gulf_florida`)
- **Sound and smoothness:** no — pure initial-focus placement math, runs only when picking a default focused marker

## Must-run tests
- `tests/exhaustive/atlas-focus-ring-pad-scale.test.ts`: fails before fix; asserts `pickCenterAtlasTarget` skips wide pin (`5.52 px` gap), narrow pin (`5.76 px` gap), and wide cluster orb (`5.56 px` gap) when the CSS-scaled outer focus ring (`6.1 px` / `5.7 px`) reaches the neighbor.
- `tests/exhaustive/atlasMap.test.ts`: all Atlas navigation & initial-focus tests pass.
- `390×844` `/?atlas=americas_hawaii` & `/?atlas=california_current`: initial focused marker's outer focus ring clears neighbor pill borders (or picks the sparsest fallback cleanly).
- `1280×800` `/?atlas=ross_sea`: initial focused marker's outer focus ring clears `Penguin` pill border.

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** No new inputs or state; `pickCenterAtlasTarget` signature and defaults unchanged.
- [x] **Idempotency & Re-Entry:** Existing focus preservation and `returnClusterFocusId` unchanged.
- [x] **History & Focus Hygiene:** Only refines the initial focused target clearance math.
- [x] **Panel-Swap Consistency:** N/A — no floating panel changes.

### Track B — Visual, Simulation & Standards Retrofit
N/A — no canvas rendering, X-Ray, narration, or simulation code changed.

### Track C — Process / Tooling (replaces A and B)
N/A — app code fix.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | | | |
| Local checkpoint commit (`fix(atlas-focus-ring-pad-scale): implemented`) | | | Clean git tree before review |
| `/check-code <base-branch> plans/fixes/atlas-focus-ring-pad-scale` | | | Reviewed sha; Must-Fix resolved and re-checked to `PASS`; deferred items |
| `/check-ui plans/fixes/atlas-focus-ring-pad-scale <base-branch> <url>` | | | Fresh build; Must-Fix resolved and re-checked to `PASS` |
