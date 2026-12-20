# Feature Spec: Kame Challenges (`kame-challenges`)

> **How to use:** Copy to `plans/features/<id>/DESIGN.md` with `Status: Exploring`. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits the spec locally (`spec(<id>): approved`), then stops. Do not modify production code until *"Start implementation"* (Phase 2a). Keep in the active folder after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/features/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-19 | *"spec approved"* — ready for Phase 2a |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(kame-challenges): implemented`): |
| Archived | Pending | | |

- **Track:** `Track A — UI / State / Local Persistence / Passport` *(Track B: `N/A — no simulation physics, creature rendering, or narration audio changes`)*
- **Decision Log:**
  - `2026-12-19` · Ideation · Rename "Mini Field Missions" → **`Kame Challenges`** · More playful and immediately exciting for kids.
  - `2026-12-19` · Ideation · **Surprise intro flow:** When triggered on episode start, hide the HUD, softly pause animation, and show a **top-center animated Kame coin** (*"hey, I'm watching what you're doing :)"*) dancing playfully inside its coin. User can **click/ask** to peek or **dismiss** (dismiss → Kame leaves, HUD returns, animation resumes). Clicking reveals a **3-challenge card** with **`Accept`** and **`Dismiss`** (either closes the card, restores HUD, and resumes animation). If **accepted**, the Kame coin docks **beside/below the top-center zone pill**. · Rejected: permanent always-on checklist box (adds HUD clutter & "homework" feel).
  - `2026-12-19` · Ideation · **Pacing & Settings:** Add a **`Kame Challenges`** ON/OFF toggle in Settings (`localStorage` persisted; OFF = never appears). When ON, never trigger on the **1st episode of a session**; appear on the **2nd episode or later**, **max once per session**. Skip episodes that already earned the Kame micro-stamp, and skip launches with explicit `?hud=0` URL overrides (`expressive-routes`). · Rejected: pure RNG on every dive (frustrating if a kid replays chasing a stamp; overwhelming on first dive).
  - `2026-12-19` · Ideation · **3-Challenge Hybrid Recipe (Goldilocks rule: *"3 is good. 4 is too much. 2 is too little"*):** (1) Tap a specific sea creature (`#fact-popup`), (2) Flip X-Ray (`X`) or jump chapters, (3) Ask Kame 1 question — **auto-swapping #3** to a guaranteed local action (e.g. Slow-Mo Replay, 2nd creature tap, or Story Log/Quiz) when Gemini/voice is offline or disabled. Works across all 32 experiences on Day 1 from existing metadata, with optional bespoke copy later.
  - `2026-12-19` · Ideation · **Live feedback & status view:** Each completed challenge triggers a **2-second silly Kame animation** on the docked coin (with subtle chime/sparkle and `1/3` → `2/3` → `3/3` tick). Clicking the docked coin anytime or at episode end opens the status card showing completed vs. remaining challenges. Save partial progress (`1/3`, `2/3`) per episode in `localStorage`.
  - `2026-12-19` · Ideation · **Ocean Passport integration:** Add a **3rd tab** inside **Kame's Ocean Field Passport** right beside `Expedition Stamps (X)` and `Species Stickers (Y)`: **`<Kame icon> Challenges (Z)`**, displaying earned Kame micro-stamps and partial/completed challenge tiles.

## 1. Problem & Goal
- Most experiences (`8` Foraging Heroes + `24` Deep-Sea Stories) are watched passively until the end quiz.
- Kids rarely discover optional interactive gems on their own (tapping hidden `#fact-popup` creatures, toggling X-Ray `X`, jumping chapters, asking Kame questions).
- **Kame Challenges** turns those *existing* mechanics into an optional, joyful 3-step surprise mini-quest led by Chief Explorer Kame — awarding a **micro-stamp** inside a dedicated **`<Kame icon> Challenges`** tab in the **Ocean Field Passport** — with zero changes to episode animation choreography.

## 2. Proposed Design & Files Touched

### A. Settings & Session Pacing (`ts/app/settings.ts`, `ts/kameChallenges.ts`)
- Add `kameChallengesEnabled: boolean` (default `true`) to persisted user settings + a **`Kame Challenges`** toggle row in the Settings modal.
- Pure session pacing module `ts/kameChallenges.ts`:
  - Tracks `episodesStartedThisSession: number` and `challengeOfferedThisSession: boolean` in memory.
  - Eligibility predicate `shouldOfferKameChallenge(ctx)`:
    - `ctx.settingEnabled === true`
    - `ctx.episodesStartedThisSession >= 2`
    - `!ctx.challengeOfferedThisSession`
    - `!ctx.alreadyCompletedForEpisode`
    - `!ctx.hasExplicitHudOverride` (`?hud=0` / `?hud=1` from `expressive-routes`)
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

### B. Intro Dance, 3-Challenge Card & Docked HUD Coin (`index.html`, `styles.css`, `ts/kameChallenges.ts`)
- **Intro State (`HUD` hidden, animation softly paused):**
  - Renders `#kame-challenge-coin` at **top-center** (wide open while HUD is hidden) with a playful idle dance inside the coin frame.
  - Clicking the coin opens `#kame-challenge-card` showing the **3 challenges** + **`Accept`** and **`Dismiss`** buttons; a subtle `×` / dismiss button on the coin also lets users skip immediately.
  - On **Dismiss** (either from coin or card): hide Kame UI, restore HUD, resume animation, mark `challengeOfferedThisSession = true`.
