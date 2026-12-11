# Fix Spec: Thresher Close-Up Camera, True Scale & Strike Claims (`thresher-closeup-scale`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until it's signed off (*"Fix spec approved"*). Keep it in `plans/fixes/<id>/` after implementation until it's verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-03 | *"Fix spec approved"* (2026-12-03). Earlier: User (on a Ch 1 screenshot): *"i have a feeling this shark is too small. and there is too much water. Would the animation look cool if the shark and the sardine ball is a bit bigger. Also scientifically the size presented here is it accurate?"*, then *"Draft fix spec"*. Scope widened with *"Fold it in here"*: the tail-speed and cavitation claims correction (§2.5) is part of this fix |
| Implemented | Done | 2026-12-03 | Branch `20261203-thresher-closeup-scale`; commit (`fix(thresher-closeup-scale): implemented`): see git log |
| Archived | Done | 2026-12-03 | User: *"Verified, archive it"*. Moved `plans/fixes/thresher-closeup-scale/` → `plans/fixes/shipped/thresher-closeup-scale/` after merging into day branch `20261203` (merge `5db1712`) |

- **Track:** `Track B — Visual / Simulation / Retrofit`. Track A is N/A: routing, `localStorage` and history are not touched.
- **Governing standards (Track B):**
  - [`dimensional-rendering-spec.md`](../../../../rules/standards/dimensional-rendering-spec.md): Tier A shark, Tier B sardine crowd with cached sprites, water column without a fake surface.
  - [`canvas-callouts-spec.md`](../../../../rules/standards/canvas-callouts-spec.md): the larger tail arc and the badges must clear the live HUD.
  - [`episode-pacing-and-continuity-spec.md`](../../../../rules/standards/episode-pacing-and-continuity-spec.md): C⁰ seams on the new paths, which are in metres.
  - [`high-speed-replay-spec.md`](../../../../rules/standards/high-speed-replay-spec.md): `evaluateThresherStrike(strikeU)` parity at the new scale.
  - [`x-ray-spec.md`](../../../../rules/standards/x-ray-spec.md): the X-Ray overlays scale with the body.
- **Decision Log:**
  - 2026-12-03 · Fix Spec · The tail-speed and cavitation claims are fixed **in this fix**, not in a separate `thresher-claims-audit`. Rejected: a separate fix. Why: the user chose *"Fold it in here"*; one change re-records the narration and re-checks the copy once.
  - 2026-12-03 · Fix Spec · The global `pxPerMeter = 4.5` stays untouched, and the thresher gets an episode-local lens. Rejected: changing the global scale. Why: the global scale feeds the depth gauge, the shared background and every other episode.
  - 2026-12-03 · Fix Spec · The shark fills 38% of the viewport width on desktop and 55% on mobile. Rejected: a 30 / 38 / 45% preview. Why: the user said *"38% is fine"*.
  - 2026-12-03 · Stage 2 · Mobile lens is capped so the whole stage fits (≈ 50 px/m, shark ≈ 40% of a 390 px width; stage bound widened to +2.95 m after /grill-this found the Ch 4 tail tip 15 px off a 390 px screen). Rejected: a hard 55%. Why: at 55% the resting tail tip sits off-screen.
  - 2026-12-03 · Stage 2 · Stage focus at 53% of the height on desktop and 42% on mobile; ball home at +0.2 m and strike pose at +0.45 m (deeper). Rejected: a 48% focus. Why: in the browser check the top of the whip arc and the slow-mo spotlight ran into the top HUD and the replay pill; on mobile the Story Dock covers the lower third.
  - 2026-12-03 · Stage 2 · "Herding" also removed from the chapter 1 title (`Circling the Baitball`), the sonar/phase label and the mission category (`Tail-Slap Physics`); pectoral badge → `Pectoral Fins Stall the Lunge`; popups → `~80 km/h WHIP-CRACK!` / `TAIL-TIP BUBBLES • 0.25×`. Why: same claims as §2.3 / §2.5, in places the spec did not list.
  - 2026-12-03 · Stage 2 · The `thresher_slowmo_replay` spotlight anchors on the shark, `thresher_cavitation_arc` on the bubble plume (radius 44 px), ball/scales spotlights enlarged (140 / 110 px). Why: rings must fit the larger actors and clear the top HUD.
  - 2026-12-03 · Stage 2 · The replay/rewind pill now sits below the measured top chrome (`hudLayout.topInset + 8`, min 94 px). Why: on mobile it overlapped the telemetry bar (pre-existing).
  - 2026-12-03 · Stage 2 · `EPISODE_SPOTLIGHT_BEATS` is exported so the refuted-claims test can scan the badges.
