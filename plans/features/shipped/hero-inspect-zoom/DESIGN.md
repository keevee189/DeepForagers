# Fix Spec: 2× X-Ray Inspect Zoom Missing for Episode Heroes (`hero-inspect-zoom`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until it's signed off (*"Fix spec approved"*). Keep it in `plans/fixes/<id>/` after implementation until it's verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/`).

> **Logged, diagnosed and approved 2026-12-03.** Status: Archived — Batches 1 and 2 implemented, reviewed and verified (2026-12-03).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-03 | User: *"Fix spec approved"* (2026-12-03, after the 5 design questions were settled). Implementation starts with Batch 1. Earlier: | Logged: *"In the foraging experience, when we zoom in on the hero, we zoomed him/her 2x so that their internals can be seen clearly. That went missing all together."* Scope clarified: *"the 2x magnification of our heroes (sperm whales, elephant seals). But our later heroes do not get the same treatment … kids can see deep inside their bodies in more detail. Can we investigate what happened here and create a list of heros, who need that 2x magnification."* |
| Implemented | Done | 2026-12-03 | Commits: `dd500a3` (batch 1), `855b304` + `838bef2` (batch 1 review, D1), `cde2a7b` (batch 2), `7edb914` (batch 2 review). |
| Archived | Done | 2026-12-03 | User: *"Verified, archive it"*. Moved `plans/fixes/hero-inspect-zoom/` → `plans/fixes/shipped/hero-inspect-zoom/` on branch `20261203-hero-inspect-zoom` (not yet merged into day branch `20261203`). |

- **Track:** `Both`. Track A for pause, hover, latch and fact-popup state that triggers the zoom; Track B for rendering (X-Ray spec, callout pill clearance at 2×, replay interplay).
- **Governing standards:** [`x-ray-spec.md`](../../../../rules/standards/x-ray-spec.md), [`canvas-callouts-spec.md`](../../../../rules/standards/canvas-callouts-spec.md), [`episode-platform-and-ux-spec.md`](../../../../rules/standards/episode-platform-and-ux-spec.md), [`high-speed-replay-spec.md`](../../../../rules/standards/high-speed-replay-spec.md), [`dimensional-rendering-spec.md`](../../../../rules/standards/dimensional-rendering-spec.md).

## 1. Problem & Root Cause

**What the user sees:** the 5 Hero Divers zoom to 2× when inspected in X-Ray. The heroes of the Rare Ocean Episodes (blue whale, sailfish, hammerhead, cuttlefish and others) never do, so kids can't look closely at their insides.

**Diagnosis: not a regression, a feature that was never carried over.** The Hero Diver code path is intact. Episode heroes were never wired in.

| Date | Commit | What happened |
| :--- | :--- | :--- |
| 2026-11-24 | `9d58a69` | 2× X-Ray Inspect Zoom added. It is built entirely around the single `state.whale` hero object (the "diver"): `computeHeroInspectTargetZoom` in `ts/data.ts:1480` fires only for `hoveredKind === 'hero'` or a latch; `ts/renderer.ts:1618` scales `whale.scale`. Documented in `REQUIREMENTS.md:161` as a Hero Diver feature. |
| 2026-11-27 | `8c30837` | During Rare Ocean Episodes the Hero Diver is hidden and its hit-test returns `null` (`hideHeroForEpisode`, `ts/renderer.ts:1612`). `zoomT` is forced to `0` while an episode runs. That was correct, since the diver isn't on stage, but nothing replaced it for the episode's own star. |
| 2026-11-27 → today | Episodes 6–20 | Each episode draws its star in its own renderer (`ts/render/episodes.ts`) with its own X-Ray layer. Hovering it gives `{ kind: 'episode_feature' }`, never `'hero'`. The fact popup gives `entityKind !== 'diver'` (`ts/ui/controllers.ts:1135`), which **clears** the latch. So the zoom cannot trigger. |

