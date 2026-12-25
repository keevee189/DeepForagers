# Fix Spec: Coral Spawning: the coral sticks out of the water on sideways phones (`coral-reef-low-on-phones`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-25 | *"we will have to bring the coral down a few 100 pixels"*, *"Yes, those too"* (`bug-run --qualify`) |
| 2a — Build & Polish | Done | 2026-12-25 | Trigger: `bug-run --ready 2,3` (`189e4d0`, repair `14db1d3`) |
| 2b — Checkpoint & Review | PASS | 2026-12-25 | Commit (`fix(coral-reef-low-on-phones): implemented`): `189e4d0`, repaired at `14db1d3` |
| Archived | Archived | 2026-12-25 | Moved to `plans/fixes/shipped/coral-reef-low-on-phones/` |

- **Track:** `Track B — Visual / Simulation / Retrofit`
- **Governing standards:** [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md), [`x-ray-spec.md`](../../../rules/standards/x-ray-spec.md)
- **Source:** `20261224-phone-view` F5 and F6
- **Player impact:** blocked · on opening · stays · some players
- **Prepared:** 2026-12-25, claude, at b1fd979

![The coral reaches above the water, and two lines of the small card overlap](shots/coral-reef-low-on-phones-landscape.jpg)
*`861×384` · `/?episode=coral_spawning&chapter=3&xray=1` · chapter 3, X-Ray off (top) and on (bottom) · `b1fd979` · 2026-12-25*

## 1. Problem & Root Cause
1. **The coral stands out of the water** on sideways phones, in all four chapters, X-Ray on or off. The eggs have no way up, and that is the story.
   - Cause: `ts/episodes/coralSpawning.ts`, the scene layout keeps `bottomInset` free at the bottom: 190 px, or 380 px up to 768 px of width. With a height of 384 px, only about y 104 to 244 is left for the scene.
2. **Two lines of the side card overlap** with X-Ray on: "Nights 1–6" and "Upward Snow • ~0.5 cm/s" (seen at `844×390` and `861×384`, not at `667×375`).
   - Cause: `drawCoralSpawningCard` (`ts/render/episodes/deepTinyLife/coralSpawning.ts`) uses the large rows from 700 px of width, but the card is only 132 px high there.
3. **Upright phones and tablets** have empty water below the reef: about 100 px at `412×915`, about 200 px at `768×1024` (read off a picture). At 768 px it is the same 380 px.

## 2. Proposed Fix & Files Touched
**Decided** (2026-12-25, --qualify): the reef moves down on sideways phones, upright phones and upright tablets, and the small card becomes readable. Laptops and sideways tablets stay as they are. Vijay: *"we will have to bring the coral down a few 100 pixels"*, *"Yes, those too"*. The approval covers only this.

- **Sideways phones:** as in the mock-up, which used `bottomInset` 26, the water surface at y 96 and an egg cluster radius of 66. Starting values, not fixed ones.
- **Upright phones and tablets:** the reef near the bottom, clear of Kame and the Story Panel. There is no mock-up for these: show pictures before the merge.
- **Side card:** the smaller rows on sideways phones.
- Files: `ts/episodes/coralSpawning.ts`, `ts/render/episodes/deepTinyLife/coralSpawning.ts`.
- `phone-fixes` moves the small card on upright phones to 120 px, and the water surface has to stay 8 px below it (`tests/scene-room.test.ts`).
- In the mock-up, "Synchronized Reef Eruption" covered part of "F_buoy > F_grav" at `568×320` with X-Ray on. Today they do not overlap: it must not get worse.

## Must-run tests
- `tests/scene-room.test.ts`: at `861×384`, `844×390`, `667×375` and `568×320` the top of the tallest coral is below the water surface; at `412×915` and `768×1024` the reef's base is lower than today and above the Story Panel; at `1280×800` and `1024×768` the layout is unchanged. Fails today.
- `tests/scene-room.test.ts` (or the card's own test): no two lines of the side card overlap at `844×390` and `861×384`. Fails today.
- `861×384`, `568×320`, `412×915`, `768×1024`, all 4 chapters, X-Ray on and off: coral under water, eggs rise, labels clear of Kame and the panel, card lines readable.
- `1280×800`: same picture as before.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
N/A — no routing or state change

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Applicable `rules/standards/*.md` invariants:** Every touched standard's checklist items verified ($C^0$ seam continuity, narration headroom (`≥ 1.5 s` floor, `≥ 3.0 s` for new or widened episodes), `state.time` ambient motion, live-HUD pill clearance via `exclusions`, Tier A/B/C 3D shading + crowd sprite caching, `1 - 0.74 * xa` X-Ray fade).
- [x] **Factual claims & telemetry:** Any new/changed copy or numbers are backed by verified sources (matching the episode's Science Claims Table if present).

### Track C — Process / Tooling (replaces A and B)
N/A — app code

## Also fixed
*(Leave empty. The reviews add what they fixed beyond this spec, and the next reviewer checks every row.)*
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

- **Found:** At `861×384` ch3 X-Ray on, spotlight badge `Synchronized Reef Eruption` overlaps the top edge of `F_buoy > F_grav (~0.5 cm/s)` (ch2: `Bundles Setting at Mouth` overlaps `BUNDLES SET`); `placeSpotlightBadge` (`ts/render/hudLayout.ts`) does not receive episode `labelRects`, and lowering the coral opened up the upper-left quadrant on `861×384` (still clear at `568×320`); caused by the fix.

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-25 | 765 pass, 0 fail (including 2 new layout/card tests + spotlight-clearance regression test in `tests/scene-room.test.ts`) |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | PASS | 2026-12-25 | Verified in `check-ui` re-check on Antigravity `:8129` (`568×320`, `861×384`, `844×390`, `412×915`, `768×1024`, `1280×800`) |
| Trial (`Process / Tooling` only; replaces the browser check and `/check-ui`) | N/A | | App code |
| Local checkpoint commit (`fix(coral-reef-low-on-phones): implemented`) | PASS | 2026-12-25 | `189e4d0` (repaired at `14db1d3`) |
| `/check-code 20261225-bugs-1 plans/fixes/coral-reef-low-on-phones` | PASS | 2026-12-25 | Reviewed 189e4d0, fixes verified at 14db1d3; fixed: M1; listed: none |
| `/check-ui plans/fixes/coral-reef-low-on-phones 20261225-bugs-1 http://localhost:8129` | PASS | 2026-12-25 | Reviewed 189e4d0, fixes verified at 14db1d3 (Antigravity :8129); short check; fixed: M1 (M2 also resolved); open: none |