- **Original episode spec:** [`../../../episodes/shipped/episode-09-thresher-shark/DESIGN.md`](../../../episodes/shipped/episode-09-thresher-shark/DESIGN.md)

## 1. Problem & Root Cause

**What the user sees (Ch 1, 1280-wide):**
- A small shark and a sparse ball of 62 sardines float in a big empty blue frame.
- The sky, the waterline and a sun disc are all visible, yet the scene says it is at **22 m**.

**Root cause: two scales are mixed in one frame.**

| Thing | How it is drawn | Size it implies at the global `4.5 px/m` |
| :--- | :--- | :--- |
| Depth, surface, camera | Metres via `depthToScreenY` (`ts/data.ts:1517`), with `pxPerMeter = 4.5` (`ts/app.ts:183`) and `cameraDepth = 22` (`ts/simEngine.ts:969`) | Surface ≈ 99 px above the shark's depth line, so the sky is always on screen |
| Shark body | Fixed pixels: snout `+76` to caudal base `−68` (`ts/render/episodes.ts:5118–5124`) | ≈ 32 m |
| Shark tail | Fixed `tailLenPx = 155` (`ts/episodes.ts:4156`) | ≈ 34 m, so the whole shark is ≈ **66 m** |
| Sardine | Fixed ≈ 20.5 px (`ts/render/episodes.ts:5072–5082`) | ≈ 4.6 m |
| Bait ball | `baitballRadiusPx` 108 → 74 px (`ts/episodes.ts:3994`) | ≈ 33–48 m across |
| Shark depth swing | `±34 px / pxPerM` (`ts/episodes.ts:3996`, also `:4135`, `:4159`, `:4161`, `:4163`) | ± **7.5 m** of real depth. This is why the telemetry reads **29 m** while the label says 22 m |

**Proportions compared with the field data (Oliver et al. 2013):**
- **Tail ≈ half of total length:** correct. The tail is 155 px of a ≈ 297 px shark, so 52%.
- **Shark : sardine ratio is wrong by about 2×.**
  - On screen: ≈ 297 / 20.5 ≈ **14.5 : 1**.
  - Field data: the filmed sharks had a mean pre-caudal length of ≈ 1.55 m, so a total length of ≈ 3.1 m. The sardines had a mean in-situ length of 11.6 cm. That gives ≈ **27 : 1**.
  - So the sardines are drawn about **2× too big** for the shark.
- **Sardine count:** a real ball of the size we draw would hold hundreds to thousands of fish. 62 reads as sparse once the ball is at true scale.
- **"Herding":** the paper only notes that corralling *"has been speculated"* and does not observe it. The current `Herding 60+ Sardines Tight` badge (`ts/simEngine.ts:1608`) states it as fact.

## 2. Proposed Fix & Files Touched

### 2.1 Idea: an episode-local close-up lens
Do **not** change the global `pxPerMeter = 4.5`. The depth gauge, the shared background, other episodes and hero dives all depend on it.

Instead, the thresher gets its own **close-up lens**:

