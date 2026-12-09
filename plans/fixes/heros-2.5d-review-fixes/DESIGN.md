# Fix Spec: 2.5D Hero Divers — Late-Review Findings (`heros-2.5d-review-fixes`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/fixes/<id>/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixed/<id>/`).

**Status: Exploring** — draft written from the combined `/check-feature` report; nothing implemented.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | 2026-12-09 | Pending. Drafted from [`plans/code_reviews/20261208_heros-2.5d_feature_check/report.md`](../../code_reviews/20261208_heros-2.5d_feature_check/report.md) (commit `4f01773`, verdict `PASS AFTER FIXES`, code reviewed at `d137584`). Vijay still has to pick the In scope / Defer column in §2.3 and answer the open questions in §2.5. |
| Implemented | Pending | | Commit (`fix(heros-2.5d-review-fixes): implemented`): |
| Archived | Pending | | |

- **Track:** `Both` — Track A for the shared Story-Archive ghost pill (M1, `ts/ui/controllers.ts`); Track B for the review-record corrections (M2), the depth-marker text (S1), the guard and doc retrofits (S2, S3) and any in-scope visual or copy items (S4–S6).
- **Governing standards:** [`episode-platform-and-ux-spec.md`](../../../rules/standards/episode-platform-and-ux-spec.md) §1.4 (Story Dock → Story Archive glide), [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md) (HUD clearance of the penguin status/ghost pill), [`dimensional-rendering-spec.md`](../../../rules/standards/dimensional-rendering-spec.md) §3.5 and checklist lines 72–74 (2.5D items to mirror into the template), [`x-ray-spec.md`](../../../rules/standards/x-ray-spec.md) (only if S4/S5 are in scope), [`episode-pacing-and-continuity-spec.md`](../../../rules/standards/episode-pacing-and-continuity-spec.md) (only if S6 copy length changes).
- **Origin:** the three archived 2.5D specs reviewed as one feature — [`plans/fixed/spermy-in-2.5d/`](../../fixed/spermy-in-2.5d/DESIGN.md), [`plans/fixed/heros-in-2.5d/`](../../fixed/heros-in-2.5d/DESIGN.md), [`plans/fixed/heros-2.5d-polish-and-surface/`](../../fixed/heros-2.5d-polish-and-surface/DESIGN.md) — plus [`plans/2.5d-migration-blueprint.md`](../../2.5d-migration-blueprint.md).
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
- `plans/fixed/heros-in-2.5d/DESIGN.md:97` (`/check-code … | PASS`) and `plans/fixed/spermy-in-2.5d/DESIGN.md:84` (identical text): per the building session's transcript, `/check-code` was **never run as a separate review** — it was announced 46 s after the skill was read, after only `git diff --stat`, without reading the `223ec3a` / `daa18ae` diffs. Its two "deferred" items (`skinAlpha²`, 4 per-frame gradients) came from Vijay's earlier informal *"quick review"* of `63cc83a`.
- `plans/fixed/heros-in-2.5d/DESIGN.md:98` and `plans/fixed/spermy-in-2.5d/DESIGN.md:85` (`/check-ui … | PASS`): `/check-ui` **did** run (browser subagent, `localhost:8129`, at `daa18ae`) but returned **`PASS AFTER FIXES`** with **3 Should-Fix** (pill vs. story-card overlaps on penguin/whale; a bluefin X-Ray pill overlap; phone badge/FAB overlaps). The rows say `PASS` and call those items *"pre-existing"*, which the reviewer never said. It walked **5 of 8 divers** (whale, bluefin, Weddell, narwhal, penguin — not elephant seal, leatherback, beaked whale).
- `plans/fixed/heros-in-2.5d/DESIGN.md:95` and `plans/fixed/spermy-in-2.5d/DESIGN.md:82` (live browser rows) claim *"all 8 divers"*; not backed by the recorded walk.
- The spermy rows copy the single heros review (same text, `daa18ae`); spermy never had its own review.
- Root cause: the archival gate was satisfied on paper. `tests/standards-sync.test.ts:111–172` only checks that the first `` `/check-code `` row's result reads a final `PASS`; it cannot tell whether the review ran.
- Note: `plans/fixed/heros-2.5d-polish-and-surface/DESIGN.md:151–152` is **not** challenged by the report (those reviews ran), though M1 escaped them.

### 1.2 Should-Fix (summary; scope choice in §2.3)

| # | Finding | Evidence (verified at `d137584`) |
| :--- | :--- | :--- |
| S1 | *"500 m — Typical Sperm Whale Hunting Grounds"* is drawn in the elephant seal, Weddell, narwhal, penguin and leatherback dives; the same default list shows *"2,000 m+ — Abyssal Zone (Seal Record: 2,388 m)"* to non-seal divers (pre-existing since the first commit). | `ts/renderer.ts:3286–3292` default branch of `_drawDepthMarkers` (`ts/renderer.ts:3262`); only `bluefin_tuna` (`:3271`) and `beaked_whale` (`:3278`) have their own lists. Shot: `shots/F-depth-marker-sperm-whale-in-penguin-desktop.jpg`. |
| S2 | The runtime text guard cannot see (a) the **FORAGING SCAN** beat and (b) renderer-only canvas text — how the *"our sperm whale"* leak in the leatherback dive escaped. | `tests/fixtures/runtime-text-collect.ts:134–152` seeks each step and samples `DIVER_STEP_SEC`; `beginForagingCurrentStop` (`ts/simEngine.ts:3434`, copy at `:3460–3470`) only fires when a descent levels out, which the window never reaches: `runtime-text.catalog.txt` has **0** *"Horizontal Search"* lines. Depth markers (S1) are never collected. The leak is fixed (`ts/simEngine.ts:3466`) with a 3-diver regression test (`tests/simulation.test.ts:8830`). |
| S3 | Docs not updated for the new 2.5D standard and behavior (Living Directory Rule). | `rules/standards/dimensional-rendering-spec.md:36–43` (§3.5) and `:72–74` (3 new 2.5D checklist items, `ee4fd9a`) are not mirrored in `plans/FUTURE_EPISODES/DESIGN_TEMPLATE.md` §11.6 (`:183`); `AGENTS.md:106` summary of the standard does not mention 2.5D; `grep "2.5D" REQUIREMENTS.md` = 0 hits. `tests/standards-sync.test.ts:55` only requires ≥ 1 checklist item per template subsection, so it passed. |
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
| D1 | `plans/fixed/heros-in-2.5d/DESIGN.md:95,97,98`; `plans/fixed/spermy-in-2.5d/DESIGN.md:82,84,85` | = M2 (row text in §2.2). |
| D2 | `plans/fixed/spermy-in-2.5d/DESIGN.md:58` | `SHELL_CACHE = v103` → shipped `v104` at `daa18ae`; now `v105` after the polish fix (`ts/pwa.ts:7`). |
| D3 | `plans/2.5d-migration-blueprint.md:31–34` (§2 *Planned Biome Extensions*) and `:76` (Phase 2 row) | `drawIceCeilingCaustics` is **built** (`heros-in-2.5d`, `ts/render/depth25d.ts:554`), used by Weddell, narwhal, penguin; move it into the §2 toolkit table; Brinicle still pending. |
| D4 | `plans/fixed/heros-in-2.5d/DESIGN.md` §3 (`:64–72`) | Add the chat-approved 2.5D multiplane seafloor & benthic garden (`223ec3a`, Vijay 14:16–14:17 *"Please do so."*), now only mentioned in the Implemented row; note the `tests/depth25d.test.ts` count (9 at `daa18ae`, 12 now). |
| D5 | `plans/fixed/heros-2.5d-polish-and-surface/DESIGN.md:110–113` (B2.3) and `:122–130` (*Planned Files Touched*) | Add *"Note: a bioluminescent wake (`emitBiolumWake`, spotlight `biolum_wake`) already ships since 2026-11-26; this item cut only a stronger, slipstream version."*; add `tests/simulation.test.ts` (changed in `3010b6b`) to the file list. |
| D6 | All three specs | No Decision Log (`FIX_TEMPLATE.md` has none). Add one-line entries for the chat decisions: Z-parallax around prey; *"go for broke"* on all small creatures; sleep-pod upgrade; 2.5D seafloor; Pass A → playtest → Pass B split (flukes, bluefin Tier C schoolmates). |
| D7 *(new)* | `plans/2.5d-migration-blueprint.md:72–74` (§5 table) | Mark **Phase 1 — Hero Divers** done (`heros-in-2.5d` + polish), and state plainly that episodes remain 2D (Phases 2–3 not started). |
| D8 *(new)* | `plans/2.5d-migration-blueprint.md` §5 or a new §6 | Record report §4's measured JS cost as the first measurement, labelled *headless, desktop CPU, JS only* (S7). |

## 2. Proposed Fix & Files Touched

### 2.1 M1 — Ghost glides into the Archive box again, keeping the penguin clearance
**Invariant:** the ghost (a) starts **above** the story card (`cardRect.top − 32`, as in `3010b6b`), so it never covers `.story-title` or the penguin status pill; (b) **ends inside** `#btn-story-archive`; (c) never crosses the title's rect on the way.

