# Episode 19 — Scalloped Hammerhead: Adversarial Audit (Claude)

> **Date:** 2026-12-02
> **Branch:** `20261202_pisode-19-scalloped-hammerhead` (uncommitted working tree)
> **Reviewed against:** [DESIGN.md](./DESIGN.md), `plans/standards/*.md`, `AGENTS.md`
> **Live run:** `http://localhost:8123/` → Hammerhead pin, exercised at 1280×800, 1280×640 and 375×812, chapters 1–4 via keys.
> **Automated checks:** `npm run typecheck` ✅ · `npm test` ✅ (180/180). Narration headroom: ch0 3.35 s, ch1 3.62 s, ch2 4.15 s, ch3 3.54 s (all ≥ 3.0 s).

## Verdict

**Not shippable yet.** Green tests are hiding:

- **An app-wide completion regression.** No Expedition Complete modal and no triple chime for *any* episode. Confirmed live: the progress rail sat at 100% for more than 30 s with no modal.
- **Inverted Ch 4 headline science.** The core cools before the gills open, then warms while the water is colder than the core.

---

## 1. Correctness & Edge Cases

### 1.1 Completion broken everywhere (regression)
`ts/app.ts:3456` adds `if (this.state.phase === 'COMPLETE') return;` to `_markExperienceComplete()`.

- `stepSimulation()` mutates the same `this.state` object.
- Every episode branch sets `s.phase = 'COMPLETE'` *before* it emits `experience_complete` (e.g. `ts/simEngine.ts:2696`).
- So the guard always short-circuits. `completeChimePending` is never armed, and the chime, modal and `is-complete-ready` brand state never happen.
- Live DOM after the end: `is-experience-complete` absent, `.is-complete-ready` count 0.
- Affects all 18 episodes and dives, and no test covers it.

### 1.2 Ch 4 thermal physics is wrong (`ts/episodes.ts:8349–8356`)
- **Chill starts before the gills open.** The core ramp starts at storyT 79, but `gillOpenAmount` only rises from 80 and the UI reads "SEALED" until about 81.3. Live: 309 m, `GILLS: SEALED`, core already 23.8°C (from 24.7). DESIGN's whole premise is that gill opening *causes* the drop.
- **Core warms against the gradient.** Warming starts at t=84 (about 275 m). At t≈88 the shark is at about 186 m with core ≈ 22.9°C and water ≈ 17.5°C, and the core still rises. With open gills that is impossible. Warming should start only once water > core (about t ≥ 90.5).

### 1.3 Phase label wrong in Ch 4 (`ts/episodes.ts:8431`)
It is keyed only on `chillDip > 0.25`:
- Before the chill it reads "Surface Warm Recharge" at 309 m.
- After it, it still reads "290 m Ascent Chill (-2.8°C!)" at 153 m in 20.6°C water.

### 1.4 "< 1 m only" electroreception rule violated (`ts/episodes.ts:8416`, `8558`)
- The electro-sweep envelope starts at t=54, when `squidDistM` ≈ 2.9 m.
- The "< 1 m ELECTRO-LOCK" event and badge fire at t=56, when `squidDistM` ≈ 1.46 m.
- `squidDistM` is never read by any renderer or gate, so it is dead data and nothing enforces the < 1 m invariant.

### 1.5 C⁰ violations at chapter seams
- `ts/episodes.ts:8421`: `squidX` jumps 0.78 → 0.72 at t=48 (about 67 px at 1280 wide). The squid is already visible then (`squidBiolum` ≈ 0.26).
- `ts/episodes.ts:8415`: `squidDistM` jumps 6.0 → 5.5 at t=48 and 0.35 → 6.0 at t=72.

### 1.6 ΔT shows `+-0.6°C` (`ts/render/episodes.ts:13904`)
The `+` is hard-coded. Once core < water (about t ≥ 90.5 through the end) the card reads `ΔT +-0.6°C · 25 m`. Seen live on the final frame.

### 1.7 Static labels contradict live telemetry
- `ts/render/episodes.ts:14557`: `'Gills: OPEN • 11.5°C Chill!'` was still shown at 153 m in 20.6°C water.
- `ts/render/episodes.ts:14558`: `'Gills: OPEN • 26°C'` was shown at 72 m in 25.8°C water.