- **Actors live in metres.** Shark, tail, ball, sardines, cavitation and shockwave positions are stored as metre offsets from a fixed stage focus (`anchorX`, `22 m`). No more pixel offsets divided by `pxPerM`.
- **One pure lens function** maps stage metres to the screen: `thresherLens(viewportW, viewportH) → { pxPerM, focusX, focusY }`. It sizes the shark to a share of the viewport width:
  - Desktop (`W ≥ 768`): shark ≈ **38% of width**. At 1280 that is ≈ 486 px, so the lens is ≈ **157 px/m**.
  - Mobile (`W < 768`): shark **up to 55% of width**, capped so that the whole stage (Ch 1 tail tip through the Ch 4 tail tip, ≈ 7.35 m) fits inside the viewport. At 390 the cap applies: ≈ **50 px/m**, so the shark is ≈ 40% of the width. *(Implementation note, 2026-12-03: at a full 55% the resting tail tip would sit off-screen on a 390-wide phone.)*
- **True-scale actors:**
  - Shark total length **3.1 m**, with the tail ≈ 1.55 m (half). Body outline, fins, gills and X-Ray anatomy are drawn in a unit-length frame and scaled by `3.1 × lens.pxPerM`.
  - Sardine **11.6 cm**: ≈ 18 px on desktop, ≈ 8 px on mobile.
  - Bait ball ≈ **2.2 m across** at the start of Ch 1, compressing to ≈ **1.6 m**. Ch 2 and Ch 3 keep their relative shrink and scatter curves. *(Design choice: the paper does not give a ball size, so this is not stated on screen.)*
  - About **220 sardines**, drawn from **one cached sprite** per state (normal / white flash / stunned). The ring and orbit layout from `THRESHER_SARDINES` is kept, just denser.
- **No surface in frame.** At 157 px/m the real surface is ≈ 3,450 px above the shark, so the sky, waterline and sun disc are dropped for this episode. The top of the frame gets a soft, brighter down-welling glow plus the existing light shafts, which still move with `animTime`.
- **Telemetry becomes truthful.** The shark's depth swing becomes **± 0.6 m**, so the HUD shows **21–23 m**. That sits inside the 10–25 m filming band.

### 2.2 Files

**`ts/episodes.ts`** (sim, stays pure):
- Add `THRESHER_SHARK_TL_M = 3.1`, `THRESHER_SARDINE_LEN_M = 0.116` and `thresherLens()`.
- Rewrite `stepThresherWhipEpisode` paths in metres, replacing every `…/pxPerM` pixel offset (`:3996`, `:4024`, `:4135`, `:4156–4163`).
- Rename `baitballRadiusPx` → `baitballRadiusM`, and update the matching lines in `createThresherWhipState` (`:3926–3937`).
- `evaluateThresherStrike(strikeU)` keeps its signature. Only the length units change.

**`ts/render/episodes.ts`** (`drawThresherWhipEpisode`, `:4980–5400`):
- Use `thresherLens()` for every actor.
- Scale the shark by `TL × pxPerM`.
- Draw the sardine sprite cache (built once and rebuilt on resize) and resize `THRESHER_SARDINES` to ≈ 220 entries.
- Scale the loose scales (`THRESHER_SCALES`), the cavitation crescent and the shockwave rings to metres.

**`ts/renderer.ts`:**
- Skip `_drawSkyAndSurface` for `thresher_whip` (the condition near `:1393`) and drop it from the reflection flag at `:1401`.
- Scale the hit-test radii for the 4 click targets (`:483–512`) with the lens.
- The fact-card miniature portrait (`:3383–3388`) stays unchanged.

**`ts/simEngine.ts`:**
- Spotlight `radiusPx` values for the `thresher_*` badges (`:1608` and nearby) become lens-scaled.
- Badge text changes per §2.3.

**`ts/app.ts`:**
- The Ch 1 story-card copy (`:1999`) changes per §2.3. The depth telemetry (`:2561`) needs no code change because it is fixed by the metre paths.

**`tests/simulation.test.ts`:**
- Extend the Episode 9 test (`:4587`) with:
  - a scale invariant: shark-length / sardine-length ≈ 27 ± 3;
  - lens monotonicity across widths;
  - shark depth within `[21, 23] m` for the whole episode;
  - C⁰ continuity of shark, tail tip and ball at the 20 / 42 / 68 s seams;
  - replay parity of `evaluateThresherStrike` at the new units.

