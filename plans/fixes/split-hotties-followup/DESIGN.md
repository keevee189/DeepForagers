# Fix Spec: Split the hot files — follow-up (`split-hotties-followup`)

> **How to use:** `Status: Implementation Ready`. Runs **after** [`plans/fixes/shipped/split-hotties/DESIGN.md`](../shipped/split-hotties/DESIGN.md) lands. Do not modify production code until signed off (*"Fix spec approved"*). Keep in the active folder after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/split-hotties-followup/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-20 | Vijay: *"Yes."* (to "reply Spec approved when it's right"), approving F1–F5 after F5 was added. First drafted 2026-12-15 as the follow-up refactor plan for Qwen's 5-minute micro-card budget after `split-hotties` (H0–H4). Refresh the F1 cut table first: `styles.css` is now 10,295 lines |
| 2a — Build & Polish | Pending | | |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(split-hotties-followup): implemented`): |
| Archived | Pending | | |

- **Track:** `Track B — Visual / Simulation / Retrofit` (pure CSS move + test split/tooling/docs; zero behavior or visual change)
- **Follows:** [`plans/fixes/shipped/split-hotties/DESIGN.md`](../shipped/split-hotties/DESIGN.md) (H0–H4) and [`plans/fixes/shipped/split-giant-files/DESIGN.md`](../shipped/split-giant-files/DESIGN.md)
- **Branch:** `20261215-refactor-plan` (or successor day branch once `split-hotties` lands)

## Decision Log
| Date | Decision | Rejected | Why |
| :--- | :--- | :--- | :--- |
| 2026-12-18 | **Postponed to the end of the week of 2026-12-21, as the final refactor.** Before then, run a batch of micro cards as a local-agent benchmark on the post-`split-hotties` code (Vijay: *"can we postpone that to end of next week as the final refactor. i want this week to do a bunch of our micros to evaluate how much better the performance has gotten from the two big refactors we did this week"*). | Split `styles.css` now. | A CSS split mid-benchmark would mix a third change into the measurement and clash with pending CSS edits (`quiz-shuffle-voice-hygiene` F5, `story-title-gap`). **Before approval, redo the F1 cut table:** `styles.css` is now 9,794 lines at `e35aee0` (was 8,374), so every range and section below is stale. |
| 2026-12-20 | **Add Phase F5: split the two oversized test files and share the voice-dock test harness; lower `testCap` 2,000 → 1,600.** Evidence: Dec 19–20 local-agent runs (`/data/agent-home/scratch/claude/20261220-refactor-impact/REPORT.md`): every session starts at 14k tokens, but failed builds grew 53–62k inside the run; the largest single context cost was `tests/askOutLoud.test.ts` (1,935 lines; one build read 90k characters of it), whose voice-dock harness exists in 4 inline copies that cards had to copy; `tests/sim-spotlights.test.ts` (1,292 lines) was next. `styles.css` cost ~1k characters across all runs. F5 can run before F1 (independent files) (Vijay: *"lets build that spec delta and add it to the spec."*) | A separate fix spec (two refactors for one weekend); split `askOutLoud.test.ts` only (leaves the shared-harness and cap fixes undone); keep `testCap` at 2,000 (that cap is why these files were never split) | Puts the refactor where the measured context cost is; one refactor keeps one review and one merge |

## 1. Problem & Root Cause
Even after `split-hotties` (H0–H4) breaks up `tests/simulation.test.ts`, `ts/ui/controllers.ts`, `ts/app.ts`, and `ts/renderer.ts`, four remaining bottlenecks still slow down small local-agent (opencode + Qwen) micro cards past the ~5-minute target:
1. **`styles.css` (8,374 lines; 93 commits since Nov 20, and #1 in recent churn at 31 touches in the last 80 commits):** Remains 2× larger than any other file in the repo and is touched by almost every UI/layout card.
2. **No size guard on CSS:** `tests/file-size-budget.test.ts` (after H0) guards `ts/` and `tests/`, leaving CSS unguarded against re-growing into a monolith.
3. **Slow edit-test iteration & discovery rounds for Qwen:** Running full `npm test` on every intermediate edit wastes time once `simulation.test.ts` is split, and Qwen spends 2–4 discovery turns grepping across ~100 files to locate the right controller + CSS sheet + test file for a UI surface.
4. **Emerging hot files watchlist:** `ts/voiceDock.ts` (1,046 lines, 10 recent touches) and `index.html` (1,034 lines, 17 recent touches) are trending upward and should stay comfortably below 1,600 lines as new features land.
5. **Oversized test files with copied harnesses (measured 2026-12-20):** `tests/askOutLoud.test.ts` (1,935 lines) and `tests/sim-spotlights.test.ts` (1,292) were never split because `testCap` is 2,000. They were the biggest context cost in this week's local-agent runs (one build read 90k characters of `askOutLoud.test.ts`), and the voice-dock harness (`makeClassList` / `makeEl` / `makeDom`) is written inline 4 times (around `tests/askOutLoud.test.ts:364`, `:819`, `:1290`, `:1511`), so every voice card has to read and copy ~150 lines of mock.

## 2. Proposed Fix & Files Touched

### Phase F1: Split `styles.css` into 7 sequential sheets (`styles/01-*.css`..`styles/07-*.css`)
Pure top-to-bottom section cuts along the existing `/* ==================== ... ==================== */` headers in `styles.css`. No rules reordered, no selectors changed, so CSS cascade and specificity remain **100% byte-identical**.

| New file | Existing `styles.css` lines | Sections included | ≈ Lines |
| :--- | :--- | :--- | ---: |
| `styles/01-base-shell.css` | 1–1372 | Reset/tokens, Timeline Rail, Icons & Silhouettes, Cinema & Onboarding, Ocean Reel Screensaver, Top Bar, Compact Mobile Telemetry Strip | 1,372 |
| `styles/02-hud-popovers.css` | 1373–2679 | Frosted-Glass Hover Tooltips, Settings & Controls Popover, Keyboard Shortcuts Popover, Left HUD, Right HUD, Expedition Mini-Globe Card | 1,307 |
| `styles/03-story-dock-modals.css` | 2680–3998 | Bottom Story Dock (including Kame button, hold ring, ripple, badges), Overlays & Modals | 1,319 |
| `styles/04-fact-card-chat.css` | 3999–5283 | Fact Popup, Gemini Sidekick Drawer, Episode Story Progress Strip, Starter Chip Switcher, Unified Story Paper Timeline, Gemini Chat Form | 1,285 |
| `styles/05-field-guide-responsive.css` | 5284–5853 | Field Guide Modal, Responsive base rules | 570 |
| `styles/06-atlas.css` | 5854–7283 | Decluttered Live Top Bar & Expedition Atlas | 1,430 |
| `styles/07-voice-landscape.css` | 7284–8374 | Ask Out Loud — Voice Dock & Parental Gate, Landscape Phones (`max-height: 500px`) | 1,091 |

- **Loading (`index.html:18`):** Replace `<link rel="stylesheet" href="styles.css?v=62" />` with 7 parallel `<link rel="stylesheet" href="styles/01-base-shell.css?v=63" />` .. `styles/07-voice-landscape.css?v=63` tags in exact numerical order (parallel fetch, zero `@import` waterfall, no bundler needed).
- **Static serving & build hash (`ts/server.ts:93,397`):** Allow `/styles/*.css` in static allowlist (by prefix `styles/` for `.css` files, mirroring `dist/`) and replace `'styles.css'` in `trackedFiles` with the 7 `styles/*.css` files.
- **PWA precache & SW classification (`ts/pwa.ts:13-14,154`, `ts/sw.ts:90`):** Replace `'/styles.css'` / `'/styles.css?v=62'` in `SHELL_PRECACHE_URLS` with the 7 `/styles/*.css` paths (and versioned query strings matching `index.html`), classify `/styles/*.css` as `'shell'` in `classifySwRequest`, and bump `SHELL_CACHE` by 1.
- **Tests (`tests/pwa.test.ts`, `tests/chat.test.ts:319`):** Update `/styles.css` assertions to cover `/styles/01-base-shell.css` (and verify non-CSS files under `/styles/` are still rejected).
- **Done-check:** Concatenating `styles/01-*.css` through `styles/07-*.css` matches the pre-split `styles.css` byte-for-byte; `npm run typecheck && npm run build && npm test` pass; live smoke at `1280×800`, `390×844`, and landscape phone (`844×390`) shows zero layout/style diff and zero 404s.

### Phase F2: Extend `tests/file-size-budget.test.ts` to guard `styles/*.css`
- Walk `styles/**/*.css` alongside `ts/**/*.ts` and `tests/**/*.ts` under the same **1,600-line default cap** (no overrides needed since all 7 sheets are ≤ 1,430 lines).
- Prevents any CSS sheet from quietly ballooning back past 1,600 lines.

### Phase F3: Fast single-file test iteration & micro-card targeting discipline
- **`package.json`:** Add `"test:one": "npm run build:tests && node --test"` so Qwen can run a single split topic test (e.g., `npm run test:one -- dist-test/tests/sim-hud.test.js`) in ~1–2 s during inner-loop edits, reserving full `npm test` for final verification.
- **`plans/fixes/micro/README.md`:** Add a short rule to the micro-card header template requiring each card to name its **exact 1–3 target files** (source TS, CSS sheet, and topic test file) so Qwen skips discovery grep rounds.

### Phase F4: Compact "Surface → Files" lookup table in `ARCHITECTURE.md`
- Add a ~25-row quick-reference table at the top of `ARCHITECTURE.md` mapping every major UI & sim surface (`Story Dock`, `Kame & Voice`, `Chat Drawer`, `Creature Fact Card`, `Expedition Atlas`, `Field Guide`, `Settings & Shortcuts`, `Screensaver`, `HUD & Telemetry`, `Hero Divers`, `Rare Episodes`) to its exact post-`split-hotties` **TS file(s) + `styles/*.css` sheet + `tests/*.test.ts` file**.
- Update `plans/weekly_checks/CONFIG.md` Global Churn rows for `styles/*.css`.

### Phase F5: Split the oversized test files and share the voice-dock harness (added 2026-12-20)
Pure test moves: no assertion changes, no production code. Can run before F1.
- **F5a — Shared harness:** new `tests/helpers/voiceDockHarness.ts` exporting the voice-dock test doubles now copied 4 times in `tests/askOutLoud.test.ts`: `makeClassList`, `makeEl`, `makeDom(overrides)` (a full `VoiceDockDom`), and a fake-timer wrapper (`withVoiceDockHarness({ search, limit, chapterKey }, fn)`) that saves and restores `globalThis.window` / `navigator` by value. Every test that builds a `VoiceDockController` imports it; where two copies differ, the helper takes the difference as an option instead of keeping two versions.
- **F5b — Split `tests/askOutLoud.test.ts` by topic** (flat files, so the `dist-test/tests/*.test.js` glob still finds them; target ≤ 800 lines each):
  - `tests/ask-out-loud-api.test.ts` — `/api/live-token` and `liveVoiceClient` pure helpers (with `withServer`)
  - `tests/ask-out-loud-budget.test.ts` — parental gate, settings and chapter budget
  - `tests/kame-hold-stages.test.ts` — latch/hint constants, life stages, SVGs, reduced motion, backward jump, Kame identity
  - `tests/kame-hold-controller.test.ts` — `VoiceDockController` tap/hold, mic, pre-roll/VAD, silence exit, `?test=true` and `mockVoice` modes (split the test-mode tests into `tests/kame-voice-test-mode.test.ts` if this file is still over 800 lines)
  - `tests/kame-hold-hint.test.ts` — the per-episode hold-hint tests
  - `tests/voice-hygiene.test.ts` — `quiz-shuffle-voice-hygiene` F2/F3
  - `tests/askOutLoud.test.ts` is deleted.
- **F5c — Split `tests/sim-spotlights.test.ts`:** `tests/sim-spotlights.test.ts` keeps Idea 7 spotlights and the narwhal tusk-tap tests; `tests/sim-spotlights-phase2.test.ts` takes the Phase 2 spotlight triggers, quiet-settle and replay-target tests; `tests/sim-episode-telemetry.test.ts` takes the per-episode telemetry and model tests (Episodes 7–9 onward). Shared fixtures stay in `tests/helpers/simFixtures.ts`.
- **F5d — Lower the test cap:** `tests/fixtures/file-size-budget.json` `testCap` 2,000 → 1,600, and the `testCap` assertion in `tests/file-size-budget.test.ts` to match. Files still over 1,600 get an override at today's size so they cannot grow: `tests/ui/smoke.ui.ts` (1,741) and `tests/sim-core-physics.test.ts` (1,647); both join the Watchlist.
- **F5e — Card rule:** in `plans/fixes/micro/README.md`, replace "copy the harness verbatim" with "import `tests/helpers/voiceDockHarness.ts`", and name the topic test file in each card's Allowed files.
- **Done-check:** the `npm test` count is unchanged (same number of passing tests before and after, today 566); every moved test keeps its name and assertions (the diff outside `tests/helpers/` and the cap files is moves and imports only); no test file over 1,600 lines except the two overrides; `npm run test:ui` passes.

### Watchlist (No Refactor Planned Yet)
- `tests/ui/smoke.ui.ts` (1,741 lines) and `tests/sim-core-physics.test.ts` (1,647): capped at today's size by F5d overrides; split them next if either needs to grow.
- `ts/voiceDock.ts` (1,046 lines, 10 recent touches) and `index.html` (1,034 lines, 17 recent touches): stay well below 1,600 today; when implementing `kame-hands-free-voice`, extract the parental-gate/settings helper if `voiceDock.ts` nears ~1,250 lines.

### Cross-Check Notes for `split-hotties` (H0–H4, FYI before H0 starts)
Recorded here so they aren't lost before next week's `split-hotties` build:
1. **H1 glob:** `package.json:17` runs `node --test dist-test/tests/*.test.js` (single `*`)—prefer flat `tests/sim-*.test.ts` so `npm test` never silently skips nested files and all relative `readFileSync` paths stay unchanged.
2. **H1 cap:** Splitting `per-episode` (~1,950 lines) into `sim-episodes-early.test.ts` and `sim-episodes-late.test.ts` keeps a uniform **1,600-line cap** across `ts/`, `tests/`, and `styles/`.
3. **H2 basename:** Name `ts/ui/controllers/hudLayoutObserver.ts` (instead of `hudLayout.ts`) to avoid basename collision with `ts/render/hudLayout.ts`.
4. **H4 S9 tooling:** Confirm how the 60 before/after screenshots (15 episodes × 2 viewports) will be captured given no headless Chromium on this host.

### Files Touched
- `styles/01-base-shell.css` .. `styles/07-voice-landscape.css` (new; replaces `styles.css`)
- `index.html`
- `ts/server.ts`, `ts/pwa.ts`, `ts/sw.ts`
- `tests/pwa.test.ts`, `tests/chat.test.ts`, `tests/file-size-budget.test.ts`
- F5: `tests/helpers/voiceDockHarness.ts` (new); `tests/askOutLoud.test.ts` (deleted) → `tests/ask-out-loud-api.test.ts`, `tests/ask-out-loud-budget.test.ts`, `tests/kame-hold-stages.test.ts`, `tests/kame-hold-controller.test.ts`, `tests/kame-hold-hint.test.ts`, `tests/voice-hygiene.test.ts` (+ `tests/kame-voice-test-mode.test.ts` if needed); `tests/sim-spotlights.test.ts` → + `tests/sim-spotlights-phase2.test.ts`, `tests/sim-episode-telemetry.test.ts`; `tests/fixtures/file-size-budget.json`
- `package.json`
- `ARCHITECTURE.md`, `plans/fixes/micro/README.md`, `plans/weekly_checks/CONFIG.md`

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
`N/A — no routing, state, or interactive behavior changes.`

### Track B — Visual, Simulation & Standards Retrofit
- [ ] **Zero visual/cascade change:** Concatenation of `styles/01-*.css`..`styles/07-*.css` matches pre-split `styles.css` byte-for-byte; `<link>` order in `index.html` matches `01`..`07`.
- [ ] **PWA & static-server parity:** All 7 CSS sheets are served with HTTP 200 by `ts/server.ts`, included in `trackedFiles` for build-hash invalidation, and precached in `ts/pwa.ts` (`SHELL_CACHE` bumped).
- [ ] **File-size guard active:** `tests/file-size-budget.test.ts` enforces ≤ 1,600 lines on `styles/**/*.css` and passes.
- [ ] **F5 test split is behaviour-neutral:** same passing test count before and after; moved tests keep names and assertions; the voice-dock harness exists once (`tests/helpers/voiceDockHarness.ts`); `testCap` is 1,600 with only the two recorded overrides.

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Byte-for-byte CSS concat check (`cat styles/0*.css \| diff -u <pre-split> -`) | | | Zero diff |
| F5 test-count check (`npm test` pass count before vs after; names of moved tests unchanged) | | | |
| Live browser check (`1280×800`, `390×844`, `844×390` landscape; zero 404s, zero visual diff) | | | |
| Local checkpoint commit (`fix(split-hotties-followup): implemented`) | | | Clean git tree before review |
| `/check-code <base-branch> plans/fixes/split-hotties-followup` | | | Reviewed sha; Must-Fix resolved and re-checked to `PASS`; deferred items |
| `/check-ui plans/fixes/split-hotties-followup <base-branch> <url>` | | | Fresh build; Must-Fix resolved and re-checked to `PASS` |
