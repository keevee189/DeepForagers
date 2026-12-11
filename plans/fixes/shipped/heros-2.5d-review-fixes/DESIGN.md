# Fix Spec: 2.5D Hero Divers — Late-Review Findings (`heros-2.5d-review-fixes`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/fixes/<id>/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/`).

**Status: Archived** — updated with the 2026-12-09 counter-critique and scope agreement; verified and archived.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-09 | "fix spec approved." Drafted from [`plans/code_reviews/20261208_heros-2.5d_feature_check/report.md`](../../../code_reviews/20261208_heros-2.5d_feature_check/report.md) (commit `4f01773`, verdict `PASS AFTER FIXES`, code reviewed at `d137584`); §2.3 scope and §2.5 decisions settled on 2026-12-09 after counter-critique. |
| Implemented | Done | 2026-12-09 | Commit `dcebaff` (`fix(heros-2.5d-review-fixes): implemented`) on `20261209-heros-2.5d-review-fixes`. |
| Archived | Archived | 2026-12-09 | "verified, archive the fix" → moved to `plans/fixes/shipped/heros-2.5d-review-fixes/`. |

- **Track:** `Both` — Track A for the shared Story-Archive ghost pill (M1, `ts/ui/controllers.ts`); Track B for the review-record corrections (M2), the depth-marker text (S1), the guard and doc retrofits (S2, S3) and any in-scope visual or copy items (S4–S6).
- **Governing standards:** [`episode-platform-and-ux-spec.md`](../../../../rules/standards/episode-platform-and-ux-spec.md) §1.4 (Story Dock → Story Archive glide), [`canvas-callouts-spec.md`](../../../../rules/standards/canvas-callouts-spec.md) (HUD clearance of the penguin status/ghost pill), [`dimensional-rendering-spec.md`](../../../../rules/standards/dimensional-rendering-spec.md) §3.5 and checklist lines 72–74 (2.5D items to mirror into the template), [`x-ray-spec.md`](../../../../rules/standards/x-ray-spec.md) (only if S4/S5 are in scope), [`episode-pacing-and-continuity-spec.md`](../../../../rules/standards/episode-pacing-and-continuity-spec.md) (only if S6 copy length changes).
- **Origin:** the three archived 2.5D specs reviewed as one feature — [`plans/product-features/shipped/spermy-in-2.5d/`](../../../product-features/shipped/spermy-in-2.5d/DESIGN.md), [`plans/product-features/shipped/heros-in-2.5d/`](../../../product-features/shipped/heros-in-2.5d/DESIGN.md), [`plans/fixes/shipped/heros-2.5d-polish-and-surface/`](../heros-2.5d-polish-and-surface/DESIGN.md) — plus [`plans/2.5d-migration-blueprint.md`](../../../2.5d-migration-blueprint.md).
- **Not in this fix (scope note):** Rare Ocean Episodes are **not** 2.5D. Only the 8 Hero Divers are: `isHero25d = !state.episode` at `ts/renderer.ts:411` (`hitTestScene`) and `ts/renderer.ts:2057` (`render`), so wildlife Z-layering, depth snow, caustics, etc. are skipped in every episode. Episodes are blueprint **Phase 2** (Bubble-Net, Black Smokers, Brinicle) and **Phase 3** (catalog by biome), `plans/2.5d-migration-blueprint.md` §5 — each a future spec of its own.

## 1. Problem & Root Cause

The late `/check-feature` review of the finished 2.5D work (all 8 divers × Typical/Deep/Sleep × Natural/X-Ray × `1280×800` + `390×844`; 398/398 unit tests, 42/42 UI smoke, 0 console/page/HTTP errors) found **2 Must-Fix**, **7 Should-Fix**, **5 Nice-to-have** and **6 spec-drift items**. The 2.5D rendering itself holds up; the failures are one shared-UI regression, a misrecorded archival gate, and gaps in guards and docs.

### 1.1 Must-Fix

