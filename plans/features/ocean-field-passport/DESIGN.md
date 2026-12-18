# Feature Spec: Ocean Field Passport & Quiz Loop (`ocean-field-passport`)

> **How to use:** `Status: Implementation Ready`. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits the spec locally (`spec(ocean-field-passport): approved`), then stops. Do not modify production code until *"Start implementation"* (Phase 2a). Keep in the active folder after implementation until verified and explicitly archived (*"Verified, archive it"* → move to `plans/features/shipped/ocean-field-passport/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-17 | *"spec approved."* — Pilot-first (`penguin` / Emperor Penguin) before 31-episode rollout |
| 2a — Build & Polish | Done | 2026-12-18 | Initial build + morning UI polish complete; moving to `/verify-build` |
| 2b — Checkpoint & Review | PASS | 2026-12-18 | Commit (`feat(ocean-field-passport): implemented`): `198312a` |
| Archived | Pending | | |

- **Track:** `Track A — UI / Routing / State` *(Track B: `N/A — DOM/modal UI, static quiz data, and localStorage state only; zero changes to episode canvas rendering, physics, narration WAVs, or soundscape`)*

## Decision Log
- `2026-12-17` (Ideation): **One stamp per episode, no per-animal medals.** Watching an episode awards a Base Stamp; the 10-question end-of-episode quiz upgrades that episode's stamp to Bronze / Silver / Gold. Animal-card quizzes are lightweight learning quizzes only (no separate medal track) to keep the Passport uncluttered.
- `2026-12-17` (Ideation): **Compact `#fact-popup` preserved; bottom-left quiz icon.** `#btn-fact-quiz` sits at the bottom-left of `#fact-popup`, mirroring `#btn-fact-kame` (bottom-right) and avoiding `#btn-close-fact` (top-right). Clicking it opens a spacious Gemini-style Quiz Modal.
- `2026-12-17` (Ideation): **10 uniform questions per episode, statically authored & science-verified.** Questions are grounded in verified episode/species copy (`ts/divers.ts`, `ts/episodeData.ts`, `ts/episodeFeatureFacts.ts`) so they are instant, offline-safe, and factually accurate; Gemini is reserved for post-answer Kame Q&A.
- `2026-12-17` (Ideation): **Post-answer Kame push-to-talk + text, capped at 2 turns/question.** Kame is locked until the user commits to a multiple-choice answer, then unlocks for up to `2` turns per question with a persistent "Next Question" button.
- `2026-12-17` (Ideation): **1-episode pilot first (`penguin` — Emperor Penguin).** Build and verify the full Passport + Quiz + Kame loop on Emperor Penguin before rolling out quiz banks to the remaining 31 experiences.
- `2026-12-17` (Spec Update): **Anytime/anywhere Passport access, Kame issuer branding, and paginated booklet.** Added in-episode top-right HUD Passport icon (`P` shortcut, pauses dive while open), Kame header medallion + non-overlapping footer `"CERTIFIED BY KAME"` seal, and fixed-size paginated stamp pages (`8`/page desktop, `4`/page mobile) with CSS page-turn animation.
- `2026-12-18` (Design Update): **Full-color flat-vector stamp artwork & 5-tier medal seals (no monochrome silhouettes).** Every one of the 32 expedition stamps uses a full-color, cute flat-vector creature illustration (matching the Emperor Penguin & Sperm Whale progression mockups) inside a double-ring passport seal (`Undiscovered` dashed silhouette; `Watched` deep teal-navy double ring `LOGGED • <maxDepth>m`; `Bronze` copper double ring + side stars `BRONZE • <score>/10`; `Silver` cool metallic silver-blue double ring + side stars `SILVER • <score>/10`; `Gold` gold foil seal with laurel/sparkle ring `GOLD • <score>/10`) with curved species name on top and tier/score on the bottom — never `diverSilhouetteSvg()` monochrome silhouettes for earned stamps.
- `2026-12-18` (Design Update): **Earned-only stamps, dynamic `<` / `>` pagination, and top stamp info panel.** Show only earned stamps (plus 1 sample mockup stamp when 0 are earned, instead of 31 `"?"` placeholders). Pages are created dynamically (`Math.max(1, Math.ceil(earnedCount / pageSize))`, e.g., 10 stamps = 8 on Page 1 + 2 on Page 2) with simple `<` and `>` controls at the bottom. Clicking an earned stamp opens a small transparent top info panel showing last score, a **Redo Exam** (or **Take Quiz**) button, and a top-right `×` dismiss (`Esc` closes this top panel first before closing the Passport).
- `2026-12-18` (Design Update): **Quiz Modal uses `#gemini-drawer` styling, fixed height, `×`-only close, and real `#gemini-drawer` Q&A handoff.** `#quiz-modal` shares Gemini panel styling with a fixed height (no layout jumping between questions) and closes **only** via its top-right `×` (never `Esc` or backdrop click, protecting mid-quiz progress). A bottom-left circular Kame icon (locked/hidden until the user picks an answer) opens `#gemini-drawer` at bottom-right with the question, choices, and green `✓` on the correct answer seeded into local chat history (`chatHistoryStore.ts`) with no 2-turn cap; closing `#gemini-drawer` (`×` or `Esc`) returns directly to `#quiz-modal`.
- `2026-12-18` (Design Update): **Far-right User / Explorer top-bar menu.** Swap `#btn-settings` left and place a single **User / Explorer** menu button at the far right of the top bar (replacing the standalone `#btn-guide` slot). Clicking opens a popup menu with **Field Guide** (`F`), **Ocean Passport** (`P`), and a future Explorer Profile placeholder.
- `2026-12-18` (Phase 2a Polish): **Pre-generated duotone ink/foil stamp PNGs without baked-in scores (`icons/stamps/<id>-<tier>.png`).** Replaced dynamic SVG stamp artwork for `penguin` (`watched` teal ink, `bronze` copper ink, `silver` slate-silver ink, `gold` golden-yellow foil) with tightly cropped 256×256 single-color ink/foil PNGs, added transparent-alpha `certified-by-kame.png` ink seal, `kame-medallion.png`, stitched passport border, folder-style tabs, and teal header progress pill. Remaining 31 animals use SVG fallback until batch-generated.
- `2026-12-18` (Phase 2a Final Polish): **3D coin-flip stamp back face, light Quiz card, formatted Chat Q&A, unified Explorer menus, uniform coral-red `×` close buttons, and `?test=true` per-stamp tier preview.** Clicking an achieved stamp flips it 180° in 3D to a light Gemini-card back face (last/best score, **Redo Exam**, `×` dismiss; no Passport height resize). `#quiz-modal` uses the light Gemini-chat card palette and `#127d91` header pills. Quiz-to-Chat Q&A cards render `Question:` + blank line + `1`–`4` numbered choices (green circle on correct) + blank line + explanation. Landing page adds `#btn-landing-explorer` popover (`Ocean Passport · P`, `Keyboard Shortcuts · ?`, `Explorer Profile · Coming soon`), and Dive HUD nests `#btn-settings` inside `#explorer-menu-popover`. All modal/drawer/coin `×` close buttons share `#e14d58` / `#ffffff`. In `?test=true`, clicking any stamp + a tier swatch (`Watched`, `Bronze`, `Silver`, `Gold`, `Reset`) previews that stamp tier live without mutating `localStorage`.

## 1. Problem & Goal
DeepForagers has 32 rich ocean experiences (`8` Foraging Heroes + `24` Deep-Sea Stories), but once a user finishes watching a dive or clicks an animal card (`#fact-popup`), there is no persistent sense of collection, mastery, or active recall across sessions.

**Goal:** Turn the 32 experiences into a connected ocean exploration loop via:
1. **Ocean Field Passport** (`localStorage`-persisted): tracks `%` of expeditions completed, awards a **Base Stamp** on episode completion, upgrades each episode stamp to **Bronze (`6–7/10`) / Silver (`8–9/10`) / Gold (`10/10`)** via an end-of-episode quiz (unlimited retakes, best tier kept), collects **Species Stickers** when clicking `#fact-popup` targets, and surfaces **cross-episode ecosystem links** (e.g., *Emperor Penguin* ↔ *Antarctic Orca* ↔ *Brinicle*).
2. **Animal-Card Learning Quiz**: a bottom-left `#btn-fact-quiz` icon on `#fact-popup` that opens a spacious Quiz Modal for curiosity-driven multiple-choice questions + post-answer Kame conversation (no separate medal clutter).
3. **10-Question End-of-Episode Quiz**: launched from the episode completion flow or Passport, with a running scoreboard, Bronze/Silver/Gold stamp upgrade animation, and post-answer Kame conversation (`2` turns/question max).

**Pilot Scope:** Ship the full Passport UI + persistence + both quiz modals wired end-to-end for **`penguin` (Emperor Penguin)** first; remaining 31 episodes still earn Base Stamps on watch and Species Stickers on `#fact-popup` click, with their 10-question quiz banks added in a follow-up rollout.

## 2. Proposed Design & Files Touched
- **New — `ts/passportStore.ts`:**
  - `localStorage` persistence (matching `ts/chatHistoryStore.ts` safety patterns: try/catch, schema version, safe defaults).
  - Tracks per-episode `{ visited: boolean, lastScore: number | null, bestScore: number | null, medal: 'none' | 'bronze' | 'silver' | 'gold', updatedAt: number }` and `spottedSpecies: string[]`.
  - Pure helpers: `computeMedal(score, total)` (`>= 10/10` gold, `>= 8/10` silver, `>= 6/10` bronze, else `none`), `recordEpisodeVisit(id)`, `recordEpisodeQuizScore(id, score, total)`, `recordSpeciesSpotted(key)`, `getPassportSummary()`.
- **New — `ts/quizData.ts`:**
  - Typed `QuizQuestion` (`id`, `prompt`, `options: readonly [string, string, string, string]`, `correctIndex: 0 | 1 | 2 | 3`, `explanation: string`, `kameContext: string`).
  - Pilot data for `penguin`:
    - `EPISODE_QUIZZES.penguin`: 10 science-verified multiple-choice questions grounded in `DIVER_SPECS.penguin` and Antarctic episode facts.
    - `ANIMAL_LEARNING_QUIZZES`: short learning quizzes for `penguin` clickable targets (`Emperor Penguin`, `Weddell Seal`, `Crabeater Seal`, `Antarctic Orca` / `Antarctic Krill`).
- **New — `ts/ui/passportModal.ts`:**
  - Renders **Kame’s Ocean Field Passport** modal: deep-navy header with Kame's explorer medallion (*"Issued by Chief Explorer Kame"*), live progress pill (`X / 32 Expeditions` + Gold/Silver/Bronze tally), and dotted passport paper body with two tabs (`Expedition Stamps (32)` and `Species Stickers`).
  - **Earned-only dynamic pagination:** Display only achieved stamps (when `0` stamps are earned, show `1` sample mockup stamp + an *"Explore dives on Atlas"* link — never 31 `"?"` slots). Pages exist only when earned stamps overflow (`pageSize = 8` on desktop `4×2`, `4` on mobile `2×2`; e.g., `10` stamps → `8` on Page 1, `2` on Page 2), navigated by simple `<` and `>` buttons at the bottom (`←`/`→` keys + CSS page-turn transition, respecting `prefers-reduced-motion`).
  - **Dedicated footer row** below the stamp grid holding the `<` / `>` pagination controls (left/center) and the `"CERTIFIED BY KAME"` ink seal (right) so the seal never overlaps any stamp.
  - **5-Tier Stamp Visual Spec (all 32 animals):** Full-color cute flat-vector creature illustration centered inside a double-ring seal (not monochrome `diverSilhouetteSvg()` silhouettes), curved species name on top, curved status/score on bottom: `Watched` (teal-navy `LOGGED • <depth>`), `Bronze` (copper double ring + stars), `Silver` (metallic silver-blue double ring + stars), `Gold` (gold foil + laurel/sparkle ring), plus `1` sample mockup when empty.
  - **Stamp click → Transparent top info panel:** Clicking an achieved stamp opens a small transparent overlay panel at the top of the Passport showing the **last score** (or `"Watched • Not quizzed yet"`), a **Redo Exam** (or **Take Quiz**) button, and a top-right `×` dismiss button. Pressing `Esc` or clicking `×` closes only this top panel first (leaving the Passport open). `Species Stickers` tab shows `#fact-popup` wildlife + ecosystem links.
- **New — `ts/ui/quizModal.ts`:**
  - Uses `#gemini-drawer` visual styling with a **fixed standard height** (internal scroll when needed, zero vertical jerking between questions).
  - Closes **only** via its top-right `×` button — **`Esc` and backdrop clicks are intentionally ignored** on `#quiz-modal` so accidental clicks never wipe quiz progress.
  - Displays question progress (`1 / 10` or `1 / 3`), running scoreboard, 4 multiple-choice buttons, instant answer feedback + explanation, and persistent **Next Question** / **Finish** button.
  - **Bottom-left circular Kame coin** (locked/hidden until an answer is chosen on the current question): clicking it opens the real **`#gemini-drawer`** at bottom-right with the question, all answer options, and a green `✓` on the correct answer pre-seeded into local chat history (`ts/chatHistoryStore.ts`) so the user can ask normal follow-up Q&A. Closing `#gemini-drawer` (`×` or `Esc`) returns directly to `#quiz-modal` with focus restored.
  - On Episode Quiz finish, shows score, medal earned (`Bronze` / `Silver` / `Gold`), and Passport stamp upgrade feedback.
- **Modified — `index.html` & `styles.css`:**
  - Top bar: swap `#btn-settings` left and place the **User / Explorer** menu button (`#btn-explorer-menu`) at the **far right** (replacing `#btn-guide` in that slot), opening a popup menu with **Field Guide** (`F`), **Ocean Passport** (`P`), and a future user/profile placeholder. Keep `#btn-passport` in `.atlas-toolbar-right` as well.
  - Add `#passport-modal` and `#quiz-modal` containers, `#btn-fact-quiz` at bottom-left of `#fact-popup` (mirroring `#btn-fact-kame`), and "Take Episode Quiz" / "View Passport" in the episode completion modal.
- **Modified — `ts/app.ts`, `ts/ui/controllers.ts`, `ts/ui/chatHistoryUi.ts`:**
  - Record `recordEpisodeVisit` on episode completion and `recordSpeciesSpotted` when `#fact-popup` opens.
  - Toggle `#btn-fact-quiz` visibility based on whether the active target has a learning quiz.
  - Wire `#btn-passport`, `#btn-fact-quiz`, completion-modal quiz button, `Esc` close, and focus restoration.
- **New Tests — `tests/passportStore.test.ts`, `tests/quizData.test.ts`:**
  - Unit tests for medal thresholds, best-score preservation (never downgrading Gold → Bronze on retake), tri-state/corrupt-storage resilience, and `quizData` structural/science-integrity invariants (10 questions for `penguin`, 4 options each, valid `correctIndex`, non-empty `explanation`).

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** `passportStore` reads/merges existing `localStorage` state without resetting unvisited/omitted fields; retaking a quiz with a lower score preserves the higher `bestScore` and `medal`.
- [x] **Idempotency & Re-Entry:** Re-opening `#passport-modal` or re-completing an already-visited episode is idempotent (`visited` stays `true`, no duplicate species stickers). Opening `#quiz-modal` pauses/does not reset in-flight episode chapter state.
- [x] **History & Focus Hygiene:** `#passport-modal`, `#quiz-modal`, and the Explorer popup menu do **not** push browser history entries. `Esc` closes the Explorer popup menu or Passport top stamp-info panel first, then `#passport-modal`; `#gemini-drawer` opened from `#quiz-modal` closes on `×` or `Esc` and returns focus to `#quiz-modal`; `#quiz-modal` itself closes **only** via top-right `×` (never `Esc` or backdrop click) and restores focus to the triggering button, never leaving focus inside `.hidden`.
- [x] **Panel-Swap Consistency:** `#btn-fact-quiz` on `#fact-popup` mirrors `#btn-fact-kame` (bottom-left vs. bottom-right); `#quiz-modal` matches the expanded Gemini drawer surface tone, rounded corners, and `z-index` layering.

### Track B — Visual, Simulation & Standards Retrofit
- `N/A — No changes to episode canvas rendering, physics, narration WAVs, or soundscape.`

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS (`532/532`) | 2026-12-18 | `80` suites, `0` failed |
| Live browser check (`1280×800` & `390×844`; Passport, `#btn-fact-quiz`, 10-Q quiz, Kame 2-turn cap, `Esc`) | PASS | 2026-12-18 | `npm run test:ui` (`46/46`, `UI_SMOKE_SUMMARY` `44/44`) + live `:8129` walk |
| Local checkpoint commit (`feat(ocean-field-passport): implemented`) | `198312a` | 2026-12-18 | Clean git tree before review |
| `/check-code 20261217 plans/features/ocean-field-passport` | PASS | 2026-12-18 | Reviewed `198312a`; Must-Fix: `0`; deferred: none |
| `/check-ui plans/features/ocean-field-passport 20261217 http://127.0.0.1:8129` | PASS | 2026-12-18 | `T1`–`T8` PASS (`0` Must-Fix; Should-Fix: `#quiz-modal` header title/pill overlap on long/mobile titles, `#gemini-drawer` initial scroll clip on `Question:`, headless webview rAF `79.6%`/`0.6%` throttling with `maxMs 99.9`) |
