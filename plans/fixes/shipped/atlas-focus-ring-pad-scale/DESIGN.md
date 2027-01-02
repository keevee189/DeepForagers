# Fix Spec: Atlas focus ring grazes neighbor pill borders (`atlas-focus-ring-pad-scale`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2027-01-01 | *"Approve 4630"* (`--prepare 4630`): the ring as it is drawn, section 2. Earlier: *"Simple fix — create ready card with unit test proof (scale ring pad by a.s)"* (`--qualify 4630`) |
| 2a — Build & Polish | Done | 2027-01-01 | `bug-run --fix 4630` |
| 2b — Checkpoint & Review | PASS (2027-01-01, plans/code_reviews/20270101_fixes_check/report.md) | 2027-01-01 | Commit (`fix(atlas-focus-ring-pad-scale): implemented`): `71b7c200` |
| Archived | Implemented | 2027-01-01 | By `bug-run --fix 4630` (run `20270101-bugs-2`), merged into `20270101-feature` |

- **Track:** `Track A — UI / Routing / State`
- **Source:** `atlas-clear-initial-focus` /check-feature S1 (`plans/code_reviews/20261230_atlas-clear-initial-focus_feature_check/report.md`, `987e792c`), finding `G.261230104630`
- **Bug ID:** `G.261230104630`
- **Player impact:** `looks wrong · on opening · stays · some players`
- **Size:** `S · one function in ts/atlasMap.ts plus test fixtures`
- **Prepared:** 2027-01-01, claude, at `c6f5facc`
- **Suggestion:** approve, with a different fix than on 2027-01-01: scaling the pad alone changes no pick in the app
- **Branch:** `daily_feature`
- **Proof:** unit, fails at `c6f5facc`, 3 of 3: on the phone marker positions `pickCenterAtlasTarget` picks `hammerhead_breath_hold` instead of `beaked_whale` (Americas & Hawaii) and `humboldt_squid_double_life` instead of `blue_whale_gulp` (California Current); a neighbor 27.5 px from the disc's middle, inside the drawn 28.06 px ring, still counts as clear (`center` instead of `above`)

![Before and after on a phone](shots/atlas-focus-ring-pad-scale-phone.webp)
*390×844 · left pair `/?atlas=americas_hawaii`, right pair `/?atlas=california_current`, each today and with the fix below (scratch copy) · initial Atlas load · `c6f5facc` · 2027-01-01*

## 1. Problem & Root Cause
On load, the Atlas gives one marker a highlight. `pickCenterAtlasTarget` (`ts/atlasMap.ts:1334`) should pick the one nearest the middle whose highlight touches no neighbor. On phones it picks a marker whose ring covers a neighbor's name tag. Measured in the running app at `c6f5facc` (edge of the drawn ring to the nearest visible box of a neighbor):
- `390×844` `/?atlas=americas_hawaii`: `Marine Iguana` ring is 5.6 px into the `Gulf & FL` tag.
- `390×844` `/?atlas=california_current`: `Humboldt Squid` ring is 3.1 px into the `Blue Whale` tag.
- `1280×800` `/?atlas=ross_sea`: **no overlap** (the card said so before). The `Weddell` ring is 7.0 px clear of the `Penguin` tag.

**Cause:** the function does not model what is drawn. `styles/07-atlas.css:545-554,677-686` scales only the disc (`.atlas-pin-disc` `1.22`, `.atlas-cluster-orb` `1.14`) with its `5 px` ring. The function scales the **whole marker box**, with the name tag, which does not grow, and adds the ring around that box. So it is far too strict: in both phone views (and in Ross Sea) **no** marker counts as clear, and it falls back to the "least bad" one by these wrong numbers. `Beaked Whale` and `Blue Whale` are really clear, and nearer the middle.

**Why the earlier fix (`r = 5 * a.s`) is not enough:** it takes about the same 1 px off every marker, all of which already fail. Tried in the app on 8 views × 3 screen sizes: **not one pick changed**, and both overlaps stayed. Its proof was also wrong (run `20270101-bugs-1`): in the narrow-pin case `below` is a correct pick, not `clear_west`.

## 2. Proposed Fix & Files Touched
**Decision (2027-01-01):** *"Approve 4630"*. Replaces the decision of 2027-01-01 (*scale the padding by `a.s`*), which is contained in it (`(discR + 5) * s`).

**One fix:** test the two things that are really drawn against each neighbor's whole resting box (`b.fp`), and use the smaller clearance:
1. the **ring**, a circle around the disc's middle with radius `(disc radius + ATLAS_FOCUS_RING_PAD_PX) * s`;
2. the marker's own **resting box**, unscaled, without padding.

Order, tie-break, the `-1e-9` tolerance, the fallback and the signature stay as they are.