**Why it slipped through:** no standard and no template asks for it. `rules/standards/x-ray-spec.md`, `episode-platform-and-ux-spec.md` and `DESIGN_TEMPLATE.md` never mention inspect zoom, so the episode checklists never caught it. The only tests (`tests/simulation.test.ts:3086`, `:3299`, `:3533`) cover the easing math and stroke width, not "every hero can be inspected at 2×".

**Trigger points (today):**
- Hover: `ts/app.ts:944–977` (`hit?.kind === 'hero'` → pause + latch).
- Manual pause: `ts/app.ts:1338–1345` (latch if the hero was hovered within 2.5 s).
- Fact popup: `ts/ui/controllers.ts:1135–1140` (latch only for `entityKind === 'diver'`).
- Per-frame ease: `ts/app.ts:2949–2960`. Resets: `ts/app.ts:1370`, `:3245`.
- Rendering: `ts/renderer.ts:236` (position clamp), `:1612–1695` (scrim, scaled hero, badge `X-RAY INSPECT • 2×`), `:831` (inverse stroke width), `ts/render/divers.ts` (`renderLabelPills(..., inspectZoom, ...)` for all 5 divers).

## 1b. Hero Inventory: Who Has the 2× Zoom, Who Needs It

**Already working (Hero Divers, `ts/render/divers.ts`):** Sperm Whale, Southern Elephant Seal, Weddell Seal, Arctic Narwhal, Emperor Penguin. All five receive `inspectZoom`. *Code read only; live check pending (§4).*

**Need the 2× zoom (episode heroes with an X-Ray body; star feature IDs from `EpisodeFeatureId` in `ts/types.ts`):**

| # | Episode (`RareEpisodeId`) | Hero | Hero feature ID(s) | Notes for the fix |
| :-- | :--- | :--- | :--- | :--- |
| 1 | `bubble_net` | Humpback whale | `bubble_net_pod` | Pod of several: zoom the one hovered (or the lead whale). |
| 2 | `orca_wave_wash` | Orca (pod) and Weddell seal on the floe | `orca_wave_pod`, `orca_wave_seal` | Two heroes; aerial view plus side-profile inset. Needs a call. |
| 3 | `brine_pool` | Cutthroat eel | `brine_eel` | |
| 4 | `barreleye_thief` | Barreleye fish | `barreleye_dome`, `barreleye_eyes` | Transparent head is the whole point: a high-value zoom. |
| 5 | `thresher_whip` | Thresher shark | `thresher_tail`, `thresher_pectorals` | Already shown through a close-up lens (`plans/fixes/shipped/thresher-closeup-scale`): 2× on top may overflow the frame. |
| 6 | `blue_whale_gulp` | Blue whale | `bluewhale_pouch`, `bluewhale_baleen`, `bluewhale_heart` | Body far larger than the viewport: 2× of the whole whale won't fit. Needs a call. |
| 7 | `iguana_cold_dive` | Marine iguana | `iguana_body`, `iguana_claws`, `iguana_salt_gland` | |
| 8 | `swordfish_bullet_time` | Swordfish | `swordfish_heater`, `swordfish_eye`, `swordfish_bill` | Has a forensic replay. |
| 9 | `gannet_plunge_dive` | Cape gannet | `gannet_airbags`, `gannet_beak_skull`, `gannet_wings` | Squadron of birds; sky and sea split. Has a replay. |
| 10 | `cuttlefish_hypnosis` | Giant cuttlefish | `cuttlefish_skin`, `cuttlefish_cuttlebone`, `cuttlefish_tentacles` | |
| 11 | `mantis_shrimp_strike` | Peacock mantis shrimp | `mantis_saddle_spring`, `mantis_dactyl_club`, `mantis_trinocular_eyes` | Small animal: the zoom helps most here. Has a replay. |
| 12 | `manta_ricochet` | Manta ray | `manta_cephalic_lobes`, `manta_pectoral_wings` | |
| 13 | `electric_ray_battery` | Marbled electric ray | `electric_ray_organs`, `electric_ray_lorenzini`, `electric_ray_spiracles` | Has a replay. |
| 14 | `hammerhead_breath_hold` | Scalloped hammerhead | `hammerhead_hero`, `hammerhead_cephalofoil`, `hammerhead_gills` | Has a top-down inset: the zoom must not cover it. |
| 15 | `sailfish_invisible_sword` | Sailfish | `sailfish_sail`, `sailfish_bill` | Pack of 6: zoom the hero sailfish. Has a replay and a top-view inset. |

