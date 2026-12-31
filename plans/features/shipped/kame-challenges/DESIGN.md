# Feature Spec: Kame Challenges (`kame-challenges`)

> **How to use:** Copy to `plans/features/<id>/DESIGN.md` with `Status: Exploring`. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits the spec locally (`spec(<id>): approved`), then stops. Do not modify production code until *"Start implementation"* (Phase 2a). Keep in the active folder after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/features/shipped/<id>/`).

**Status:** Implemented

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-19 | *"spec approved"* — ready for Phase 2a |
| 2a — Build & Polish | Approved for review | 2026-12-30 | User: "1 — Start /verify-build" after the live preview handoff. Build started with `/build 3 kame-challenges`. |
| 2b — Checkpoint & Review | PASS | 2026-12-31 | Codex builder. Checkpoint 6765e1f1. Code review passed and the UI overlap fix was re-checked at 4b9cfc7d. Full suites passed at 99b220e4. |
| Archived | Implemented | 2026-12-31 | User: “1” in response to “Type 1 if you want to archive it and run `/ship-build`.” |

- **Track:** `Track A — UI / State / Local Persistence / Passport` *(Track B: `N/A — no simulation physics, creature rendering, or narration audio changes`)*
- **Decision Log:**
  - `2026-12-19` · Ideation · Rename "Mini Field Missions" → **`Kame Challenges`** · More playful and immediately exciting for kids.
  - `2026-12-19` · Ideation · **Surprise intro flow:** When triggered on episode start, hide the HUD, softly pause animation, and show a **top-center animated Kame coin** (*"hey, I'm watching what you're doing :)"*) dancing playfully inside its coin. User can **click/ask** to peek or **dismiss** (dismiss → Kame leaves, HUD returns, animation resumes). Clicking reveals a **3-challenge card** with **`Accept`** and **`Dismiss`** (either closes the card, restores HUD, and resumes animation). If **accepted**, the Kame coin docks **beside/below the top-center zone pill**. · Rejected: permanent always-on checklist box (adds HUD clutter & "homework" feel).
  - `2026-12-19` · Ideation · **Pacing & Settings:** Add a **`Kame Challenges`** ON/OFF toggle in Settings (`localStorage` persisted; OFF = never appears). When ON, never trigger on the **1st episode of a session**; appear on the **2nd episode or later**, **max once per session**. Skip episodes that already earned the Kame micro-stamp, and skip launches with explicit `?hud=0` URL overrides (`expressive-routes`). · Rejected: pure RNG on every dive (frustrating if a kid replays chasing a stamp; overwhelming on first dive).
  - `2026-12-19` · Ideation · **3-Challenge Hybrid Recipe (Goldilocks rule: *"3 is good. 4 is too much. 2 is too little"*):** (1) Tap a specific sea creature (`#fact-popup`), (2) Flip X-Ray (`X`) or jump chapters, (3) Ask Kame 1 question — **auto-swapping #3** to a guaranteed local action (e.g. Slow-Mo Replay, 2nd creature tap, or Story Log/Quiz) when Gemini/voice is offline or disabled. Works across all 32 experiences on Day 1 from existing metadata, with optional bespoke copy later.
  - `2026-12-19` · Ideation · **Live feedback & status view:** Each completed challenge triggers a **2-second silly Kame animation** on the docked coin (with subtle chime/sparkle and `1/3` → `2/3` → `3/3` tick). Clicking the docked coin anytime or at episode end opens the status card showing completed vs. remaining challenges. Save partial progress (`1/3`, `2/3`) per episode in `localStorage`.
  - `2026-12-19` · Ideation · **Ocean Passport integration:** Add a **3rd tab** inside **Kame's Ocean Field Passport** right beside `Expedition Stamps (X)` and `Species Stickers (Y)`: **`<Kame icon> Challenges (Z)`**, displaying earned Kame micro-stamps and partial/completed challenge tiles.
  - `2026-12-20` · Spec Patch · Make the Kame Challenge intro **non-blocking** (no episode-start pause or HUD hide; animated coin pops in beside top-center `#zone-pill` and quietly tucks/fades away after `~10 s` if ignored, pausing only if the user clicks it to open the 3-challenge card). Simplify Challenge #1 to **"Tap any swimming sea creature to discover a fun fact"** across all 32 experiences (always completable, easier discovery). Fix eligibility to skip **only** `?hud=0` (not `?hud=1`) plus `?test=true`. Keep HUD visible during an accepted challenge with `#kame-challenge-coin` docked beside `#zone-pill` (tucked just below on narrow mobile) and registered in `layoutXrayOrganPills()` obstacles. Also fix `#settings-popover` naming, add `ts/ui/passportModal.ts`, and add Section 4 Verification table. *(User: "1. we are aligned here / 2. Option B / 3. yes to your reco for hud = 0 / 4. good point... ideally in the center, if not somewhere nearby / 5. yes")*
  - `2026-12-30` · Spec Patch · **Phone position of the coin:** `#zone-pill` is hidden on phones (`max-width: 768px` or `max-height: 600px`), so the coin cannot sit beside or below it there. Where it is hidden, the coin sits **centered, just below the bar with O₂ and heart rate** (`#mobile-telemetry-bar`); where that bar is missing too (phones held sideways), just below `.top-bar`. It keeps clear of the small panels and labels, and its tap area is at least `44×44 px`. Tablets and desktop stay as approved. Also: `styles.css` is now ten files in `styles/`. *(User: `"1"`, to "Type 1 if you want to add the phone position of Kame's coin and the new style file names to the `kame-challenges` spec, and merge it into the day branch `20261231`.")*
  - `2026-12-30` · Spec Patch · **Essential tests added:** the spec is older than the rule that a feature names them. *(User: "Yes 1 to the kame spec", to "Type 1 if you want to add these seven essential tests to the `kame-challenges` spec and merge it into the day branch `20261231`.")*
  - `2026-12-30` · UI review · Keep the phone coin centered and move its dismiss button to the clear side when a panel blocks its usual position (user: “A”). Defer the dialog inset and coin-art clipping (user: “Defer both and verify only the overlap fix”).

