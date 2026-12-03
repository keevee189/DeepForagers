# DeepForagers — High-Speed Forensic Replay Refactoring Plan (Step 3)

> **Priority:** HIGH (Next Session — Step 3)  
> **Status:** Implemented & Archived (commit `ec5777d`)  
> **Binding Standards:** [high-speed-replay-spec.md](../../../rules/standards/high-speed-replay-spec.md) · [episode-pacing-and-continuity-spec.md](../../../rules/standards/episode-pacing-and-continuity-spec.md) · [canvas-callouts-spec.md](../../../rules/standards/canvas-callouts-spec.md) · [x-ray-spec.md](../../../rules/standards/x-ray-spec.md) · [AGENTS.md](../../../AGENTS.md)  
> **Reference Commits:** `6e68266` (`high-speed-replay-spec.md` + `AGENTS.md`) · `568d983` (Episode 16 reference implementation: Peacock Mantis Shrimp)

---

## 1. Mission & Context

During the Episode 16 (`mantis_shrimp_strike`) design and build, we established **`rules/standards/high-speed-replay-spec.md`**: whenever an ocean animal performs a ballistic, impulsive, or sub-half-second speed feat (`< ~0.5 s`), **never jump straight into slow motion before showing full speed**. Kids need to experience the unfiltered blink-fast shock (*"Whoa, what just happened?!"*), watch it `↺ Rewind`, and then study the physics in `↺ Slow-Mo Replay` with Radiographic X-Ray (`X`), Tier 4 Telemetry, and narration.

Episode 16 shipped with this 4-beat pattern (`1.0× Real Speed → ↺ Rewind → ↺ Slow-Mo Replay → Live Settle`) powered by a single pure zero-buffer parametric evaluator (`evaluateMantisStrike`). **Step 3** retrofits the remaining fast-strike episodes created before this rule (**Episode 15: Giant Australian Cuttlefish** and **Episode 14: Cape Gannet**), plus a quick consistency polish check on **Episode 9 (Pelagic Thresher Shark)**.

---

## 2. Speed-Skill Audit Across All Rare Ocean Episodes

| Episode | ID | Signature Feat & Timescale | Current Status | Step 3 Action |
| :--- | :--- | :--- | :--- | :--- |
| **Ep 16: Peacock Mantis Shrimp** | `mantis_shrimp_strike` | `23 m/s` (`2.7 ms`) dactyl punch + cavitation | **Compliant Reference** (`evaluateMantisStrike`, Ch 3 4-beat, `1.14×` zoom, Tier 4 `PK` peak-hold) | None (reference model) |
| **Ep 9: Pelagic Thresher Shark** | `thresher_whip` | `94 km/h` (`~0.4 s`) overhead tail-whip | Uses `evaluateThresherStrike` + `real_speed → rewind → slow_mo` | Quick pill typography & badge stacking parity check |
| **Ep 15: Giant Australian Cuttlefish** | `cuttlefish_hypnosis` | `25 ms` ballistic cheek-pouch tentacle harpoon | **Needs Retrofit** — Ch 3 enters `0.18×` slow-mo directly without a `1.0×` real-speed snap or `↺ Rewind` | **HIGH PRIORITY RETROFIT #1** |
| **Ep 14: Cape Gannet & Sardine Run** | `gannet_plunge_dive` | `98 km/h` / `19 g` ocean plunge impact (`~0.25 s`) | **Needs Retrofit** — Ch 2 (`38..48 s`) enters `0.22×` impact slow-mo directly without real-speed splash first | **HIGH PRIORITY RETROFIT #2** |
| **Ep 13: Swordfish** | `swordfish_bullet_time` | `25°C` eye-heater perception boost (`~10×` temporal resolution) | Teaches *perception speed* (Cold-Eye Blur vs. Warm-Eye Bullet-Time) | **Exempt** (`high-speed-replay-spec.md` §2) |
| **Ep 11: Blue Whale** | `blue_whale_gulp` | Multi-second lunge filtration (`~16 m` ventral pleat inflation) | Macro multi-second hydrodynamics | **Exempt** (`high-speed-replay-spec.md` §2) |
| **Future Backlog: Indo-Pacific Sailfish** | *(TBD)* | `110 km/h` rapier bill-slash through sardine baitball | Future backlog | Build with `high-speed-replay-spec.md` from Day 1 |