- **Active Accepted State (`HUD` visible, animation running):**
  - Docks `#kame-challenge-coin` neatly **beside/below the top-center depth/zone badge pill** (so it never overlaps the zone label, left telemetry gauge, right Target/Expedition cards, or Story Dock).
  - Compact badge shows progress (`0/3`, `1/3`, `2/3`, `3/3`).
  - Whenever an eligible challenge completes: play a **2-second silly Kame animation** on the coin (bouncy wiggle/spin/sparkle burst + quiet positive chime respecting sound toggle, `prefers-reduced-motion` safe).
  - Clicking the docked coin anytime or at episode end opens `#kame-challenge-status-card` showing checkmarks for completed challenges and remaining items.
  - Hitting `3/3` awards the **Kame micro-stamp**, saves `stampAwardedAt` in `localStorage`, and triggers a tiny celebratory toast (*"Kame Challenge Complete! Micro-stamp added to your Passport."*).

### C. Hybrid 3-Challenge Generator & Event Hooks (`ts/kameChallenges.ts`, `ts/app.ts`)
- Always emits **exactly 3** deterministic, verifiable challenges per experience:
  1. **Creature Discovery:** Tap a real clickable `#fact-popup` target from the current experience (e.g., *"Tap the Cleaner Wrasse"*).
  2. **Exploration Control:** Toggle X-Ray (`X`) during the dive (or jump to another chapter if an experience lacks X-Ray).
  3. **Active Curiosity:** Ask Kame 1 question — **if `!isGeminiEnabled()` / offline**, automatically substitutes a guaranteed local action (*"Watch the Slow-Mo Replay"* / *"Tap 2 different sea creatures"* / *"Open the Dive Story Log"*).
- Wire lightweight event callbacks from existing handlers (`onFactPopupOpened`, `onXrayToggled`, `onChapterChanged`, `onKameQuestionSent`, `onReplayWatched`, `onStoryLogOpened`) — zero new episode-specific code required.

### D. Ocean Field Passport — 3rd Tab (`index.html`, `styles.css`, `ts/ui/passportWiring.ts`)
- Add a 3rd tab button inside **Kame's Ocean Field Passport** right beside `Expedition Stamps (0)` and `Species Stickers (1)`:
  - **`<cute Kame icon> Challenges (X)`** (`X` = number of earned Kame micro-stamps).
- Tab panel renders:
  - Earned **Kame micro-stamp cards** (experience title, date earned, 3 green checkmarks, `"Certified by Kame"` mini-seal).
  - Optional in-progress cards (`1/3` or `2/3`) showing remaining challenges and a quick **Resume / Launch** action.
  - Friendly empty state when `0` challenges completed yet (*"Start an expedition — Chief Explorer Kame may pop in with 3 quick challenges!"*).

### Exact Files Likely Touched
- `ts/kameChallenges.ts` *(new pure state, pacing, generator, and `localStorage` persistence module)*
- `ts/app/settings.ts` — add `kameChallengesEnabled` setting + UI binding.
- `ts/app.ts` — trigger intro eligibility on episode start; hook lightweight event callbacks for the 6 existing user actions; pause/resume animation cleanly during the intro overlay.
- `ts/ui/passportWiring.ts` — wire the 3rd **`<Kame icon> Challenges (X)`** tab and render earned/in-progress cards.
- `index.html`, `styles.css` — add `#kame-challenge-coin`, `#kame-challenge-card`, `#kame-challenge-status-card`, Settings toggle, Passport 3rd tab, top-center docked positioning, and 2-second silly animation (`@media (prefers-reduced-motion)` safe).
- `tests/kameChallenges.test.ts` *(new unit test)* — verify pacing rules (never 1st dive, max 1×/session, OFF toggle, skips `?hud=0`, skips completed), always-3 generator with offline fallback swap, partial-progress persistence, and `3/3` micro-stamp awarding.
- `REQUIREMENTS.md`, `README.md` — document Kame Challenges & Passport tab.

## 3. Track Checklists

### Track A — UI, State, Persistence & Accessibility
- [x] **Non-Intrusive Pacing:** OFF in Settings = never appears; ON = never on 1st episode of session, max 1×/session, skipped on explicit `?hud=0` shares and Episode Highlights.
- [x] **Clean Pause/Resume:** Dismissing either the dancing coin or the 3-challenge card immediately restores the HUD and resumes episode playback with zero stuck states.
- [x] **Docked Placement Safety:** Top-center coin tucks beside/below the zone pill once HUD returns; verified clear of telemetry gauge, Target/Expedition cards, Story Dock, and Fact Cards on `1280×720`, `834×1194`, and `390×844`.
- [x] **Offline / No-Gemini Fairness:** Challenge #3 always swaps automatically to a guaranteed local action when Gemini/voice is disabled or offline so `3/3` is always achievable.
- [x] **Reduced Motion & Sound Respect:** 2-second silly Kame animation honors `prefers-reduced-motion: reduce`; celebratory chime honors the user's audio mute setting.
- [x] **Passport Parity:** Reuses the exact existing Passport tab bar and cream-paper card aesthetic from `Expedition Stamps` and `Species Stickers`.