## 1. Problem & Goal
- Most experiences (`8` Foraging Heroes + `24` Deep-Sea Stories) are watched passively until the end quiz.
- Kids rarely discover optional interactive gems on their own (tapping hidden `#fact-popup` creatures, toggling X-Ray `X`, jumping chapters, asking Kame questions).
- **Kame Challenges** turns those *existing* mechanics into an optional, joyful 3-step surprise mini-quest led by Chief Explorer Kame — awarding a **micro-stamp** inside a dedicated **`<Kame icon> Challenges`** tab in the **Ocean Field Passport** — with zero changes to episode animation choreography.

## 2. Proposed Design & Files Touched

### A. Settings & Session Pacing (`ts/app/settings.ts`, `ts/kameChallenges.ts`)
- Add `kameChallengesEnabled: boolean` (default `true`) to persisted user settings + a **`Kame Challenges`** toggle row in `#settings-popover`.
- Pure session pacing module `ts/kameChallenges.ts`:
  - Tracks `episodesStartedThisSession: number` and `challengeOfferedThisSession: boolean` in memory.
  - Eligibility predicate `shouldOfferKameChallenge(ctx)`:
    - `ctx.settingEnabled === true`
    - `ctx.episodesStartedThisSession >= 2`
    - `!ctx.challengeOfferedThisSession`
    - `!ctx.alreadyCompletedForEpisode`
    - `!ctx.isCinemaHudOverride` (skip only explicit `?hud=0` Cinema Mode; keep `?hud=1` shared links eligible)
    - `!ctx.isTestMode` (skip surprise auto-invite under `?test=true`)
    - `!ctx.isHighlightsMode` (skip during Episode Highlights / Screensaver)
  - Persists per-episode state in `localStorage` (`kameChallengesStore`):
    ```ts
    export interface KameChallengeProgress {
      readonly experienceId: string;
      readonly accepted: boolean;
      readonly challenges: readonly KameChallengeItem[]; // length 3
      readonly completedIds: readonly string[];
      readonly stampAwardedAt?: string; // ISO date when 3/3 completed
    }
    ```

