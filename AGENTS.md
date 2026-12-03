# DeepForagers — Project Standards & Permanent Agent Rules

## Mandatory Two-Stage Gate (Ideation & Design Review Before Implementation)

For any new **Hero Diver**, **Rare Ocean Episode**, or **major visual/platform feature**, you MUST follow two strictly separated stages, followed by an explicit archival gate:

### Stage 1 — Ideation & Visual Design Review (`[Exploring]`)
- **Trigger:** Any request to brainstorm, explore, design, or create visual storytelling for a new episode/diver/feature (including questions like *"Can we do..."*, *"How should we tell the story of..."*, or *"Let's design..."*).
- **Allowed outputs ONLY:**
  1. `plans/FUTURE_EPISODES/<slug>/DESIGN.md`
  2. `plans/FUTURE_EPISODES/<slug>/storyboard.svg` (the approved 1a thumbnail strip, saved once signed off)
  3. `plans/FUTURE_EPISODES/<slug>/preview.html` (lightweight standalone visual storyboard — **~250–400 lines max**, never a 1,000+ line production engine clone)
  4. Marking the item `[Exploring]` in `plans/FUTURE_EPISODES/ideas.md`
  5. Creating or refreshing the shared `plans/FUTURE_EPISODES/preview-base.html` (rules below)
- **`DESIGN.md` Is the Basis for Everything:** Every new `DESIGN.md` starts as a copy of [`plans/FUTURE_EPISODES/DESIGN_TEMPLATE.md`](plans/FUTURE_EPISODES/DESIGN_TEMPLATE.md) and keeps its structure (Part A → 1a, Part B → 1b, Part C → 1c, Part D → verification & archival). It is the single source of truth: Stage 2 implements exactly what it specifies, verification and review check against it, and archival requires it to be complete. If implementation must deviate, update `DESIGN.md` first and tell the user. Dormant pre-template folders in `plans/FUTURE_EPISODES/` remain untouched until resumed; when resumed, Stage 1a begins by migrating their `DESIGN.md` onto `DESIGN_TEMPLATE.md` (preserving prior ideas in the Decision Log).
- **Three Gated Sub-Steps:** Stage 1 runs as three sub-steps. Each ends with a **HARD STOP** for explicit user sign-off of that sub-step before the next begins. Never build a later sub-step's outputs in advance.
  - **1a — Concept & Science:** Text-first. In `DESIGN.md`: the scientific hook, a one-line logline, a 4-chapter outline, open questions, the **Differentiation** section (below), and the **Science Claims Table** (below), including its adversarial check. Alongside it, show an **inline SVG thumbnail strip** (one rough frame per chapter: composition, palette, key moment) directly in chat, iterating cheaply on feedback. Save the strip as `storyboard.svg` only once the user signs it off. Sign-off: *"Concept approved."*
  - **1b — Storyboard Preview:** Build `preview.html` (scope below) from the approved concept and `storyboard.svg`. Sign-off: *"Storyboard approved."*
  - **1c — Production Spec:** Complete `DESIGN.md` as the contract for Stage 2: X-Ray anatomy, callout tiers & placement, the **On-Paper Narration Timing** table (below), high-speed replay plan (if applicable), and the **Standards Compliance** section (below). Sign-off: *"Spec approved."* Once signed off, record it, commit locally (`<slug>: 1c approved`), and close **Phase 1 (Ideation)** by presenting a concise summary of all finalized Phase 1 documents (`DESIGN.md`, `storyboard.svg`, `preview.html` — what each is and where it lives) plus a helpful note that whenever the user is happy with them, they can start **Phase 2 (Implementation)** (e.g. in a fresh chat or after `/compact`).
