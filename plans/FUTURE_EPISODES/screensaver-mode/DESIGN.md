# Platform Feature: Screensaver Mode — "Ocean Reel"

> **How to use this template:** Copy to `plans/FUTURE_EPISODES/<slug>/DESIGN.md` at the start of Stage 1a. This file is the **single source of truth** for the feature: Stage 2 implements exactly what it specifies, verification checks against it, and archival requires it to be complete. Fill each Part only during its own sub-step (see `AGENTS.md`); leave later Parts as `_Pending (1b)_` / `_Pending (1c)_`.
>
> **Links:** Standard links below resolve from `plans/FUTURE_EPISODES/<slug>/DESIGN.md` (where copies live), not from this template file.
>
> **Standards mirror rule:** Part C §11 repeats the checklists of every file in `rules/standards/`. The standard files are authoritative: if a standard is added or changed, update this template in the same change. If a mirror line and its standard disagree, the standard wins.

## Status & Sign-Off Log

| Gate | Status | Signed off by / date | User's words | Notes |
| :--- | :--- | :--- | :--- | :--- |
| 1a — Concept & Science | Approved | User / 2026-12-04 | "Concept approved" | Saved `storyboard.svg` |
| 1b — Storyboard Preview | Approved | User / 2026-12-04 | "Storyboard approved" | Saved `preview.html` |
| 1c — Production Spec (Phase 1 complete) | Exploring | | | Commit: |
| Stage 2 — Implemented (Phase 2) | Pending | | | Commit / branch: |
| Archival | Pending | | | |

- **Slug:** `screensaver-mode` · **Branch:** `20261204_screensaver_animations`
- **Files in this folder:** `DESIGN.md` · `storyboard.svg` (after 1a) · `preview.html` (after 1b)

## Decision Log
Read this first when resuming. One line per decision. A logged decision is reopened only if the user reopens it, or if new evidence (e.g., an adversarial verdict) contradicts it — then flag it to the user; never change it silently.

| Date | Gate | Decision | Rejected alternatives | Why |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-04 | 1a | Shuffle 10 of the 20 Rare Ocean Episodes, each playing a curated 7–9 s highlight window | Random timestamps; including 5 Hero Divers | Random timestamps often hit slow intros/holds; curated windows guarantee signature spectacle while shuffled order keeps every reel fresh |
| 2026-12-04 | 1a | Mix natural view with curated X-Ray on 4–5 anatomy-star clips (Barreleye, Mantis Shrimp, Electric Ray, Swordfish) | Natural-only; manual X-Ray toggle only | Showcases DeepForagers' signature Radiographic X-Ray language automatically in the reel |
| 2026-12-04 | 1a | `V` hotkey starts screensaver everywhere; `Esc` exits to Atlas World View | `S` landing-only; `Shift+S` | `S` is already Speed (`1×/2×/4×`) during dives; `V` is conflict-free across the whole app |
| 2026-12-04 | 1a | Mute narration, keep gentle `EPISODE_SOUNDSCAPE` bed + SFX, 0.6 s fade-to-deep-blue transitions, minimal corner pill (`Now playing + Open Episode + Esc to exit`) | Silent reel; zero HUD pill | Ambient ocean audio + minimal corner pill makes the reel feel like a living museum exhibit and lets viewers jump straight into any episode |

---

# Part A — Concept & Science (Stage 1a)

## 1. Hook & Logline
- **Feature hook (1–2 sentences):** One click (or pressing `V`) turns the Expedition Atlas landing page into a living ocean aquarium—shuffling 10 of the 20 Rare Ocean Episodes and playing their most breathtaking 7–9 second natural and X-Ray moments in a continuous loop with ambient habitat sound.
- **Logline:** Press `V` or click Screensaver to turn DeepForagers into a looping 10-clip ocean highlight reel with ambient sound—and jump into any episode with one click.
- **Scope & timing:** All 20 Rare Ocean Episodes (`0–4,000 m` across sunlit, twilight, and abyssal zones) · 10 shuffled clips × `7–9 s` + `0.6 s` deep-blue crossfades (`~80–90 s` per shuffled loop, repeating endlessly until exited).