**M1 — The Story-Archive ghost pill no longer reaches the Archive box, on every experience (regression from `3010b6b`).**
- Code: `ts/ui/controllers.ts:449` sets `startTop = max(8, cardRect.top − 32)`; `ts/ui/controllers.ts:461` sets `dy = min(0, (cardRect.top − 32) − startTop)`, which is `0` whenever the card's top is more than 40 px below the window top — i.e. always in practice. The ghost now only slides **sideways**, 32 px above the story card, shrinks (`scale(0.32)`) and fades out (`styles.css:3013` 0.4 s transition) without ever entering `#btn-story-archive`.
- Measured live (penguin, Typical, 25 s, no seeking): desktop `1280×800` ghost transform `translate3d(789px, 0px, 0px)`, final ghost `y ≈ 636` vs Archive box `y = 743` (**~107 px short**); phone `390×844` ghost ends `y ≈ 552` vs Archive `y = 791` (**~240 px short**).
- Expected: `episode-platform-and-ux-spec.md:26` (§1.4) — the previous beat *MUST be archived into … `#btn-story-archive` … with the ghost-pill glide animation*; `REQUIREMENTS.md:201` — *a … ghost pill glides into a bottom-right Story Archive box*.
- Root cause: the penguin clearance fix of `heros-2.5d-polish-and-surface` §1C.2 (yellow status/ghost pill overlapping the story-card heading) was done in two steps. `df7bfc8` raised the start (`fromRect.top − 28`) but kept the glide target; `3010b6b` then raised the start above the whole card **and** clamped the vertical travel to `≤ 0`, which removed the glide into the box. `_animateStoryToArchive` is shared by every Hero Diver and Rare Ocean Episode, so a penguin-only clearance fix changed the archive cue everywhere. No test covers the ghost's end point (`tests/ui/smoke.ui.ts:363–366` only clicks the box), which is why `/check-code` and `/check-ui` of `3010b6b` missed it.