### B. Intro Dance, 3-Challenge Card & Docked HUD Coin (`index.html`, `styles/*.css`, `ts/kameChallenges.ts`)
- **Non-Blocking Intro State (HUD visible, animation/narration/soundscape running normally):**
  - Gently pops in `#kame-challenge-coin` beside top-center `#zone-pill` (on phones, where `#zone-pill` is hidden: centered just below `#mobile-telemetry-bar`, or below `.top-bar` where that bar is missing) with a playful idle dance — without hiding the HUD or interrupting playback.
  - If the user **ignores** it for `~10 s`, it quietly tucks/fades away with zero clicks required and marks `challengeOfferedThisSession = true`.
  - Clicking the coin pauses playback briefly to open `#kame-challenge-card` showing the **3 challenges** + **`Accept`** and **`Dismiss`** buttons; a subtle `×` / dismiss button on the coin also lets users skip immediately.
  - On **Dismiss** (either from coin or card): hide Kame UI, resume playback if paused, and mark `challengeOfferedThisSession = true`.
- **Active Accepted State (`HUD` visible, animation running):**
  - Keep the HUD visible so users can tap X-Ray, Chapters, Ask Kame, and Story Log.
  - Docks `#kame-challenge-coin` neatly **beside `#zone-pill` in top-center** (on phones, where `#zone-pill` is hidden: centered just below `#mobile-telemetry-bar`, or below `.top-bar` where that bar is missing) so it never obstructs `.brand-cluster`, `#zone-pill`, right-hand controls, telemetry gauge, Target/Expedition cards, or Story Dock; register `#kame-challenge-coin.getBoundingClientRect()` in `layoutXrayOrganPills()` obstacle rects (`rules/standards/canvas-callouts-spec.md`) so X-Ray organ pills stay clear.
  - Compact badge shows progress (`0/3`, `1/3`, `2/3`, `3/3`).
  - Whenever an eligible challenge completes: play a **2-second silly Kame animation** on the coin (bouncy wiggle/spin/sparkle burst + quiet positive chime respecting sound toggle, `prefers-reduced-motion` safe).
  - Clicking the docked coin anytime or at episode end opens `#kame-challenge-status-card` showing checkmarks for completed challenges and remaining items.
  - Hitting `3/3` awards the **Kame micro-stamp**, saves `stampAwardedAt` in `localStorage`, and triggers a tiny celebratory toast (*"Kame Challenge Complete! Micro-stamp added to your Passport."*).

### C. Hybrid 3-Challenge Generator & Event Hooks (`ts/kameChallenges.ts`, `ts/app.ts`)
- Always emits **exactly 3** deterministic, verifiable challenges per experience:
  1. **Creature Discovery:** *"Tap any swimming sea creature to discover a fun fact"* — completes when any clickable `#fact-popup` target in the current experience is tapped (100% completable across all 32 experiences and dive modes).
  2. **Exploration Control:** Toggle X-Ray (`X`) during the dive (or jump to another chapter if an experience lacks X-Ray).
  3. **Active Curiosity:** Ask Kame 1 question — **if `!isGeminiEnabled()` / offline**, automatically substitutes a guaranteed local action (*"Watch the Slow-Mo Replay"* / *"Tap 2 different sea creatures"* / *"Open the Dive Story Log"*).
- Wire lightweight event callbacks from existing handlers (`onFactPopupOpened`, `onXrayToggled`, `onChapterChanged`, `onKameQuestionSent`, `onReplayWatched`, `onStoryLogOpened`) — zero new episode-specific code required.