- **Differentiation (Required in `DESIGN.md`, built in 1a):** Identify the **1–3 most similar** implemented or in-flight episodes/divers (by species family, behavior, habitat, or signature mechanic) and state concretely how this one differs on: core behavior/phenomenon, habitat & depth band, X-Ray story (which organs/structures are the star), signature on-screen moment, and use of high-speed replay. Find those 1–3 matches via the compact episode catalog in `REQUIREMENTS.md` and `plans/FUTURE_EPISODES/ideas.md` (opening at most those 1–3 matched `DESIGN.md` files — never crawling every folder in `plans/IMPLEMENTED_EPISODES/`). If the signature moment cannot be clearly distinguished, flag it as an open question for the user rather than proceeding.
- **On-Paper Narration Timing (Required in `DESIGN.md`, built in 1c):** Before any WAV exists, draft the full narration script per chapter and check it against the pacing standard (`rules/standards/episode-pacing-and-continuity-spec.md`). One row per chapter: `Chapter | Narration text | Word count | Est. clip (s) | Planned chapter duration (s) | Est. headroom (s)`.
  - **Estimate:** `Est. clip = word count ÷ 1.3 words/s`. This is the conservative (slowest-decile) rate measured from the 112 shipped narration clips (median ≈ 1.55 words/s); re-calibrate if the narration voice or rate changes.
  - **Gate:** Every chapter must show estimated headroom `≥ 3.0 s` (the target for new episodes). Fix shortfalls on paper — trim words or plan a longer chapter via `EPISODE_STORY_CLOCKS` — before 1c sign-off. In Stage 2, the real WAV durations replace the estimates and `tests/narration.test.ts` remains the final authority.
- **Standards Compliance (Required in `DESIGN.md`, built in 1c):** One subsection per file in `rules/standards/`, each stating concretely how the design meets that standard and repeating its checklist as checkboxes (mirrored in the template). A standard whose scope genuinely excludes the feature is still listed as `N/A — <reason>`. Any standard newer than the template must be added before 1c sign-off. The boxes are ticked in Stage 2 only once verified.
- **Science Claims Table (Required in `DESIGN.md`, built in 1a):** Every factual claim that reaches the screen — narration, callouts, fact popups, and on-screen numbers (speeds, depths, temperatures, counts, durations) — gets one row: `Claim | Where used | Source | Confidence (High / Medium / Low) | Adversarial verdict | Decision (Use / Hedge / Cut)`.
  - **Sources:** Verify claims against primary literature or reputable references via web research during 1a, citing author/year/venue or a URL. Unverified claims are marked `To verify` and cannot be signed off.
  - **Low confidence:** May appear only with hedged narration wording (e.g., *"may reach…"*), and **never** as hard telemetry or HUD numbers. Popular myths may be used only when explicitly framed as myth-busting.
  - **Adversarial Check:** Before presenting 1a for sign-off, run an independent skeptical pass (e.g., a separate reviewer subagent) instructed to try to **refute** each claim — hunting for outdated figures, popular myths, misattributed sources, and over-generalization from one study. Record each verdict (`Holds` / `Weakened` / `Refuted`) in the table and downgrade, hedge, or cut accordingly.
  - **Downstream:** Stage 2 narration, callouts, and telemetry may only use claims marked `Use` or `Hedge`, with matching wording. The post-implementation review checks the shipped episode against this table.
- **Lightweight `preview.html` Scope (Context-Safe):**
  - **Start from `preview-base.html`:** Every `preview.html` begins as a copy of [`plans/FUTURE_EPISODES/preview-base.html`](plans/FUTURE_EPISODES/preview-base.html) and keeps its frame, HUD zones, and controls. Do not use other episodes' previews as references.
  - Focus ONLY on **composition, color palette, 4-chapter keyframe progression (`1–4` switcher), basic X-Ray (`X`) organ/shell layout, and HUD/telemetry clearance zones**.
  - Use simple geometric silhouettes and minimal motion cues; do **NOT** duplicate production physics engines, large particle arrays, live oscilloscope shaders, or hotspot modal systems.
  - **Stage 1 Reading Rules (Context-Safe, by Sub-Step):**
    - **Never** read `ts/render/episodes.ts`, `ts/render/divers.ts`, or other episodes' `preview.html` files as templates during Stage 1 (the sole exception is refreshing `preview-base.html` below, with the user's go-ahead), and **never** bulk-scan `plans/IMPLEMENTED_EPISODES/`.
    - **In `1a`:** Copy `DESIGN_TEMPLATE.md` for structure. If a reference `DESIGN.md` is needed for scientific rigor or storytelling tone, read only the **three pinned exemplars**: `episode-20-sailfish` (new-template pack hunt & high-speed replay), `episode-19-scalloped-hammerhead` (`0 → 800 m` deep thermal physiology, replay-exempt), and `episode-15-giant-cuttlefish` (sunlit reef & hypnotic chromatophore signaling).
    - **In `1b`:** Start strictly from `preview-base.html`.
    - **In `1c`:** Do targeted lookups of shared registries and types (`ts/atlasMap.ts` pins/clusters, `ts/render/hudLayout.ts` pill/exclusion types, `ts/chatContext.ts` & `ts/types.ts` IDs) so Part C cites verified signatures and Atlas cluster impacts.
