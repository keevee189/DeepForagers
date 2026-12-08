# /check-feature — `xray-pill-legibility` (dry run)

**Verdict: `PASS`** (Must-Fix: 0)

| Item | Value |
| :--- | :--- |
| Invocation | `/check-feature plans/fixed/xray-pill-legibility http://127.0.0.1:8123 --minutes 20` |
| Purpose | First timed dry run of the `check-feature` skill (fix `check-feature-skill`) |
| Reviewed | `375aa70` + uncommitted skill-fix docs (`AGENTS.md`, `plans/fixes/check-feature-skill/`), branch `20261208-check-feature-skill`. The dirty tree was a known, docs-only state; no shipped file was dirty |
| Date / time | 2026-12-08, 10:19:57 → 10:26 (≈ 6 min of wall time; budget 20) |
| Feature commits | `6dffd26` spec · `9e47f54` implemented · `7d315bb` sync · `efd537a` reviews · `4ce2844` archive |
| Confirm gate | **Skipped for the dry run.** It would have shown: the R1–R13 list below, the default scenes, the brief (no `BRIEF.md`; post-spec decisions taken from `plans/fixed/xray-pill-followup/DESIGN.md`), the footprint and the 3 later commits |

## Phase 0 — Pre-flight, brief, footprint
- **Tests:** `npm run typecheck && npm run build && npm test` → 383/383 pass in 58 suites, 0 failed.
- **Smoke (`npm run test:ui`):** could not run here. Playwright's own Chromium is not installed for this user (`~/.cache/ms-playwright` is missing; AGENTS.md says to run `npx playwright install chromium` once per machine). 41 cases were cancelled at boot. This is a problem with the test machine, not a finding.
- **Post-spec decisions (`(chat)`):** the follow-up fix [`xray-pill-followup`](../../fixed/xray-pill-followup/DESIGN.md) was drafted from a critique of this feature on the same day. Its Decision Log changed several requirements below.
- **Known gaps (not findings):** the deferred items in §4 of the feature's DESIGN.md (Elephant Seal `Whisker Lock #1`/`Thermocline`, Leatherback zone pill on mobile, the clipped Ch3 `↺ SLOW-MO REPLAY` banner on mobile Cuttlefish). The Ch3 banner is still clipped (`shots/R7-cuttle-ch3-phone.png`).

**Derived footprint (11 files):** `ts/render/hudLayout.ts`, `ts/render/divers.ts`, `ts/divers.ts`, `ts/render/episodesShared.ts`, `ts/render/episodes/sensoryReef.ts`, `ts/renderer.ts`, `rules/standards/canvas-callouts-spec.md`, `rules/standards/x-ray-spec.md`, `plans/FUTURE_EPISODES/preview-base.html`, `tests/simulation.test.ts`, `tests/fixtures/runtime-text.catalog.txt`.
- **Footprint check:** the `git log --all --grep xray-pill-legibility --name-only` set (10 files, not counting plans) is fully inside the list of files DESIGN.md names (recall 10/10). DESIGN.md also names `runtime-text.catalog.txt`, which no feature commit touched (see R12).