### D. Ocean Field Passport — 3rd Tab (`index.html`, `styles/*.css`, `ts/ui/passportWiring.ts`)
- Add a 3rd tab button inside **Kame's Ocean Field Passport** right beside `Expedition Stamps (0)` and `Species Stickers (1)`:
  - **`<cute Kame icon> Challenges (X)`** (`X` = number of earned Kame micro-stamps).
- Tab panel renders:
  - Earned **Kame micro-stamp cards** (experience title, date earned, 3 green checkmarks, `"Certified by Kame"` mini-seal).
  - Optional in-progress cards (`1/3` or `2/3`) showing remaining challenges and a quick **Resume / Launch** action.
  - Friendly empty state when `0` challenges completed yet (*"Start an expedition — Chief Explorer Kame may pop in with 3 quick challenges!"*).

### Exact Files Likely Touched
- `ts/kameChallenges.ts` *(new pure state, pacing, generator, and `localStorage` persistence module)*
- `ts/app/settings.ts` — add `kameChallengesEnabled` setting + UI binding.
- `ts/app.ts` — trigger non-blocking intro eligibility on episode start; hook lightweight event callbacks for the 6 existing user actions; pause/resume cleanly only when the user clicks the coin to open `#kame-challenge-card`; include `#kame-challenge-coin` in `layoutXrayOrganPills()` obstacle measurement.
- `ts/ui/passportWiring.ts`, `ts/ui/passportModal.ts` — wire and render the 3rd **`<Kame icon> Challenges (X)`** tab and earned/in-progress cards.
- `index.html`, `styles/*.css` (coin and cards: `02-top-bar-popovers.css`, phones: `06-field-guide-responsive.css` and `08-voice-landscape.css`, Passport tab: `09-passport-quiz.css`) — add `#kame-challenge-coin`, `#kame-challenge-card`, `#kame-challenge-status-card`, Settings toggle, Passport 3rd tab, top-center docked positioning, and 2-second silly animation (`@media (prefers-reduced-motion)` safe).
- `tests/kameChallenges.test.ts` *(new unit test)* — verify pacing rules (never 1st dive, max 1×/session, OFF toggle, skips `?hud=0` but NOT `?hud=1`, skips `?test=true`, skips completed), always-3 generator with offline fallback swap, partial-progress persistence, and `3/3` micro-stamp awarding.
- `REQUIREMENTS.md`, `README.md` — document Kame Challenges & Passport tab.

## Essential tests
- Kame never appears in the first episode of a session, and at most once per session (`unit`)
- With the setting off, Kame never appears, also after a reload (`browser`)
- Every episode gets exactly three challenges, and all three can be done without Gemini (`unit`)
- Ignoring the coin never pauses the episode. Opening the card pauses it, and closing the card lets it go on (`browser`)
- Progress such as 2 of 3 is still there after a reload (`browser`)
- The third challenge puts the stamp into the new Passport tab (`browser`)
- The coin covers nothing on desktop, tablet and phone, upright and sideways (`browser`)

## 3. Track Checklists

### Track A — UI, State, Persistence & Accessibility
- [x] **Non-Intrusive Pacing:** OFF in Settings = never appears; ON = non-blocking intro (never hides HUD or pauses playback on episode start, quietly tucks/fades after `~10 s` if ignored), never on 1st episode of session, max 1×/session, skipped on explicit `?hud=0` shares (not `?hud=1`), `?test=true`, and Episode Highlights.
- [x] **Clean Pause/Resume:** Playback pauses only when the user clicks the coin to open `#kame-challenge-card`; dismissing either the coin or card immediately resumes playback with zero stuck states.
- [x] **Docked Placement Safety:** Top-center coin docks beside `#zone-pill` (on phones, where `#zone-pill` is hidden: centered just below `#mobile-telemetry-bar`, or below `.top-bar` where that bar is missing), registered in `layoutXrayOrganPills()` obstacle rects, and verified clear of `.brand-cluster`, `#zone-pill`, telemetry gauge, Target/Expedition cards, Story Dock, and Fact Cards on `1280×720`, `834×1194`, `390×844`, and `844×390`; on phones also clear of the small panels and labels, with a tap area of at least `44×44 px`.
- [x] **Offline / No-Gemini Fairness:** Challenge #3 always swaps automatically to a guaranteed local action when Gemini/voice is disabled or offline so `3/3` is always achievable.
- [x] **Reduced Motion & Sound Respect:** 2-second silly Kame animation honors `prefers-reduced-motion: reduce`; celebratory chime honors the user's audio mute setting.
- [x] **Passport Parity:** Reuses the exact existing Passport tab bar and cream-paper card aesthetic from `Expedition Stamps` and `Species Stickers`.