**`REQUIREMENTS.md`:** update the Episode 9 line (`:139`): "60-fish" → ≈ 220, plus the close-up framing.

### 2.3 Copy changes (Science-checked; see §3)
- **Badge** `Herding 60+ Sardines Tight` → **`Circling a Dense Sardine Ball`**. This describes what we show without claiming that herding is proven.
- **Ch 1 story card** (`ts/app.ts:1999`): "sweeps tightening arcs around 60+ silver sardines to pack them into a dense target sphere" → "circles a dense ball of finger-length sardines, lining up for a strike". The Oliver et al. 22 m attribution is softened to "in the 10–25 m water column where Oliver et al. (2013) filmed them".

### 2.4 Open questions (all resolved)
1. ~~Ch 1 narration WAV~~: **resolved by inspection.** `thresher_whip_ch0` (`ts/content.ts:1356`) already says *"circles a shimmering sardine baitball"*, with no "herding" and no "60+", and "Twenty-two meters down" is inside the filmed 10–25 m. That clip stays as it is. Only `thresher_whip_ch2` is re-recorded (§2.5).
2. ~~Tail-speed numbers~~: **resolved.** They are folded into this fix; see §2.5.
3. ~~Proportion~~: **resolved.** The desktop shark is 38% of the viewport width (mobile 55%), with no preview. User: *"38% is fine"*.

### 2.5 Strike claims correction (folded in)

**What the paper measured (Oliver et al. 2013), compared with what we show now:**

| Topic | Paper (verbatim figures) | Episode today | Fix |
| :--- | :--- | :--- | :--- |
| Tail-tip speed | Strike-phase mean **14.03 ± 1.01 m/s** (≈ 50 km/h); **fastest slap 21.82 m/s** (≈ 79 km/h). The authors call their method conservative | Peak **26.1 m/s / 94 km/h**, ">90 km/h" | Peak **21.8 m/s (78 km/h)**. Copy says ***"nearly 80 km/h"*** for the fastest slap filmed |
| Strike duration | Strike phase **0.39 ± 0.01 s**; whole overhead slap 1.91 ± 0.19 s | "~0.4 s" / "~0.5 s" / "under half a second" | Keep **~0.4 s** everywhere. Fix the Ch 3 card's "~0.5 s" (`ts/app.ts:2013`) |
| Bubbles | Seen in **3** successful events, forming where the tail tip reached maximum speed and height. Cavitation is the authors' hedged mechanism (*"may drop below the saturated vapour pressure"*) | "luminous white cavitation crescent", "ΔP 4.6 atm → CAVITATION" on the HUD | Keep a **smaller bubble plume** at the tip's apex. Copy says ***"bubbles can burst from the tail tip"***. **Remove the ΔP number** from the HUD |
| Pressure-drop number | **None given** | `computeCavitationPressureDropAtm` uses an invented `vortexFactor 1.35`. At 21.8 m/s the plain dynamic pressure ½ρv² ≈ **2.4 atm**, below the **3.2 atm** ambient at 22 m, so cavitation is *possible* only through an unmeasured vortex-core drop | Rename to `computeTipDynamicPressureAtm(v)` = ½ρv²/101325, with no fudge factor. Used only by the X-Ray explainer and tests, never as a HUD claim |
| Stunning without contact | **Not observed.** Shockwave stunning is inferred from killer-whale studies; sideways slaps hit prey *"presumably"* already stunned | Badges *"Stunned Without Direct Contact"*, *"Cavitation Shockwave Stuns Prey!"*; narration *"stuns sardines without even touching them"* | Cut the claim. Stunned sardines are placed **along the tail-tip's arc** inside the ball edge, so the strike visibly reaches them. The shockwave ring becomes a faint water-disturbance ripple with no stun effect of its own |
| Fish per strike | Consumed per successful event **3.60 ± 0.87** (range 2–7) | "5–6 stunned", "4–7 sardines" | Keep **6 stunned / up to 6 eaten**. Copy says ***"several"***, or "2–7" where a number is needed |
| Pectoral fins | Pectorals adducted so the shark **stalls** its lunge and pitches; then lateral rotation counters forward momentum | "air-brakes", "brake abruptly" | Keep the visual. Copy says ***"stalls its lunge"***, and "air-brake" is allowed as a simile. Ch 1 narration (`ch1`) is unchanged: it is a metaphor and Medium confidence |
| Tail share of length | *"approximately half"* of total length is the tail | "upper tail lobe = 50%"; "~1.6 m on a 3.2 m shark" | Keep "about half". Fact card says "~1.5 m on a ~3 m shark" |

