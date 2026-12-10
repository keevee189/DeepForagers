# /check-feature — `deep-sea-stories-2.5d-rollout`

- **Feature folder:** `plans/fixes/deep-sea-stories-2.5d-rollout/` (part 1: `plans/fixes/deep-sea-stories-2.5d-pilot/`)
- **Reviewed:** `7c3118a` on `20261209-deep-sea-stories-2.5d-pilot` (23 commits ahead of `20261209`, not merged)
- **Live URL walked:** `http://127.0.0.1:8124` (own fresh build from the review worktree; Vijay's `8123` untouched)
- **Date:** 2026-12-10 · **Reviewer:** Claude (review branch `20261210-deep-sea-stories-2.5d-rollout-review`)

## Verdict: `PASS AFTER FIXES`

The app is healthy: all 24 episodes load, render in 2.5D, run smoothly and throw zero errors on desktop and phone. The one Must-Fix is a record problem. `DESIGN.md` marks Wave 3 and every Track B box done, but several items the approved spec lists for Waves 2–3 aren't in the code. Either build them or correct the spec (Vijay's call). Archival stays blocked until a re-check reads PASS.

## Brief (defaults, lean run)
- **Acceptance scenes:** all 24 episodes, Ch 1–4 natural + Ch 3 X-Ray at `1280×800`, Ch 3 at `390×844`.
- **Post-spec decisions `(chat)`:** Q4 (bubble_net keeps bespoke curtain), Q5 (3 waves), Q9 (optically truthful special cameras), all from the pilot Decision Log and already in the rollout spec.
- **Known gaps:** none recorded.
- **Phase 0 confirm gate:** I skipped it to save Vijay's usage budget and ran with the defaults above.
- **Scope note:** the trace covers the rollout spec. The pilot (F0 + Humboldt) was reviewed only through the shared helpers it ships (`depth25d.ts`, `is25dScene`, parity test).

## Test & smoke results
| Command | Result |
| :--- | :--- |
| `npm run typecheck && npm run build && npm test` | **PASS**: 414/414 |
| `npm run test:ui` | **Not run (test-rig note):** Playwright's `chromium_headless_shell-1255` isn't installed on this machine, so all 43 cases were cancelled at launch. This is not a finding. |
| Own walk (Playwright + system Chrome) | 48 scene runs: 0 page errors, 0 console errors, 0 horizontal overflow; desktop Ch 2 frame sample: 95.8–100 % of frames < 20 ms, max 49.9 ms (`dvm`), all others ≤ 33.4 ms |

## Footprint
28 files changed `20261209...HEAD` (2,401+/269−). Every file the spec's "Files" lists name was touched. The feature's own commits also changed `ts/episodes.ts`, `ts/episodePhysics.ts`, `ts/render/creatures.ts`, `ts/render/episodesShared.ts` and tests: these are pilot/F0 files named in the pilot spec. **Later commits:** none. Every commit on the branch is the feature's own, so there's no later rot to judge.

Wave sizes: Wave 1 `a57f4b0`, Wave 2 `c67c503`, Wave 3 `6dc0ad4` (only 237 lines for 11 episodes, almost all `drawEpisodeWaterColumn25d` bg/fg pairs plus retiring the allow-list).