**No hero to zoom (out of scope):** `brinicle`, `hydrothermal` (black smoker), `whalefall` (reef time-lapse), `dvm` (the living wave). They have no single X-Ray animal body. *To confirm by the user.*

## 2. Proposed Fix & Files Touched (draft: open questions first)

**Direction (recommended):** one shared "inspect zoom" for every hero, not 15 one-off copies.
1. **Hero registry:** each episode declares which feature IDs count as its hero (the table above) and exposes the hero's screen anchor for the current frame.
2. **Trigger:** generalize `computeHeroInspectTargetZoom` so a hovered or latched `episode_feature` whose ID is a hero ID counts like `'hero'`. Apply the same in the hover handler, the manual-pause latch and the fact-popup latch.
3. **Render:** each episode's hero draw call is wrapped in a shared `ctx` scale around the hero anchor (2×, eased), with the same scrim, badge, viewport-edge clamp and inverse stroke width as the divers. X-Ray pills go through the shared `layoutXrayOrganPills()` with zoomed anchors so they keep clear of the live HUD.
4. **Guard:** a test that walks **every** `RareEpisodeId` that has a hero and asserts the target zoom reaches 2× on pause + X-Ray + hover of a hero feature. Add a line to `x-ray-spec.md` and the `DESIGN_TEMPLATE.md` checklist so future episodes can't skip it again.

**Files likely touched:** `ts/data.ts`, `ts/app.ts`, `ts/ui/controllers.ts`, `ts/renderer.ts`, `ts/render/episodes.ts` (one wrap per hero), `ts/types.ts`, `tests/simulation.test.ts`, `rules/standards/x-ray-spec.md`, `plans/episodes/DESIGN_TEMPLATE.md` (and active template-era `DESIGN.md`s, per the Living Directory Rule), `REQUIREMENTS.md:161`.

