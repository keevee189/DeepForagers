# Fix Spec: X-Ray Pill Legibility Follow-Up (`xray-pill-followup`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/fixes/<id>/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixed/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-07 | Drafted from the critique of [`xray-pill-legibility`](../../fixed/xray-pill-legibility/DESIGN.md) on branch `20261207-xray-pill-legibility-review` (cut from `20261207` at `8b4765b`). Vijay: *"can you please build the 'fix' spec please"* → Vijay: *"fix spec approved"* |
| Implemented | Done | 2026-12-07 | Commits: 795ff41, db8ed8c, 3351738 |
| Archived | Done | 2026-12-07 | Vijay: *"verified archive the fix"* → moved to \`plans/fixed/xray-pill-followup/\` |

- **Track:** `Track B — Visual / Simulation / Retrofit`
- **Governing standards:** [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md), [`x-ray-spec.md`](../../../rules/standards/x-ray-spec.md), [`episode-pacing-and-continuity-spec.md`](../../../rules/standards/episode-pacing-and-continuity-spec.md) (C⁰ continuity of the lifted hero)

### Decision Log
| Date | Decision | Rejected alternatives | Why |
| :--- | :--- | :--- | :--- |
| 2026-12-07 | Keep Vijay's trade-off: shorter pill labels in exchange for the larger font. Every new label is the same length or shorter, except the N₂ house wording (+4 chars) | Restoring the long 10.5px-era labels | Vijay chose shorter labels so the bigger pills stay inside their bounds. |
| 2026-12-07 | Lung pills go back to **"N₂ Limited"** | Keeping "Low N₂" | "N₂ Limited" is the house wording set the same day by [`no-bends-claim`](../../fixed/no-bends-claim/DESIGN.md), and it is still on screen in the HUD (`ts/ui/hudText.ts:100`) and badges (`ts/simEngine.ts:3593`). "Low N₂" can read as "the lungs hold little nitrogen", which is not the claim (collapse limits N₂ *uptake into blood*). |
| 2026-12-07 | Keep `Spermaceti • Cooled` / `Warm` without "(Dense)" / "(Buoyant)" | Adding the density words back | The spermaceti buoyancy-control idea (Clarke 1970s) is still debated. The short label makes no claim it can't back up. |
| 2026-12-07 | Lift the whole cuttlefish action layer on narrow viewports by a **constant per-viewport offset** computed from the fallback Story inset, not the live one | Using the live `bottomInset` (Story card height changes per chapter) | A live inset would move the hero at chapter boundaries (C⁰ break). A constant offset can't blip. |
| 2026-12-07 | Drop the duplicate `Depth` row from the compact (phone) cuttlefish card instead of shrinking its fonts | Keeping 4 rows at 8.5–9.8px | Depth is already in the phone telemetry bar. Removing it gives back room for type no smaller than the desktop card's. |
| 2026-12-07 (build) | Compact cuttlefish card is **148 px** wide (same as desktop), not 128 px | Keeping 128 px | Measured in Chrome: at the desktop sizes, `Club Speed` (54 px) + `15.0 m/s PK` (62 px) need 116 px but a 128 px card leaves only 110 px. Same width as desktop, 156 px tall. |
| 2026-12-07 (build) | On phones, pill slots sit 1.9× farther above/below the cuttlefish (`slotSpread`) | Desktop slot offsets | Once lifted into view, 5 phone pills at the desktop offsets stacked right over the 125 px hero and hid it. |
| 2026-12-07 (build) | On phones, the `CRAB HYPNOTIZED` badge goes under the crab (`+34 px`) instead of above it (`−54 px`) | Leaving it above | Above the crab it landed on the lower X-Ray pills (Tier 3 must never cover Tier 1). |
| 2026-12-07 | Out of scope here, moved to the canvas type-scale fix: hero pills dimming to 20% during spotlights (`ts/renderer.ts:2201`), best-effort spotlight-badge avoidance (4 tries, then overlap), per-frame badge re-placement jitter, Tier 2 environment labels drawn over pills | Fixing them here | They are shared, cross-episode behaviors that need the type scale and a layout-priority rule, not a patch. |
| 2026-12-07 (review fix) | Mobile Cuttlefish pill fan (`isCompactCanvas`): 1 pill top-left (`Cuttlebone • NN% Gas`), 1 pill right below the compact card (`Skin Nerves 2.5 Hz` / `Brain & Nerves`), and 3 concise pills on one horizontal row below the hero (`Ink • Ready`/`Ink • Fired!`, `3 Hearts NN bpm`, `Coiled Tentacles`/`Tentacles 25 ms`) | Stacked 2-top / 3-bottom slots with `1.9×` `slotSpread` | Stacked columns forced dashed leaders across sibling pill boxes; the 1-top / 1-right / 3-bottom-row fan keeps zero leader crossings while preserving all live telemetry and leaving desktop (`> 640 px`) unchanged. |
| 2026-12-07 (review fix) | Mobile Ch 4 `INK PSEUDOMORPH DECOY` badge sits at `bandBottom - 12` (`h - hudFallbackBottomInset(w) - HUD_PILL_PAD - 12`) below the bottom pill row on compact viewports | `ep.inkY * h - stageLift - 58` above the ink decoy | Above the decoy it landed directly over the `Cuttlebone • 78% Gas` pill (Tier 3 must never cover Tier 1). |

## 1. Problem & Root Cause
Found by reviewing `xray-pill-legibility` (commits `9e47f54`, `7d315bb`) live at `1280×800` and `390×844` (whale, seal, leatherback, cuttlefish Ch2/Ch3, sailfish Ch2; 0 console errors).

1. **"Low N₂" undoes the No Bends house wording.** `ts/render/divers.ts:460` (whale), `:867` (seal), `:1195` (Weddell), `:1573` (narwhal) now show `Lungs NN% • Low N₂`. In the same frame the HUD shows `Lung Volume NN% • N₂ Limited`. The runtime-text guard misses it because canvas X-Ray pill text is not in `tests/fixtures/runtime-text.catalog.txt`.
2. **Phone cuttlefish card text shrank.** In `drawCuttlefishTelemetryCard()` (`ts/render/episodes/sensoryReef.ts:1794`), the compact card (`w < 640`) uses `8.5–9.8px` type, smaller than the old `10.5px` pills. That defeats the point of a legibility fix.
3. **On phones, the cuttlefish pills point at nothing.** The hero is placed at `ep.cy * h` with `cy ∈ [0.52, 0.72]` (`ts/episodes.ts:7059–7244`). At `390×844` that is `y ≈ 440–608`, behind a Story card that starts around `y ≈ 465–530`. The 5 pills are clamped above the card, so they stack as a floating list. Their leader lines run down through other pills into the card. The mobile test added by the last fix (`tests/simulation.test.ts`, "keeps Cuttlefish 5 X-Ray pills clear…") passes because it puts the hero at `h * 0.46` with hand-copied organ offsets, not where the real kinematics put it.
4. **Three labels lost meaning when shortened.** `Full Circulation` / `Core Blood Only` (seal) no longer say they're about blood, and they differ in width, so the pill jumps when the state flips. `♥ Slow Dive Heart` (leatherback) is awkward English. `Myoglobin O₂ (~50%)` (whale, narwhal) leaves "50% of what?" unanswered. That label also shows as the diver tag in `ts/ui/controllers.ts:2136` and `ts/data.ts:114`.
5. **Loose ends.** Three different phone cut-offs: `≤ 640` (pills), `< 640` (cuttlefish card), `≤ 768` (fallback inset). The compact card's `y = 112` is a magic number, equal to `HUD_FALLBACK_TOP_INSET + HUD_PILL_PAD`.

## 2. Proposed Fix & Files Touched

### 2.1 Labels (`ts/render/divers.ts`, `ts/divers.ts`)
| Where | Shipped | Chars | New | Chars |
| :--- | :--- | :---: | :--- | :---: |
| whale / seal / Weddell / narwhal lung pill | `Lungs NN% • Low N₂` | 18 | `Lungs NN% • N₂ Limited` | 22 |
| seal blood pill (normal) | `Full Circulation` | 16 | `Blood: Full Flow` | 16 |
| seal blood pill (dive) | `Core Blood Only` | 15 | `Blood: Core Only` | 16 |
| leatherback heart pill | `♥ Slow Dive Heart` | 17 | `♥ Heart Slows` | 13 |
| whale & narwhal `oxygenStores.pillLabel` | `Myoglobin O₂ (~50%)` | 19 | `~50% O₂ in Muscle` | 17 |

Unchanged on purpose: `Spermaceti • Cooled` / `Warm`, `Stomach • Low Fill`, `Air Sacs + Lungs NN%`, `Air-Coat NN%`.

### 2.2 Phone cuttlefish card (`ts/render/episodes/sensoryReef.ts`, `ts/render/episodesShared.ts`)
- The compact card drops the `Depth` row in every chapter's row set. No compact font is smaller than its desktop counterpart: title `800 9.5px Outfit`, labels `700 10px Nunito`, values `800 11px Nunito`, status `800 9.2px Nunito`. Card is `148 px` wide (as desktop) and `156 px` tall; the 4-row Ch 3 layout must fit inside it (see Decision Log, build).
- `cuttlefishTelemetryCardRect()` uses `HUD_FALLBACK_TOP_INSET + HUD_PILL_PAD` instead of the literal `112`.

### 2.3 Phone cuttlefish framing (`ts/render/episodes/sensoryReef.ts`, `ts/renderer.ts`, `ts/render/hudLayout.ts`)
- Add a pure `cuttlefishStageLift(w, h): number` in `ts/render/hudLayout.ts` (no DOM, so `ts/episodes.ts` spotlight anchors and `ts/renderer.ts` hit-testing share it). It returns `0` when `!isCompactCanvas(w)`. Otherwise it returns the constant upward shift that puts the hero's lowest keyframe (`cy = 0.72`) plus its body half-height (`~0.2 L`) at or above `h − hudFallbackBottomInset(w) − HUD_PILL_PAD`. It is a constant per viewport size, so chapter boundaries can't blip. At `390×844` it is `225 px`; `0` at `> 640 px`.
- Apply the lift once to the whole reef stage (boulder, kelp, hero, crab, ink, jet vortex, strike geometry) so the Ch 1 camouflaged cuttlefish stays seated on its limestone rock, with a `#09151d` seabed backfill covering the strip exposed behind the phone Story Dock, plus spotlight anchors (`resolveEpisodeFeatureWorldPos` in `ts/episodes.ts`) and the hit-testing block (`ts/renderer.ts:728`).
- Pull the 5 pill inputs into a pure `cuttlefishXrayPillInputs(ep, w, h)` (`sensoryReef.ts`) used by both the renderer and the test, so the test checks real geometry. On compact viewports (`isCompactCanvas(w)`), arrange them in a 1-top / 1-right / 3-bottom-row fan (`Cuttlebone • NN% Gas` top-left; `Skin Nerves 2.5 Hz` / `Brain & Nerves` right below the compact card; `Ink • Ready`/`Ink • Fired!`, `3 Hearts NN bpm`, `Coiled Tentacles`/`Tentacles 25 ms` across the bottom row) so no dashed leader crosses another pill box while desktop (`> 640 px`) stays unchanged.
- On compact viewports, `cuttlefishKineticBadgeY()` places `CRAB HYPNOTIZED` under the crab (`+34 px`) and `INK PSEUDOMORPH DECOY` at `bandBottom - 12` (above the Story Dock, below the lower pill row) so neither Tier 3 badge overlaps Tier 1 organ pills.