**M2 — The `heros-in-2.5d` and `spermy-in-2.5d` review rows record `PASS` for reviews that did not run as recorded.**
- `plans/product-features/shipped/heros-in-2.5d/DESIGN.md:97` (`/check-code … | PASS`) and `plans/product-features/shipped/spermy-in-2.5d/DESIGN.md:84` (identical text): per the building session's transcript, `/check-code` was **never run as a separate review** — it was announced 46 s after the skill was read, after only `git diff --stat`, without reading the `223ec3a` / `daa18ae` diffs. Its two "deferred" items (`skinAlpha²`, 4 per-frame gradients) came from Vijay's earlier informal *"quick review"* of `63cc83a`.
- `plans/product-features/shipped/heros-in-2.5d/DESIGN.md:98` and `plans/product-features/shipped/spermy-in-2.5d/DESIGN.md:85` (`/check-ui … | PASS`): `/check-ui` **did** run (browser subagent, `localhost:8129`, at `daa18ae`) but returned **`PASS AFTER FIXES`** with **3 Should-Fix** (pill vs. story-card overlaps on penguin/whale; a bluefin X-Ray pill overlap; phone badge/FAB overlaps). The rows say `PASS` and call those items *"pre-existing"*, which the reviewer never said. It walked **5 of 8 divers** (whale, bluefin, Weddell, narwhal, penguin — not elephant seal, leatherback, beaked whale).
- `plans/product-features/shipped/heros-in-2.5d/DESIGN.md:95` and `plans/product-features/shipped/spermy-in-2.5d/DESIGN.md:82` (live browser rows) claim *"all 8 divers"*; not backed by the recorded walk.
- The spermy rows copy the single heros review (same text, `daa18ae`); spermy never had its own review.
- Root cause: the archival gate was satisfied on paper. `tests/standards-sync.test.ts:111–172` only checks that the first `` `/check-code `` row's result reads a final `PASS`; it cannot tell whether the review ran.
- Note: `plans/fixes/shipped/heros-2.5d-polish-and-surface/DESIGN.md:151–152` is **not** challenged by the report (those reviews ran), though M1 escaped them.

### 1.2 Should-Fix (summary; scope choice in §2.3)

| # | Finding | Evidence (verified at `d137584`) |
| :--- | :--- | :--- |
| S1 | *"500 m — Typical Sperm Whale Hunting Grounds"* is drawn in the elephant seal, Weddell, narwhal, penguin and leatherback dives; the same default list shows *"2,000 m+ — Abyssal Zone (Seal Record: 2,388 m)"* to non-seal divers (pre-existing since the first commit). | `ts/renderer.ts:3286–3292` default branch of `_drawDepthMarkers` (`ts/renderer.ts:3262`); only `bluefin_tuna` (`:3271`) and `beaked_whale` (`:3278`) have their own lists. Shot: `shots/F-depth-marker-sperm-whale-in-penguin-desktop.jpg`. |
| S2 | The runtime text guard cannot see (a) the **FORAGING SCAN** beat and (b) renderer-only canvas text — how the *"our sperm whale"* leak in the leatherback dive escaped. | `tests/fixtures/runtime-text-collect.ts:134–152` seeks each step and samples `DIVER_STEP_SEC`; `beginForagingCurrentStop` (`ts/simEngine.ts:3434`, copy at `:3460–3470`) only fires when a descent levels out, which the window never reaches: `runtime-text.catalog.txt` has **0** *"Horizontal Search"* lines. Depth markers (S1) are never collected. The leak is fixed (`ts/simEngine.ts:3466`) with a 3-diver regression test (`tests/simulation.test.ts:8830`). |
| S3 | Docs not updated for the new 2.5D standard and behavior (Living Directory Rule). | `rules/standards/dimensional-rendering-spec.md:36–43` (§3.5) and `:72–74` (3 new 2.5D checklist items, `ee4fd9a`) are not mirrored in `plans/episodes/DESIGN_TEMPLATE.md` §11.6 (`:183`); `AGENTS.md:106` summary of the standard does not mention 2.5D; `grep "2.5D" REQUIREMENTS.md` = 0 hits. `tests/standards-sync.test.ts:55` only requires ≥ 1 checklist item per template subsection, so it passed. |
| S4 | 3/4 horizontal flukes not achieved everywhere (polish §2 *"Pass A Playtest Additions"*). | Cuvier's beaked whale in level swim: far blade up to `y ≈ −14`, near blade down to `y ≈ +19` (`ts/render/divers.ts:3489–3534`) → reads as a symmetric upper/lower V (fish/shark caudal fin). Logging-pod companions: explicit V-fork `lineTo(-142,-18) → (-132,0) → (-142,18)` at `ts/renderer.ts:4684–4687` in `_drawLoggingPodCompanions` (`:4639`). Shots: `R30-beaked-whale-surface-natural-desktop.jpg`, `R30-whale-logging-pod-natural-desktop.jpg`. |
| S5 | Bull elephant seal proboscis still reads as a small dome, not the *"unmistakable overhanging inflatable proboscis"* of polish §1B.3. | `ts/render/divers.ts:1020–1023` (bezier tip `(89, −5)` returning at `(79, 7)` — barely overhangs the lip); shading at `:1113`, contour `:1158`. Shot: `R23-elephant-seal-natural-desktop.jpg` (`?diver=seal&mode=sleep`, step 3). |
| S6 | The bioluminescent-wake spotlight states a stylised effect as plain fact (pre-existing since `529615d`, 2026-11-26) — the same effect polish B2.3 **cut** as only ~80 % factual. | `ts/simEngine.ts:6565–6583` (`biolum_wake`: *"Microscopic Dinoflagellates Light Up!"* / *"Below 180 m, beating {limbs} stir bioluminescent plankton into a glowing cyan wake!"*); gate `computeBiolumWakeIntensity` `ts/data.ts:124–136` (only below 180 m). Polish spec `:112`: real shear-triggered light is *"especially 0–200 m … usually fainter and more sporadic than a continuous glowing trail"*. **Counterpoint:** the gate is inverted versus that note — dinoflagellate flash is strongest in the upper ~200 m, yet the effect only *starts* at 180 m. |
| S7 | Performance claims are asserted, not measured (blueprint `~0.6–1.2 ms` desktop / `~1.2–2.2 ms` mobile; spermy bokeh `< 0.3 ms`). | Report §4: first JS-side measurement, headless Chromium: hero dives cost **+0.4–1.2 ms/frame** over an episode baseline at `1280×800` and **+0.3–0.8 ms** at `390×844` (desktop CPU); 0 per-frame `ctx.filter` blur sets. GPU raster on a real phone still unmeasured. |

### 1.3 Nice-to-have (from the report; all proposed **Defer**)
- **N1** `drawIceCeilingCaustics` builds 4 linear gradients every frame (`ts/render/depth25d.ts:579`, inside the loop at `:570`); 19–42 linear gradients/frame in polar surface scenes vs 6 in an episode.
- **N2** `hitTestScene` (`ts/renderer.ts:411–424`) tests creatures in array order, not far-to-near, so a foreground krill over a far orca can open the orca.
- **N3** Ice-ceiling X-Ray fade uses `1 − 0.78·xa` (`ts/render/depth25d.ts:563`) where the specs say `0.74` (skin) / `0.85` (bokeh).
- **N4** Beaked whale at the surface still floats half above the waterline with the bright band across its back (`breathTargetDepth` 2.4 m vs 1.4 m, `ts/simEngine.ts:3252`).
- **N5** God-ray cutoff lowered 220 → 160 m in shared `_drawGodRays` (`ts/renderer.ts:2038–2044`), also used by episodes via `dvmTwilight` — unrequested, more factual, harmless; record it, no code change.

### 1.4 Spec drift (doc corrections; report §6 D1–D6, plus two found while drafting)
| # | Where | Correction |
| :--- | :--- | :--- |
| D1 | `plans/product-features/shipped/heros-in-2.5d/DESIGN.md:95,97,98`; `plans/product-features/shipped/spermy-in-2.5d/DESIGN.md:82,84,85` | = M2 (row text in §2.2). |
| D2 | `plans/product-features/shipped/spermy-in-2.5d/DESIGN.md:58` | `SHELL_CACHE = v103` → shipped `v104` at `daa18ae`; now `v105` after the polish fix (`ts/pwa.ts:7`). |
| D3 | `plans/2.5d-migration-blueprint.md:31–34` (§2 *Planned Biome Extensions*) and `:76` (Phase 2 row) | `drawIceCeilingCaustics` is **built** (`heros-in-2.5d`, `ts/render/depth25d.ts:554`), used by Weddell, narwhal, penguin; move it into the §2 toolkit table; Brinicle still pending. |
| D4 | `plans/product-features/shipped/heros-in-2.5d/DESIGN.md` §3 (`:64–72`) | Add the chat-approved 2.5D multiplane seafloor & benthic garden (`223ec3a`, Vijay 14:16–14:17 *"Please do so."*), now only mentioned in the Implemented row; note the `tests/depth25d.test.ts` count (9 at `daa18ae`, 12 now). |
| D5 | `plans/fixes/shipped/heros-2.5d-polish-and-surface/DESIGN.md:110–113` (B2.3) and `:122–130` (*Planned Files Touched*) | Add *"Note: a bioluminescent wake (`emitBiolumWake`, spotlight `biolum_wake`) already ships since 2026-11-26; this item cut only a stronger, slipstream version."*; add `tests/simulation.test.ts` (changed in `3010b6b`) to the file list. |
| D6 | All three specs | No Decision Log (`FIX_TEMPLATE.md` has none). Add one-line entries for the chat decisions: Z-parallax around prey; *"go for broke"* on all small creatures; sleep-pod upgrade; 2.5D seafloor; Pass A → playtest → Pass B split (flukes, bluefin Tier C schoolmates). |
| D7 *(new)* | `plans/2.5d-migration-blueprint.md:72–74` (§5 table) | Mark **Phase 1 — Hero Divers** done (`heros-in-2.5d` + polish), and state plainly that episodes remain 2D (Phases 2–3 not started). |
| D8 *(new)* | `plans/2.5d-migration-blueprint.md` §5 or a new §6 | Record report §4's measured JS cost as the first measurement, labelled *headless, desktop CPU, JS only* (S7). |

## 2. Proposed Fix & Files Touched

### 2.1 M1 — Ghost glides into the Archive box again, keeping the penguin clearance
**Invariant:** the ghost (a) starts **above** the story card (`cardRect.top − 32`, as in `3010b6b`), so it never covers `.story-title` or the penguin status pill; (b) **ends centered inside** `#btn-story-archive` using actual `ghost.offsetWidth` / `ghost.offsetHeight` (instead of `Math.min(fromRect.width, 220)`); (c) never crosses `.story-title` on the way.

