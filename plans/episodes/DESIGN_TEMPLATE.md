# <Episode N / Hero Diver>: <Common Name> (*Scientific name*) — "<Logline title>"

> **How to use this template:** Copy to `plans/episodes/<slug>/DESIGN.md` at the start of Stage 1a. This file is the **single source of truth** for the feature: Stage 2 implements exactly what it specifies, verification checks against it, and archival requires it to be complete. Fill each Part only during its own sub-step (see `/ideate`); leave later Parts as `_Pending (1b)_` / `_Pending (1c)_`.
>
> **Links:** Standard links below resolve from `plans/episodes/<slug>/DESIGN.md` (where copies live), not from this template file.
>
> **Standards mirror rule:** Part C §11 repeats the checklists of every file in `rules/standards/`. The standard files are authoritative: if a standard is added or changed, update this template in the same change. If a mirror line and its standard disagree, the standard wins.

## Status & Sign-Off Log

| Gate | Status | Signed off by / date | User's words | Notes |
| :--- | :--- | :--- | :--- | :--- |
| 1a — Concept & Science | Exploring | | | |
| 1b — Storyboard Preview | Pending | | | Commit: |
| 1c — Production Spec (Phase 1 complete) | Pending | | | Copy review (§8–§10b vs §4): · Commit: |
| Stage 2a — Build & Live Polish | Pending | | | |
| Stage 2b — Checkpoint & Review Gate | Pending | | | Commit / branch: |
| Archival | Pending | | | |

- **Slug:** `<slug>` · **Branch:** `<branch>`
- **Files in this folder:** `DESIGN.md` · `storyboard.svg` (after 1a) · `preview.html` (after 1b) · `text-review.md` (Stage 2, generated)

## Decision Log
Read this first when resuming. One line per decision. A logged decision is reopened only if the user reopens it, or if new evidence (e.g., an adversarial verdict) contradicts it — then flag it to the user; never change it silently.

| Date | Gate | Decision | Rejected alternatives | Why |
| :--- | :--- | :--- | :--- | :--- |
| | | | | |

---

# Part A — Concept & Science (Stage 1a)

## 1. Hook & Logline
- **Scientific hook (1–2 sentences):** What astonishing, well-evidenced thing does this animal do?
- **Logline:** One sentence a kid would repeat.
- **Location & depth band:** Real-world place where the behavior is observed · `<min–max m>` · estimated runtime `~<N> s`.

## 2. Four-Chapter Outline
| Ch | Title | What happens on screen | What the viewer learns | Signature visual |
| :--- | :--- | :--- | :--- | :--- |
| 1 | | | | |
| 2 | | | | |
| 3 | | | | |
| 4 | | | | |

## 3. Differentiation
Closest existing episodes/divers (1–3): `<Episode X — name>`, …

| Dimension | This feature | Closest: <Episode X> | Closest: <Episode Y> |
| :--- | :--- | :--- | :--- |
| Core behavior / phenomenon | | | |
| Habitat & depth band | | | |
| X-Ray story (star organs/structures) | | | |
| Signature on-screen moment | | | |
| High-speed replay use | | | |

**Verdict:** Why this is not a reskin. Anything not clearly distinct goes to §6 Open Questions.

## 4. Science Claims Table
Every factual claim that reaches the screen (narration, callouts, fact cards, on-screen numbers).

| # | Claim | Where used | Source (author, year, venue / URL) | Confidence (H/M/L) | Adversarial verdict (Holds / Weakened / Refuted) | Decision (Use / Hedge / Cut) | Approved wording |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| C1 | | | | | | | |

- **Rules:** `To verify` blocks sign-off · Low confidence = hedged narration only, never telemetry/HUD numbers · Myths only as explicit myth-busting.
- **Adversarial check record:** Who/what ran it, date, and a summary of what was challenged and changed.
- **Banned wording:** When a claim is marked `Cut` or `Refuted` as first worded, record the exact banned phrase(s) in §4 during 1a; Stage 2a (`/build`) adds them to `BANNED_CLAIMS` in `tests/fixtures/text-guard.ts` once the experience ID exists, so it can never reach the screen.