**Narration:** re-record **only `thresher_whip_ch2`** (41 → 41 words, so headroom is unchanged on paper):
> *"In about four-tenths of a second, the scythe tail whips overhead at nearly eighty kilometers an hour! Watch again in quarter-speed slow motion: bubbles burst from the tail tip, and the blow leaves several sardines stunned and easy to catch."*

**Copy and telemetry edits:**

`ts/episodes.ts`:
- `:357` `scienceHook` becomes *"Stalls mid-lunge on its pectoral fins and whips its scythe tail overhead at nearly 80 km/h—stunning several sardines at once."*
- `:362` episode fact: 18–25 m → "10–25 m"; ">90 km/h" → "nearly 80 km/h"; drop "cavitation shockwave that stuns"; "4–7" → "2–7".
- `:832–833` `thresher_tail`: ">90 km/h (~26 m/s)" → "up to ~79 km/h (21.8 m/s)"; "~1.6 m on a 3.2 m shark" → "~1.5 m on a ~3 m shark".
- `:839–841` `thresher_cavitation`: rename it **"Tail-Tip Bubble Plume"**. The text says bubbles were seen at the tip's fastest point in some strikes, and that scientists think pressure there may drop enough to make the water fizz (hedged; no ΔP number).
- `:3832` doc comment: rewrite to match.
- `:3872–3876` evaluator: peak `9.5 + sin·12.3` → **21.8**, and the post-strike plateau goes from 26.1 to **21.8**.
- `:4061` phase label: `94 km/h Whip-Crack!` → `~80 km/h Whip-Crack!`.

`ts/simEngine.ts`:
- `:1608` badge `Herding 60+ Sardines Tight` → `Circling a Dense Sardine Ball`.
- `:1613` badge `94 km/h Overhead Whip-Crack!` → `~80 km/h Overhead Whip!`.
- `:1615` badge `Cavitation Shockwave Stuns Prey!` → `Bubbles Burst at the Tail Tip`. The X-Ray-off variant becomes `Tail-Tip Bubbles • Press X`.
- `:1617` badge `Stunned Without Direct Contact` → `Stunned Sardines Sink Slowly`.
- `:2145` popup `94 km/h WHIP-CRACK!` → `~80 km/h WHIP-CRACK!`.

`ts/app.ts`:
- `:2012–2013` Ch 3 card: "94 km/h" → "~80 km/h"; "~0.5 s" → "~0.4 s"; drop "without touching them".
- `:3509` summary tag: `94 km/h Whip • Cavitation` → `~80 km/h Whip • Bubbles`.

`ts/render/episodes.ts`:
- `:5305` X-Ray line becomes `` `PEAK TIP SPEED ${kmh} km/h (${mps} m/s) • BUBBLES MAY FORM` ``.
- Shockwave iso-bars become a faint ripple. Stunned fish are seeded on the tip arc.

`ts/chatContext.ts`:
- `:424` → *"Why do bubbles sometimes appear at a thresher's tail tip?"*
- `:863` "past 90 km/h" → "at nearly 80 km/h".
- `:865` → *"How many sardines can one tail-slap stun?"*

`ts/content.ts:1368`: the new `ch2` text above. Regenerate `audio/narration/thresher_whip_ch2.wav` with the same voice pipeline.