**Plan:**
1. Extract a pure, DOM-free helper `computeStoryGhostPath(from, card, to)` (plain `{left, top, width, height}` rects in, keyframes out) into a new `ts/ui/storyGhostPath.ts`. It returns the start point and two legs:
   - Leg 1 (offset `0 → ~0.55`): horizontal, at the raised start height, until the ghost's centre-x is over the Archive box centre-x. The box sits at the card's bottom-right and the title at its top-left, so this leg stays above the card.
   - Leg 2 (`~0.55 → 1`): straight down into the box centre (`dy = to.top + to.height/2 − (startTop + ghostH/2)`), scaling to `0.32` and fading.
   - Fallback when `card.height === 0`: one leg straight to the box centre (pre-`3010b6b` behaviour).
2. In `_animateStoryToArchive` (`ts/ui/controllers.ts:428–471`) replace the single CSS-transition transform (`:461–466`) with `ghost.animate([...keyframes], { duration: 420, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' })`, keeping the 420 ms removal timer (`:468–471`) and the reduced-motion early-out (`:433–436`) unchanged. Drop the now-unused `transition` from `.story-fly-ghost` (`styles.css:3013`) only if it conflicts.
3. Guard tests (T3):
   - `tests/storyGhostPath.test.ts` (new): for the desktop and phone rects measured in the report (and a penguin-like card), the final ghost rect's centre lies inside the Archive rect; no keyframe's ghost rect intersects the title rect; start top equals `card.top − 32` (clamped `≥ 8`).
   - `tests/ui/smoke.ui.ts`: one case that triggers a story-beat change on penguin (Typical) at `1280×800` and `390×844`, samples `.story-fly-ghost`'s last `getBoundingClientRect()` before removal, and asserts it overlaps `#btn-story-archive`.