## 5. Storyboard Thumbnails
- Inline SVG strip iterated in chat; the signed-off version is saved as [`storyboard.svg`](./storyboard.svg).
- Palette: `<hex list>` · Composition notes per chapter.

## 6. Open Questions
- [ ] …

---

# Part B — Storyboard Preview (Stage 1b)

## 7. Preview Notes
- [`preview.html`](./preview.html) — started from `plans/episodes/preview-base.html`; keys `1–4` chapters, `D` depth zone (`sunlit` / `twilight` / `abyssal`), `X` X-Ray, `Z` exclusion-zone overlay, `M` mobile frame.
- What the preview demonstrates, and what it intentionally does not (motion, timing, physics).
- Feedback received and changes made.

---

# Part C — Production Spec (Stage 1c, the Stage 2 contract)

## 8. X-Ray Plan
- **Skeleton:** skull/jaw/bill, spine, ribs, fin rays — and how each articulates with live kinematics.
- **Organs (Layer 4) with canonical colors:** heart, gills/lungs, aorta, brain, muscle, stomach, species-unique organ(s).
- **Organ pills (≤ 4 total shared with spotlights & scene labels, fixed text, ≤ 32 chars each):** list the exact text, priority order if 4+, and the organ each points to. Live numbers live in panels at ≤ 2 Hz.
- **Thermal wash (if any):** α ≤ 0.28, behind anatomy.

## 9. Callouts & Telemetry Plan
| Tier | Text (≤ 32 chars) | Chapter(s) | Anchor / placement | Notes |
| :--- | :--- | :--- | :--- | :--- |
| 1 — Organ pill | | | | |
| 2 — Environmental | | | | |
| 3 — Story-beat badge (≤ 5 words, < 4 s) | | | | |
| 4 — Telemetry card | | | Right edge, width `<N> px`; pure `<episode>…Rect(w, h)` passed as `exclusions` (no `rightMargin` strip) | |

## 10. On-Paper Narration Timing
`Est. clip = words ÷ 1.3 words/s` (conservative rate measured from shipped clips). Target headroom `≥ 3.0 s` per chapter.

