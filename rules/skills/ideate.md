# DeepForagers Project Addendum — `/ideate`

DeepForagers-only additions on top of global `/ideate` (`$AGENT_HOME/agents/skills/ideate/SKILL.md` and its `references/`).

## When Targeting `plans/episodes/<slug>/` (Hero Divers & Rare Ocean Episodes)

### Dormant Pre-Template Folders
Dormant pre-template folders in `plans/episodes/` stay untouched until resumed; when resumed, Stage 1a begins by migrating their `DESIGN.md` onto `plans/episodes/DESIGN_TEMPLATE.md` (preserving prior ideas in the Decision Log).

### Stage 1 Context-Safe Reading Rules (DeepForagers)
Reading other episodes during Stage 1 flooded context and leaked palettes between species. Never use `ts/render/episodes.ts`, `ts/render/divers.ts`, or other episodes' `preview.html` as Stage 1 templates, and never bulk-scan `plans/episodes/shipped/` (refreshing `preview-base.html` is the one exception, with Vijay's go-ahead):
- **In `1a`:** If a reference `DESIGN.md` is needed for scientific rigor or tone, read only the **three pinned exemplars**:
  - `episode-20-sailfish` (new-template pack hunt & high-speed replay)
  - `episode-19-scalloped-hammerhead` (`0 → 800 m` deep thermal physiology, replay-exempt)
  - `episode-15-giant-cuttlefish` (sunlit reef & hypnotic chromatophore signaling)
- **In `1b`:** Start `preview.html` strictly from `plans/episodes/preview-base.html` (size caps & lifecycle in `ideate/references/episode-spec.md`).
- **In `1c`:** Do targeted lookups of shared registries and types (`ts/atlasMap.ts` pins/clusters, `ts/render/hudLayout.ts` pill/exclusion types, `ts/chatContext.ts` & `ts/types.ts` IDs) so Part C cites verified signatures and Atlas cluster impacts.

### 1a — DeepForagers Differentiation Dimensions
Compare against the 1–3 most similar episodes on: **core behavior/phenomenon**, **habitat & depth band**, **X-Ray story** (which organs/structures are the star), **signature on-screen moment**, and **use of high-speed replay**.

### 1b — DeepForagers `preview-base.html` & `preview.html` Contract
- `preview.html` uses simple geometric silhouettes and minimal motion cues; do **NOT** duplicate production physics engines, large particle arrays, live oscilloscope shaders, or hotspot modal systems.
- `plans/episodes/preview-base.html` extracts DeepForagers production values (top bar/Story Dock positions, live-HUD exclusion clearances per `canvas-callouts-spec.md` §2, ocean depth gradient, bundled `Nunito`/`Outfit` fonts, pill style, canonical organ colors) with a generic placeholder fish, and adds DeepForagers preview modes:
  - `D` ocean depth zones (`sunlit` / `twilight` / `abyssal`, or per-chapter `ZONES` array — no fake sun in dark zones);
  - `X` 5-layer Radiographic X-Ray (glass shell + cyan rim, skeleton, canonical organ colors, upright museum pills with leaders and anti-overlap);
  - Tier A/B/C dimensional rendering + water gradient, light shafts, and waterline reflection band.
- Update `preview-base.html` in the same change whenever production's frame, **HUD, or X-Ray grammar** changes.

### 1c — DeepForagers Production Spec Additions
1. **X-Ray anatomy, callout tiers & placement, and high-speed replay plan** (if applicable).
2. **On-Paper Narration Timing** (before any WAV exists):
   - One row per chapter: `Chapter | Narration text | Word count | Est. clip (s) | Planned chapter duration (s) | Est. headroom (s)`.
   - Estimate: `Est. clip = word count ÷ 1.3 words/s` (slowest-decile rate across 112 shipped clips; median ≈ 1.55 words/s; recalibrate if voice/rate changes).
   - Gate: every chapter must show estimated headroom `≥ 3.0 s` (trim words or widen via `EPISODE_STORY_CLOCKS` before 1c sign-off). Real WAV durations replace estimates in Stage 2; `tests/narration.test.ts` is the final authority.
3. **Copy Deck & Copy Review (§10b):**
   - Write every on-screen line word-for-word that has no table yet — the 12 spotlight badges, Story Dock beats, each target's fact card, Gemini scene notes & 3 starter chips, and mission-card text — each citing its claims (`C#`). Stage 2 uses this copy verbatim (wording changes go into §10b first).
   - Before 1c sign-off, check every line of §8–§10b against the Science Claims Table (hedges kept, zero words from another animal or place, no claim IDs or author notes on screen, kid-friendly tone), then run a fresh-eyes reader pass (subagent preferred; outsider reread if compute is tight) and log the result in the 1c Sign-Off row.

### Stage 1 Untouched Paths (DeepForagers)
Stage 1 touches design files only: alongside the generic untouched paths in `episode-spec.md` (`ts/`, `tests/`, `index.html`, `styles.css`, `REQUIREMENTS.md`, `plans/episodes/shipped/`), also leave `audio/narration/` untouched and generate no narration WAVs during Stage 1.

---

## When Targeting `plans/features/<id>/` or `plans/fixes/<id>/`
- **Track B DeepForagers checklist:** Explicitly verify every touched standard invariant: $C^0$ seam continuity, narration headroom (`≥ 3.0 s` new/widened, `≥ 1.5 s` floor), `state.time` ambient motion, live-HUD pill clearance via `exclusions`, Tier A/B/C dimensional rendering & crowd sprite caching, mandatory 2.5D parity (`is25dScene`), and `1 - 0.74 * xa` X-Ray skin fade.
- Platform ideas still start in `plans/episodes/ideas.md` and receive a `plans/features/<id>/` folder at spec stage.