- **`preview-base.html` — Neutral Starter Preview (Lean, Truthful, Explanatory):**
  - **Lean:** `~150 lines` max, one standalone file, no dependencies. Contains only the shared frame — never species content.
  - **Truthful:** Every scene value (viewport frame, top bar and Story Dock positions, live-HUD clearance (top inset, Story card inset, side-card / FAB / Tier 4 rect exclusions, per `canvas-callouts-spec.md` §2), ocean depth gradient, bundled fonts, pill style, canonical organ colors) is extracted **once** from production code and cites its source file. Before first use it is validated by a side-by-side screenshot against the live app at `1280×800` and `390×844`; record the date and result in the file's header comment.
  - **Explanatory:** Demonstrates the essential elements and behaviors every preview needs: `1–4` chapter switching with a visible chapter label, `D` cycling ocean depth zones (`sunlit` / `twilight` / `abyssal`, or per-chapter `ZONES` array — no fake sun in dark zones), `X` toggling the 5-layer Radiographic X-Ray (glass shell + cyan rim, skeleton, organs in canonical colors, upright museum pills with leaders and anti-overlap), `Z` toggling a labeled exclusion-zone overlay, `M` toggling the mobile frame, ambient motion driven by a continuous time value so the scene never freezes, and the three dimensional-rendering tiers (`rules/standards/dimensional-rendering-spec.md`): a Tier A placeholder hero, a Tier B group with back/front layering, a Tier C hazed background object, plus the water depth gradient, light shafts, and waterline reflection band.
  - **Neutral:** Uses a deliberately generic placeholder fish so no species identity, palette, or composition is copied between episodes.
  - **Lifecycle:** If it does not exist yet, build it at the start of the first 1b that needs it, validate it, and present it to the user before building that episode's preview. If production's frame, HUD, or X-Ray grammar changes, update `preview-base.html` in the same change.
- **FORBIDDEN during Stage 1:** Do **NOT** modify `ts/`, `tests/`, `audio/narration/`, `index.html`, `styles.css`, `REQUIREMENTS.md`, or `plans/IMPLEMENTED_EPISODES/`, and do **NOT** generate narration WAVs.
- **Decision Log (Required in `DESIGN.md`, all sub-steps):** Record each settled decision in one line (date, gate, decision, rejected alternatives, why). Read the log first when resuming work. Reopen a logged decision only if the user does, or if new evidence (e.g., an adversarial verdict) contradicts it — then flag it to the user; never change it silently.
- **HARD STOP:** After each sub-step, present its outputs to the user and **stop**. Wait for explicit sign-off before the next sub-step, and do nothing in Stage 2 until the 1c spec is approved.