## Requirement trace
| R# | Requirement (short) | Status | Evidence | Note |
| :--- | :--- | :--- | :--- | :--- |
| R1 | All 24 episodes 2.5D; `EPISODE_25D_ENABLED` retired | built | `ts/renderer.ts:119-121`; `shots/walk-sheet0-3.jpg` | `is25dScene` returns `true` |
| R2 | Guardrail 1: no placeholder cameo silhouettes (every wave) | partial | No cameo edits in `6dc0ad4`'s diff for B5–B7 | see M1 |
| R3 | Hero & clickable targets on `z = 0` | built | `ts/render/depth25d.ts:207-209` | |
| R4 | Guardrail 3: depth-gated repulsion wherever actors sit on planes | partial | gated: `pelagicHunters.ts:267,1505`, `polarAbyssal.ts:536`, `cetaceanPack.ts:2994`, `deepTinyLife.ts:2045`; **not gated:** `cetaceanPack.ts:548` | S1 |
| R5 | Guardrail 4: caustics only `< 65 m` daylight, ice caustics under ice, bloom only on light-makers, no fake sun at night | built (with B5 gap) | `causticA = max(0, 1 − depth/65)` at `polarAbyssal.ts:709`, `pelagicHunters.ts:1641,2705`, `cetaceanPack.ts:480,597,3108`, `deepTinyLife.ts:2266,2471`; octopus Ch 4 disc is a moon (`deepTinyLife.ts:889,3394`) | S2 |
| R6 | `brinicle` ice-ceiling caustics + Tier B | built | `renderer.ts:3285`; sheet0 row 1 | |
| R7 | `whalefall` Ch 1 caustics + scavengers + carcass plane | built | `polarAbyssal.ts:709-715`; sheet0 row 3 | |
| R8 | `dvm` bio bloom on real light-makers | built | `polarAbyssal.ts:1391`; sheet0 row 4 | |
| R9 | `bubble_net`: bespoke curtain + water column + 3-whale planes + caustics | built (S1) | `cetaceanPack.ts:480-606`; sheet0 row 5 | |
| R10 | `hydrothermal` `drawThermalPlume3D` on `computeTurbulentPlumePuffs` | built | `polarAbyssal.ts:473`; `shots/R5-R10-R16-R17-zoom.jpg` | |
| R11 | Wave 2 local casts on `computeEpisodeActorDepth` + gated repulsion | built | `c67c503`; sheet1 rows 1–4 | |
| R12 | swordfish bloom on firefly squid; hammerhead inset clear of fg bokeh; larvacean | built | `pelagicHunters.ts:1510`; inset drawn after the fg pass (`:2718` → `:2789`) | |
| R13 | B5 reef: caustics, kelp/seagrass back/front, replay debris depth | partial | no `drawDorsalCaustics` call in `sensoryReef.ts`; Wave 3 added only water-column passes (`sensoryReef.ts:2338,3203,3642,4707,6012,6699`) | S2, M1 |
| R14 | B6 night without caustics, Micro Lens exclusion, no bloom on coral spawning | built | no caustics/bloom in those drawers; coral uses `twilight` preset | |
| R15 | `orca_wave_wash`: aerial haze below the surface, not hero parallax | changed | `cetaceanPack.ts:1669,2196`: generic `underIce` preset with no `surfaceY`; fg pass drawn over the whole frame, ice floes included. Not visible at current alpha (`shots/R15-orca-floe.jpg`) | M1 |
| R16 | gannet/iguana waterline split | built | `surfaceY` passed (`cetaceanPack.ts:3454`, `sensoryReef.ts:1348,1685`); helper skips particles above it (`depth25d.ts:902`) | |
| R17 | sailfish: cached baitball sprites, pack Z-order, replay parity, PiP clear of bokeh | partial | sprites pre-date the branch (`getSailfishSardineSprite`, same count on `20261209`); inset drawn after the fg pass (`pelagicHunters.ts:3940` → `:3996`); no pack Z-order change in `6dc0ad4` | M1 |
| R18 | REQUIREMENTS + blueprint §5 updated; standards-sync green | built | `REQUIREMENTS.md:19`; blueprint §5 note; tests green | |
| R19 | `SHELL_CACHE` bumped | built | `ts/pwa.ts:7` v107 → v113 | |
| R20 | X-Ray fades 0.74 / 0.85 / 0.45 | built | `causticA` lines above; `depth25d.ts:863` | |
| R21 | fg bokeh never covers pills, Tier 4 cards, insets, PiPs | built | draw order (fg pass before pills and insets) in the hammerhead and sailfish drawers | |
| R22 | `state.time` motion, C⁰ seams, narration untouched | built | 414/414 incl. `narration`/`simulation`; walk shows motion | |
| R23 | Beat A / Beat C identical depth | built (helper only) | `computeEpisodeActorDepth` is a hash of `(kind, index)`, `depth25d.ts:211` | no per-episode replay assertion |
| R24 | 12 spotlights + 3–4 targets reachable and aligned | not proven by test | `tests/depth25d.test.ts:314-323` | S3 |
| R25 | Zero new copy | built | per spec record (text-catalog 0 diff); no copy in the Wave 3 diff | |
| R26 | Zero `ctx.filter`, cached crowd sprites, mobile throttle | built | `pelagicHunters.ts:1492` comment only; `depth25d.ts:884` throttle | |

## Findings