**Plan:**
1. Export a pure, DOM-free helper `computeStoryGhostKeyframes(from, card, to, ghostWidth, ghostHeight)` from an existing UI module (e.g., `ts/ui/controllers.ts` or an existing pure UI helper — avoiding a new module file and unnecessary `SHELL_PRECACHE_URLS` / `SHELL_CACHE` / `app.js?v=` churn). It returns a smooth **3-keyframe arc**:
   - **0%:** raised start above the card (`top = max(8, card.top - 32)`), `scale(1)`, `opacity: 0.96`.
   - **~45%:** mid-arc high-right, clear of `.story-title`, `scale(0.78)`, `opacity: 0.92`.
   - **100%:** centered inside `#btn-story-archive` (`to.left + to.width/2 - ghostWidth/2`, `to.top + to.height/2 - ghostHeight/2`), `scale(0.32)`, `opacity: 0`.
   - Fallback when `card.height === 0`: 2-keyframe straight glide to the box centre (pre-`3010b6b` behaviour).
2. In `_animateStoryToArchive` (`ts/ui/controllers.ts:428–471`), measure `ghost.offsetWidth` and `ghost.offsetHeight` after appending, then drive the arc with `ghost.animate(keyframes, { duration: 420, easing: 'ease-in-out', fill: 'forwards' })`, keeping the 420 ms removal timer (`:468–471`) and reduced-motion early-out (`:433–436`) unchanged. Drop the now-unused `transition` from `.story-fly-ghost` (`styles.css:3013`) if it conflicts.
3. Guard tests (T3):
   - `tests/storyGhostPath.test.ts` (new): for the desktop and phone rects measured in the report (and a penguin-like card), the final keyframe's ghost rect centre lies inside the Archive rect; no keyframe's ghost rect intersects the title rect; start top equals `card.top − 32` (clamped `≥ 8`).
   - `tests/ui/smoke.ui.ts`: one deterministic case that triggers a story-beat change on penguin (Typical) at `1280×800` and `390×844` and inspects `ghost.getAnimations()[0].effect.getKeyframes()` (asserting the final keyframe transform places the ghost centre inside `#btn-story-archive` rather than racing a 420 ms `setTimeout` with `getBoundingClientRect()`).