## 2. Four-State Progression Outline (Storyboard Frames)
*(Adapted for a platform/UX feature: the 4 frames show the end-to-end user journey.)*

| Frame | Title | What happens on screen | What the user experiences | Signature visual |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Launch from Atlas Toolbar | In `.atlas-toolbar`, a distinct `✦ Screensaver` pill sits to the left of the `Atlas \| All 25` segmented toggle; pressing `V` or clicking it launches the reel. | Instant, zero-friction entry into ambient mode without disturbing Atlas cluster state. | Landing toolbar with `✦ Screensaver` pill highlighted left of `Atlas \| All 25`. |
| 2 | Natural Highlight Clip + Corner Pill | Heavy dive HUD (Story Dock, telemetry, spotlights, Gemini FAB) stays hidden; a curated sunlit/pelagic highlight (e.g., Sailfish Ch 3 slash or Humpback bubble net) plays with gentle `EPISODE_SOUNDSCAPE` audio. | Uncluttered living-ocean spectacle; a translucent bottom-left corner pill shows `"Now playing: <Title>"`, `[Open Episode]`, and `Esc to exit`. | Full-bleed sunlit ocean scene with clean minimal corner pill. |
| 3 | Deep-Blue Crossfade → X-Ray Highlight | A `0.6 s` fade-to-deep-blue (`#040c18`) + soundscape dip smoothly bridges habitats into an X-Ray anatomy-star clip (e.g., Barreleye rotating eyes or Mantis Shrimp saddle spring) in Radiographic Glass X-Ray. | Seamless depth/biome transitions with zero visual snap, showcasing DeepForagers' signature X-Ray craft. | `0.6 s` deep-blue crossfade into glowing cyan-glass X-Ray barreleye/mantis shrimp. |
| 4 | Jump In or `Esc` to World View | Clicking `[Open Episode]` launches that episode cleanly from Chapter 1 with full HUD/narration; pressing `Esc` (or clicking exit) stops the reel, resets audio/X-Ray, and returns to Atlas **World View**. | Zero state contamination: no fake completions, no history spam, and deterministic return to World View. | Clean return to Equal-Earth World View (or full episode launch). |

## 3. Differentiation
Closest existing features (1–3): **Cinema Mode (`H`)**, **Expedition Atlas Landing View**, **Episode Chapter Stepper (`1–4`)**.

| Dimension | Screensaver Mode (`V`) | Cinema Mode (`H`) | Expedition Atlas Landing |
| :--- | :--- | :--- | :--- |
| Core behavior / purpose | Autonomous, looping 10-clip highlight reel across 10 shuffled episodes | Hides HUD chrome during a single active dive/episode | Interactive Equal-Earth map & `All 25` catalog for choosing an expedition |
| Habitat & depth band | Spans all 20 episodes (`0–4,000 m`, sunlit → abyssal) with crossfades | Single episode/diver currently loaded | Static world map overview + hover preview cards |
| X-Ray story | Auto-enables Radiographic X-Ray on 4–5 curated anatomy-star clips | Preserves user's manual `X` toggle | N/A (map markers only) |
| Signature on-screen moment | Continuous `7–9 s` action highlights + `0.6 s` deep-blue crossfade + minimal corner pill | Full HUD-less single dive | Zoomable polar/tropical habitat clusters |
| Audio & state side-effects | Narration muted; gentle `EPISODE_SOUNDSCAPE` bed/SFX; zero completion/history/log side-effects | Normal narration & completion tracking | Silent map UI |

**Verdict:** Clearly distinct—Screensaver Mode is an autonomous multi-episode attract/exhibit loop launched from the landing toolbar, whereas Cinema Mode only hides chrome inside one manually launched dive.

## 4. Science Claims Table
*Screensaver Mode introduces no new biological claims of its own; every animal, depth, and physics rendering inside a clip comes directly from the 20 shipped Rare Ocean Episodes (each governed by its own verified Science Claims Table). The table below audits the feature's own UI/copy claims:*