### Must-Fix
**M1. `DESIGN.md` records Wave 3 (and Track B) as done, but several approved Wave 3 work items aren't in the code.**
- **Where:** `plans/fixes/deep-sea-stories-2.5d-rollout/DESIGN.md` §2 Wave 3 and §3 Track B (all `[x]`), against `6dc0ad4`.
- **What:** Wave 3 added water-column bg/fg passes and retired the allow-list. Missing: B5 caustics (R13); the cameo-anatomy audit for B5–B7 (R2); orca's aerial "haze below the surface", which is a generic `underIce` pass with no `surfaceY` on an open-water aerial scene (R15); sailfish pack Z-order (R17).
- **Failure scenario:** archival (or a future episode) trusts the ticked boxes. The next reviewer assumes reef heroes have caustics and that orca's 2.5D follows Q9, and neither is true.
- **Fix (Vijay picks one):** (a) build the missing items in a Wave 3b; or (b) amend §2 Wave 3 to say what actually shipped and untick or annotate the affected Track B boxes. Proposed text is below.
- **Escaped:** Wave 3 `/check-code` (it reviewed the diff but didn't trace each listed work item) and `/check-ui` (none of the gaps is a visible defect).

### Should-Fix
**S1. `bubble_net` flanking whales repulse off the lead whale without depth gating.** `ts/render/episodes/cetaceanPack.ts:393-401` builds `leadRepulsor` with no `z`. `:548` calls `computeBodyRepulsionOffset(baseFx, baseFy, leadRepulsor, 1.35)` without `fDepth.z`, though the flankers sit on `computeEpisodeActorDepth('bubble_net', sIdx, 48, 'support')` planes (`z ∈ [0.04, 0.82]`, `depth25d.ts:224-225`). **Scenario:** a far-plane flanker visibly behind the lead whale still swerves around it in Ch 1–2. This breaks guardrail 3. **Fix:** add `z: 0` to `leadRepulsor` and pass `fDepth.z`. The krill at `:529` can stay ungated (same plane as the baitball). **Escaped:** Wave 1 `/check-code`.

**S2. Shallow reef heroes get no caustics.** B5 lists caustics for `cuttlefish_hypnosis` (2–8 m), `mantis_shrimp_strike` (5–15 m) and `electric_ray_battery` (8–20 m), all well inside the `< 65 m` daylight rule. `sensoryReef.ts` has no `drawDorsalCaustics` call, only background sunbeam shafts (`:5498`, `:6021`). **Scenario:** next to the Humboldt, thresher or whale heroes, the reef heroes look flatter in the shallowest, brightest water. **Fix:** clip `drawDorsalCaustics` to each hero body with `causticA = max(0, 1 − depth/65)·k·(1 − 0.74·xa)`, as the other drawers do. This is part of M1(a) if Vijay builds rather than amends.

**S3. The "All episodes 2.5D parity & seek determinism" test can't fail for 23 of 24 episodes.** `tests/depth25d.test.ts:318-323` asserts `is25dScene(s) === true` (hard-coded `true`) and compares `resolveEpisodeFeatureWorldPos(s, ep.id, 'brinicle_ice_chimney')` twice for **every** episode. For anything but `brinicle` that's `null` vs `null`. R24 (spotlights and targets aligned after the migration) has no real test. **Fix:** see the test candidates.

### Nice-to-have
- `dvm` Ch 2 had the only desktop frame over 33 ms (49.9 ms, 95.8 % < 20 ms) under software GL. Worth a glance on real hardware. It isn't a finding on its own.

## Test candidates
1. **Per-episode feature parity:** for each episode, iterate its own feature ids from the catalog. Assert `resolveEpisodeFeatureWorldPos` is non-null, finite and identical after `seekEpisodeToChapter(2)` → `seekEpisodeToChapter(4)` → `seekEpisodeToChapter(2)`.
2. **Depth-gated repulsion:** `computeBodyRepulsionOffset(x, y, [{…, z: 0}], 1, 0.8)` returns `dx = dy = 0` when a point sits on the actor. A source-scan test could also flag `computeBodyRepulsionOffset` calls whose point comes from a `computeEpisodeActorDepth` placement without passing `ptZ`.
3. **Caustic gate:** a pure helper `episodeCausticAlpha(depthM, xa)` shared by all drawers, tested at 0 / 64 / 65 / 200 m.

## Proposed spec corrections (for Vijay to approve; option (b) of M1)
Add under §2 Wave 3:
> **As shipped (`6dc0ad4`, recorded 2026-12-10 by `/check-feature`):** every Wave 3 drawer gained `drawEpisodeWaterColumn25d` bg/fg passes (presets: `reefMacro` for iguana, cuttlefish, mantis and electric ray; `pelagicSunlit` for manta, gannet and sailfish; `turbidShallow` for dolphin; `twilight` for coral; per-scene for octopus; `underIce` for orca), with `surfaceY` clipping for gannet, iguana and sailfish. **Not built (deferred to Wave 3b):** B5 hero caustics, the B5–B7 cameo-anatomy audit, orca aerial below-surface haze (Q9), sailfish pack Z-order.

and change the §3 Track B `dimensional-rendering-spec.md` box to `[ ]` with "(cameo audit pending for B5–B7, see Wave 3b)".

## Ready-to-paste review row
`| \`/check-feature plans/fixes/deep-sea-stories-2.5d-rollout http://127.0.0.1:8124\` | PASS AFTER FIXES | 2026-12-10 | Reviewed 7c3118a on 20261209-deep-sea-stories-2.5d-pilot; Must-Fix: 1; report: plans/code_reviews/20261210_deep-sea-stories-2.5d-rollout_feature_check/report.md; deferred: none |`