- `ts/atlasMap.ts`, only `pickCenterAtlasTarget` and its comment. Tried in a scratch copy, where it works:
  ```ts
  // in .map(), instead of the old return
  const discR = kind === 'orb' ? (isWide ? 32 : 22) : isWide ? 22 : 18;
  const discY = t.y + fp.top + discR + (kind === 'orb' ? (isWide ? 4 : 3) : 0); // orb count badge overhang
  return { id: t.id, x: t.x, y: t.y, d2: (t.x - cx) ** 2 + (t.y - cy) ** 2, fp, discY, ringR: (discR + ATLAS_FOCUS_RING_PAD_PX) * s };

  // in the inner loop, instead of the old gx, gy and minClear; `const r` goes away
  const dx = Math.max(b.x + b.fp.left - a.x, a.x - (b.x + b.fp.right), 0);
  const dy = Math.max(b.y + b.fp.top - a.discY, a.discY - (b.y + b.fp.bottom), 0);
  const gx = Math.max(b.x + b.fp.left - (a.x + a.fp.right), a.x + a.fp.left - (b.x + b.fp.right));
  const gy = Math.max(b.y + b.fp.top - (a.y + a.fp.bottom), a.y + a.fp.top - (b.y + b.fp.bottom));
  minClear = Math.min(minClear, Math.hypot(dx, dy) - a.ringR, Math.max(gx, gy));
  ```
  **Line cap:** the file has 1597 lines, the cap is 1600 (`npm test`). The version above makes exactly 1600: add no further line.
- `tests/exhaustive/atlas-focus-ring-pad-scale.test.ts`: move `proof.txt` here in the fix commit.
- `tests/exhaustive/atlasMap.test.ts`: three fixtures were built on the scaled box. New values (tried, all 10 tests pass); correct the comments beside them too:

  | Fixture | Now | New | Expected pick |
  | :--- | :--- | :--- | :--- |
  | `orbCenter` | `below_neighbor`, `y: 382` | `above_neighbor`, `y: 213` (ends at 247; orb ring starts at 243.82) | `above_neighbor` instead of `clear_west` |
  | `pinCenter` | `below_neighbor`, `y: 382` | `above_neighbor`, `y: 213` (pin ring starts at 255.06) | `pin_mid`, as now |
  | `targets` (narrow) | `below`, `y: 375` | `below`, `y: 364` (starts at 346 narrow, 330 wide; `center` ends at 342 and 334) | `center` at 400 px, `clear_west` at 1000 px, as now |
  | `ringGraze` | `below_graze`, `y: 370` | `above_graze`, `y: 233` (ends at 275; ring starts at 271.94, the scaled disc alone at 278.04) | `above_graze` instead of `below_graze` |

**Result in the scratch copy:** the ring touched no neighbor in all 24 views (World View and the 7 regions, at `390×844`, `844×390`, `1280×800`); the smallest gap is 1.1 px (`844×390` California Current, same pick as today).

**Could go wrong:** the first highlighted marker changes in 13 of the 24 views, also where nothing overlapped (for example Ross Sea on desktop: `Penguin` instead of `Weddell`), because markers nearer the middle now count as clear. The first arrow key starts from there. Disc sizes are written in the function as well as in the CSS, like the footprint numbers already are: whoever changes one must change the other.

**Out of scope:** the soft glow and the fading pulse around the ring, the highlight after arrow keys or `Esc`, where the markers sit, any CSS. `REQUIREMENTS.md` already describes the wanted behavior and stays as it is.

## What this change can break
- **Stories:** none
- **Elsewhere:** the first highlighted marker in World View and all regional maps (`americas_hawaii`, `california_current`, `ross_sea`, `indo_pacific`, `euro_africa`, `peninsula_scotia`, `gulf_florida`), also with a search active, and the marker the first arrow key starts from
- **Sound and smoothness:** no: placement math, runs only when a default marker is picked

## Must-run tests
- `tests/exhaustive/atlas-focus-ring-pad-scale.test.ts`: fails before the fix, passes after it.
- `tests/exhaustive/atlasMap.test.ts`: all pass with the new fixture values.
- `390×844` `/?atlas=americas_hawaii` and `/?atlas=california_current`: `Beaked Whale` and `Blue Whale` are highlighted on load, and the ring touches no other marker or tag.
- `1280×800` `/?atlas=ross_sea` and `844×390` `/`: the ring on load touches no other marker or tag.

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
| `npm run typecheck && npm run build && npm test` | PASS | 2027-01-01 | 801 of 801; both must-run exhaustive files: 3 of 3 and 10 of 10 |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | PASS | 2027-01-01 | Builder, headless Playwright, own server: World View and 7 regions at `390×844`, `844×390`, `1280×800`. The ring touches no neighbor on load in all 24 (smallest gap 1.0 px, `844×390` California Current). Tap, arrow key, `Esc`, search: no errors |
| Local checkpoint commit (`fix(atlas-focus-ring-pad-scale): implemented`) | Done | 2027-01-01 | `71b7c200`, clean git tree |
| `/check-code 20270101-feature plans/fixes/shipped/atlas-focus-ring-pad-scale` | PASS (2027-01-01, plans/code_reviews/20270101_fixes_check/report.md) | | |
| `/check-ui plans/fixes/shipped/atlas-focus-ring-pad-scale 20270101-feature <url>` | PASS (2027-01-01, plans/code_reviews/20270101_fixes_check/report.md) | | |