### 2.4 One phone cut-off (`ts/render/hudLayout.ts`)
- Export `isCompactCanvas(w) = w <= 640`. Use it in `xrayPillMetrics()` and the cuttlefish card and lift. The `≤ 768` fallback inset is about Story-card height, not pill size, so it stays and gets a comment saying so.

### 2.5 Tests & standards (`tests/simulation.test.ts`, `tests/runtime-text.test.ts`, `rules/standards/canvas-callouts-spec.md`)
- Replace the cuttlefish mobile test. Sample `computeCuttlefishHypnosisKinematics()` across all 4 chapters (every 0.25 s) at `390×844`. Assert: (a) the hero's organ anchors sit inside the live band above `h − hudFallbackBottomInset(390)`; (b) every placed pill clears the compact card and the band; (c) the hero's y-position changes by `< 2 px` per 1/60 s step across every chapter boundary (C⁰).
- Add a test that every diver lung pill at low lung volume contains `N₂ Limited` and never `Low N₂`. Add `'Low N₂'` to `NO_BENDS_CLAIMS` in `tests/fixtures/text-guard.ts`, so any catalog-visible surface is caught too.
- Add a test that the compact cuttlefish card uses no font smaller than the desktop card's.
- `canvas-callouts-spec.md` §2 (Mandatory Layout Rules #2): add one line saying Tier 4 card type on phones is never smaller than on desktop, and that compact layouts drop rows instead.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
`N/A — no routing, localStorage, history or focus changes.`

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Applicable `rules/standards/*.md` invariants:**
  - `canvas-callouts-spec.md`: pills, card and lifted hero clear the live HUD at `1280×800`, `768×1024`, `390×844`. The card is still passed as a rect exclusion.
  - `x-ray-spec.md`: on `390×844`, leaders run from visible organs to their pills. No leader crosses another pill box.
  - `episode-pacing-and-continuity-spec.md`: the lift is constant per viewport, so the hero shows no position blip at any chapter boundary. Ambient motion is unchanged.
  - Desktop (`> 640 px`) cuttlefish renders exactly as today: lift `= 0`, card unchanged except the named constant.
- [x] **Factual claims & telemetry:** `N₂ Limited` matches [`no-bends-claim`](../../fixed/no-bends-claim/DESIGN.md) (Moore & Early 2004; Hooker et al. 2012). `~50% O₂ in Muscle` keeps the existing `musclePct: 50` figure in `ts/divers.ts`. No new numbers.

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-07 | 378/378 tests in 58 suites (at 3351738) |
| `npm run test:ui` (only once the `ui-smoke-guard` fix has landed on the base branch; else `N/A`) | N/A | 2026-12-07 | `test:ui` is not on `20261207` yet (`ui-smoke-guard` still in progress) |
| Live browser check (`1280×800`, `768×1024` & `390×844`): cuttlefish Ch1–Ch4, whale, seal, leatherback | PASS | 2026-12-07 | Headless Chrome, 0 page errors. Phone cuttlefish: hero and crab above the Story card in all 4 chapters, pills above/below the body, crab badge clear of pills. Desktop and tablet cuttlefish unchanged. Seal shows `Lungs 10% • N₂ Limited` and `Blood: Core Only`. Pre-existing, not touched: desktop Ch2 `2.5 Hz Passing Cloud Strobe` spotlight badge overlaps `CRAB HYPNOTIZED`; phone Ch3 slow-mo banner tucks under the telemetry bar. |
| Local checkpoint commit (`fix(xray-pill-followup): implemented`) | PASS | 2026-12-07 | 795ff41 → db8ed8c → 3351738 (clean tree) |
| `/check-code 20261207 plans/fixes/xray-pill-followup` | PASS | 2026-12-07 | Reviewed 948f8dc, fixes verified at 3351738; deferred: none |
| `/check-ui plans/fixes/xray-pill-followup 20261207 http://localhost:8129/` | PASS | 2026-12-07 | Reviewed 948f8dc, fixes verified at 3351738; deferred: pre-existing Ch3 banner clip, spotlight overlaps, tablet Ch3 crab edge |