## Also fixed

| Finding | Fix | Verification |
| :--- | :--- | :--- |
| UI M1. Manta Ray phone invite dismiss button overlaps the Speed panel. | Move the dismiss button to the clear side and keep the coin centered (4b9cfc7d). | Manta Ray at 390×844 and 360×640, plus desktop and sideways captures. The essential browser layout case covers both portrait sizes. |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| Phase 2a typecheck, build and selected local tests | PASS | 2026-12-30 | 395 tests across 27 of 61 unit files. The additional progress-store test passed separately. |
| Phase 2a Chromium Kame Challenges cases | PASS | 2026-12-30 | 5 cases. Checked `1280×720`, `1280×800`, `834×1194`, `390×844` and `844×390` for HUD clearance. |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-31 | At 99b220e4. 801 essential unit tests passed, 159 exhaustive unit tests passed, and all 61 essential Chromium browser tests passed. |
| Live browser check (desktop, tablet and portrait/landscape phones) | PASS | 2026-12-31 | Manta Ray re-check confirmed the corrected portrait placement at 390×844 and 360×640. |
| Local checkpoint commit (`feat(kame-challenges): implemented`) | Recorded | 2026-12-30 | Clean git tree before review. |
| `/check-code 20261231-feature plans/features/kame-challenges` | PASS | 2026-12-30 | By Antigravity (Gemini Helium (Medium)), adversary. Reviewed 6765e1f1, fixes verified at c1c73f07. Fixed M1, S1–S4, N1 and the new N2 image references. The two pre-existing Passport image references were outside the change. |
| `/check-code 1bff93dc plans/features/kame-challenges` | PASS | 2026-12-31 | Codex re-check of the placement diff at 4b9cfc7d. Existing scene panel geometry, centered coin, hit-target sizing, and resize/dismiss behavior checked. |
| `/check-ui plans/features/kame-challenges 20261231-feature http://localhost:41171` | PASS | 2026-12-31 | Reviewed 1bff93dc, fix verified at 99b220e4 (app built from 4b9cfc7d, dedicated Codex server). Fixed M1, deferred S1 and N1 as X.261230212616 and X.261230212617. Results: `.reports/shots/20261230-kame-challenges-check-ui/results.md`. |

## What this change can break

- **Stories:** none.
- **Elsewhere:** Shared HUD, route, story log, Settings, Passport and offline shell code used by all experiences.
- **Sound and smoothness:** yes. The coin plays a quiet discovery chime on challenge completion and animates in the HUD.

- Episode and Hero Diver launch, replay, route history, Atlas return and Ocean Reel eligibility.
- Pause ownership when opening or dismissing the invite, and keyboard focus across the new dialogs, Settings and Passport.
- The Settings switch and saved settings including older values. Challenge progress and the earned count after a reload.
- Canvas fact-card taps, the X-Ray button and shortcut, chapter changes, Ask Kame and the Dive Story Log.
- Coin clearance around top controls, telemetry, side cards and Story Dock at desktop, tablet and both phone orientations, including X-Ray organ pill placement.
- Passport tab navigation, launching partial challenges, and the layout of existing stamp and sticker tabs.
