# /check-feature — `atlas-arrow-navigation` (dry run 2)

**Verdict: `PASS`** (Must-Fix: 0 · Should-Fix: 3 · Nice-to-have: 2)

| Item | Value |
| :--- | :--- |
| Invocation | `/check-feature plans/fixed/atlas-arrow-navigation http://127.0.0.1:8123 --minutes 20` |
| Purpose | Second timed dry run of the `check-feature` skill (fix `check-feature-skill`); Vijay picked this feature |
| Reviewed | `5b78e79` on `20261208-check-feature-skill` (clean tree; same app code as `375aa70`) |
| Date / time | 2026-12-08, 10:27:05 → ≈ 10:33 (≈ 6 min of wall time; budget 20) |
| Feature commits | `61b68fb` implemented · `094edd6` review fixes · `a7785fd` reviews recorded · `11d51f4` archive |
| Confirm gate | **Skipped for the dry run.** It would have shown: the R1–R12 list below, the default scenes (Atlas World View, one cluster and one narrow macro-region at `1280×800` and `390×844`), no `BRIEF.md`, no post-spec decisions (no Decision Log, and no later spec names the slug), the 5-file footprint and 0 later commits |

## Phase 0 — Pre-flight, brief, footprint
- **Tests:** `npm test` at this code → 383/383 pass in 58 suites. `npm run test:ui` was not runnable on this machine because Playwright's Chromium is not installed (test-rig note, as in dry run 1).
- **Post-spec decisions:** none found (`git grep atlas-arrow-navigation -- plans/` → only the feature's own DESIGN.md; the DESIGN has no Decision Log).
- **Footprint (5 files):** `ts/atlasMap.ts`, `ts/ui/controllers.ts`, `ts/app.ts`, `styles.css`, `tests/atlasMap.test.ts`.
  - **Footprint check:** the feature's commits changed exactly these 5 code files, and DESIGN.md §2 names all 5 (5/5, nothing extra).
- **Later commits on the footprint** (feature's own excluded): none.

## Phase 1 — Blind UI walk (headless Google Chrome via Playwright `executablePath`)
I scripted keyboard walks at `1280×800` and `390×844` (touch). Each step probed only the page: `.is-focused` count and label, `document.activeElement`, preview-card visibility, `history.length` and the URL. Covered: initial load, 6× `→`, 4× `↑`, 5× `↓` and 6× `←`, then `Enter` on a cluster, `→` inside the cluster, `Esc`, a resize, `?`/`G` followed by an arrow, list view (`All 32`) followed by an arrow, hover handoff, `Enter` on a pin, and Back. I also loaded the page once with `prefers-reduced-motion: reduce`.
- **Errors:** 0 console errors, 0 page errors, 0 failed requests.
- **Exactly one focused target** at every step, in World View, in clusters and in narrow macro-regions (R1).
- **Not walkable on the Atlas:** `?` and `G` open nothing on the landing page, so the modal guard (R9) could not be exercised on screen. I traced it in code instead.
- **Smoothness:** not measured. The feature is keyboard and DOM work, and headless Chrome here can't measure smoothness anyway (dry run 1).

## Phase 2 — Spec trace
| R# | Requirement (short) | Status | Evidence | Note |
| :--- | :--- | :--- | :--- | :--- |
| R1 | Always exactly one focused target, every view | built | `ts/ui/controllers.ts:2487-2528`; walk log (count = 1 at every step) | |
| R2 | Center-first default | built | `ts/atlasMap.ts:1331-1350`; `shots/R3-initial-desktop.png` (Cape Gannet, the center of the map panel) | "viewport" means the map panel, not the window (spec correction S-A) |
| R3 | `.is-focused` halo visible before any key | built (desktop) / partial (phone) | `styles.css:5529-5660`; `shots/R3-initial-desktop.png`, `shots/R3-initial-phone.png` | on `390×844` the map starts below the fold, so the halo is off screen until you scroll (N1) |
| R4 | Halo only on load; an arrow opens/glides the card | built | walk log: card hidden at load, shown after the first arrow; `shots/R9-modal-arrow-desktop.png` | |
| R5 | Spatial arrows, cone scoring that prevents diagonal hijacks; `←`/`→` wrap; `↑`/`↓` stop at edges | partial | `ts/atlasMap.ts:1373-1420` | wrapping and edge stops work, but the half-plane fallback lets `↑`/`↓` jump sideways (S1) |
| R6 | `Enter` on a cluster zooms in and focuses its center pin; `Enter` on a pin launches; `Esc` restores the cluster orb | built | `ts/ui/controllers.ts:2319-2330,2494-2499`; `shots/R6-in-cluster-*.png`, `shots/R6-after-escape-*.png`, `shots/R6-pin-launch-desktop.png` | desktop: Pacific Coast → Blue Whale → `Esc` → Pacific Coast; phone: Indo-Pacific likewise |
| R7 | Hover/tap hands focus over | built | walk log: hover Thresher → focus Thresher → `↓` continues from there | |
| R8 | Re-render/resize keeps focus | built | `ts/ui/controllers.ts:2502-2504`; walk log (resize kept the cluster) | |
| R9 | List view and modals never hijacked | built (traced) | `ts/app.ts:1251-1259` (guide/Gemini/settings/shortcuts guards), `ts/ui/controllers.ts:2314` (`viewMode !== 'atlas'`); walk log: an arrow in list view left focus unchanged | modals not walkable (see Phase 1) |
| R10 | No extra history entries | built | walk log: arrows add 0 entries; `Enter`/`Esc` add the same entries `zoomToCluster`/`stepOutCluster` already added | |
| R11 | Pulse respects `prefers-reduced-motion` | built | `styles.css` reduced-motion blocks | |
| R12 | Unit tests for `pickCenterAtlasTarget` / `findNextAtlasTarget` (4 directions, cone, edge stop, wrap) | built | `tests/atlasMap.test.ts:24-41` | real assertions, but nothing tests the controller's state paths (S3) |
| R13 | `Enter` never activates twice | built | `ts/app.ts:1272-1280` (`preventDefault` on keydown stops the button's native click) | |

## Phase 3 — Drift hunt
- **Unrequested behavior:** none found in the footprint.
- **Shared-code side effects:** `ts/app.ts` keydown handling only touches the `welcomeOverlay` branch. Arrows and `Enter` inside experiences are unaffected. I spot-checked the hover/tap preview and the list view, and both behave as before.
- **Later rot:** no later commits.
- **Docs drift:** `README.md` (Keyboard Shortcuts table) and `REQUIREMENTS.md` (Atlas section) never mention the Atlas arrow keys, `Enter` or the focus halo (S2).

## Findings
- **Must-Fix:** none.
- **Should-Fix:**
  - **S1** `ts/atlasMap.ts:1405` (`?? scoreDirectionalCandidate(halfPlane)`): the half-plane fallback accepts any target that is even 2 px further in the pressed direction, so `↑`/`↓` can move almost straight sideways.
    - Repro: `1280×800`, World View, focus Bluefin Tuna, press `↑`. Expected: focus stays, or moves to a target that is mostly up (R5: "preventing diagonal hijacks"; "`ArrowUp` / `ArrowDown` stop at the top/bottom edges"). Actual: focus goes to Electric Ray, 10 px up and 264 px left. Likewise, `↓` from Antarctic Peninsula goes to Ross Sea (15 px down, 326 px right).
    - Fix: for `up`/`down`, drop the half-plane fallback (or cap it at `perp ≤ 3 × along`) and add a unit test with this geometry.
    - Escaped: `check-code` and `tests/atlasMap.test.ts` (no fallback case).
  - **S2** `README.md` Keyboard Shortcuts table and the `REQUIREMENTS.md` Atlas section say nothing about Atlas `←`/`→`/`↑`/`↓`, `Enter` or the focus halo. Users and later specs can't find the feature.
    - Fix: add one README row ("`←` `→` `↑` `↓` / `Enter` — move between Atlas markers / open the focused one") and one REQUIREMENTS sentence.
    - Escaped: `check-code` (the user's global README rule).
  - **S3** No test covers the controller's state paths: cluster-orb restore on `Esc`, focus kept across re-render, the list-view and modal guards (`ts/ui/controllers.ts:2313-2345,2487-2528`). A regression would ship silently.
    - Fix: add a `tests/ui/smoke.ui.ts` contract case (it didn't exist on this feature's branch when it shipped): load `/`, assert one `.is-focused`, press `→`, `Enter` on a cluster, `Esc`, and assert the same cluster is focused.
    - Escaped: the Phase 2 smoke-test habit, since it was added in parallel.
- **Nice-to-have:**
  - **N1** At `390×844` the Atlas map starts below the fold, so the R3 halo is off screen at load (`shots/R3-initial-phone.png`; its `y ≈ 878`). The R3 wording is met only once the map is scrolled into view. Fix: none needed in code; correct the spec wording (S-A).
  - **N2** After launching a pin and pressing Back, focus resets to the center default instead of the launched pin (walk log: Leatherback → Back → Cape Gannet). The spec doesn't ask for this. Optional: remember the last launched pin.

## Test candidates
- `findNextAtlasTarget`: `↑` from `{x:937,y:471}` with only `{x:673,y:461}` above must return the current id (S1).
- Smoke: the `Enter`/`Esc` cluster round-trip keeps the cluster focused (S3).

## Proposed spec corrections (for Vijay to approve; not applied)
- **S-A** §1 item 2: "closest to the viewport center" → "closest to the center of the Atlas map panel". Add to item 3: "(on phones, once the map is scrolled into view)".
- **S-B** §2.1 still contains drafting notes ("or evaluating wrapped candidates with a small wrap penalty? Wait: …"). Replace them with the shipped rule: cone `perp ≤ 1.15 × along`, score `along + 2.5 × perp`, then half-plane fallback (`along > 1`), then horizontal wrap; and record S1's decision once it's made.
- **S-C** Add a Decision Log (the DESIGN has none): cone-then-half-plane scoring, wrap only for `←`/`→`, halo-only first load.

Review row:
`| \`/check-feature plans/fixed/atlas-arrow-navigation http://127.0.0.1:8123\` | PASS | 2026-12-08 | Reviewed 5b78e79 on 20261208-check-feature-skill; Must-Fix: 0; report: plans/code_reviews/20261208_atlas-arrow-navigation_feature_check/report.md; deferred: S1–S3, N1–N2; spec corrections S-A–S-C await approval |`