`tests/simulation.test.ts:4587–4596`:
- Peak tip speed is in `[20, 22.5] m/s` and `tipSpeedKmh ≤ 81`.
- `computeTipDynamicPressureAtm(21.8)` ≈ 2.4 ± 0.1.
- Copy guards: no `94 km/h`, `>90 km/h`, `without touching` or `Without Direct Contact` anywhere in the thresher strings.

`REQUIREMENTS.md:139`:
- "past `94 km/h` (`26 m/s`, ΔP_eff ≈ 4.6 atm)" → "at up to `~79 km/h` (`21.8 m/s`, fastest filmed)".
- "shockwave stunning 6 sardines without contact" → "stunning 6 sardines".
- "60-fish" → ≈ 220.

*Not edited:* the archived [`episode-09-thresher-shark/DESIGN.md`](../../../episodes/shipped/episode-09-thresher-shark/DESIGN.md) stays a historical record. This spec supersedes its strike numbers.

### 2.6 Sequencing note
[`plans/fixes/shipped/hero-inspect-zoom/`](../hero-inspect-zoom/DESIGN.md) also touches `ts/renderer.ts`. Implement the two fixes one after the other on their own `20261203-<slug>` branches, not in parallel.

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
N/A. This fix does not touch routing, `popstate`, `localStorage` or focus. Deep link `?episode=thresher_whip` is only smoke-tested.

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Applicable `rules/standards/*.md` invariants:**
  - [x] **C⁰ seams:** shark, tail tip and ball positions are continuous at 20 s, 42 s and 68 s, and across Beat 3a → rewind → 3b → 3c (test).
  - [x] **Replay parity:** `evaluateThresherStrike(strikeU)` is the only source for both the 1.0× and 0.25× passes, and stays zero-buffer.
  - [x] **Ambient motion:** shafts, glow shimmer and the sardine orbit run on `time` / `animTime`, so the ocean never freezes at holds.
  - [x] **Dimensional rendering:**
    - Tier A shark: countershading, rim light and the near/far pectoral at the new size.
    - Tier B sardines: cached sprite crowd with back/front layering around the shark.
    - No fake sun or sky in the frame.
  - [x] **Live-HUD clearance:** the overhead tail arc (≈ 1.55 m, so ≈ 240 px desktop / ≈ 107 px mobile above the body) and all badges clear the top inset, the Story card and the FAB rects at `1280×800` and `390×844`. The vertical stage focus moves down if needed.
  - [x] **X-Ray:** dorsal coil and the tail-tip pocket/rings scale with the lens. *Note:* the thresher body never had the `1 − 0.74·xa` skin fade (pre-existing); not changed here.
  - [x] **Performance:** 220 sprite blits per frame with no per-frame gradient or path creation for sardines.
- [x] **Factual claims & telemetry:**