| Ch | Narration text | Words | Est. clip (s) | Planned chapter (s) | Est. headroom (s) | Claims used (C#) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | | | | | | |
| 2 | | | | | | |
| 3 | | | | | | |
| 4 | | | | | | |

- **`EPISODE_STORY_CLOCKS` plan:** which chapters are stretched, and why.
- **High-speed replay plan (if applicable):** action and real duration, `evaluate<Action>(strikeU)` name, Beat A/B/C/D timings, and the narration line calling out the *"blink and you missed it → rewind"* beat.

## 10b. Copy Deck
Every other line the episode shows, word for word: the 12 spotlight badges (3 per chapter), Story Dock beats (badge, title, text per chapter), each clickable target's fact card, the Gemini scene notes and starter chips (scene + each target), and any mission-card text. Narration (§10), pills (§8) and callouts (§9) already have their own tables. Stage 2 uses this text exactly; if the wording must change, update this table first. Start each `Where` with `Spotlight`, `Story Dock`, `Fact card`, `Gemini` or `Mission card`: `npm run text-review` checks the Spotlight and Gemini rows against the screen and lists the rest for `/check-ui`.

| Where | Exact text | Claims used (C#) |
| :--- | :--- | :--- |
| Spotlight ch1 #1 | | |
| Story Dock ch1 (badge / title / text) | | |
| Fact card `<target>` | | |
| Gemini chip (scene) | | |

- **Copy review (before 1c sign-off):** read every line of §8, §9, §10 and §10b against §4. Every number and fact cites a `Use` or `Hedge` row with the same hedged wording; no other animal's or place's words (e.g. *Polar*, *flukes*, *lungs* on a fish); no claim IDs or notes on screen; tone and reading level fit a curious kid. Then a fresh-eyes reviewer (e.g. a subagent) hunts for the same. Record the result in the 1c Sign-Off row and the fixes in the Decision Log.

## 11. Standards Compliance
For each standard: how the design meets it (in 1c), then ticked in Stage 2 once verified. Mark a whole standard `N/A — <reason>` only if its scope genuinely excludes this feature.

### 11.1 Radiographic X-Ray — [`x-ray-spec.md`](../../../rules/standards/x-ray-spec.md)
How the design meets it:
- [ ] Glass shell + cyan rim: skin fades (`1 - 0.74 * xa`) into translucent glass with `rgba(138, 232, 255, 0.78)` rim — no opaque FLIR skin.
- [ ] Articulated skeleton: skull/jaw, segmented spine, ribs, fin/limb bones present and moving with live kinematics.
- [ ] Connected organs: iconic `#ff3b5c` heart + glow wired into a vessel/aorta; lungs or gills present; species-unique organs highlighted.
- [ ] Consistent color semantics: crimson → icy blue for cold/vasoconstriction; thermal washes low-alpha (`≤ 0.28`) behind organs.
- [ ] Biological completeness: no more than 50% of the body left blank in X-Ray.
- [ ] Museum-diagram organ pills: `10.5px Nunito` dark-navy pills, colored `1px` border, dotted leaders, pinpoint dots, safe HUD margins, vertical anti-overlap.
- [ ] Natural view unaffected: X-Ray off restores the exact natural creature; nothing drawn at `xrayAlpha <= 0.02`.
- [ ] 2× Inspect Zoom: paused + X-Ray + hover (or the hero's fact card) eases the hero to `2×` around the inspected point; hero features registered in `EPISODE_INSPECT_HEROES` and drawn inside `beginHeroInspect()` / `endHeroInspect()`.

### 11.2 On-Canvas Callouts — [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md)
How the design meets it:
- [ ] Every on-canvas message belongs to one of the 4 tiers (no ad-hoc prose banners).
- [ ] Shared helpers used: `renderLabelPills()` / `drawXrayOrganPills()`.
- [ ] Zero ad-hoc X-Ray banners or unboxed floating vitals; no Story Dock duplication; pills `≤ 32` chars.
- [ ] Bundled fonts only (`Nunito` / `Outfit`).
- [ ] Live-HUD clearance via the shared `layoutXrayOrganPills()` (`ts/render/hudLayout.ts`): pill box in `[topInset + 8, H − bottomInset − 8]`, pushed ≥ 8 px out of side cards / FAB / Tier 4 rects, `≥ 22 px` anti-overlap, never drawn under HUD; Tier 2–3 also clear the live HUD; with the Story Panel off (`bottomInset = 24`), no pill or Tier 4 card sits under `#chapter-circle` or Kame; pills always upright.
- [ ] Tier 4 rect helper: every side card exports a `…Rect(w, h)` helper passed as `exclusions` (no full-height `rightMargin`). On upright phones it starts small: name the one to three numbers that stay, and add the story to `ts/render/sideCards.ts`.
- [ ] Safe margins verified at `1280×800`, `768×1024` and `390×844`, in every chapter.
- [ ] Pill-layout invariants green in `tests/sim-*.test.ts`.

### 11.3 Pacing & Continuity — [`episode-pacing-and-continuity-spec.md`](../../../rules/standards/episode-pacing-and-continuity-spec.md)
How the design meets it (link §10):
- [ ] Headroom: every chapter `≥ 3.0 s` over its WAV (`tests/narration.test.ts`).
- [ ] Story clock: `EPISODE_STORY_CLOCKS` matches `chapterBoundariesSec`, strictly increasing, round-trips.
- [ ] Fluid with and without voice: completes with `narratorBusy` false/true with zero stalls at `1×`.
- [ ] Living motion driven by `state.time`, never solely by `ep.elapsed` (no frozen ocean on boundary holds).
- [ ] $C^0$ continuity: zero position/depth/pitch/morph jumps at every chapter seam (`tests/sim-*.test.ts`).

### 11.4 High-Speed Replay — [`high-speed-replay-spec.md`](../../../rules/standards/high-speed-replay-spec.md)
Applies? `Yes / N/A — <reason>` (mandatory for acts `< ~0.5 s`).
- [ ] Single pure evaluator: Beats A and C share one `evaluate<Action>(strikeU)`, `strikeU ∈ [0, 1]`.
- [ ] Beat A: `1.0×` real speed with motion-blur streak, crisp SFX, `≥ 2.0 s` aftermath hold.
- [ ] Beat B: smooth `u: 1 → 0` rewind scrub with cyan `rewindFlash` and rewind pill.
- [ ] Beat C: top-center `↺ SLOW-MO REPLAY` pill (HUD-safe; hit badges at `y ≥ 136`), vignette, separated SFX/telemetry.
- [ ] Beat D: clean $C^0$ settle back to live; narration calls out the rewind beat; `≥ 3.0 s` headroom.

### 11.5 Platform & UX — [`episode-platform-and-ux-spec.md`](../../../rules/standards/episode-platform-and-ux-spec.md)
How the design meets it (list the actual content). Mirrors the standard's §2 checklist; *Code* = `check-code` + tests, *UI* = `check-ui`.
- [ ] Progress rail with 3 chapter ticks; `#chapter-circle` (segmented ring + Previous/Next arrows; chapter name alone beside its icon) and `1`–`4` / `[` `]` chapter jumping. *Code: tests. UI: jump to each chapter.*
- [ ] Completes once (`experience_complete` on the edge only); triple chime after `2.0 s` quiet; summary modal shown. *Code: tests. UI: play to the end; the audio meter hears the chime once.*
- [ ] Atlas pin: `GeoLocation` (`name`, `region`, `lat`, `lon`, `targetZoom`, `whyHere`) registered in `EPISODE_CATALOG` and `ts/atlasMap.ts`, with test parity. *Code: tests. UI: the pin appears and fly-to lands on it.*
- [ ] Story Dock beats (Story Panel on; logged either way) + Story Archive → Gemini Dive Story Log. *UI: watch beats archive; open the log and check it is complete.*
- [ ] Gemini: registered in `VALID_EPISODE_KINDS`, episode-aware system instruction, 3 starter chips for scene and each clickable target. *Code. UI: chips shown for the scene and each target.*
- [ ] Controls parity: `Space`, `R`, `X`, `1`–`4`, `1× / 1.5× / 2×`, live Mission HUD telemetry. *UI: each key and its touch equivalent.*
- [ ] HUD panels (desktop and tablet): they open big and shrink together after 5 s; nothing on the canvas is covered in either size. *UI: look at both sizes.*
- [ ] Mobile panel parity: every desktop panel has a corresponding mobile panel (`ts/render/sideCards.ts` / `ts/render/divePanels.ts`) or a documented exception. *Code: `tests/side-cards-phone.test.ts`.*
- [ ] Summary modal: `sumPrey`, depth range, `sumSpotted`. *UI: read the modal at completion.*
- [ ] 12 spotlights (3 per chapter) with finite, visible world positions. *Code: tests. UI: each spotlight appears on screen.*
- [ ] 3–4 clickable targets with fact cards, mini-portraits, and "Ask Gemini…". *UI: click each target.*
- [ ] Ocean Reel clip: `SCREENSAVER_CLIPS[id]` set to the signature moment (`startSec`, `durationSec`, `xray`), ending before completion. *Code: tests. UI: start the reel (`V`) and watch the clip play.*

### 11.6 Dimensional Rendering — [`dimensional-rendering-spec.md`](../../../rules/standards/dimensional-rendering-spec.md)
How the design meets it (include the **2.5D depth plan**: actor tiers & depth planes, biome preset, light sources, and which actors stay on `z = 0`):
- [ ] Tier map: each actor listed with its tier (A Hero / B Supporting / C Background).
- [ ] Tier A hero: form shading (real countershading where present), highlight/rim light, body-wrapping markings, near/far appendages, eye specular, transmitted light on translucent parts.
- [ ] Tier B supporting actors: body shading plus back/front layering for groups; individuals visible against the water.
- [ ] Tier C background: depth haze (smaller, lower contrast, fading toward the water color).
- [ ] Scene depth: water depth gradient, light shafts in sunlit scenes, waterline reflection band where the surface shows; dark scenes use ambient/bioluminescent light, not fake sun.
- [ ] Readability: every silhouette clear against the water at `1280×800` and `390×844`.
- [ ] One consistent light source for all highlights and shafts.
- [ ] X-Ray compatible: shading fades with the skin (`1 - 0.74 * xa`); X-Ray off restores the exact natural view.
- [ ] Performance: crowds (`> ~20`) use cached sprites or shared gradients.
- [ ] Hero framing & viewport-aware zoom: hero is framed as the centerpiece without breaking relative prey proportions, using two viewport-width zoom values (`desktop` vs. `mobile < 640 px`) if desktop zoom crowds mobile.
- [ ] Vivid & accurate feeding / signature-action animation: prey capture and consumption (or signature foraging act) is animated with clear, biomechanically accurate articulation (no generic lunge or instant vanish) in both natural view and X-Ray.
- [ ] 2.5D ecosystem parity: Every spawning wildlife species, prey, cameo actor, and secondary-mode companion (e.g., Sleep Mode pod) in the experience's region/chapters is audited and shaded with real 2.5D biological anatomy—zero flat cutouts or placeholder geometric silhouettes left beside a 2.5D hero.
- [ ] Zero live blur filters: All foreground bokeh and bioluminescent bloom use once-cached offscreen sprites (`ts/render/depth25d.ts`), throttled on mobile (`W ≤ 640`), and fade cleanly in X-Ray.
- [ ] Synced 2.5D hit-testing: Click/hover hit-testing uses the same `projectCreatureScreenX` / `computeCreatureDepth` math as the renderer.

### 11.7 Episode Soundscape — [`episode-soundscape-spec.md`](../../../rules/standards/episode-soundscape-spec.md)
How the design meets it (habitat preset per chapter, opening cue, incidental pool, replay sound mode):
- [ ] `EPISODE_SOUNDSCAPE` entry with per-chapter habitat, opening cue and incidental pool
- [ ] Gap test green (`≤ 6.0 s` sunlit / `≤ 8.0 s` twilight & abyssal; hush windows `≤ 12 s` each, `≤ 20 %` total)
- [ ] Cues keep running through boundary holds; quiet from `COMPLETE` to chime + 3 s, then half density
- [ ] Ownership test green (every cue owned or shared; one synth per cue; no borrowed species sounds)
- [ ] Animal-call sounds backed by Science Claims Table rows; movement or water sounds for species with no known calls
- [ ] Mix budget respected (incidental peak `≤ 0.06`, bed `≤ 0.07`, 4-voice cap); replay Beat A + B free of incidental cues, Beat C soft

### 11.x New standards
Any standard added to `rules/standards/` after this template was last updated must be added here as its own subsection before 1c sign-off.

## Essential tests
*(Approved with 1c "Spec approved"; adding another essential test later is a plan change and goes into the spec first with the user's OK. Name only what is special about this episode — loading, chapter continuity, narration headroom, and on-screen labels are already checked for all stories. One line per promise, in plain words, usually three to seven; each line says `unit` or `browser`. The builder writes exactly these as essential, and all other tests go into `tests/exhaustive/`. `/verify-build` checks that every line has a passing test and stops if any is missing.)*
- <what is special to this episode and must hold, in plain words> (`unit` | `browser`)

---

# Part D — Verification & Archival Record (Stage 2 → Archival Gate)

## 12. Verification Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Live browser check (deep links, `Esc`, Back/Forward, zero console errors) | | | |
| `/check-code <base-branch>` | | | Clean git tree; reviewed sha; Must-Fix resolved and re-checked to `PASS`; deferred items |
| `/check-ui plans/episodes/<slug> <base-branch> <url>` | | | Clean git tree, fresh build; Must-Fix resolved and re-checked to `PASS`; smoothness + audio tables attached |
| Text review: `npm run text-review -- <episode-id> plans/episodes/<slug>` → `text-review.md`, run after tests pass and **before** the Stage 2 checkpoint commit; every `NEW` line read and every `MISSING` row resolved; user happy with the final copy | | | `/check-ui` checks the screen against this final copy |
| Shipped narration/callouts/telemetry match §4 claims table, and any `Cut`/`Refuted` phrases are added to `BANNED_CLAIMS` in `tests/fixtures/text-guard.ts` | | | |
| All §11 checkboxes ticked (or `N/A` with reason) | | | |

## Also fixed
*(Leave empty. The reviews add what they fixed beyond this spec, and the next reviewer checks every row.)*
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 13. Post-Implementation Findings
| Finding | Source (audit / grill / user) | Resolution | Status |
| :--- | :--- | :--- | :--- |