---

## 3. Part A — Retrofit #1: Episode 15 (`cuttlefish_hypnosis` — 25 ms Ballistic Tentacles)

### Current Baseline
- **Kinematics:** `computeCuttlefishHypnosisKinematics(storyT)` in [ts/episodes.ts](file:///home/antigravity_users/work/DeepForagers/ts/episodes.ts) (around lines 5843–6033).
- **Story Clock (`EPISODE_STORY_CLOCKS.cuttlefish_hypnosis`):**
  - `elapsedKnots: [0, 32, 61, 86, 112]` (`32 s`, `29 s`, `25 s`, `26 s`)
  - `storyKnots: [0, 24, 48, 72, 96]`
- **Current Ch 3 (`storyT ∈ [48, 72]`):**
  - `armFlare` ramps over `48.5..53.5`
  - Slow-mo bullet time runs across `~54..66` (`inBulletTime`), extending tentacles gradually (`gnSmoothstep(54.2, 60.5, t)`) and snagging the crab at `60.2`, reeling to beak `60.2..68.5`, filling stomach `66.5..71.5`, ending Ch 3 at `t = 72` with `cx = 0.443, cy = 0.62, pitchRad = 0.06, stomachFill = 1.0`.
- **Spotlight Beats ([ts/simEngine.ts](file:///home/antigravity_users/work/DeepForagers/ts/simEngine.ts) ~lines 1541–1546):**
  - `cuttlefish_arm_crown` (`minElapsedSec: 50.0`)
  - `cuttlefish_bullet_harpoon` (`minElapsedSec: 56.5`)
  - `cuttlefish_cuttlebone_trim` (`minElapsedSec: 65.5`)
- **Narration (`cuttlefish_hypnosis_ch2` in [ts/content.ts](file:///home/antigravity_users/work/DeepForagers/ts/content.ts) line 1485):**
  - Currently describes slow motion directly (`audio/narration/cuttlefish_hypnosis_ch2.wav`); Ch 3 window is `25.0 s` (`elapsed 61..86`), requiring `≥ 3.0 s` headroom (`clip <= 22.0 s`, see `tests/narration.test.ts` line 43).

### Target Architecture (Zero-Buffer Parametric Evaluator)

#### 1. Add `CuttlefishStrikeKinematics` & `evaluateCuttlefishStrike(strikeU)` in `ts/episodes.ts`
Export `evaluateCuttlefishStrike(strikeU: number)` evaluated cleanly over `strikeU ∈ [0, 1]` (`strikeMs = Number((u * 45.0).toFixed(1))` or `25 ms` peak harpoon):
- **`u ∈ [0.00, 0.05]`:** Cheek-pouch pressure prime, outer arm crown stays flared (`armFlare = 1.0`), `crabHeld = false`.
- **`u ∈ [0.04, 0.28]`:** Snappy ballistic extension using an unlatch power curve (lesson from Ep 16):
  - `shootRaw = gnClamp((u - 0.04) / 0.24, 0, 1)`
  - `extend = 1 - Math.pow(1 - shootRaw, 2.2)` (snaps out fast & taut rather than flat ease-in)
  - `clubSpeedPeak`: peak `~15 m/s` / `450%` muscle-contraction burst during extension.
- **`u = 0.28..0.34`:** Micro-second suction-pad lock (`crabHeld = true` for `u >= 0.30`), siphon stabilization counter-pulse.
- **`u ∈ [0.34, 0.88]`:** Tentacle reel (`reel = gnSmoothstep(0.34, 0.88, u)`), pulling crab from `(0.655, 0.785)` to beak `(mouthX, mouthY)`, tentacles smoothly retracting (`tentacleExt = extend * (1 - reel)`).
- **`u ∈ [0.88, 1.00]`:** Outer arm crown closes cleanly (`armFlare` tapers `1 → 0`), crab tucked for beak swallow (`stomachFill` can begin lifting near `0.85..1.00`).

#### 2. Rebuild Ch 3 (`storyT ∈ [48, 72]`) into 4 Forensic Beats
Keep exact continuity at `t = 48` (`cx = 0.44, cy = 0.62, pitchRad = 0.14, cloudAmp = 1.0`) and `t = 72` (`cx = 0.443, cy = 0.62, pitchRad = 0.06, stomachFill = 1.0, crabHeld = false` — note crab hides once swallowed into stomach):
- **`48.0 .. 49.4`:** Lead-in arm-crown flare (`armFlare` ramps `0 → 1`, Passing Cloud fades smoothly `1 → 0`).
- **Beat 3a (`49.4 .. 52.2`, `ch3Beat: 'real_speed'`):**
  - Snap `strikeU`: `0` at `49.4`, glides `0 → 1` over **`0.28 s`** (`49.40 .. 49.68`), holds `1` through `52.2` (`~2.5 s` aftermath).
  - Visuals during `49.40 .. 49.68`: dual white-cyan motion-blur tentacle streak ribbons, water-wake ripples, damped camera micro-shake (`~3.5 px`).
  - Telemetry Tier 4: Hold peak values (`~25 ms` strike time / peak velocity `PK` in gold) through Beat 3a aftermath so viewers read the peak before rewind.
  - Tier 3 Badge (`49.6 .. 52.1`): `1.0× REAL SPEED • 25 ms STRIKE!`.
- **Beat 3b (`52.2 .. 53.2`, `ch3Beat: 'rewind'`):**
  - Scrub `strikeU = 1 - gnSmoothstep(52.2, 53.2, t)` (`1 → 0`), smoothly releasing/restoring the crab back onto the rubble so Beat 3c starts cleanly from the cocked stance!
  - Render translucent cyan `rewindFlash = Math.sin(rewindP * Math.PI)` + top-center pill `↺ REWINDING 25 ms STRIKE…`.
  - Clear active spotlight when `rewindStarted` fires in `ts/simEngine.ts`.
- **Beat 3c (`53.2 .. 67.6`, `ch3Beat: 'slow_mo'`, `replayActive = true`, `inBulletTime = true`):**
  - Stretch `strikeU = gnClamp((t - 53.2) / 14.4, 0, 1)`.
  - Ramp `bulletBlend` smoothly (`53.2..53.8` in, `67.0..67.6` out), applying **`1.12–1.14×` slow-mo zoom** pivoted between the cuttlefish mouth and the crab, subtle dark slow-mo vignette, and top-center pill `↺ SLOW-MO REPLAY • 50× SLOWER (${strikeMs.toFixed(1)} ms)`.
  - Tier 3 Strike Callout stacked cleanly **below** the replay pill (`y >= 138 px`) during peak tentacle extension & grab (`SUCKER-PAD LOCK • 25 ms`).
  - X-Ray (`X`) highlights glowing internal chambered cuttlebone neutral-buoyancy trim, striated fast-twitch tentacle core fibers, and brain-to-cheek nerve trigger.
- **Beat 3d (`67.6 .. 72.0`, `ch3Beat: 'live_after'`):**
  - Smoothly settle `armFlare`, swallow crab (`stomachFill → 1.0`, `crabX → -1` once inside stomach), flatten `pitchRad → 0.06`, `cx → 0.443, cy → 0.62` for exact $C^0$ handoff into Ch 4 (`t = 72`, bottlenose dolphin ambush).

#### 3. Exact Files to Update for Episode 15
1. [ts/types.ts](file:///home/antigravity_users/work/DeepForagers/ts/types.ts): Add `ch3Beat: 'real_speed' | 'rewind' | 'slow_mo' | 'live_after'`, `strikeU`, `strikeMs`, `replayActive`, `rewindFlash` (and `bulletBlend` / zoom helper fields if needed) to `CuttlefishHypnosisState`.
2. [ts/episodes.ts](file:///home/antigravity_users/work/DeepForagers/ts/episodes.ts): Add `evaluateCuttlefishStrike`, update `computeCuttlefishHypnosisKinematics`, wire beat transition booleans (`realStrikeStarted`, `rewindStarted`, `slowMoStarted`) in `stepCuttlefishHypnosisEpisode`, update `resolveReplayMode` if needed, and update `resolveEpisodeFeatureWorldPos` to account for `1.12–1.14×` slow-mo zoom on `cuttlefish_hypnosis`.
3. [ts/audio.ts](file:///home/antigravity_users/work/DeepForagers/ts/audio.ts): Add dedicated SFX: `playCuttlefishSnap()` (sharp wet hydraulic pop for Beat 3a real speed), `playCuttlefishRewindWhoosh()`, and `playCuttlefishSlowMoPulse()` (stretched low hydraulic resonance for Beat 3c), plus dispatch in [ts/simEngine.ts](file:///home/antigravity_users/work/DeepForagers/ts/simEngine.ts) and [ts/app.ts](file:///home/antigravity_users/work/DeepForagers/ts/app.ts).
4. [ts/render/episodes.ts](file:///home/antigravity_users/work/DeepForagers/ts/render/episodes.ts): Update `drawCuttlefishHypnosisEpisode` with zoom/micro-shake wrapper, real-speed tentacle blur + water-shock particles, cyan `rewindFlash`, unscaled HUD-safe top-center Rewind / Slow-Mo Replay pills, stacked Tier 3 badges (`y >= 138`), and Beat 3a Tier 4 peak-hold readout.
5. [ts/simEngine.ts](file:///home/antigravity_users/work/DeepForagers/ts/simEngine.ts): Adjust `cuttlefish_arm_crown`, `cuttlefish_bullet_harpoon`, and `cuttlefish_cuttlebone_trim` spotlight `minElapsedSec` timestamps into Beat 3a/3c cleanly, and call `clearActiveSpotlight(s, runtime, events, false)` when `res.rewindStarted` fires!
6. [ts/content.ts](file:///home/antigravity_users/work/DeepForagers/ts/content.ts) & `audio/narration/cuttlefish_hypnosis_ch2.wav`: Update `cuttlefish_hypnosis_ch2` copy to match the *"Blink and you missed it! Let's rewind and slow down those 25-millisecond cheek-pouch tentacles…"* flow, regenerate the WAV via the project's TTS pipeline (`scripts/` or voice synthesis setup), and verify `headroom >= 3.0 s` against `EPISODE_STORY_CLOCKS.cuttlefish_hypnosis` (`25.0 s` window -> keep clip `<= 22.0 s`, or widen `elapsedKnots` if needed).
7. [plans/IMPLEMENTED_EPISODES/episode-15-giant-australian-cuttlefish/preview.html](file:///home/antigravity_users/work/DeepForagers/plans/IMPLEMENTED_EPISODES/episode-15-giant-australian-cuttlefish/preview.html): Sync `evaluateCuttlefishStrike`, 4-beat Ch 3, zoom, motion-blur, pills, and Tier 4 peak-hold.
8. [tests/simulation.test.ts](file:///home/antigravity_users/work/DeepForagers/tests/simulation.test.ts): Update `Episode 15` assertions for `evaluateCuttlefishStrike`, Beat 3a (`real_speed`), Beat 3b (`rewind`), Beat 3c (`slow_mo`), and preserve `C^0` boundary seam tests at `24, 48, 72 s`.

---

## 4. Part B — Retrofit #2: Episode 14 (`gannet_plunge_dive` — 98 km/h / 19 g Impact)

### Current Baseline
- **Kinematics:** `computeGannetPlungeKinematics(storyT, viewportHeight)` in [ts/episodes.ts](file:///home/antigravity_users/work/DeepForagers/ts/episodes.ts) (around lines 5457–5647).
- **Story Clock (`EPISODE_STORY_CLOCKS.gannet_plunge_dive`):**
  - `elapsedKnots: [0, 28, 56, 82, 106]` (`28 s`, `28 s`, `26 s`, `24 s`)
  - `storyKnots: [0, 24, 48, 72, 96]`
- **Timing Constants (`ts/episodes.ts`):** Currently `GANNET_SLOW_START_SEC = 38`, `GANNET_IMPACT_SEC = 42`, `GANNET_SLOW_END_SEC = 48`.
- **Current Ch 2 (`storyT ∈ [24, 48]`):**
  - `24 .. 38`: Powered plunge (`altM: +25 → +3.8 m`), M-tuck steering, needle-spear lock (`speedKmh: 48 → 96`, `airbagInflate: 0.1 → 0.92`, `cameraAltM: 7.5 → 2.2`).
  - `38 .. 48`: Immediately enters `0.22× Impact Slow-Mo` (`altM: +3.8 → -2.2 m`, peak `gForce = 19.0 g` at `t = 42`, `speedKmh: 98 → 56`, `cameraAltM = 0.3`, `scenePxPerM = H / 12.5`) with no real-speed plunge splash beforehand.
  - Ends Ch 2 at `t = 48`: `altM = -2.2, xNorm = 0, pitchRad = Math.PI * 0.5, wingFold = 1.0, flapAmp = 0, speedKmh = 56, gForce = 1.4, bpm = 72, cameraAltM = 0.3, scenePxPerM = H / 12.5`.
- **Narration (`gannet_plunge_dive_ch1` in [ts/content.ts](file:///home/antigravity_users/work/DeepForagers/ts/content.ts) line 1455):**
  - Ch 2 elapsed duration is `28.0 s` (`28..56`), headroom requirement `>= 3.0 s` -> keep `gannet_plunge_dive_ch1.wav <= 25.0 s`.

### Target Architecture (Zero-Buffer Parametric Evaluator)

#### 1. Add `GannetImpactKinematics` & `evaluateGannetImpact(impactU, H)` in `ts/episodes.ts`
Export `evaluateGannetImpact(impactU: number, viewportHeight: number)` evaluated strictly over `impactU ∈ [0, 1]`:
- **`altM`:** `gnLerp(6.0, -2.2, impactU)` (crosses `0.0 m` waterline cleanly around `impactU ≈ 0.73` or tighten start to `+4.5 m → -2.2 m` so water entry is around `impactU ≈ 0.67`). Let's align cleanly with `altM = +4.5 m → -2.2 m`:
  - `u = 0.00..0.67`: Last aerial spear rush at `98 km/h`, `wingFold = 1.0`, `airbagInflate = 0.94`, `bpm = 184`.
  - `u ≈ 0.67`: Exact `0.0 m` surface strike (`dImpact = u - 0.67`): `impactPulse = Math.exp(-(dImpact * dImpact) / 0.025)`, `gForce = 1.4 + impactPulse * 17.6` (`19.0 g` peak!).
  - `u = 0.67..1.00`: Hydrodynamic silver bubble-cone spear deceleration (`speedKmh: 98 → 56`, bradycardia reflex `bpm: 180 → 72`, `airbagInflate: 1.0 → 0.80`), ending cleanly at `altM = -2.2, speedKmh = 56, gForce = 1.4, bpm = 72`.
- Return `{ impactU, altM, speedKmh, gForce, impactPulse, airbagInflate, bpm, pitchRad, splashProg, bubbleConeAlpha }`.

#### 2. Rebuild Ch 2 (`storyT ∈ [24, 48]`) into 4 Forensic Beats
Keep exact continuity at `t = 24` (`altM = 25, xNorm = 0.14, pitchRad = 0.55, cameraAltM = 7.5, scenePxPerM = H / 44`) and at `t = 48` (`altM = -2.2, xNorm = 0, pitchRad = Math.PI * 0.5, wingFold = 1.0, speedKmh = 56, cameraAltM = 0.3, scenePxPerM = H / 12.5`):
- **`24.0 .. 33.4`:** Powered plunge acceleration + M-tuck mid-air steering + needle-spear lock (`altM: 25.0 → 4.5 m`, `speedKmh: 48 → 98`, `wingFold: 0.15 → 1.0`, `cameraAltM: 7.5 → 0.6`, `scenePxPerM: H / 44 → H / 14`).
- **Beat 2a (`33.4 .. 36.0`, `ch2Beat: 'real_speed'`):**
  - Snap `impactU`: `0 → 1` over **`0.26 s`** (`33.40 .. 33.66` — genuine `~98 km/h` blinding vertical plunge splash!), hold `impactU = 1` through `36.0` (`2.34 s` aftermath showing towering white splash crown & silver underwater bubble trail).
  - Visuals during `33.40 .. 33.66`: crisp vertical ivory-cyan speed smear + heavy splash spray plume + `4.5 px` camera micro-shake on water breach.
  - Tier 4 telemetry peak-hold during aftermath: `98 km/h PK` and `19.0 g PK` highlighted in gold.
  - Tier 3 Badge (`33.6 .. 35.9`): `1.0× REAL SPEED • 98 km/h IMPACT!`.
- **Beat 2b (`36.0 .. 37.0`, `ch2Beat: 'rewind'`):**
  - Scrub `impactU = 1 - gnSmoothstep(36.0, 37.0, t)` (`1 → 0`) pulling the bird & splash crown smoothly back up to `+4.5 m` needle-spear lock.
  - Translucent cyan `rewindFlash`, top-center pill `↺ REWINDING 98 km/h ENTRY…`, clear active spotlight on `rewindStarted`.
- **Beat 2c (`37.0 .. 46.8`, `ch2Beat: 'slow_mo'`, `replayActive = true`, `slowMoAmt` smooth `0..1..0`):**
  - Stretch `impactU = gnClamp((t - 37.0) / 9.8, 0, 1)` across `9.8 s`, bringing `cameraAltM` to `0.3` and `scenePxPerM` to `H / 12.5` (zoomed right on the surface impact zone!).
  - Top-center pill `↺ SLOW-MO REPLAY • 0.22× IMPACT`, subtle dark slow-mo vignette, and stacked Tier 3 `19 g IMPACT • CHEST AIRBAGS CUSHION` badge below the pill (`y >= 138 px`).
  - X-Ray (`X`) clearly highlights inflatable subcutaneous chest airbags absorbing shock, sealed nostrils, fused skull plates, and dive-bradycardia heart slow-down (`184 → 72 bpm`).
- **Beat 2d (`46.8 .. 48.0`, `ch2Beat: 'live_after'`):**
  - Hold clean `impactU = 1` live underwater glide (`altM = -2.2`, `speedKmh = 56`, `cameraAltM = 0.3`, `scenePxPerM = H / 12.5`) handing off with zero jump into Ch 3 (`t = 48`).

#### 3. Exact Files to Update for Episode 14
1. [ts/types.ts](file:///home/antigravity_users/work/DeepForagers/ts/types.ts): Add `ch2Beat: 'plunge' | 'real_speed' | 'rewind' | 'slow_mo' | 'live_after'`, `impactU`, `replayActive`, `rewindFlash` to `GannetPlungeState`.
2. [ts/episodes.ts](file:///home/antigravity_users/work/DeepForagers/ts/episodes.ts): Export `evaluateGannetImpact`, update `computeGannetPlungeKinematics`, wire beat transition booleans (`realImpactStarted`, `rewindStarted`, `slowMoStarted`) in `stepGannetPlungeEpisode`, and keep `gannetAltToWorldDepth` exact.
3. [ts/audio.ts](file:///home/antigravity_users/work/DeepForagers/ts/audio.ts): Add `playGannetRealSplash()`, `playGannetRewindWhoosh()`, and `playGannetSlowMoBoom()` (deep sub-bass underwater bubble-cone compression), wired in `ts/simEngine.ts` and `ts/app.ts`.
4. [ts/render/episodes.ts](file:///home/antigravity_users/work/DeepForagers/ts/render/episodes.ts): Update `drawGannetPlungeEpisode` with vertical motion-blur streak during Beat 2a, towering real-speed splash spray + micro-shake, cyan `rewindFlash`, HUD-safe top-center Rewind / Slow-Mo Replay pills, Tier 3 badge stacking (`y >= 138`), and Beat 2a Tier 4 `PK` hold.
5. [ts/simEngine.ts](file:///home/antigravity_users/work/DeepForagers/ts/simEngine.ts): Align Ch 2 spotlights (`gannet_m_tuck`, `gannet_chest_airbags`, etc.) cleanly around Beat 2a/2c, and clear active spotlight when `res.rewindStarted` fires.
6. [ts/content.ts](file:///home/antigravity_users/work/DeepForagers/ts/content.ts) & `audio/narration/gannet_plunge_dive_ch1.wav`: Update Ch 2 narration text to celebrate the blinding `100 km/h` splash first before rewinding into `0.22×` slow motion; regenerate WAV and check `>= 3.0 s` headroom (`tests/narration.test.ts`).
7. [plans/IMPLEMENTED_EPISODES/episode-14-cape-gannet-sardine-run/preview.html](file:///home/antigravity_users/work/DeepForagers/plans/IMPLEMENTED_EPISODES/episode-14-cape-gannet-sardine-run/preview.html): Sync `evaluateGannetImpact`, 4-beat Ch 2, pills, motion-blur, and peak-hold telemetry.
8. [tests/simulation.test.ts](file:///home/antigravity_users/work/DeepForagers/tests/simulation.test.ts): Update Episode 14 unit tests to test `evaluateGannetImpact`, Beat 2a (`real_speed`), Beat 2b (`rewind`), Beat 2c (`slow_mo`), AND add explicit **$C^0$ continuity assertions across `t = 24, 48, 72 s`** (note Ep 14 didn't have a standalone continuity block yet — add one matching Ep 15 & Ep 16!).

---

## 5. Part C — Episode 9 (`thresher_whip`) Consistency Audit

- Check `drawThresherWhipEpisode` in [ts/render/episodes.ts](file:///home/antigravity_users/work/DeepForagers/ts/render/episodes.ts) against `high-speed-replay-spec.md`:
  - Ensure Beat B `↺ REWINDING…` and Beat C `↺ SLOW-MO REPLAY` top-center pills use consistent typography/clamping (`y = 92–96`, clear of right-edge `178 px` card).
  - Ensure any concurrent Hit #1 / Hit #2 Tier 3 badge clears below the replay pill (`y >= 136`).
  - Ensure `clearActiveSpotlight` runs on `rewindStarted` in `ts/simEngine.ts` if not already done.

---

## 6. Critical Lessons Learned from Episode 16 Visual Critique

Keep every one of these lessons in mind while coding Step 3 so we get it right on the first pass:

1. **Clear spotlights on Rewind:** Always call `clearActiveSpotlight(s, runtime, events, false)` when `res.rewindStarted` fires so Beat A's spotlight halo never floats awkwardly during Beat B/C.
2. **Tier 4 Peak-Hold (`PK`) in Beat A aftermath:** At real speed, velocities (`98 km/h`) and forces (`19 g`) drop back down in `< 0.3 s`. Hold golden `PK` peak readouts through the `~2.3–2.5 s` aftermath so eyes actually see the numbers before rewind.
3. **Snappy unlatch curve > sluggish ease-in:** Ballistic springs and tentacles snap out explosively (`1 - Math.pow(1 - u, 2.2)`), not slowly.
4. **Real-Speed viscerality:** Beat A needs motion-blur trails, particle spray (splashes / ink ripples / bubbles), and damped `3.5–4.5 px` camera micro-shake so the full-speed moment packs real punch.
5. **100% pure parametric math + sync `preview.html`:** Never store replay frame buffers (`evaluateCuttlefishStrike` / `evaluateGannetImpact` must be pure functions of `u ∈ [0, 1]`), preserve exact $C^0$ continuity at `24, 48, 72 s`, keep ambient motion driven by `state.time`, sync each episode's standalone `preview.html` (and test its `<script>` via `vm.Script`), and bump `SHELL_CACHE` in [ts/pwa.ts](file:///home/antigravity_users/work/DeepForagers/ts/pwa.ts).

---

## 7. Suggested Execution Order & Verification Checklist

1. **Retrofit Episode 15 (`cuttlefish_hypnosis`)** + sync `episode-15.../preview.html` + regenerate `cuttlefish_hypnosis_ch2.wav` (verify `>= 3.0 s` headroom).
2. **Retrofit Episode 14 (`gannet_plunge_dive`)** + sync `episode-14.../preview.html` + regenerate `gannet_plunge_dive_ch1.wav` (verify `>= 3.0 s` headroom) + add Episode 14 $C^0$ seam test.
3. **Audit Episode 9 (`thresher_whip`)** pill alignment + spotlight rewind clear.
4. **Bump `SHELL_CACHE`** in [ts/pwa.ts](file:///home/antigravity_users/work/DeepForagers/ts/pwa.ts).
5. **Run Pre-Ship Verification (mandatory per `AGENTS.md`):**
   ```bash
   npm run typecheck && npm run build && npm test
   ```
   Confirm `0` TypeScript errors and all suites pass (including `tests/narration.test.ts` headroom/fluidity and `tests/simulation.test.ts` $C^0$ seam & pill layout checks), plus `vm.Script` + continuity checks on both updated `preview.html` files.
6. **Visual Review & Commit:** Inspect live recordings/screenshots of Episode 15 and Episode 14 before committing.