| Claim / number on screen | Source | Confidence | Decision |
| :--- | :--- | :--- | :--- |
| Pelagic thresher ≈ 3 m long; tail ≈ half its length | Oliver et al. 2013, *PLoS ONE* 8(7):e67380, Table 1 (PCL 154.7 ± 31.6 cm, n = 16); [FishBase *A. pelagicus*](https://fishbase.org/summary/5891) (common 276 cm TL, max 428 cm) | High | Use (drawn size only, no number on screen) |
| Sardines ≈ 11.6 cm (finger-length) | Oliver et al. 2013, Methods (11.588 ± 0.142 cm, n = 56, measured in situ) | High | Use ("finger-length" in copy) |
| Filming depth 10–25 m | Oliver et al. 2013, Methods | High | Use (HUD 21–23 m) |
| Bait ball ≈ 1.6–2.2 m, ≈ 220 fish | Not given in the paper; artistic choice | n/a | Not stated on screen |
| Sharks *herd* the school | Oliver et al. 2013: corralling only *"has been speculated"* | Low | Cut from the badge and card ("circling" instead) |
| Tail tip reaches nearly 80 km/h (21.8 m/s) at its fastest; typical ≈ 50 km/h | Oliver et al. 2013, Results (fastest 21.82 m/s; mean 14.03 ± 1.01 m/s) | High | Use (peak telemetry 21.8 m/s, "nearly 80 km/h") |
| > 90 km/h / 26 m/s | Not supported: exceeds the fastest measured slap | Refuted | Cut |
| Strike lasts ≈ 0.4 s | Oliver et al. 2013 (strike phase 0.39 ± 0.01 s) | High | Use |
| Bubbles form at the tail tip | Oliver et al. 2013 (seen in 3 successful events; Movie S1) | High (observation) | Use ("can burst") |
| Bubbles are cavitation from a pressure drop | Oliver et al. 2013 Discussion (*"may drop below…"*); no measurement | Low | Hedge ("may"), never as a HUD number |
| ΔP ≈ 4.6 atm | No source; invented vortex factor | Refuted | Cut |
| Sardines stunned without contact | Not observed; inferred from killer-whale studies | Low | Cut |
| 2–7 sardines eaten per successful strike | Oliver et al. 2013 (3.60 ± 0.87, range 2–7) | High | Use ("several", "2–7") |
| Pectoral fins stall the lunge before the slap | Oliver et al. 2013, Results (adducted pectorals, stall, lateral rotation) | High | Use ("stalls"; "air-brake" as a simile) |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | Pass | 2026-12-03 | 263 / 263 tests, including 3 thresher tests (true scale & lens, claims guard, field-measured strike) and `narration.test.ts` |
| Live browser check (`1280×800` & `390×844`): all 4 chapters, Ch 3 full-speed → rewind → slow-mo, X-Ray on/off, 4 click targets, depth telemetry 21–23 m, no sky or waterline, peak tip ≤ 80 km/h, no "without contact" or ΔP copy, new `ch2` narration plays with ≥ 3.0 s headroom | Pass, with notes | 2026-12-03 | Checked Ch 1/3/4 at both sizes, X-Ray on and off, the ball click target (fact card opens), depth 22–23 m, peak 78 km/h, no sky or waterline. Other click targets are covered by the shared layout but were not clicked. `ch2` WAV is 23.42 s in a 26 s chapter, so headroom is **2.58 s** (was 1.95 s): above the 1.5 s floor, below the 3.0 s target for new episodes. The only console error ("unknown error when fetching the script") was already there before this change |
| Local checkpoint commit (`fix(thresher-closeup-scale): implemented`) | Done | 2026-12-03 | On `20261203-thresher-closeup-scale` |
| `/grill-this 20261203` plus `/audit-me plans/fixes/thresher-closeup-scale 20261203 http://localhost:8123/?episode=thresher_whip` | Pass: no Must-Fix | 2026-12-03 | **Commit reviewed:** `f6c032f` (grill-this), `1121005` (audit-me); review fixes in the follow-up commit. **Verdict:** no Must-Fix. All findings resolved: (grill) Ch 4 mobile tail tip 15 px off-screen → stage bound widened to +2.95 m; on-screen test widened to the full 90 s at 4 sizes with tail sway. (audit) Ch 1 tail spotlight anchored mid-tail (was half off-screen); Ch 1 heading → "as Long as the Rest of Its Body"; claims guard now also scans `app.ts`, `chatContext.ts`, `simEngine.ts`, `content.ts`, `episodes.ts`, `render/episodes.ts`; bubble/strike-zone positions and the stunned-slot set hoisted to module constants; new hit-test test for tail, fin, bubble plume and ball. **Deferred (pre-existing):** instant facing flip in Ch 4 (tail swaps sides); thresher body has no X-Ray skin fade; mission-card "19 km/h" in Ch 1 is unclear; Ch 1 narration still says the tail is "as long as its entire body" (would need a WAV re-record); `ch2` headroom 2.58 s (above the 1.5 s floor, below the 3.0 s new-episode target); console error "unknown error when fetching the script" predates this fix. |
