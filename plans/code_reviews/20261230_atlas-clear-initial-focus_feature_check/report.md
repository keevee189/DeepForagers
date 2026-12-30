# Feature Check Report: `atlas-clear-initial-focus`

- **Built by:** Antigravity (Gemini Helium (Medium); adversarial 2b review fixes verified by Antigravity (Gemini Neon High))
- **Checked by:** Antigravity (Gemini Neon (Medium))
- **Date:** 2026-12-30
- **Branch / Reviewed SHA:** `20261229-feature` at `d989f134` (feature commits `13ff3ef7..6b825af5`, archived at `7186e902`; only docs commit `d989f134` since builder's full test run at `f6203d13`)
- **Feature folder:** `plans/features/shipped/atlas-clear-initial-focus`
- **Live URL:** `http://127.0.0.1:35935` (own free random port `35935`, started from worktree and stopped by PID after each walk)
- **Browser:** Playwright headless Chromium (`channel: "chromium"`, Vulkan GPU flags)
- **Tooling note:** Used a targeted Playwright script (instead of `shots.mjs`) to compute pairwise DOM `getBoundingClientRect()` overlap geometry across all visible marker discs, badges, and labels, and to test mid-session viewport resizes across the `700 px` threshold. `old-build.mjs` could not create `/data/agent-home/scratch/old-build` inside the sandbox; not needed because zero unclear bugs arose.

---

## Test & Check Status Summary

| ID | Test / Check | Req | Status | Evidence / Notes |
| :--- | :--- | :--- | :--- | :--- |
| T1 | World View initial focus (`1280×800`, `390×844`, `852×393`) | R3, R4, R6, R10 | PASS | **tried** — `1280×800` focuses `Cape Gannet`, `390×844` focuses `Scotia Sea`, `852×393` focuses `Leatherback`; `0` disc/label overlaps, `0` ring overlaps, `0` console/page errors (`shots/R10-world-desktop.jpg`, `shots/R10-world-phone.jpg`). |
| T2 | `americas_hawaii` crowded-region initial focus (`1280×800`, `390×844`, `852×393`) | R3, R4, R6, R7, R10 | PASS | **tried** — `1280×800` and `852×393` skip crowded `Gulf & Florida` orb and focus `Pacific Coast` (`0` overlaps, `Beaked Whale` fully clear; `shots/R10-americas-desktop.jpg`, `shots/R10-americas-landscape.jpg`). `390×844` focuses `Marine Iguana` with `0` disc/label overlaps (`shots/R10-americas-phone.jpg`; Should-Fix S1: `5.5 px` outer 6 px ring graze on `Gulf & FL` pill border, text fully legible). |
| T3 | Remaining 6 regional maps (`indo_pacific`, `euro_africa`, `peninsula_scotia`, `ross_sea`, `california_current`, `gulf_florida`) on desktop & phone | R3, R4, R6, R7, R10 | PASS | **tried** — All 12 views have `0` direct disc/label overlaps and `0` errors (`indo_pacific` phone focuses `Reef Manta`, `shots/R10-indo-phone.jpg`; `california_current` phone focuses `Humboldt Squid`, `shots/R10-california-phone.jpg`; Should-Fix S1: minor outer-ring graze on `california_current` phone `3.0 px` and `ross_sea` desktop `1.1 px`, text fully legible). |
| T4 | `Esc` return from zoomed cluster restores cluster orb (`returnClusterFocusId`) | R9 | PASS | **tried** — Phone `390×844`: World (`Scotia Sea`) → `Americas & HI` → `Esc` restores `Americas & HI` (`shots/R9-esc-return-phone.jpg`). Desktop `1280×800`: `americas_hawaii` (`Pacific Coast`) → `Gulf & Florida` → `Esc` restores `Gulf & Florida`. |
| T5 | Atlas search filtering + clearing search | R9 | PASS | **tried** — Desktop `1280×800`: search `"whale"` narrows to 4 visible markers, focuses `Beaked Whale` (`0` overlaps, `shots/R9-search-whale-desktop.jpg`); clearing search restores 17 markers and preserves valid `Beaked Whale` focus (`0` overlaps). |
| T6 | Adversarial: rapid arrow keys + viewport resize across `700 px` | R3, R9, R10 | PASS | **tried** — Arrow trail in `americas_hawaii` (`Pacific Coast → Beaked Whale → Leatherback → Narwhal → Leatherback → Beaked Whale`) works cleanly; resizing `1280×800 → 390×844 → 852×393` preserves user's focused target (`Beaked Whale`) with `0` errors. |
| T7 | Fresh-eyes inspection of builder's Round 3 screenshots | R10 | PASS | **tried** — Inspected `americas-hawaii/desktop-1.5s.jpg`, `americas-hawaii/phone-1.5s.jpg`, `california/phone-1.5s.jpg`, `indo-pacific/360x640t-1.5s.jpg`, `world/desktop-1.5s.jpg`, `world/phone-1.5s.jpg`, `esc-return-phone/phone-2.2s.jpg`. Confirmed `daily.mjs` marked Atlas out of date since `6b825af5` (shared code changed), so all scenes were re-verified live above; observed the same minor outer-ring border graze (S1) in narrow views with fully legible text. |
| C1 | `pickCenterAtlasTarget` algorithm & edge cases | R1–R7 | PASS | **tried** — Verified `ts/atlasMap.ts:1313-1365` against `styles/07-atlas.css:544-554,677-686` and `ts/atlasMap.ts:413-438`. Empty/single returns, `(d2 asc, id asc)` sort, `700 px` wide/narrow switch with `narrowLabel`, `1.22`/`1.14` scale + `5 px` pad, first `minClear >= -1e-9`, fallback largest `minClear` with center/id tie-break, omitted defaults all match spec (Should-Fix S1: `5 px` pad is unscaled vs scaled CSS `box-shadow`). |
| C2 | `collectAtlasNavTargets` & `expeditionAtlas.ts` call sites | R8, R9 | PASS | **tried** — `ts/atlasMap.ts:1326-1331` populates `kind`, `label`, `narrowLabel`. Both call sites in `ts/ui/controllers/expeditionAtlas.ts:513,830` pass `_collectActiveNavTargets()` outputs; `returnClusterFocusId` (`:796-804`) and existing-focus preservation (`:805-807`) unchanged. |
| C3 | Unit test quality & coverage | R11 | PASS | **tried + covered by `tests/atlasMap.test.ts`** — `tests/atlasMap.test.ts:26-192` genuinely asserts empty/single, clear center, crowded center skip, `1.14×` orb vs `1.22×` pin, `< 700 px` narrow footprint + `narrowLabel` + `5 px` ring pad, all-overlap fallback + center & `id` tie-breaks, and `collectAtlasNavTargets` field population. |
| C4 | Docs & standards sync | R12 | PASS | **tried** — `REQUIREMENTS.md:137` ends with the exact required sentence under Expedition Atlas; `README.md` shortcuts remain accurate. |
| C5 | Check what builder's `/check-code` might have missed | Drift / Baseline | PASS | **tried** — Verified `styles/07-atlas.css` focus scale (`1.22` pin, `1.14` orb) and `box-shadow` `5 px` ring; spotted S1 (unscaled `5 px` vs CSS-scaled `6.1 px` ring). No episode/X-Ray/narration/soundscape code touched. |
| C6 | Drift hunt (unrequested changes, shared-code side effects, later rot) | Drift | PASS | **tried** — `git diff --stat 13ff3ef7..6b825af5` touches only `ts/atlasMap.ts`, `tests/atlasMap.test.ts`, `REQUIREMENTS.md`, and `DESIGN.md` (4 of 4 files named in spec). Zero later commits touched the footprint (`13ff3ef7..HEAD`). |

**Verdict:** `PASS`

---

## Brief, Footprint & Automated Baseline

- **Surface area:** Atlas World View and all 7 regional maps (`americas_hawaii`, `indo_pacific`, `euro_africa`, `peninsula_scotia`, `ross_sea`, `california_current`, `gulf_florida`), initial focus on load, search filtering/clearing, `Esc` cluster return, and keyboard arrow navigation on desktop (`1280×800`), phone portrait (`390×844`), and phone landscape (`852×393`). No Deep-Sea Story, Hero Diver, audio, or per-frame rendering code is affected. **Sound & smoothness:** not measured (not touched by this change).
- **Footprint check:** Feature commits `13ff3ef7..6b825af5` modified 4 files (`ts/atlasMap.ts`, `tests/atlasMap.test.ts`, `REQUIREMENTS.md`, `DESIGN.md`) — 4 of 4 already named in `DESIGN.md`.
- **Later commits on footprint (`13ff3ef7..HEAD`):** None (zero later rot).
- **Automated baseline (from `/check-daily` run on `f6203d13`; only docs commit `d989f134` since):**
  - `npm run typecheck && npm run build`: PASS
  - `npm test`: 871/871 PASS (146 suites)
  - `npm run test:exhaustive -- --unit-only`: 38/38 PASS (5 suites)
  - `npm run test:ui:built`: 56/56 PASS (`UI_SMOKE_SUMMARY={"passed":47,"failed":0}`)

---

## Spec Trace (`R1..R12`)

| R# | Requirement (short) | Status | Evidence | Note |
| :--- | :--- | :--- | :--- | :--- |
| R1 | Empty → `null`, single target → `targets[0].id` | built | `ts/atlasMap.ts:1335-1336`, `tests/atlasMap.test.ts:28-29` | |
| R2 | Center-outward squared-distance sort with `id` tie-break | built | `ts/atlasMap.ts:1346,1348` | |
| R3 | Wide (`>= 700 px`) vs narrow (`< 700 px`, `narrowLabel`) footprint reuse | built | `ts/atlasMap.ts:1339,1343-1344`, `tests/atlasMap.test.ts:76-112`, `shots/R10-world-phone.jpg` | |
| R4 | CSS focus scale (`1.22` pin, `1.14` orb) + `5 px` focus-ring padding | built | `ts/atlasMap.ts:1321-1323,1345,1356-1357`, `styles/07-atlas.css:546-551,678-683` | Should-Fix S1: `5 px` ring is unscaled vs CSS-scaled `6.1 px` |
| R5 | Optional `kind`/`label`/`narrowLabel` with safe `'pin'`/`''` defaults; 3-arg signature | built | `ts/atlasMap.ts:1316-1318,1334,1342-1343`, `tests/atlasMap.test.ts:16-30` | |
| R6 | First zero-overlap candidate in center-outward order | built | `ts/atlasMap.ts:1352-1360`, `shots/R10-americas-desktop.jpg` | |
| R7 | Sparsest-clearance fallback with center then `id` tie-breaks | built | `ts/atlasMap.ts:1350-1364`, `tests/atlasMap.test.ts:114-144` | |
| R8 | `collectAtlasNavTargets()` populates `kind`, `label`, `narrowLabel`; call sites unchanged | built | `ts/atlasMap.ts:1326-1331`, `ts/ui/controllers/expeditionAtlas.ts:513,830` | |
| R9 | `returnClusterFocusId`, active search filter, and `_ensureFocusedTarget` idempotency unchanged | built | `ts/ui/controllers/expeditionAtlas.ts:790-831`, `shots/R9-esc-return-phone.jpg`, `shots/R9-search-whale-desktop.jpg` | |
| R10 | `americas_hawaii` `1280×800` & all regions clear neighbors on initial focus | built | `shots/R10-americas-desktop.jpg`, `shots/R10-world-desktop.jpg`, `shots/R10-indo-phone.jpg` | 0 disc/label overlaps across all 18 views; S1 outer-ring graze in 3 cases |
| R11 | Unit tests for all cases in `tests/atlasMap.test.ts` | built | `tests/atlasMap.test.ts:26-192` | |
| R12 | Short sentence under Expedition Atlas in `REQUIREMENTS.md` | built | `REQUIREMENTS.md:137` | |

---

## Findings

### Must-Fix
none

### Should-Fix
- **S1 — Unscaled `5 px` focus-ring padding underestimates CSS-scaled `6.1 px` outer ring, causing minor outer-ring border graze on 3 views**
  - **Location:** `ts/atlasMap.ts:1323,1356-1357` vs `styles/07-atlas.css:546-551,678-683`
  - **What is wrong:** `pickCenterAtlasTarget` adds `ATLAS_FOCUS_RING_PAD_PX = 5` unscaled after multiplying the footprint by `a.s` (`1.22` for pins, `1.14` for orbs). Because CSS applies `box-shadow: 0 0 0 5px` on the scaled `.atlas-pin-disc` / `.atlas-cluster-orb`, the rendered outer focus ring actually extends `5 * 1.22 = 6.1 px` (pins) and `5 * 1.14 = 5.7 px` (orbs).
  - **Failure scenario / Repro:**
    - `390×844` `/?atlas=americas_hawaii`: `Marine Iguana` is focused on initial render; its outer gold ring grazes the bottom border of the `Gulf & FL` label pill (`5.5 px` vertical overlap with 6 px ring; `shots/R10-americas-phone.jpg`).
    - `390×844` `/?atlas=california_current`: `Humboldt Squid` is focused; its outer gold ring grazes the bottom border of the `Blue Whale` pill (`3.0 px` vertical overlap with 6 px ring; `shots/R10-california-phone.jpg`).
    - `1280×800` `/?atlas=ross_sea`: `Weddell` is focused; its outer cyan ring grazes `Penguin` label by `1.1 px`.
    - Expected (R4 / R10): focused highlight clears neighboring labels. Actual: zero disc/label overlaps and all text stays 100% legible, only the outer glow/ring border grazes the pill edge.
  - **Fix:** Scale the focus-ring pad by `a.s` (`const r = ATLAS_FOCUS_RING_PAD_PX * a.s`, i.e. `6.1 px` for pins / `5.7 px` for orbs) inside `pickCenterAtlasTarget`.
  - **Gate escaped:** `check-code` / `check-ui` (builder noted the graze in `results.md` as minor and accepted `5 px` unscaled per Decision Log).

### Nice-to-have
none

---

## Not caused by this feature
none

---

## The builder's pictures
- Looked through `.reports/shots/20261229-atlas-clear-initial-focus-check-ui-r3`: `americas-hawaii/{desktop,phone}-1.5s.jpg`, `california/phone-1.5s.jpg`, `indo-pacific/360x640t-1.5s.jpg`, `world/{desktop,phone}-1.5s.jpg`, `esc-return-phone/phone-2.2s.jpg`.
- `daily.mjs touched` reported Atlas screens out of date since `6b825af5` due to shared-code changes on the branch, so all World View and 7 regional maps were re-walked live on `d989f134`.
- Live results matched the builder's pictures: `0` disc/label overlaps across all views, with the same minor outer-ring graze (S1) in narrow views where text stays fully legible.

## Test candidates
- Add a unit test in `tests/atlasMap.test.ts` asserting that a pin with `1.22×` scale + scaled `6.1 px` ring (`5 * 1.22`) skips a neighbor placed at `5.5 px` outside the scaled disc edge (if S1 is adopted).

## Proposed spec corrections
none

## Answers
| Finding | Builder: answer | Builder: commit or reason | Vijay | Reviewer: sign-off |
| :--- | :--- | :--- | :--- | :--- |
| S1 | | | | |

---

## Ready-to-paste `DESIGN.md` Review Row
`| \`/check-feature plans/features/shipped/atlas-clear-initial-focus http://127.0.0.1:35935\` | PASS | 2026-12-30 | Reviewed d989f134 on 20261229-feature; Must-Fix: 0; report: plans/code_reviews/20261230_atlas-clear-initial-focus_feature_check/report.md; deferred: S1 |`

---

**/check-feature** · atlas-clear-initial-focus · Antigravity (Gemini Neon (Medium))

| Task | Time |
| :--- | --: |
| Plan | 0:42 |
| Build and tests | – |
| Blind walk | 5:17 |
| Spec trace | 0:20 |
| Drift hunt | 0:13 |
| Report | 0:22 |
| **Antigravity in all** | **6:55** |
| Waiting for you | 0:00 |

Night: all good