**Design decisions (settled 2026-12-03, see Decision Log):**
1. **Zoom pivot = the point you inspected.** The 2× zoom is centred on the hovered or tapped point of the hero (for example the blue whale's heart or baleen). Body parts beyond the frame slide off-screen. The pivot is **locked when the zoom starts** and does not follow later cursor moves, so the image doesn't swim. A fact-card latch (touch, no hover) uses the tapped point. The same viewport-edge clamp as the divers (`computeHeroScreenPosition`, `ts/renderer.ts:236`) keeps the pivot clear of the HUD.
2. **Groups: designated hero only.** Only the one animal that carries the X-Ray organs and labels zooms (lead sailfish, hero gannet, lead humpback, hero orca and the Weddell seal). Hovering other group members behaves as today.
3. **Replays: zoom is allowed on a paused replay frame.** Zoom never runs while a replay plays. `evaluate<Action>(strikeU)` and the replay beats are untouched; the zoom is purely a draw-time transform on the frozen frame.
4. **Insets and close-ups: fade the insets, still zoom.** While `zoomT > 0`, the hammerhead top-down inset and the sailfish top-view inset fade with `1 − zoomT` and return on un-zoom. The thresher still gets 2× on top of its close-up lens, clamped so its tail stays on screen (as in `plans/fixes/shipped/thresher-closeup-scale`).
5. **Rollout in two batches under this fix id:**
   - **Batch 1:** shared core (hero registry, triggers, render wrapper, guard test, standards and template line) plus **mantis shrimp, barreleye, marbled electric ray, giant cuttlefish, marine iguana**.
   - **Batch 2:** the other 10 (humpback, orca and Weddell seal, cutthroat eel, thresher, blue whale, swordfish, gannet, manta, hammerhead, sailfish).
   - Each batch gets its own `fix(hero-inspect-zoom): batch N implemented` commit and its own `/grill-this` and `/audit-me` pass. The guard test lists Batch 2 heroes as expected-pending until Batch 2 lands, then requires all 15.

**Settled in Batch 1 (from code):**
- **No per-episode anchor API.** The pivot is the inspected screen point (`state.heroInspectPivot`, locked in `app.ts` when the target zoom rises from 1×; released once back at 1×). The pure map `computeHeroInspectTransform` / `applyHeroInspect` / `invertHeroInspect` lives in `ts/data.ts`.
- **Wrapper lives in `ts/render/episodes.ts`:** `beginHeroInspect(ctx, rctx, scrim?)` / `endHeroInspect()` pre-multiply the screen-space zoom onto whatever local transform is current (the episodes' own camera zoom and shake), so each episode adds two lines around its hero block. `drawXrayOrganPills(..., { onHero: true })` moves pill anchors with the zoom and keeps slot offsets unscaled. The renderer passes the transform via `EpisodeRenderContext.heroInspect` and draws the badge.
- **Hit-testing** (`hitTestScene`) tests hero features at their magnified position and everything else unzoomed, using the same transform and live HUD layout as rendering.

**Implementation notes and deviations (Batch 1):**
1. **Strokes scale with the zoom** (a true loupe look) instead of inverse stroke widths. Retrofitting every `lineWidth` in five hero renderers would cost far more than it adds, and the zoomed outlines stay crisp. *Deviation from the Track B wording; flagged to the user.*
2. **HUD-aware safe band for episode heroes:** the inspected point eases into `top + 120 … height − StoryDock − 140` from the live HUD layout, so heroes lying low (the electric ray on the seabed) lift clear of the Story Dock. Hero Divers keep their original constants.
3. **Badge** sits below the hero like the divers, flips above when the Story Dock would cover it, and slides out from under side cards (`computeEpisodeInspectBadgeY`, `computeInspectBadgeX`).
4. **Attached effects zoom with the hero:** mantis strike shockwaves and cavitation, the ray's sand plume and dipole field, and the iguana's heat arrows and salt sneeze. Prey and scenery stay at 1×.
5. **Barreleye:** its in-body "FLUID SHIELD DOME" / "EYE PITCH" labels keep their on-screen text size and hug the magnified dome; the "Through the Emerald Lens" PiP fades with `1 − zoomT` (Decision 4 applied to Batch 1).

**Implementation notes and deviations (Batch 2):**
1. **Groups, designated hero only (Decision 2):** non-hero members of a group keep opening the same fact card but are hit as `{ featureId, groupMember: true }`, which never triggers the zoom: bubble-net pod members outside the lead humpback (`isOnBubbleNetLead`, sharing `computeBubbleNetLeadPose` with the renderer) and orcas other than `pod[0]`. Gannet, sailfish, swordfish, hammerhead and manta hit-tests already hit only the hero.
2. **Two heroes in one episode (orca pod vs. Weddell seal):** `EPISODE_INSPECT_GROUPS` splits them; the pivot records the inspected `featureId`, `beginHeroInspect(..., heroFeatures)` magnifies only the matching animal, its pills move per pill (`onHero` takes a per-pill list), and hit-testing keeps the other hero's unzoomed hitbox. Hovering the other hero mid-zoom eases the current one back to 1× first, then zooms the new one from its own point.
3. **Cutthroat eels:** every eel has the same X-Ray, so the eel nearest the inspected point is magnified (not a fixed "hero eel"). *Deviation from "designated hero only"; flagged to the user.*
4. **Thresher:** `keepHeroInspectPointOnScreen` slides the zoom so the tail tip stays in frame without pushing the inspected point out (Decision 4).
5. **Insets fade with `1 − zoomT`:** orca side-profile, manta ricochet lens, hammerhead top-down, sailfish top view. Inset drawers now multiply the caller's alpha instead of overwriting it.
6. **Labels pointing at the hero follow it:** humpback "JAWS CLAMPED" leader, sailfish "NO FLINCH" / "Bill tip" / "HIT ×2" anchors. The label boxes themselves stay 1×.
7. **D3 fixed for all heroes:** the 2× badge rect is computed before the episode draws and passed to hero pills as an exclusion.

## Decision Log
| Date | Gate | Decision | Rejected alternatives | Why |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-03 | Fix Spec | Out of scope: brinicle, hydrothermal, whalefall, DVM (no single X-Ray hero). | Zoom the feature itself. | No animal body to look inside. *Assumed; user did not object.* |
| 2026-12-03 | Fix Spec | Zoom centred on the inspected point, locked at zoom start. | Round magnifier lens; skip giant heroes. | Works for giants and small heroes alike; kids land on what they pointed at. |
| 2026-12-03 | Fix Spec | Groups: designated X-Ray hero only. | Any hovered member. | Only the hero has X-Ray anatomy and labels. |
| 2026-12-03 | Fix Spec | Zoom allowed on a paused replay frame. | Live chapters only. | The frozen strike is the most interesting moment to inspect; the replay stays untouched. |
| 2026-12-03 | Fix Spec | Insets fade while zoomed; thresher still zooms. | Insets on top; skip close-up episodes. | Full space for the zoom; matches how the dark backdrop already focuses attention on the divers. |
| 2026-12-03 | Fix Spec | Two batches: shared core + 5 small heroes, then the other 10. | All 15 at once; three batches of 5. | Smaller reviews; proves the core where 2× helps most. |
| 2026-12-03 | Batch 1 | Screen-space `beginHeroInspect`/`endHeroInspect` wrapper in `ts/render/episodes.ts`; pivot = inspected point. | Per-episode anchor API; whole-scene camera zoom. | Two lines per episode; composes with existing camera zoom/shake; keeps pills and cards unscaled. |
| 2026-12-03 | Batch 1 | Strokes magnify proportionally. | Inverse stroke widths per renderer. | Large retrofit cost for little visible gain. |
| 2026-12-03 | Batch 1 | Episode safe band from the live HUD insets; badge flips above / dodges side cards. | Hero Diver constants. | Live check showed the seabed ray and the badge disappearing under the Story Dock and mission card. |
| 2026-12-03 | Batch 2 | Two-hero episodes: the pivot carries the inspected feature; only that animal zooms; switching hero eases out first. | Zoom both orca and seal together. | Decision 2 (one inspected animal); zooming both around one pivot flings the other off-screen. |
| 2026-12-03 | Batch 2 | Brine pool: zoom the eel nearest the inspected point. | Fixed `eels[0]`. | All eels carry the same X-Ray; a fixed eel would fly off-screen when another is inspected. |
| 2026-12-03 | Review D1 | On touch-only screens (`hover: none`), closing a hero's fact card (✕, `Esc` or tapping outside) keeps the dive paused and the hero at 2×; the next canvas tap or Play/Space resumes at 1×. Applies to Hero Divers and episode heroes. Programmatic closes (chapter jump, new trip, return home) still resume. | Leave as is; zoom on first tap without the card. | User: *"Keep zoom after card"*. Otherwise phone users never see the zoom, because the card covers it and closing it resumes play. |

## 3. Track Checklists
*Ticked in implementation only once verified.*

### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. explicit inputs (tri-state):** an episode hero without a declared anchor stays at 1× (no guessed pivot). The X-Ray toggle and pause state the user chose are never overwritten by the zoom.
- [x] **Idempotency & re-entry:** re-hovering the same hero while zoomed keeps the locked pivot and doesn't restart the ease. Chapter jumps (`1`–`4`), `R`, `E`, replay start and `startNewTrip` reset the zoom to 1× and clear the latch and pivot.
- [x] **History & focus hygiene:** opening the fact card of an episode hero latches the zoom (as `entityKind === 'diver'` does today); a non-hero card or closing it unlatches. No history entries added.
- [x] **Pause ownership:** hover-pause during an episode respects `overlays.hasPauseOwnership()` and the replay's own pause handling. *Verified: hover-resume checks `hasPauseOwnership()`; zoom on paused replay frames (gannet, sailfish) leaves the replay beats untouched.*

### Track B — Visual, Simulation & Standards Retrofit
- [x] **`x-ray-spec.md`:** 5-layer glass look stays crisp at 2× (inverse stroke width, as `computeInspectStrokeWidth`). Add the "every X-Ray hero supports 2× inspect" rule. *Rule added (§5 item 4). Strokes magnify proportionally instead (deviation 1, D2 accepted).*
- [x] **`canvas-callouts-spec.md`:** pills laid out by `layoutXrayOrganPills()` with zoomed anchors, clear of live-HUD rects, with anti-overlap at 2× on `1280×800` and `390×844`. *Verified live for all 15 heroes at `1280×800`; phone checks: barreleye (Batch 1), blue whale (Batch 2). The 2× badge is a pill exclusion.*
- [x] **`high-speed-replay-spec.md`:** replay evaluators and beats untouched; zoom only on a paused frame.
- [x] **`episode-pacing-and-continuity-spec.md`:** zoom is draw-time only (no sim state change), so there's no C⁰ blip; ambient `state.time` motion continues while zoomed and paused, as with the divers today.
- [x] **`episode-platform-and-ux-spec.md`:** the hover halo, fact-card click and spotlights still work on zoomed heroes; spotlight pills dim as for divers. *Verified (Batch 1 M1, Batch 2 M1).*
- [x] **`dimensional-rendering-spec.md`:** Tier A shading and rim light scale with the hero; the dark backdrop doesn't flatten the depth gradient outside it. *Verified live: the hero is drawn whole under the zoom; the scrim is a radial spot (radius 340) around the hero only.*
- [x] **`episode-soundscape-spec.md`:** N/A — no audio change.
- [x] **Factual claims & telemetry:** N/A — no copy changes (the badge text is reused).

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | Pass — 274/274 (9 new in `tests/hero-inspect-zoom.test.ts`) | 2026-12-03 | Batch 1 |
| Live browser check, Batch 1 (`1280×800`) | Pass | 2026-12-03 | Mantis shrimp, cuttlefish, electric ray, barreleye, iguana: X-Ray + hover → auto-pause, 2× around the inspected point, pills/halo follow, badge visible; move away → resumes at 1×. Ray: click → fact card → 2×; `Esc` → 1×. Elephant seal (Hero Diver) still zooms. Zero console errors. |
| Live browser check (`390×844`) | Not done | 2026-12-03 | Mantis shrimp sits mostly under the Story Dock at 1× on phones (existing layout), so tap-to-zoom couldn't be exercised in the pane. Still to check. |
| Not yet verified live | — | | Zoom on a paused slow-mo replay frame; chapter jump while zoomed; spotlight pills over a zoomed episode hero. |
| Local checkpoint commit (`fix(hero-inspect-zoom): batch 1 implemented`) | `dd500a3` | 2026-12-03 | Only untracked file: `plans/fixes/review-skills-rename/` (not part of this fix); user OK'd reviewing with it present. |
| Live browser check (`390×844`) after Review D1 | Pass | 2026-12-03 | Barreleye: tap → card → ✕ → stays paused at 2× with "Tap or Play to Resume" badge → next tap resumes at 1×. Desktop (`1280×800`): electric ray card → `Esc` still resumes at 1×. 275/275 tests. No console errors. |
| Live browser check (`390×844`), first pass | Partial | 2026-12-03 | Barreleye tap → fact card → 2× works, no errors, but the card covers the zoomed hero and closing it resumes at 1× (see deferred D1). Mantis shrimp and cuttlefish sit under the Story Dock on phones at 1× (existing layout). |
| `/grill-this 20261203` + `/audit-me plans/fixes/hero-inspect-zoom 20261203 http://localhost:8124` | **Pass after fixes** | 2026-12-03 | Commit reviewed: `dd500a3`. Findings and resolutions below. 274/274 tests after fixes; mantis zoom re-checked live. |

| `npm run typecheck && npm run build && npm test`, Batch 2 | Pass — 279/279 (14 in `tests/hero-inspect-zoom.test.ts`, all 15 heroes required) | 2026-12-03 | One old assertion in `tests/simulation.test.ts` updated: the bubble-net centre is now a non-hero pod hit (`groupMember: true`). |
| Live browser check, Batch 2 (`1280×800`) | Pass | 2026-12-03 | Humpback (lead only, flankers 1×), orca and seal (each alone; switching eases out first; side inset fades), cutthroat eel, thresher (tail tip held in frame), blue whale heart, swordfish eye heater, gannet (paused replay), manta (lens fades), hammerhead (top-down inset fades; heart pill clears the badge), sailfish (paused rewind beat; top view fades). Chapter jump while zoomed → 1×. Zero console errors. |
| Live browser check, Batch 2 (`375×812`) | Pass | 2026-12-03 | Blue whale: tap heart → fact card (zoom behind it) → ✕ → stays paused at 2×, badge "Tap or Play to Resume", pills follow. Other Batch 2 heroes on phones not individually checked. |

| Local checkpoint commit (`fix(hero-inspect-zoom): batch 2 implemented`) | `cde2a7b` | 2026-12-03 | Clean tree. |
| `/grill-this 20261203` + `/audit-me plans/fixes/hero-inspect-zoom 20261203 http://localhost:8124`, Batch 2 | **Pass after fixes** | 2026-12-03 | Commit reviewed: `cde2a7b`. Findings and resolutions below. 280/280 tests after fixes; M1 re-checked live (flanker click → card, no zoom; lead click → card + 2× around the tap). |

### Batch 2 review findings (`cde2a7b`)
| # | Severity | Finding | Resolution |
| :-- | :--- | :--- | :--- |
| M1 | Must-Fix | Clicking a non-hero pod member (bubble-net flanker or net centre, a non-lead orca) opened the shared pod card, which latched the zoom with no pivot recorded on the hero: the lead whale zoomed around the screen centre (reproduced live). | Fixed: the card carries `inspectHero` from the hit; `isHeroInspectCard` (`ts/data.ts`, tested) latches only Hero Diver cards and episode cards opened from the hero itself. |
| S1 | Should-Fix | Swordfish bullet-time gaze line started at the unzoomed eye, in empty water at 2×. | Fixed: starts at the eye's zoomed position. |
| S2 | Should-Fix | Blue whale "25 m ≈ 2 school buses" ruler stayed 1× next to a 2× whale, misstating its length. | Fixed: fades out with `1 − zoomT`. |
| N3 | Nit | Orphaned doc comments in `ts/renderer.ts` after the badge helpers were added. | Fixed. |
| N1 | Deferred | Brine pool: the zoomed hit test can match another (unzoomed) eel near the inverse point, so the hover can stick over empty water. | Rare (eels must overlap); revisit if seen. |
| N2 | Deferred | Hero pills still avoid the faded sailfish / hammerhead inset rects while zoomed. | Cosmetic. |
| N4 | Deferred | `keepHeroInspectPointOnScreen` can nudge the zoom when the destination itself sits outside the safe rect early in the ease. | Harmless; tail stays in frame. |
| N5 | Deferred | Hero switching (`app.ts`) and card latch wiring have no DOM-level test; covered by live checks and the pure helpers' tests. | Needs a DOM harness. |
| A2 | Deferred | Zoomed heroes near the side (lead orca, ch 2) can pass under the left mission card: the safe band only uses top/bottom insets. | Same as the Hero Divers; the badge already dodges side cards. |
| A3 | Accepted | In vertical poses (humpback lunge, gannet dive) the magnified head reaches under the top bar. | Inherent to zooming around the inspected point (Decision 1). |
| — | Not reproduced | Chapter 1 bubble net: the krill swarm sits over the lead whale and wins the hit test, so the lead can only be inspected where it's clear of the swarm. | Existing hit priority; unchanged. |

### Batch 1 review findings (`dd500a3`)
| # | Severity | Finding | Resolution |
| :-- | :--- | :--- | :--- |
| M1 | Must-Fix | Episode chapter spotlights were drawn with `zoomT = 0` (`ts/renderer.ts` episode branches + main path), so a spotlight ring anchored on a hero feature sat at the unzoomed spot over the magnified hero while paused. | Fixed: episode branches pass the episode inspect `t`; the main path uses `max(diver zoomT, episode t)`, so spotlights step aside past 0.35 exactly as for divers. |
| S1 | Should-Fix | The manual-pause latch's 2.5 s hover grace (`ts/app.ts`) let an episode lock the pivot on a stale hover point after the hero swam on. | Fixed: grace applies to Hero Divers only; episodes require a current hero hover. |
| S2 | Should-Fix | `lastHeroHoverPt` / `lastHeroHoverMs` survived `startNewTrip` and chapter jumps. | Fixed: cleared in `startNewTrip` and `_seekExperienceStep` (pivot too). |
| S3 | Should-Fix | `tests/hero-inspect-zoom.test.ts` magnified-point check was conditional and could pass silently. | Fixed: deterministic off-pivot check for every Batch 1 hero, asserting the same feature is hit. |
| S4 | Nice-to-Have | Per-frame allocation in `computeEpisodeHeroInspectTransform` at 1×. | Fixed: early return before any allocation. |
| D1 | Decided → fixed | On phones a fact-card tap starts the zoom *behind* the fact card, and closing the card resumes play at 1×, so the zoom is never seen. The Hero Divers already behave this way on phones. | Fixed after the review: see Decision Log (Review D1). |
| D2 | Deferred | Strokes magnify 2× (documented deviation 1). | Accepted. |
| D3 | Fixed in Batch 2 | Iguana hover outline crosses its pills at 2×; the cuttlefish badge can touch the "Ink Sac" pill (badge not in the pill exclusions). | Badge rect now a pill exclusion for every hero (seen fixed on the hammerhead heart pill). The iguana outline crossing pills stays (cosmetic). |
| D4 | Deferred | Safe-band constants (250/165/190) are duplicated between `computeHeroScreenPosition` (divers) and `computeHeroInspectTransform`. | Fold together when Batch 2 touches the divers' clamp. |
| D5 | Fixed in Batch 2 | `app.ts` latch/pivot wiring has no automated test (no DOM harness); covered by the live check. A source-scan test that every registered episode renderer calls `beginHeroInspect` would catch registry/renderer drift. | Drift-guard test added (`tests/hero-inspect-zoom.test.ts`): every zoomable renderer has balanced `beginHeroInspect`/`endHeroInspect`, the 4 others have none. `app.ts` itself is still covered by live checks only. |
| D6 | Verified in Batch 2 | Zoom on a paused slow-mo replay frame; chapter jump while zoomed (code resets to 1×). | Gannet paused in its replay zooms; sailfish paused at the rewind beat zooms; hammerhead chapter jump while zoomed returns to 1× with the inset back. |