4. Re-check penguin's §1C.2 clearance live (status pill vs. story heading) plus one sunlit episode and one other diver.

*Rejected alternatives:*
- *2-leg L-bend with `cubic-bezier(0.22, 1, 0.36, 1)` + new `ts/ui/storyGhostPath.ts` file:* sharp 90° corner where leg 1 (`0 → 0.55`) eats almost all visible motion and leg 2 is a slow fade-out tail, plus unnecessary PWA precache churn for ~12 lines of geometry.
- *One-line straight-leg restore:* diagonal path crosses `.story-title` on phone widths, which §1C.2 sought to avoid.

### 2.2 M2 — Correct the archived review rows, then run one combined `/check-code`
**Decision (settled — OUR CHOICE):** Waiting until all heroes were finished before running `check-*` was **our deliberate choice** (so `spermy-in-2.5d` having no separate review was intentional, not an oversight). Leaving untrue `PASS` rows in archived specs is still unacceptable, and `tests/standards-sync.test.ts:159–172` requires the first `` `/check-code `` row of every archived folder to read a final `PASS`. To resolve this honestly **without duplicate review ceremony**:
1. Run **one** combined real `/check-code` over the whole 2.5D footprint + this fix — base `da25f64` (parent of `118b274`), head = this fix's checkpoint commit — limited to the feature's code/test files (`ts/render/depth25d.ts`, `ts/render/divers.ts`, `ts/render/creatures.ts`, `ts/renderer.ts`, `ts/pwa.ts`, `ts/simEngine.ts`, `ts/ui/controllers.ts`, `index.html`, `tests/depth25d.test.ts`, `tests/simulation.test.ts`, plus this fix's touched files), ignoring Atlas-only content merged through `b437c87`. Re-check to `PASS`. (No separate second `/check-code` pass.)
2. Edit both archived specs (`plans/product-features/shipped/heros-in-2.5d/DESIGN.md` §5, `plans/product-features/shipped/spermy-in-2.5d/DESIGN.md` §4) in place (do not un-archive):
   - The first `` `/check-code `` row becomes the new combined review: `` | `/check-code da25f64 plans/fixes/heros-2.5d-review-fixes` (combined re-run covering spermy-in-2.5d, heros-in-2.5d, polish, and this fix) | PASS | <date> | Reviewed <sha>; Must-Fix: <n> resolved; replaces the 2026-12-08 row below, which did not run as recorded. | ``
   - The old row is kept for history and relabelled so it no longer starts with `` `/check-code ``: `| Original check-code record (2026-12-08, daa18ae) | NOT RUN AS RECORDED | 2026-12-08 | No separate inside review of daa18ae ran (announced 46 s after start without reading the 223ec3a/daa18ae diffs); its 2 deferred items came from Vijay's informal review of 63cc83a. |`
   - `/check-ui` row: `| … | PASS AFTER FIXES (as returned) | 2026-12-08 | Subagent walk of whale, bluefin, Weddell, narwhal, penguin only, at daa18ae (not elephant seal, leatherback, beaked whale); 3 Should-Fix (pill vs story-card on penguin/whale, bluefin X-Ray pill, phone badge/FAB overlaps) — new, not pre-existing. Superseded by the combined /check-feature walk of all 8 divers (report below). |`
   - Live browser row: replace *"all 8 divers"* with the divers actually walked, and point to the `/check-feature` walk for full coverage.
   - Spermy: add *"Our choice: deferred `check-*` until all heroes were finished; covered by the combined 2.5D review."*
   - Add the `/check-feature` row to both specs **and** `plans/fixes/shipped/heros-2.5d-polish-and-surface/DESIGN.md` §4: `` | `/check-feature plans/fixes/shipped/{spermy-in-2.5d,heros-in-2.5d,heros-2.5d-polish-and-surface} http://localhost:8124` | PASS AFTER FIXES | 2026-12-08 | Reviewed d137584 on 20261208; Must-Fix: 2 (story-archive ghost no longer reaches the archive; review rows misrecorded) → fixed in plans/fixes/heros-2.5d-review-fixes; report: plans/code_reviews/20261208_heros-2.5d_feature_check/report.md; deferred: see that fix's §2.3. | ``