### Sign-Off Rules (All Gates, Episodes & Fixes)
- **Canonical phrases:** *"Concept approved"* (1a) · *"Storyboard approved"* (1b) · *"Spec approved"* (completes 1c / Phase 1 Ideation) · *"Implement `<slug>`"* or *"Go ahead and build this"* (starts Stage 2 / Phase 2 Implementation; *"Spec approved, implement it"* runs the 1c commit first and then starts Stage 2) · *"Verified, archive it"* (archival). For fixes: *"Fix spec approved"* (implement) · *"Verified, archive the fix"* (archival).
- **Meaning over exact wording:** Any message that clearly approves a named gate counts. If an approval is ambiguous about which gate it covers (e.g., *"looks good"*), ask one short question — *"Is that sign-off for 1a?"* — before proceeding.
- **No gate-jumping:** An approval covers only the current gate. *"Approved, build it"* during 1a does not skip 1b and 1c unless the user explicitly says to skip them.
- **Record it:** Log every sign-off in `DESIGN.md`'s Sign-Off Log with the date and the user's words; note any choices it settled in the Decision Log.
- **Local checkpoint commits (`1b`, `1c`, `Stage 2`):** Commit locally (no separate approval needed; pushing still always requires the user's explicit OK) at three clean boundaries:
  1. After **1b** sign-off (`<slug>: 1b approved`) — restore point before 1c.
  2. After **1c** sign-off (`<slug>: 1c approved`) — locks the finalized Phase 1 contract before any Phase 2 code.
  3. After **Stage 2** passes Mandatory Pre-Ship Verification (`<slug>: stage 2 implemented`) — ensures `/audit-me` and `/grill-this` inspect a clean committed tree.

### Stage 2 — Production Implementation (`[Approved]` → `[Implemented]`)
- **Trigger:** ONLY after Phase 1 (`1c`) is signed off and committed, and the user gives a clear go-ahead to commence Phase 2 (e.g., *"Implement `<slug>`"*, *"Go ahead and build this in the app"*, or combined *"Spec approved, implement it"*).
- **Actions:** Implement in `ts/`, `tests/`, `audio/narration/`, update `REQUIREMENTS.md`, mark the item `[Implemented]` in `plans/FUTURE_EPISODES/ideas.md`, run Mandatory Pre-Ship Verification, and create the `<slug>: stage 2 implemented` local checkpoint commit.
- **No Auto-Archival:** The design folder **stays in `plans/FUTURE_EPISODES/<slug>/`** after implementation while post-implementation testing and validation take place. Do **NOT** move it to `plans/IMPLEMENTED_EPISODES/` as part of implementation.

### Archival Gate — (`[Implemented]` → archived in `plans/IMPLEMENTED_EPISODES/`)
- **Prerequisites:** All recorded in `DESIGN.md` Part D (Verification & Archival Record):
  1. All Mandatory Pre-Ship Verification has passed (typecheck, build, full test suite, and live browser verification).
  2. Post-implementation review has been run on a clean committed tree (if uncommitted files exist, warn and wait for user approval or cleanup first): the `audit-me` skill (`/audit-me plans/FUTURE_EPISODES/<slug> <base-branch> <live-url>`) and the `grill-this` skill (`/grill-this <base-branch>`), with every Must-Fix finding resolved.
  3. The shipped narration, callouts, and telemetry match the Science Claims Table.
  4. Every Standards Compliance checkbox is ticked (or marked `N/A` with a reason).
- **Trigger:** ONLY after the user and agent **explicitly agree** to archive (e.g., *"Verified, archive it"*). Completing implementation or passing tests is never by itself approval to archive.
- **Actions:** Move `plans/FUTURE_EPISODES/<slug>/` to `plans/IMPLEMENTED_EPISODES/<slug>/` and move the item's entry from `plans/FUTURE_EPISODES/ideas.md` to `plans/IMPLEMENTED_EPISODES/ideas.md`.

---

## Fixes Workflow (`plans/fixes/` → `plans/fixed/`)

Fixes, targeted platform improvements, and standards retrofits on existing episodes follow a lean lifecycle separate from `FUTURE_EPISODES/` releases:
- **Active Fix Spec:** Start `plans/fixes/<id>/DESIGN.md` from [`plans/fixes/FIX_TEMPLATE.md`](plans/fixes/FIX_TEMPLATE.md) (`Status: Exploring`) and declare its track (`Track A — UI / Routing / State`, `Track B — Visual / Simulation / Retrofit`, or `Both`). Do not modify production code until the spec is approved (*"Fix spec approved"*; see Sign-Off Rules).
- **Two-Track Pre-Code Checklists (Required in `DESIGN.md`; mark an inapplicable track `N/A — <reason>`):**
  - **Track A — UI, Routing & State:**
    1. **Omitted vs. Explicit Inputs (Tri-State):** When an optional flag/parameter is omitted (`null`), preserve existing user state (`localStorage`, active toggles) rather than overwriting it with a default `false`.
    2. **Idempotency & Re-Entry:** When an action, route, or `popstate` fires for the *already active* experience, preserve in-flight state (chapter, simulation progress) instead of resetting.
    3. **History & Focus Hygiene:** Overlay/subsidiary transitions must avoid flooding browser history and clear focus from newly hidden elements.
  - **Track B — Visual, Simulation & Standards Retrofit:**
    1. **Binding `rules/standards/*.md` invariants:** Address every touched standard ($C^0$ seam continuity, narration headroom, `state.time` ambient motion, live-HUD pill clearance via `exclusions`, Tier A/B/C dimensional rendering & crowd sprite caching, X-Ray skin fade).
    2. **Science Claims:** Any added or modified narration, callout, or telemetry numbers must cite verified sources (and match the episode's Science Claims Table where present).
- **Local Checkpoint & Review:** Once `npm run typecheck && npm run build && npm test` and browser checks pass, create a local checkpoint commit (`fix(<id>): implemented` — no push without explicit OK) and run `/grill-this <base-branch>` (plus `/audit-me` for substantial visual/UX changes) on the clean tree, resolving all Must-Fix findings.
- **No Auto-Archival & Explicit Archival Gate:** Keep the folder in `plans/fixes/<id>/` during validation. Move `plans/fixes/<id>/` to `plans/fixed/<id>/` **only** after validation and review are complete and the user explicitly agrees (*"Verified, archive the fix"*).

---

## Directory Separation (`plans/` vs `rules/`)
- **`rules/standards/`**: Common expectations, invariants, and technical standards for the entire DeepForagers application.
- **`plans/`**: Solely for feature plans, episode designs, fixes, and implementation/refactoring roadmaps (`FUTURE_EPISODES/`, `IMPLEMENTED_EPISODES/`, `fixes/`, `fixed/`, etc.).

## Technical Standards (`rules/standards/`)

Before designing, implementing, or modifying any **Hero Diver**, **Rare Ocean Episode**, **Radiographic X-Ray**, **on-canvas callout/telemetry**, or **narration/animation timeline** in DeepForagers, **always list, read, and strictly follow every active standard in `rules/standards/`**:

- **`rules/standards/x-ray-spec.md`** — 5-layer Radiographic Glass X-Ray visual & anatomical language (never opaque FLIR; translucent cyan glass shell + articulated skeleton/internal structure + canonical organ colors + upright museum pills).
- **`rules/standards/canvas-callouts-spec.md`** — 4-tier on-canvas messaging hierarchy, bundled fonts (`Nunito`/`Outfit`), live-HUD exclusion (measured top/bottom insets and card/FAB obstacles via the shared `layoutXrayOrganPills()`), Tier 4 cards as rect exclusions, and deterministic vertical anti-overlap.
- **`rules/standards/episode-pacing-and-continuity-spec.md`** — Universal narration headroom (`≥ 1.5 s` hard floor everywhere; `≥ 3.0 s` target for new/widened episodes via `EPISODE_STORY_CLOCKS`, with no artificial upper duration cap), `state.time`-driven continuous living/ambient motion so boundary holds never freeze the ocean, fluid completion with and without voice, and $C^0$ continuity across all chapter boundaries (zero position, pitch, or morph blips).
- **`rules/standards/episode-platform-and-ux-spec.md`** — Mandatory platform & UX for every episode: progress rail and 4-step chapter stepper (`1–4` jumping), once-only completion with triple chime and summary modal, real-world Atlas geo-pin, Story Dock → Story Archive → Gemini Dive Story Log, Gemini context and 3 starter chips, keyboard/controls parity, 12 chapter-synced spotlights, and 3–4 clickable targets with fact cards.
- **`rules/standards/high-speed-replay-spec.md`** — Forensic two-pass replay standard for ballistic/sub-half-second skills (`< ~0.5 s`): always show the unfiltered `1.0×` Real-Speed action first (motion-blur + aftermath beat), then `↺ Rewind` (`u: 1 → 0` + cyan flash), then `↺ Slow-Mo Replay` using one shared zero-buffer pure `evaluate<Action>(strikeU)` evaluator.
- **`rules/standards/dimensional-rendering-spec.md`** — Depth & form for natural (non-X-Ray) rendering: three treatment tiers (A Hero: form/countershading shading, highlight + rim light, body-wrapping markings, near/far appendages, eye specular, transmitted light; B Supporting actors: shading + back/front group layering; C Background: flat 2D allowed only with depth haze), a water column with depth gradient, light shafts and waterline reflection band, one consistent light source, readability-first contrast, X-Ray-compatible fading, and cached sprites for crowds. Applies to new episodes/divers, storyboards and previews, and any renderer that is modified.

> **Living Directory Rule:** Treat `rules/standards/` as the single source of truth. Any new `*.md` standard added to `rules/standards/` — or any breaking API change to an existing standard — is automatically binding and must update `AGENTS.md`, `plans/FUTURE_EPISODES/DESIGN_TEMPLATE.md`, and any active template-era `plans/FUTURE_EPISODES/*/DESIGN.md` in the same change (enforced by `tests/standards-sync.test.ts`).

## Mandatory Pre-Ship Verification
- Run `npm run typecheck && npm run build && npm test` and verify all suites pass (including `tests/narration.test.ts` headroom & voice-fluidity checks, `tests/simulation.test.ts` continuity & pill-layout invariants, and `tests/standards-sync.test.ts` spec/template alignment).
- **Browser-Level Verification (UI / Routing / State Changes):** Whenever a change touches DOM wiring, routing, `localStorage`, `popstate`, or keyboard navigation, run a live browser check (or E2E smoke script) verifying deep links, `Esc` hierarchy, Back/Forward state preservation, and zero console/page errors before review or archival.