### 1.8 Fake sparkline (`ts/render/episodes.ts:13950–13968`)
- The polyline is hand-drawn, while the marker plots the real `coreTempC`, so the marker drifts off the line by up to about 4 px.
- Hard-coded `/ 96` instead of `HAMMERHEAD_DURATION_SEC`.

### 1.9 Heart animation (`ts/render/episodes.ts:14451–14454`)
- `sin(time * bpm/14)` with integer-rounded `bpm` causes a phase jump on every bpm step (about 4 rad per step at time ≈ 60 s), so the heart stutters visibly.
- The visual rate is wrong: 44 bpm renders as about 30 beats per minute.
- It is drawn as a plain circle. `x-ray-spec.md` requires the iconic heart silhouette plus a glow.

### 1.10 Missing X-Ray content promised in DESIGN §4
- No myoglobin/red-muscle band (`#9f1239`), no brain, no chondrocranium/jaw, no fin radials.
- Dorsal and pectoral fins get no glass fill or cyan rim, so the dorsal fin effectively disappears under X-Ray (visible in Ch 3).
- The top-down inset lacks the leading-edge electro-pores.

### 1.11 Missing scene elements
- No seamount is rendered at all.
- The "school" is five dark ellipses, not shark silhouettes.
- The `hammerhead_seamount_school` spotlight therefore rings the hero shark.

### 1.12 Console
- One error: "An unknown error occurred when fetching the script." This appears to be the existing service-worker/PWA setup, not Episode 19.
- Pre-existing, project-wide: Nunito is referenced on canvas but is not bundled in `fonts/`.

---

## 2. Flow & Intuitiveness

### 2.1 Right-column layout deviates from the approved design
- DESIGN says: 144×152 inset stacked *under* the Thermos card, `rightMargin = 168`.
- Implementation: 138×178 inset *beside* the card (`ts/render/episodes.ts:13987`), consuming 314 px.
- The card is pushed down to `y ≥ 296`, most likely to clear the Expedition mini-globe, which DESIGN didn't account for.

### 2.2 Short viewports clip the cards behind the dock
- The y-clamp `max(296, …)` (`ts/render/episodes.ts:13878`, `:13988`) overrides the `h - 134` dock exclusion for h ≈ 420–660.
- At 1280×640 both cards are clipped behind the Story Dock and the sparkline is lost.

### 2.3 Mobile
`computeHammerheadActorScreenCoords` always subtracts 168 px (`ts/episodes.ts:8595`) even though the card is hidden below 540 px wide. At 375 px the shark is only about 88 px long.

### 2.4 Minor
- The left mission-panel phase string is truncated ("…Core 26.2°C •…"), so the gill state is hidden.
- In Ch 1 the spotlight badge "Oahu Seamount • 26.0°C" overlaps the "Electro-Pores (<1 m)" pill.
- The inset title is "TOP-DOWN DORSAL SYNC", not DESIGN's "TOP-DOWN · HAMMER".

---

## 3. Performance

- About 272 canvas draw calls per frame, no network waterfall, about 7 MB heap. This is fine.
- The in-app browser pane measured about 15 fps on this page against 60 fps on a static page. This is **not attributable to Episode 19**: the numbers were identical when paused and the pane's rendering may be throttled. Re-check once in real Chrome.
- Minor per-frame allocations: two gradients plus a `lerpRgb` closure are rebuilt every frame (`ts/render/episodes.ts:14131–14139`), and `sync_mission_hud` updates the DOM every frame (same pattern as other episodes).

---

## 4. Readability & Maintainability