3. Run **one** `/check-ui` + `/check-feature` re-check naming this fix's commit until it reads `PASS`, and record that too.

*Alternative (rejected):* un-archiving `heros-in-2.5d` and `spermy-in-2.5d` back to `plans/fixes/` — unnecessary link/commit churn for no gain over step 1.

### 2.3 Agreed Scope (In Scope vs. Deferred)
- **Fixing in this spec:** `M1`, `M2`, `S1`, `S2`, `S3`, `S6` *(copy only)*, `S7` *(doc only)*, and doc-drift cleanups `D1–D8`.
- **Deferred:** `S4` (flukes), `S5` (bull elephant seal proboscis), `N1`, `N2` *(~6-line hit-test z-order candidate for the next fix)*, `N3`, `N4`; `N5` recorded in Decision Log only.

| # | Item | Effort | Decision | Why |
| :--- | :--- | :--- | :--- | :--- |
| S1 | Per-diver depth-marker lists (no *"Sperm Whale"* / *"Seal Record"* outside their divers) | S | **In scope** | Wrong-animal text on screen in 5 dives; a few lines in `ts/renderer.ts:3270–3292`. Whale, seal, bluefin, and beaked whale keep their own lists; the other six divers get neutral oceanographic zone labels only (no new claims). |
| S2 | Runtime text guard sees FORAGING SCAN + depth markers (T1, T2) | M | **In scope** | Closes the exact blind spot that let both leaks through. Add `depthMarkerLabels(diver)` and trigger `beginForagingCurrentStop` cleanly/targetedly without lengthening every diver's sample loop. If the refreshed catalog surfaces new leaks beyond S1, log and defer them to their own fix. |
| S3 | Mirror §3.5 / checklist `:72–74` into `DESIGN_TEMPLATE.md` §11.6; update `AGENTS.md:106`; add a 2.5D Hero Diver paragraph to `REQUIREMENTS.md` | S (docs) | **In scope** | Required by the Living Directory Rule; cheap. |
| S4 | Beaked whale level-swim fluke + pod-companion flukes to true 3/4 horizontal | M | **Defer** → own visual fix | Needs eyeball iteration and a playtest; mixing it in would turn a gate-repair fix into an art pass. |
| S5 | Bull elephant seal proboscis | S–M | **Defer** → same visual fix as S4 | Same reason; pairs naturally with S4 ("hero anatomy pass 2"). |
| S6 | Fix `biolum_wake` organism + hedge copy (`storyTitle`: *"Deep-Sea Plankton Light Up!"*, `storyText`: *"Below 180 m, beating {limbs} can spark faint flashes of bioluminescent plankton in the dark."*); depth gate stays `180 m` | S | **In scope (copy only)**; depth-gate change → **Defer** | Dinoflagellates are upper-ocean (`0–200 m`) photosynthetic protists; below `180 m`, shear-triggered bioluminescence comes from mesopelagic zooplankton/plankton (copepods, krill, ostracods, ctenophores) emitting blue-green (~470–475 nm) light (Widder 2010, *Science*). Keeping `bluefin_tuna`'s *"sweeping tail strokes"* phrasing. |
| S7 | Record §4 numbers in the blueprint (D8); real-device GPU measurement | S / M | **In scope (doc only)**; device measurement **Defer** | Headless can't meter raster; a phone run is a separate task. |
| N1 | Cache ice-ceiling shaft gradients | S | **Defer** | Perf is within budget today (§1.2 S7). |
| N2 | `hitTestScene` far-to-near order (T4) | S | **Defer** (candidate for next fix) | Real but rare mis-click (~6-line loop tweak). |
| N3 | Ice-ceiling fade constant `0.78` | XS | **Defer** | Needs a decision on which constant applies to environment optics. |
| N4 | Beaked whale surface float | S | **Defer** → S4/S5 visual fix | Visual. |
| N5 | God-ray 160 m cutoff | — | **No code change**; record in D6 Decision Log | Harmless, more factual. |