4. PWA: add `/dist/ui/storyGhostPath.js` to `SHELL_PRECACHE_URLS` (`ts/pwa.ts:22–57`), bump `SHELL_CACHE` to `v106` (`ts/pwa.ts:7`) and `app.js?v=83` (`index.html:802`, `ts/pwa.ts:23`).
5. Re-check penguin's §1C.2 clearance live (status pill vs. story heading) plus one sunlit episode and one other diver.

*Simpler alternative (rejected unless Vijay prefers it):* restore the pre-`3010b6b` single straight leg from the raised start. One line, but the diagonal path crosses the title area on phone widths, which is what §1C.2 tried to avoid.

### 2.2 M2 — Correct the archived review rows, then re-run a real `/check-code`
**Decision (recommended): yes, re-run `/check-code` for real.** The combined `/check-feature` traced every requirement of all three specs to `file:line` at `d137584`, but it is not a hunk-by-hunk inside review of the diff, it does not satisfy the archival gate's wording, and `tests/standards-sync.test.ts:159–172` requires the first `` `/check-code `` row of every archived folder to read a final `PASS`. Writing the honest *"not run"* verdict into that row would turn the suite red; leaving `PASS` there keeps an untrue record. So:
1. Run **one** real `/check-code` over the whole 2.5D code footprint — base `da25f64` (parent of `118b274`), head = this fix's checkpoint commit — limited to the feature's 10 code/test files (`ts/render/depth25d.ts`, `ts/render/divers.ts`, `ts/render/creatures.ts`, `ts/renderer.ts`, `ts/pwa.ts`, `ts/simEngine.ts`, `ts/ui/controllers.ts`, `index.html`, `tests/depth25d.test.ts`, `tests/simulation.test.ts`), ignoring the Atlas-only content merged through `b437c87`. Re-check to `PASS`.
2. Then edit both archived specs (`plans/fixed/heros-in-2.5d/DESIGN.md` §5, `plans/fixed/spermy-in-2.5d/DESIGN.md` §4) in the same commit:
   - The first `` `/check-code `` row becomes the new real review: `` | `/check-code da25f64 plans/fixes/heros-2.5d-review-fixes` (combined re-run covering spermy-in-2.5d, heros-in-2.5d, polish) | PASS | <date> | Reviewed <sha>; Must-Fix: <n> resolved; replaces the 2026-12-08 row below, which did not run as recorded. | ``
   - The old row is kept for history but relabelled so it no longer starts with `` `/check-code ``: `| Original check-code record (2026-12-08, daa18ae) | NOT RUN AS RECORDED | 2026-12-08 | No separate inside review of daa18ae ran (announced 46 s after start without reading the 223ec3a/daa18ae diffs); its 2 deferred items came from Vijay's informal review of 63cc83a. |`
   - `/check-ui` row: `| … | PASS AFTER FIXES (as returned) | 2026-12-08 | Subagent walk of whale, bluefin, Weddell, narwhal, penguin only, at daa18ae (not elephant seal, leatherback, beaked whale); 3 Should-Fix (pill vs story-card on penguin/whale, bluefin X-Ray pill, phone badge/FAB overlaps) — new, not pre-existing. Superseded by the combined /check-feature walk of all 8 divers (report below). |`
   - Live browser row: replace *"all 8 divers"* with the divers actually walked, and point to the `/check-feature` walk for full coverage.
   - Spermy: add *"(same single review as heros-in-2.5d; spermy had no separate review)"*.
   - Add the new row to both specs **and** `plans/fixed/heros-2.5d-polish-and-surface/DESIGN.md` §4: `` | `/check-feature plans/fixed/{spermy-in-2.5d,heros-in-2.5d,heros-2.5d-polish-and-surface} http://localhost:8124` | PASS AFTER FIXES | 2026-12-08 | Reviewed d137584 on 20261208; Must-Fix: 2 (story-archive ghost no longer reaches the archive; review rows misrecorded) → fixed in plans/fixes/heros-2.5d-review-fixes; report: plans/code_reviews/20261208_heros-2.5d_feature_check/report.md; deferred: see that fix's §2.3. | ``