**Later commits on the footprint** (`git log 9e47f54..HEAD`, not counting the feature's own commits): `795ff41`, `db8ed8c`, `3351738` (all `xray-pill-followup`).

## Phase 1 — Blind UI walk (headless Google Chrome via Playwright `executablePath`)
Scenes: Cuttlefish Ch1/Ch3/Ch4 at `390×844` (touch), Cuttlefish Ch2 at `1280×800`, Sperm Whale at `1280×800` and `390×844`, Penguin at `1280×800`, Vertical Migration (`dvm`) Ch2 at `1280×800`; on Ch1 phone, `Esc` → Back → Forward. Deep links come from `plans/fixed/unique_routes_to_experiences/DESIGN.md` (`?episode=…&xray=1&chapter=N`).
- **Errors:** 0 console errors, 0 page errors, 0 failed requests across all 8 scenes.
- **Smoothness:** not measurable here. Headless, software-rendered Chrome scored Poor on every desktop scene, the unrelated `dvm` comparison scene included (0.1–20 % smooth, 50–83 ms max frame). The phone whale scene scored 100 %. These numbers measure the test machine, not the app.
- **What the walk saw:** pills are larger and readable on desktop and phone. They do not overlap each other, the HUD, the Story card or the compact `SKIN & BUOYANCY` card. On mobile Ch3 and Ch4, the popup and badge sit clear of the pills.

## Phase 2 — Spec trace
| R# | Requirement (short) | Status | Evidence | Note |
| :--- | :--- | :--- | :--- | :--- |
| R1 | Desktop metrics `12px / 22 / r11 / +14 / ≥26` | built | `ts/render/hudLayout.ts:54-61` | |
| R2 | Mobile metrics `11.5px / 20 / r10 / +12 / ≥24` (`W ≤ 640`) | built | `ts/render/hudLayout.ts:45-52,67-69` | zero-alloc frozen constants |
| R3 | `layoutXrayOrganPills` defaults `bh` and gap from metrics, **honoring overrides** | partial | `ts/render/hudLayout.ts:217-218` | the gap override is honored; `bh` cannot be overridden (Nice-to-have N1) |
| R4 | `renderLabelPills` uses metrics and records rects | built | `ts/render/divers.ts:155`; `ts/renderer.ts:1157` | |
| R5 | The 9 hero-diver strings shortened | changed (chat) | `ts/divers.ts:300`, `ts/render/divers.ts:454,460,861,1940,1946,2435`; `shots/R5-whale-desktop.png` | later replaced by followup: `N₂ Limited` (not `Low N₂`), `~50% O₂ in Muscle`, `Blood: Core Only` / `Blood: Full Flow` → spec correction S1 |
| R6 | `drawXrayOrganPills` uses metrics and records rects | built | `ts/render/episodesShared.ts:206`; `ts/renderer.ts:1177`; `shots/R6-cuttle-ch2-desktop.png` | |
| R7 | Compact cuttlefish card `128×156` at `w−138, y=112` | changed (chat) | `ts/render/episodesShared.ts:525-533`; `shots/R7-cuttle-ch4-phone.png` | followup: 148 px wide, `y = topInset+8`, Depth row dropped → S1 |
| R8 | Popups and spotlights avoid Tier 1 pill rects | built | `ts/renderer.ts:3491,3565`; `shots/R7-cuttle-ch3-phone.png` | |
| R9 | Standards document the responsive metrics | built | `rules/standards/x-ray-spec.md:29,78,107` | |
| R10 | `preview-base.html` synced, ≤ 150 lines | built | `plans/FUTURE_EPISODES/preview-base.html:32` (134 lines) | |
| R11 | Tests: metrics, popup/spotlight vs pill, cuttlefish mobile clearance | built | `tests/simulation.test.ts:8503,8527,8219,8357,6397,6481` | they assert the geometry, not just that it exists |
| R12 | Catalog regenerated; diff shows only the 9 strings | changed | `tests/fixtures/runtime-text.catalog.txt` (unchanged by feature commits) | the catalog holds no canvas X-Ray pill strings, so regenerating it does nothing; the spec's expectation was wrong → S2 |
| R13 | Hedged wording kept, never `No Bends` | built | `ts/render/divers.ts:460,867,1195,1573` | |

## Phase 3 — Drift hunt
- **Unrequested behavior:** the desktop Cuttlefish Ch2 pill reads `Brain -> Skin Nerves • 2.5 Hz`, with an ASCII arrow (`ts/render/episodes/sensoryReef.ts:2021`). This predates the feature (Ep 15, `75ffac6`) → N2.
- **Shared-code side effects:** `hudLayout.ts`, `renderer.ts` and `divers.ts` are used by every diver and episode. Spot-checked Whale, Penguin and `dvm`: no pill overlaps. In `dvm` Ch2, the Tier 2 label `200 m — Twilight Zone Begins` runs under a spotlight badge. That is the known, out-of-scope Tier 2-vs-pill issue that followup moved to the canvas type-scale fix.
- **Later rot:** `795ff41`: harmless (it changes R5 and R7 on purpose, per its Decision Log). `db8ed8c`: harmless (tests only). `3351738`: harmless (mobile ink badge and leaders; matches its Decision Log).
- **Seen in passing, outside this feature:** Cuttlefish Ch3 shows `22.6 ms` (card), `25 ms` (pills and popup), and its chapter is titled `The 20-Millisecond Harpoon`. These are three different strike times on one screen. This is worth a science-consistency look under Ep 15's Science Claims Table (not judged here).

## Findings
- **Must-Fix:** none.
- **Should-Fix:** none.
- **Nice-to-have:**
  - **N1** `ts/render/hudLayout.ts:218`: `bh` always comes from `xrayPillMetrics`, but R3 says overrides should be honored. No caller needs one today. Fix: drop "honoring overrides" for `bh` from the spec (S2), or add `opts.height`. Escaped: `check-code`.
  - **N2** `ts/render/episodes/sensoryReef.ts:2021`: ASCII `->` in the pill copy. Fix: use `→` or `Brain → Skin • 2.5 Hz`. Pre-existing.

## Test candidates
- None new. R8 and R11 already have geometric unit tests.

## Proposed spec corrections (for Vijay to approve; not applied)
- **S1** Under §2.2/§2.3 of `plans/fixed/xray-pill-legibility/DESIGN.md`, add: *"Superseded in part by [`xray-pill-followup`](../xray-pill-followup/DESIGN.md) (2026-12-07): lung pills use `N₂ Limited`; whale/narwhal muscle pill is `~50% O₂ in Muscle`; blood pill is `Blood: Core Only` / `Blood: Full Flow`; compact cuttlefish card is 148×156 at `y = topInset + 8` without the Depth row."*
- **S2** In §2.1, change "while honoring explicit overrides" to "honoring an explicit `minVerticalGap` override". In §2.4, note that the runtime-text catalog holds no canvas X-Ray pill strings, so regenerating it was a no-op.

Review row:
`| \`/check-feature plans/fixed/xray-pill-legibility http://127.0.0.1:8123\` | PASS | 2026-12-08 | Reviewed 375aa70 on 20261208-check-feature-skill; Must-Fix: 0; report: plans/code_reviews/20261208_xray-pill-legibility_feature_check/report.md; deferred: N1, N2, S1/S2 await approval |`