- **Duplicated magic timings.** 27.5 / 56.0 / 81.5 appear in both `stepHammerheadBreathHoldEpisode` and the badge windows (`ts/render/episodes.ts:14583–14588`). The swallow bolus uses `67.2` / `71.8` (`:14483`) instead of `squidCaptured`. These will silently desync.
- **Borrowed audio.** `ts/app.ts:3284–3290` reuses Manta and Electric Ray sounds. DESIGN promised deep-seamount acoustics in `ts/audio.ts`, which wasn't touched.
- **Misleading helper name.** `drawCuttlefishKineticBadge` is reused, so it should be renamed to a shared helper.
- **Hard-coded scene height.** `createHammerheadBreathHoldState(anchorX, viewportWidth, 800)` (`ts/simEngine.ts:1078`); the renderer later patches it by writing into sim state.
- **Diff noise.** Ten stray blank lines were added to `ts/simEngine.ts` before unrelated `if (ep.kind …)` blocks.
- **AGENTS.md Stage 2 gaps:**
  - `REQUIREMENTS.md` has no Episode 19 entry.
  - `DESIGN.md` is stale: it says ~112 s with chapters at 26/54/84, while the code uses 116 s with 30/59/87, and the 168 px column layout no longer matches.
  - The new untracked `plans/standards/episode-platform-and-ux-spec.md` names this episode as its reference implementation and cites `buildAllAtlasPins()` in `ts/atlasMap.ts`. That function does not exist; it is only a hand-maintained list inside `tests/simulation.test.ts:5290`.

---

## 5. Test Coverage & Integrity

- **The C⁰ seam test misses the real blip** (`tests/simulation.test.ts:6480`). It doesn't check `squidX`, `squidDistM`, `oxygenPct`, `bpm`, `chillDip`, `squidBiolum` or `electroSweepAmp`. Adding `squidX` fails today.
- **The pill-layout test checks a configuration production doesn't use** (`tests/simulation.test.ts:6522`). It passes `rightMargin: 168`, but production passes 314 at 1280×800. It only covers the t=0 pose and never checks the Thermos or inset rectangles against the dock.
- **The spotlight visibility test can't fail** (`tests/simulation.test.ts:6507`). `screenToWorld` always returns `visible: true`.
- **The 290 m chill test checks the right result for the wrong reason.** It compares t=54 with t=84 but never checks that the core holds until the gills open, or that it can't warm while colder than the water. Both bugs in §1.2 pass.
- **Not tested at all:**
  - App-level completion
  - One-time sound triggers in `stepHammerheadBreathHoldEpisode`
  - The sign of ΔT
  - `< 1 m` gating against `squidDistM`
  - Hit-testing
  - Story-clock mapping of the trigger times
- **Stale title.** The neighbouring test is still named "across all 15 Rare Ocean Episodes".

---

## Punch-List

### Must-Fix
1. `ts/app.ts:3456`: remove the guard, or guard on `completeChimePending`. Add a test that the completion handler arms the chime after the sim has set `COMPLETE`.
2. `ts/episodes.ts:8349–8356`: tie the chill onset to `gillOpenAmount`, and start warming only when water > core. Add both as invariant tests.
3. `ts/episodes.ts:8431`: derive the Ch 4 phase label from depth and gill state, not `chillDip` alone.
4. `ts/episodes.ts:8415–8421`, `8558`: make `squidX` and `squidDistM` C⁰-continuous, and gate the electro-sweep and lock on `squidDistM < 1`.
5. `ts/render/episodes.ts:13904`: format ΔT with its real sign.
6. `ts/render/episodes.ts:13878`, `:13988`: clamp the cards to `h - 134`, or adopt DESIGN's stacked 168 px column.
7. `tests/simulation.test.ts:6480`, `:6522`: extend the seam checks and test the `rightMargin` production actually uses.

### Nice-to-Have
8. `ts/render/episodes.ts:14557–14558`: show live water temperature in the gill pills.
9. `ts/render/episodes.ts:14451–14454`: use an accumulated heart phase and the iconic heart silhouette.
10. `ts/render/episodes.ts:14336–14497`: add fin glass and rims, the red-muscle band, the brain and the chondrocranium.
11. `ts/render/episodes.ts:13950`: build the sparkline by sampling `evaluateHammerheadState`.
12. `ts/episodes.ts:8595`: reserve the 168 px only when the card is actually drawn.
13. Render a seamount and shark-silhouette school.
14. `ts/app.ts:3284–3290`: add dedicated Episode 19 sounds in `ts/audio.ts`.
15. Move all trigger times into one shared constant table.
16. Update `REQUIREMENTS.md` and `DESIGN.md`, and fix the `buildAllAtlasPins` reference in `episode-platform-and-ux-spec.md`.
17. Revert the stray blank lines in `ts/simEngine.ts`.