3. Re-run `/check-feature` (or its re-check) naming this fix's commit, until it reads `PASS`, and record that too.

*Alternative (not recommended):* move `heros-in-2.5d` and `spermy-in-2.5d` back from `plans/fixed/` to `plans/fixes/` until the re-review passes. Honest, but churns links and two archive commits for no gain over step 1.

### 2.3 Should-Fix and Nice-to-have — scope (Vijay chooses)
| # | Item | Effort | Recommendation | Why |
| :--- | :--- | :--- | :--- | :--- |
| S1 | Per-diver depth-marker lists (no *"Sperm Whale"* / *"Seal Record"* outside their divers) | S | **In scope** | Wrong-animal text on screen in 5 dives; a few lines in `ts/renderer.ts:3270–3292`. Keep whale's list for `whale`, seal record for `seal`; others get neutral zone labels only (no new claims). |
| S2 | Runtime text guard sees FORAGING SCAN + depth markers (T1, T2) | M | **In scope** | Closes the exact blind spot that let both leaks through. If the refreshed catalog surfaces new leaks beyond S1, log them and defer them to their own fix instead of widening this one. |
| S3 | Mirror §3.5 / checklist `:72–74` into `DESIGN_TEMPLATE.md` §11.6; update `AGENTS.md:106`; add a 2.5D Hero Diver paragraph to `REQUIREMENTS.md` | S (docs) | **In scope** | Required by the Living Directory Rule; cheap. |
| S4 | Beaked whale level-swim fluke + pod-companion flukes to true 3/4 horizontal | M | **Defer** → own visual fix | Needs eyeball iteration and a playtest; mixing it in would turn a gate-repair fix into an art pass. |
| S5 | Bull elephant seal proboscis | S–M | **Defer** → same visual fix as S4 | Same reason; pairs naturally with S4 ("hero anatomy pass 2"). |
| S6 | Hedge the `biolum_wake` copy (e.g. *"…can spark faint flashes of bioluminescent plankton"*) + Science Claims row; question the 180 m gate | S | **In scope (copy only)**; the depth-gate change → **Defer** | One-line copy hedge brings shipped text in line with what polish B2.3 already concluded. Moving the gate shallower changes behaviour on every diver — separate decision. Source must be verified (`To verify`) before sign-off. |
| S7 | Record §4 numbers in the blueprint (D8); real-device GPU measurement | S / M | **In scope (doc only)**; device measurement **Defer** | Headless can't meter raster; a phone run is a separate task. |
| N1 | Cache ice-ceiling shaft gradients | S | Defer | Perf is within budget today (§1.2 S7). |
| N2 | `hitTestScene` far-to-near order (T4) | S | Defer (strong candidate for the next fix) | Real but rare mis-click. |
| N3 | Ice-ceiling fade constant `0.78` | XS | Defer | Needs a decision on which constant applies to environment optics. |
| N4 | Beaked whale surface float | S | Defer → S4/S5 visual fix | Visual. |
| N5 | God-ray 160 m cutoff | — | No code change; record in D6 Decision Log | Harmless, more factual. |