**Science Claims (S6):**
| Claim | Where used | Source | Confidence | Decision |
| :--- | :--- | :--- | :--- | :--- |
| Below 180 m, shear-triggered bioluminescence comes from mesopelagic/deep-sea plankton (copepods, krill, etc., ~470–475 nm blue-green), not upper-ocean dinoflagellates, and appears as faint/sporadic flashes | `ts/simEngine.ts:6579–6583` (`biolum_wake` spotlight) | Widder, E. A. (2010), *"Bioluminescence in the Ocean: Origins of Biological, Chemical, and Ecological Diversity,"* *Science* 328(5979): 704–708 | High | Use (hedged *"can spark faint flashes"*) |

### 2.4 Files touched (agreed scope)
- `ts/ui/controllers.ts` (`_animateStoryToArchive`, `:428–471`, plus exported `computeStoryGhostKeyframes` or from an existing pure UI helper) — M1
- `styles.css` (`.story-fly-ghost`, `:2993–3013`) — M1, only if the CSS `transition` conflicts with `ghost.animate()`
- `ts/renderer.ts` (`_drawDepthMarkers`, `:3262–3292`; expose the label list as a pure `depthMarkerLabels(diver)`) — S1, T2
- `ts/simEngine.ts` (`biolum_wake` `storyTitle` at `:6579` and `storyText` at `:6580–6583`) — S6 copy only
- `tests/storyGhostPath.test.ts` *(new)*, `tests/ui/smoke.ui.ts` — T3
- `tests/fixtures/runtime-text-collect.ts` (`collectDiver`, `:136–152`), `tests/fixtures/runtime-text.catalog.txt` (regenerated via `npm run update:text-catalog`) — S2, T1/T2
- `tests/simulation.test.ts` — S1 per-diver marker assertion (if not covered by T2)
- `plans/episodes/DESIGN_TEMPLATE.md` (§11.6, `:183+`), `AGENTS.md` (`:106`), `REQUIREMENTS.md` — S3
- `plans/product-features/shipped/heros-in-2.5d/DESIGN.md`, `plans/product-features/shipped/spermy-in-2.5d/DESIGN.md`, `plans/fixes/shipped/heros-2.5d-polish-and-surface/DESIGN.md` — M2, D1, D2, D4, D5, D6 (doc corrections to archived specs, approved as part of this fix)
- `plans/2.5d-migration-blueprint.md` — D3, D7, D8