| # | Claim | Where used | Source (author, year, venue / URL) | Confidence (H/M/L) | Adversarial verdict (Holds / Weakened / Refuted) | Decision (Use / Hedge / Cut) | Approved wording |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| C1 | DeepForagers includes 20 Rare Ocean Episodes, and Screensaver Mode shuffles 10 of them per loop | Tooltip, `DESIGN.md`, corner pill | Codebase ground truth: `EPISODE_CATALOG` in `ts/data.ts` (20 `RareEpisodeId` entries) | H | Holds (verified in repo) | Use | `10-episode Ocean Reel` |
| C2 | Every species visual, X-Ray organ, and ambient habitat soundscape matches its shipped episode's verified science | All 10 clips | Inherited 1:1 from each shipped episode's `DESIGN.md` Science Claims Table & `ts/soundscape.ts` | H | Holds (pure `createEpisodeTripState` + `EPISODE_SOUNDSCAPE`) | Use | *(No extra telemetry/callouts added by Screensaver Mode)* |

- **Adversarial check record:** Verified on 2026-12-04 against `ts/data.ts`, `ts/app.ts`, and `ts/soundscape.ts`. Note: `All 25` on the landing toggle counts `20` Rare Ocean Episodes + `5` Hero Divers; Screensaver Mode draws from the `20` Rare Ocean Episodes, so copy must not say "all 25 episodes".

## 5. Storyboard Thumbnails
- Inline SVG strip iterated in chat; the signed-off version will be saved as [`storyboard.svg`](./storyboard.svg).
- Palette: Deep-ocean `#040c18`, Atlas navy `#0b1829`, cyan accent `#38bdf8`, X-Ray glass `#8ae8ff`, warm pill `#f5b942`.
- Composition notes:
  - Frame 1: Landing `.atlas-toolbar` with `✦ Screensaver (V)` pill left of `Atlas | All 25`.
  - Frame 2: Sunlit episode highlight (Sailfish/Sardine ball) with HUD hidden and minimal bottom-left corner pill.
  - Frame 3: `0.6 s` deep-blue crossfade into glowing cyan Radiographic X-Ray clip (Barreleye / Mantis Shrimp).
  - Frame 4: `Esc` → clean return to Atlas World View (or `[Open Episode]` → full episode).

## 6. Open Questions
*(All Stage 1a questions resolved in interactive Q&A on 2026-12-04; clip-by-clip `startSec` / `durationSec` / `xray` table will be authored in Stage 1c.)*

---

# Part B — Storyboard Preview (Stage 1b)

## 7. Preview Notes
- [`preview.html`](./preview.html) — started from `plans/FUTURE_EPISODES/preview-base.html`; keys `1–4` frames, `D` depth zone (`sunlit` / `twilight` / `abyssal`), `X` X-Ray, `Z` exclusion-zone overlay, `M` mobile frame (`390×844`).
- **What it demonstrates:**
  - Frame 1: `.atlas-toolbar` with the `✦ Screensaver (V)` pill spaced cleanly to the left of `Atlas | All 25`.
  - Frame 2: Natural sunlit highlight with dive HUD hidden and the minimal bottom-left corner pill (`Now playing + [Open Episode] + Esc to exit`).
  - Frame 3: `0.6 s` deep-blue crossfade into a curated X-Ray clip (X-Ray pills clamped clear of the corner pill obstacle).
  - Frame 4: Clean `Esc → World View` return with zero state leakage.
- **What it intentionally omits:** Full per-episode simulation stepping, Web Audio `EPISODE_SOUNDSCAPE` crossfades, and live DOM routing.

---

# Part C — Production Spec (Stage 1c, the Stage 2 contract)
_Pending (1c)_

## 11. Standards Compliance
*(Populated in 1c; checklist mirrors `rules/standards/*.md`.)*