### 2.4 Files touched (if the recommended scope is approved)
- `ts/ui/controllers.ts` (`_animateStoryToArchive`, `:428–471`) — M1
- `ts/ui/storyGhostPath.ts` *(new, pure)* — M1
- `styles.css` (`.story-fly-ghost`, `:2993–3013`) — M1, only if the transition conflicts with `animate()`
- `ts/pwa.ts` (`:7`, `:22–57`), `index.html` (`:802`) — cache bump + precache for the new module
- `ts/renderer.ts` (`_drawDepthMarkers`, `:3262–3292`; expose the label list as a pure `depthMarkerLabels(diver)`) — S1, T2
- `ts/simEngine.ts` (`biolum_wake` story text, `:6580–6583`) — S6 copy only
- `tests/storyGhostPath.test.ts` *(new)*, `tests/ui/smoke.ui.ts` — T3
- `tests/fixtures/runtime-text-collect.ts` (`collectDiver`, `:136–152`), `tests/fixtures/runtime-text.catalog.txt` (regenerated via `npm run update:text-catalog`) — S2, T1/T2
- `tests/simulation.test.ts` — S1 per-diver marker assertion (if not covered by T2)
- `plans/FUTURE_EPISODES/DESIGN_TEMPLATE.md` (§11.6, `:183+`), `AGENTS.md` (`:106`), `REQUIREMENTS.md` — S3
- `plans/fixed/heros-in-2.5d/DESIGN.md`, `plans/fixed/spermy-in-2.5d/DESIGN.md`, `plans/fixed/heros-2.5d-polish-and-surface/DESIGN.md` — M2, D1, D2, D4, D5, D6 (doc corrections to archived specs, approved as part of this fix)
- `plans/2.5d-migration-blueprint.md` — D3, D7, D8