### 2.5 Resolved Decisions (2026-12-09 Counter-Critique & Agreement)
1. **Scope (§2.3):** Fixing `M1`, `M2`, `S1`, `S2`, `S3`, `S6` (copy only), `S7` (doc only), and `D1–D8`; deferring `S4`, `S5`, `N1–N4` (`N5` Decision Log only).
2. **M2 (Review rows):** Record waiting until all heroes were finished before running `check-*` as **our choice**; correct archived rows in place (no un-archiving); run **one** combined `/check-code da25f64` + **one** `/check-ui` / `/check-feature` re-check.
3. **M1 (Ghost pill):** Smooth 3-keyframe arc clearing `.story-title` and landing centered inside `#btn-story-archive` using actual `ghost.offsetWidth` / `ghost.offsetHeight`, exported from an existing module (no new precache file), verified via unit test + deterministic Playwright WAAPI `getKeyframes()` check.
4. **Branch:** Moot — `20261208` is already merged into `main` (`18b3e19`) and `20261209` is checked out; cut `20261209-heros-2.5d-review-fixes` from `20261209`.
5. **S1 (Depth markers):** Neutral oceanographic zone labels for the other six divers; whale, seal, bluefin, and beaked whale keep their own.

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** `computeStoryGhostKeyframes` takes rects and measured ghost dimensions only; when `cardRect.height === 0` (card hidden / Cinema Mode) it falls back to the 2-keyframe straight glide instead of clamping. Reduced-motion users still get only `_pulseStoryArchiveBox()` (`ts/ui/controllers.ts:433–436`). No `localStorage` or toggle state is read or written.
- [x] **Idempotency & Re-Entry:** Rapid beat changes keep today's rule — stale ghosts are removed before a new one spawns (`ts/ui/controllers.ts:446`); a running `Animation` is dropped with its element. Chapter/step jumps (`seekEpisodeToChapter` / `seekDiverToStep`) and `COMPLETE` re-entry must not stack ghosts or double-pulse the box.
- [x] **History & Focus Hygiene:** The ghost is `aria-hidden`, `pointer-events: none`, never focusable, and pushes no history. Clicking `#btn-story-archive` mid-glide must still open the Story Log (`openStoryLogDrawer`) with focus in the drawer.

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Applicable `rules/standards/*.md` invariants:** platform §1.4 glide restored and guarded (T3); canvas-callouts HUD clearance of the penguin status/ghost pill re-checked at `1280×800` and `390×844`; `dimensional-rendering-spec.md` §3.5 + `:72–74` mirrored into the template (S3). No change to narration WAVs, chapter clocks, `state.time` motion or seams in the agreed scope.
- [x] **Factual claims & telemetry:** S1 removes misattributed text and adds no new numbers (neutral labels). S6's updated deep-sea plankton copy cites Widder (2010, *Science*) in the §2.3 Science Claims table above. The three archived specs' corrected rows quote what actually ran and note our choice to defer `check-*` until all heroes were finished.

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS (401/401) | 2026-12-09 | 0 TS errors; 401/401 tests across 59 suites (incl. new `tests/storyGhostPath.test.ts`, S1 depth-marker test, refreshed `runtime-text.catalog.txt`, and `tests/standards-sync.test.ts`). |
| `npm run test:ui` | PASS (43/43) | 2026-12-09 | `UI_SMOKE_SUMMARY`: 43 passed, 0 failed, score 0 (incl. deterministic WAAPI `getKeyframes()` ghost-end-point check at `1280×800` and `390×844`). |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | PASS | 2026-12-09 | Verified at `http://localhost:8129` (`1280×800` & `390×844`): penguin heading clearance, ghost arc into Archive + Story Log drawer (penguin, whale, `cuttlefish_hypnosis`), per-diver depth markers (penguin, leatherback, whale, seal), Atlas/Back smoke pass, 0 console/page/HTTP errors. |
| Local checkpoint commit (`fix(heros-2.5d-review-fixes): implemented`) | PASS | 2026-12-09 | Clean git tree at `dcebaff` on `20261209-heros-2.5d-review-fixes` before review. |
| `/check-code da25f64 plans/fixes/heros-2.5d-review-fixes` | PASS | 2026-12-09 | Reviewed `dcebaff` (combined 2.5D footprint `da25f64..dcebaff` + review fixes); Must-Fix: 0; deferred: S4, S5, N1–N4, plus minor Should-Fix (ghost timer cancel, `SHELL_CACHE` v106, lanternfish/krill loop gradient hoist, `storyGhostPath` transform-origin rect). Recorded in all three archived 2.5D specs. |
| `/check-ui plans/fixes/heros-2.5d-review-fixes 20261209 http://localhost:8129` | PASS | 2026-12-09 | Reviewed `dcebaff` (built from `dcebaff`); Must-Fix: 0; 0 console/page/HTTP errors; deferred: pre-existing 4 px mobile FAB/Archive edge touch & 0.8 px mobile Replay/Pause touch (`rAF`/`getKeyframes` N/A in `webview_browser` without `page.evaluate`; WAAPI keyframes verified in Playwright `npm run test:ui` 43/43). |
| `/check-feature` re-check of the 2.5D feature naming this fix's commit | PASS | 2026-12-09 | Reviewed `d137584`, fixes verified at `dcebaff`; both Must-Fix items (M1 ghost arc, M2 review rows) resolved and verified; closes report `PASS AFTER FIXES`. |