### 11.1 Radiographic X-Ray — [`x-ray-spec.md`](../../../rules/standards/x-ray-spec.md)
_Pending (1c)_
- [ ] Glass shell + cyan rim: skin fades (`1 - 0.74 * xa`) into translucent glass with `rgba(138, 232, 255, 0.78)` rim — no opaque FLIR skin.
- [ ] Articulated skeleton: skull/jaw, segmented spine, ribs, fin/limb bones present and moving with live kinematics.
- [ ] Connected organs: iconic `#ff3b5c` heart + glow wired into a vessel/aorta; lungs or gills present; species-unique organs highlighted.
- [ ] Consistent color semantics: crimson → icy blue for cold/vasoconstriction; thermal washes low-alpha (`≤ 0.28`) behind organs.
- [ ] Biological completeness: no more than 50% of the body left blank in X-Ray.
- [ ] Museum-diagram organ pills: `10.5px Nunito` dark-navy pills, colored `1px` border, dotted leaders, pinpoint dots, safe HUD margins, vertical anti-overlap.
- [ ] Natural view unaffected: X-Ray off restores the exact natural creature; nothing drawn at `xrayAlpha <= 0.02`.
- [ ] 2× Inspect Zoom: paused + X-Ray + hover (or the hero's fact card) eases the hero to `2×` around the inspected point; hero features registered in `EPISODE_INSPECT_HEROES` and drawn inside `beginHeroInspect()` / `endHeroInspect()`.

### 11.2 On-Canvas Callouts — [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md)
_Pending (1c)_
- [ ] Every on-canvas message belongs to one of the 4 tiers (no ad-hoc prose banners).
- [ ] Shared helpers used: `renderLabelPills()` / `drawXrayOrganPills()`.
- [ ] Zero ad-hoc X-Ray banners or unboxed floating vitals; no Story Dock duplication; pills `≤ 32` chars.
- [ ] Bundled fonts only (`Nunito` / `Outfit`).
- [ ] Live-HUD clearance via the shared `layoutXrayOrganPills()` (`ts/render/hudLayout.ts`): pill box in `[topInset + 8, H − bottomInset − 8]`, pushed ≥ 8 px out of side cards / FAB / Tier 4 rects, `≥ 22 px` anti-overlap, never drawn under HUD; Tier 2–3 also clear the live HUD; pills always upright.
- [ ] Tier 4 rect helper: every side card exports a `…Rect(w, h)` helper passed as `exclusions` (no full-height `rightMargin`).
- [ ] Safe margins verified at `1280×800`, `768×1024` and `390×844`, in every chapter.
- [ ] Pill-layout invariants green in `tests/simulation.test.ts`.

### 11.3 Pacing & Continuity — [`episode-pacing-and-continuity-spec.md`](../../../rules/standards/episode-pacing-and-continuity-spec.md)
_Pending (1c)_
- [ ] Headroom: every chapter `≥ 3.0 s` over its WAV (`tests/narration.test.ts`).
- [ ] Story clock: `EPISODE_STORY_CLOCKS` matches `chapterBoundariesSec`, strictly increasing, round-trips.
- [ ] Fluid with and without voice: completes with `narratorBusy` false/true with zero stalls at `1×`.
- [ ] Living motion driven by `state.time`, never solely by `ep.elapsed` (no frozen ocean on boundary holds).
- [ ] $C^0$ continuity: zero position/depth/pitch/morph jumps at every chapter seam (`tests/simulation.test.ts`).

### 11.4 High-Speed Replay — [`high-speed-replay-spec.md`](../../../rules/standards/high-speed-replay-spec.md)
_Pending (1c)_
- [ ] Single pure evaluator: Beats A and C share one `evaluate<Action>(strikeU)`, `strikeU ∈ [0, 1]`.
- [ ] Beat A: `1.0×` real speed with motion-blur streak, crisp SFX, `≥ 2.0 s` aftermath hold.
- [ ] Beat B: smooth `u: 1 → 0` rewind scrub with cyan `rewindFlash` and rewind pill.
- [ ] Beat C: top-center `↺ SLOW-MO REPLAY` pill (HUD-safe; hit badges at `y ≥ 136`), vignette, separated SFX/telemetry.
- [ ] Beat D: clean $C^0$ settle back to live; narration calls out the rewind beat; `≥ 3.0 s` headroom.

### 11.5 Platform & UX — [`episode-platform-and-ux-spec.md`](../../../rules/standards/episode-platform-and-ux-spec.md)
_Pending (1c)_
- [ ] Progress rail with 3 chapter ticks; 4-step phase stepper with click and `1`–`4` chapter jumping.
- [ ] Completes once (`experience_complete` on the edge only); triple chime after `2.0 s` quiet; summary modal shown.
- [ ] Atlas pin: `GeoLocation` (`name`, `region`, `lat`, `lon`, `targetZoom`, `whyHere`) registered in `EPISODE_CATALOG` and `ts/atlasMap.ts`, with test parity.
- [ ] Story Dock beats + Story Archive → Gemini Dive Story Log.
- [ ] Gemini: registered in `VALID_EPISODE_KINDS`, episode-aware system instruction, 3 starter chips for scene and each clickable target.
- [ ] Controls parity: `Space`, `R`, `X`, `1`–`4`, `1× / 1.5× / 2×`, `E`, live Mission HUD telemetry.
- [ ] Summary modal: `sumPrey`, depth range, `sumSpotted`.
- [ ] 12 spotlights (3 per chapter) with finite, visible world positions.
- [ ] 3–4 clickable targets with fact cards, mini-portraits, and "Ask Gemini…".

### 11.6 Dimensional Rendering — [`dimensional-rendering-spec.md`](../../../rules/standards/dimensional-rendering-spec.md)
_Pending (1c)_
- [ ] Tier map: each actor listed with its tier (A Hero / B Supporting / C Background).
- [ ] Tier A hero: form shading (real countershading where present), highlight/rim light, body-wrapping markings, near/far appendages, eye specular, transmitted light on translucent parts.
- [ ] Tier B supporting actors: body shading plus back/front layering for groups; individuals visible against the water.
- [ ] Tier C background: depth haze (smaller, lower contrast, fading toward the water color).
- [ ] Scene depth: water depth gradient, light shafts in sunlit scenes, waterline reflection band where the surface shows; dark scenes use ambient/bioluminescent light, not fake sun.
- [ ] Readability: every silhouette clear against the water at `1280×800` and `390×844`.
- [ ] One consistent light source for all highlights and shafts.
- [ ] X-Ray compatible: shading fades with the skin (`1 - 0.74 * xa`); X-Ray off restores the exact natural view.
- [ ] Performance: crowds (`> ~20`) use cached sprites or shared gradients.

### 11.7 Episode Soundscape — [`episode-soundscape-spec.md`](../../../rules/standards/episode-soundscape-spec.md)
_Pending (1c)_
- [ ] `EPISODE_SOUNDSCAPE` entry with per-chapter habitat, opening cue and incidental pool
- [ ] Gap test green (`≤ 6.0 s` sunlit / `≤ 8.0 s` twilight & abyssal; hush windows `≤ 12 s` each, `≤ 20 %` total)
- [ ] Cues keep running through boundary holds; quiet from `COMPLETE` to chime + 3 s, then half density
- [ ] Ownership test green (every cue owned or shared; one synth per cue; no borrowed species sounds)
- [ ] Animal-call sounds backed by Science Claims Table rows; movement or water sounds for species with no known calls
- [ ] Mix budget respected (incidental peak `≤ 0.06`, bed `≤ 0.07`, 4-voice cap); replay Beat A + B free of incidental cues, Beat C soft

---

# Part D — Verification & Archival Record (Stage 2 → Archival Gate)
_Pending (Stage 2)_

## 12. Verification Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Live browser check (deep links, `Esc`, Back/Forward, zero console errors) | | | |
| `/audit-me plans/FUTURE_EPISODES/screensaver-mode <base-branch> <url>` | | | Clean git tree; Must-fix items resolved? |
| `/grill-this <base-branch>` | | | Clean git tree; Must-fix items resolved? |
| Shipped narration/callouts/telemetry match §4 claims table | | | |
| All §11 checkboxes ticked (or `N/A` with reason) | | | |

## 13. Post-Implementation Findings
| Finding | Source (audit / grill / user) | Resolution | Status |
| :--- | :--- | :--- | :--- |