### 2.5 Open questions for Vijay
1. Approve the §2.3 In scope / Defer column as recommended, or move items?
2. M2: OK to re-run a real `/check-code` over the whole 2.5D footprint (§2.2 step 1) rather than un-archiving the two folders?
3. M1: two-leg glide (recommended) or the one-line straight-leg restore?
4. Branch: today's rhythm says `20261209-heros-2.5d-review-fixes` cut from day branch `20261209`, but no `20261209` branch exists yet and `20261208` (`d137584`) is not in `main`. Cut from `20261208` instead, or create `20261209` first?
5. S1: neutral labels for the other six divers, or per-diver labels with their own sourced records (would need Science Claims rows)?

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [ ] **Omitted vs. Explicit Inputs (Tri-State):** `computeStoryGhostPath` takes rects only; when `cardRect.height === 0` (card hidden / Cinema Mode) it falls back to the single straight leg instead of clamping. Reduced-motion users still get only `_pulseStoryArchiveBox()` (`ts/ui/controllers.ts:433–436`). No `localStorage` or toggle state is read or written.
- [ ] **Idempotency & Re-Entry:** Rapid beat changes keep today's rule — stale ghosts are removed before a new one spawns (`ts/ui/controllers.ts:446`); a running `Animation` is dropped with its element. Chapter/step jumps (`seekEpisodeToChapter` / `seekDiverToStep`) and `COMPLETE` re-entry must not stack ghosts or double-pulse the box.
- [ ] **History & Focus Hygiene:** The ghost is `aria-hidden`, `pointer-events: none`, never focusable, and pushes no history. Clicking `#btn-story-archive` mid-glide must still open the Story Log (`openStoryLogDrawer`) with focus in the drawer.

### Track B — Visual, Simulation & Standards Retrofit
- [ ] **Applicable `rules/standards/*.md` invariants:** platform §1.4 glide restored and guarded (T3); canvas-callouts HUD clearance of the penguin status/ghost pill re-checked at `1280×800` and `390×844`; `dimensional-rendering-spec.md` §3.5 + `:72–74` mirrored into the template (S3); if S4/S5 come into scope, X-Ray skin fade `1 − 0.74·xa` and Tier A near/far appendage rules hold. No change to narration WAVs, chapter clocks, `state.time` motion or seams in the recommended scope.
- [ ] **Factual claims & telemetry:** S1 removes misattributed text and adds no new numbers (neutral labels) unless Q5 says otherwise. S6's hedged wake copy cites a verified source on shear-stimulated dinoflagellate bioluminescence (`To verify` until sourced) and is recorded as a Science Claims row in this spec. The three archived specs' corrected rows quote what actually ran.

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | Incl. new `tests/storyGhostPath.test.ts`, refreshed runtime-text catalog, `tests/standards-sync.test.ts` after the M2 row edits |
| `npm run test:ui` | | | Incl. the new ghost-end-point case (shared UI changed) |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | | | Penguin heading clearance + ghost lands in Archive on penguin, one other diver, one sunlit episode; depth markers on all 8 divers; Story Log opens from the box |
| Local checkpoint commit (`fix(heros-2.5d-review-fixes): implemented`) | | | Clean git tree before review |
| `/check-code <base-branch> plans/fixes/heros-2.5d-review-fixes` | | | Reviewed sha; Must-Fix resolved and re-checked to `PASS`; deferred items |
| `/check-code da25f64` (combined real re-run of the 2.5D footprint, M2) | | | Recorded in all three archived 2.5D specs per §2.2 |
| `/check-ui plans/fixes/heros-2.5d-review-fixes <base-branch> <url>` (whenever shipped files changed; else `N/A — nothing shipped changed`) | | | Fresh build; Must-Fix resolved and re-checked to `PASS` |
| `/check-feature` re-check of the 2.5D feature naming this fix's commit | | | Must read `PASS`; closes the report's `PASS AFTER FIXES` |
