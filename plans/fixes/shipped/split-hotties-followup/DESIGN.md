# Fix Spec: Split the hot files — follow-up (`split-hotties-followup`)

> **How to use:** `Status: Implemented (Archived 2026-12-21)`. Runs **after** [`plans/fixes/shipped/split-hotties/DESIGN.md`](../split-hotties/DESIGN.md) lands. Do not modify production code until signed off (*"Fix spec approved"*). Keep in the active folder after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/split-hotties-followup/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-20 | Vijay: *"fix spec approved"* (after the Opus review, refactor-first order and Antigravity as builder) |
| 2a — Build & Polish | Complete (pending 2b review) | 2026-12-20 | All phases F5a–F5e & F1–F4 built and verified locally |
| 2b — Checkpoint & Review | PASS | 2026-12-21 | Commit (`fix(split-hotties-followup): implemented`): `3017ad4`; `/check-code` PASS, `/check-ui` PASS (Vijay accepted: T4, T10; carded: `popover-stacking-esc-order`, `back-nav-stale-dom-cache`; blocked: T9 rig-throttled rAF) |
| Archived | Archived | 2026-12-21 | Vijay: *"verified, archive the fix"*; moved to `plans/fixes/shipped/split-hotties-followup/` |

- **Track:** `Track B — Visual / Simulation / Retrofit` (pure CSS move + test split/tooling/docs; zero behavior or visual change)
- **Follows:** [`plans/fixes/shipped/split-hotties/DESIGN.md`](../split-hotties/DESIGN.md) (H0–H4) and [`plans/fixes/shipped/split-giant-files/DESIGN.md`](../split-giant-files/DESIGN.md)
- **Branch:** `20261215-refactor-plan` (or successor day branch once `split-hotties` lands)

## Decision Log
| Date | Decision | Rejected | Why |
| :--- | :--- | :--- | :--- |
| 2026-12-18 | **Postponed to the end of the week of 2026-12-21, as the final refactor.** Before then, run a batch of micro cards as a local-agent benchmark on the post-`split-hotties` code (Vijay: *"can we postpone that to end of next week as the final refactor. i want this week to do a bunch of our micros to evaluate how much better the performance has gotten from the two big refactors we did this week"*). | Split `styles.css` now. | A CSS split mid-benchmark would mix a third change into the measurement and clash with pending CSS edits (`quiz-shuffle-voice-hygiene` F5, `story-title-gap`). **Before approval, redo the F1 cut table:** `styles.css` is now 9,794 lines at `e35aee0` (was 8,374), so every range and section below is stale. |
| 2026-12-20 | **Add Phase F5: split the two oversized test files and share the voice-dock test harness; lower `testCap` 2,000 → 1,600.** Evidence: Dec 19–20 local-agent runs (`/data/agent-home/scratch/claude/20261220-refactor-impact/REPORT.md`): every session starts at 14k tokens, but failed builds grew 53–62k inside the run; the largest single context cost was `tests/askOutLoud.test.ts` (1,935 lines; one build read 90k characters of it), whose voice-dock harness exists in 4 inline copies that cards had to copy; `tests/sim-spotlights.test.ts` (1,292 lines) was next. `styles.css` cost ~1k characters across all runs. F5 can run before F1 (independent files) (Vijay: *"lets build that spec delta and add it to the spec."*) | A separate fix spec (two refactors for one weekend); split `askOutLoud.test.ts` only (leaves the shared-harness and cap fixes undone); keep `testCap` at 2,000 (that cap is why these files were never split) | Puts the refactor where the measured context cost is; one refactor keeps one review and one merge |
| 2026-12-20 | **Order: refactor first (Vijay, 2026-12-20); Qwen4 benchmarks on pinned pre-refactor commits.** | F5 first (as drafted) | Keeps the model comparison clean without holding the refactor. |
| 2026-12-20 | **Antigravity builds all of F5 (Vijay, 2026-12-20, Claude compute over budget).** | One builder for all of F5 | F5a lists every harness difference and its resolution, so no judgment is left to the builder. |
| 2026-12-20 | **F1 re-cut into 9 sheets** anchored on section headers, not line numbers. | Keep 7 sheets | `styles.css` grew to 10,295 lines; the old 7-sheet cut no longer fits under the 1,600 cap. Line numbers go stale daily, headers don't. |
| 2026-12-20 | **Update `tests/story-title-gap.test.ts` in F1** to read `styles/04-story-dock-modals.css`, and execute F5a–F5e before F1–F4 on `20261221-split-hotties-followup` (Vijay, 2026-12-20, `/grill-me`). | Concatenate `styles/0*.css` in `story-title-gap.test.ts`; run F1–F4 before F5 | `tests/story-title-gap.test.ts` landed after the spec draft and directly reads `styles.css`; pointing it at its exact sheet matches the single-sheet targeting discipline. |

## 1. Problem & Root Cause
Even after `split-hotties` (H0–H4) breaks up `tests/simulation.test.ts`, `ts/ui/controllers.ts`, `ts/app.ts`, and `ts/renderer.ts`, four remaining bottlenecks still slow down small local-agent (opencode + Qwen) micro cards past the ~5-minute target:
1. **`styles.css` (10,295 lines at `20261220`, was 8,374 on 2026-12-15; 93 commits since Nov 20, and #1 in recent churn at 31 touches in the last 80 commits):** Remains 2× larger than any other file in the repo and is touched by almost every UI/layout card.
2. **No size guard on CSS:** `tests/file-size-budget.test.ts` (after H0) guards `ts/` and `tests/`, leaving CSS unguarded against re-growing into a monolith.
3. **Slow edit-test iteration & discovery rounds for Qwen:** Running full `npm test` on every intermediate edit wastes time once `simulation.test.ts` is split, and Qwen spends 2–4 discovery turns grepping across ~100 files to locate the right controller + CSS sheet + test file for a UI surface.
4. **Emerging hot files watchlist:** `ts/voiceDock.ts` (1,046 lines, 10 recent touches) and `index.html` (1,034 lines, 17 recent touches) are trending upward and should stay comfortably below 1,600 lines as new features land.
5. **Oversized test files with copied harnesses (measured 2026-12-20):** `tests/askOutLoud.test.ts` (1,935 lines) and `tests/sim-spotlights.test.ts` (1,292) were never split because `testCap` is 2,000. They were the biggest context cost in this week's local-agent runs (one build read 90k characters of `askOutLoud.test.ts`), and the voice-dock harness (`makeClassList` / `makeEl` / `makeDom`) is written inline 4 times (`tests/askOutLoud.test.ts:364`, `:819`, `:1290` as arrow functions, `:1511`), and the copies are not identical, so every voice card has to read and copy ~150 lines of mock.

## 2. Proposed Fix & Files Touched

### Phase F1: Split `styles.css` into 9 sequential sheets (`styles/01-*.css`..`styles/09-*.css`)
Pure top-to-bottom cuts at existing section headers in `styles.css`. No rules reordered, no selectors changed, so the cascade and specificity stay **byte-identical**. Each sheet **starts at the header named in the first column**; line numbers are as of `20261220` (10,295 lines) and are for sizing only. At build time, re-find each header with `grep -n` and cut there.

| New file | Starts at header | Sections included | Lines at `20261220` |
| :--- | :--- | :--- | ---: |
| `styles/01-base-shell.css` | line 1 | Reset/tokens, Timeline Rail, Icons & Silhouettes, Cinema & Onboarding, Ocean Reel Screensaver, Episode Highlights title, Quick Tour Modal | 1,266 |
| `styles/02-top-bar-popovers.css` | `TOP BAR` | Top Bar, Compact Mobile/Tablet Telemetry Strip, Frosted-Glass Tooltips, Settings & Controls Popover, Keyboard Shortcuts Popover | 981 |
| `styles/03-hud-globe.css` | `LEFT HUD` | Left HUD, Right HUD, Expedition Mini-Globe Card | 913 |
| `styles/04-story-dock-modals.css` | `BOTTOM STORY DOCK` | Bottom Story Dock (Kame button, hold ring, ripple, badges), Overlays & Modals | 1,319 |
| `styles/05-fact-card-chat.css` | `FACT POPUP` | Fact Popup, Gemini Sidekick Drawer, Story Progress Strip, Starter Chip Switcher, Story Paper Timeline, Gemini Chat Form | 1,310 |
| `styles/06-field-guide-responsive.css` | `FIELD GUIDE MODAL` | Field Guide Modal, Responsive base rules | 570 |
| `styles/07-atlas.css` | `IDEA 15: DECLUTTERED LIVE TOP BAR & EXPEDITION ATLAS` | Decluttered Live Top Bar & Expedition Atlas | 1,430 |
| `styles/08-voice-landscape.css` | `ASK OUT LOUD — VOICE DOCK & PARENTAL GATE` | Ask Out Loud Voice Dock & Parental Gate, Landscape Phones (`max-height: 500px`) | 1,419 |
| `styles/09-passport-quiz.css` | the `Ocean Field Passport, Explorer Menu & Quiz Modal` block comment | Ocean Field Passport, Explorer Menu, Quiz Modal | 1,087 |

**Stop-and-ask:** if any header is missing or a sheet would be over 1,500 lines at build time, stop and send the new cut to the Opus thread.

- **Loading (`index.html:18`):** Replace `<link rel="stylesheet" href="styles.css?v=62" />` with 9 parallel `<link rel="stylesheet" href="styles/01-base-shell.css?v=63" />` .. `styles/09-passport-quiz.css?v=63` tags in exact numerical order (parallel fetch, zero `@import` waterfall, no bundler needed).
- **Static serving & build hash (`ts/server.ts:93,397`):** Allow `/styles/*.css` in static allowlist (by prefix `styles/` for `.css` files, mirroring `dist/`) and replace `'styles.css'` in `trackedFiles` with the 9 `styles/*.css` files.
- **PWA precache & SW classification (`ts/pwa.ts:13-14,154`, `ts/sw.ts:90`):** Replace `'/styles.css'` / `'/styles.css?v=62'` in `SHELL_PRECACHE_URLS` with the 9 `/styles/*.css` paths (and versioned query strings matching `index.html`), classify `/styles/*.css` as `'shell'` in `classifySwRequest`, and bump `SHELL_CACHE` by 1.
- **Tests (`tests/pwa.test.ts`, `tests/chat.test.ts:319`):** Update `/styles.css` assertions to cover `/styles/01-base-shell.css` (and verify non-CSS files under `/styles/` are still rejected).
- **Done-check:** Concatenating `styles/01-*.css` through `styles/09-*.css` matches the pre-split `styles.css` byte-for-byte; `npm run typecheck && npm run build && npm test` pass; live smoke at `1280×800`, `390×844`, and landscape phone (`844×390`) shows zero layout/style diff and zero 404s.

### Phase F2: Extend `tests/file-size-budget.test.ts` to guard `styles/*.css`
- Walk `styles/**/*.css` alongside `ts/**/*.ts` and `tests/**/*.ts` under the same **1,600-line default cap** (no overrides needed since all 9 sheets are ≤ 1,430 lines).
- Prevents any CSS sheet from quietly ballooning back past 1,600 lines.

### Phase F3: Fast single-file test iteration & micro-card targeting discipline
- **`package.json`:** Add `"test:one": "npm run build:tests && node --test"` so Qwen can run a single split topic test (e.g., `npm run test:one -- dist-test/tests/sim-hud.test.js`) in ~1–2 s during inner-loop edits, reserving full `npm test` for final verification.
- **`plans/fixes/micro/README.md`:** Add a short rule to the micro-card header template requiring each card to name its **exact 1–3 target files** (source TS, CSS sheet, and topic test file) so Qwen skips discovery grep rounds.

### Phase F4: Compact "Surface → Files" lookup table in `ARCHITECTURE.md`
- Add a ~25-row quick-reference table at the top of `ARCHITECTURE.md` mapping every major UI & sim surface (`Story Dock`, `Kame & Voice`, `Chat Drawer`, `Creature Fact Card`, `Expedition Atlas`, `Field Guide`, `Settings & Shortcuts`, `Screensaver`, `HUD & Telemetry`, `Hero Divers`, `Rare Episodes`) to its exact post-`split-hotties` **TS file(s) + `styles/*.css` sheet + `tests/*.test.ts` file**.
- Update `plans/weekly_checks/CONFIG.md` Global Churn rows for `styles/*.css`.

### Phase F5: Split the oversized test files and share the voice-dock harness (added 2026-12-20)
Pure test moves: no assertion changes, no production code. Can run before F1. The Qwen4 benchmark re-runs the baselined cards on their original pre-refactor base commits (pinned worktrees), so landing F5 first does not spoil the Qwen 3.6 vs Qwen4 comparison. **Builder:** Antigravity for all of F5 (the harness differences and their resolution are spelled out in F5a), in one branch, one commit per step.
- **F5a — Shared harness:** new `tests/helpers/voiceDockHarness.ts` exporting the voice-dock test doubles now copied 4 times in `tests/askOutLoud.test.ts`: `makeClassList`, `makeEl`, `makeDom(overrides)` (a full `VoiceDockDom`), and a fake-timer wrapper (`withVoiceDockHarness({ search, limit, chapterKey }, fn)`) that saves and restores `globalThis.window` / `navigator` by value. Every test that builds a `VoiceDockController` imports it; where copies differ, the helper takes the difference as an option instead of keeping two versions. Known differences at `20261220` (the builder lists any others in the commit message before merging them):
  - `:364` `makeEl` records listeners in a `Map` and its `addEventListener` stores them (tests dispatch through it); `:819` and `:1511` use a no-op `addEventListener` and add `querySelector: () => null`, `querySelectorAll: () => []`, `getBoundingClientRect: () => ({ width: 52, height: 52 })`.
  - `:1290` is an arrow-function copy inside a test that also stubs `globalThis.document.createElement`.
  - Resolution: one `makeEl({ recordListeners?: boolean, rect?: { width, height } })` whose default is the recording version plus the three stubs (a superset: recording listeners that are never dispatched changes nothing). The `document` stub stays in its test.
- **F5b — Split `tests/askOutLoud.test.ts` by topic** (flat files, so the `dist-test/tests/*.test.js` glob still finds them; target ≤ 800 lines each):
  - `tests/ask-out-loud-api.test.ts` — `/api/live-token` and `liveVoiceClient` pure helpers (with `withServer`)
  - `tests/ask-out-loud-budget.test.ts` — parental gate, settings and chapter budget
  - `tests/kame-hold-stages.test.ts` — latch/hint constants, life stages, SVGs, reduced motion, backward jump, Kame identity
  - `tests/kame-hold-controller.test.ts` — `VoiceDockController` tap/hold, mic, pre-roll/VAD, silence exit, `?test=true` and `mockVoice` modes (split the test-mode tests into `tests/kame-voice-test-mode.test.ts` if this file is still over 800 lines)
  - `tests/kame-hold-hint.test.ts` — the per-episode hold-hint tests
  - `tests/voice-hygiene.test.ts` — `quiz-shuffle-voice-hygiene` F2/F3
  - `tests/askOutLoud.test.ts` is deleted.
- **F5c — Split `tests/sim-spotlights.test.ts`:** `tests/sim-spotlights.test.ts` keeps Idea 7 spotlights and the narwhal tusk-tap tests; `tests/sim-spotlights-phase2.test.ts` takes the Phase 2 spotlight triggers, quiet-settle and replay-target tests; `tests/sim-episode-telemetry.test.ts` takes the per-episode telemetry and model tests (Episodes 7–9 onward). Shared fixtures stay in `tests/helpers/simFixtures.ts`.
- **F5d — Lower the test cap:** `tests/fixtures/file-size-budget.json` `testCap` 2,000 → 1,600, and the `testCap` assertion in `tests/file-size-budget.test.ts` to match. Files still over 1,600 get an override at their size **measured at build time** so they cannot grow (expected: `tests/ui/smoke.ui.ts` ~1,741 and `tests/sim-core-physics.test.ts` ~1,647); both join the Watchlist. The cap change and the assertion change go in the same commit.
- **Not in F5 (separate small changes, same week):** a read limit in the opencode `fix-bug.md` command (grep first, read ≤ 80-line ranges, never a whole file over ~300 lines), which the refactor-impact report ranks as cheap and applies to every file; and one A/B card with builder thinking off, since earlier turns' thinking was 25–45 % of context growth in the failed runs.
- **F5e — Card rule:** in `plans/fixes/micro/README.md`, replace "copy the harness verbatim" with "import `tests/helpers/voiceDockHarness.ts`", and name the topic test file in each card's Allowed files.
- **Done-check:** the **sorted list of test names** is identical before and after (`node --test --test-reporter=spec` output, `✔` lines, sorted and diffed; a matching count alone can hide one dropped and one duplicated test), and the pass count is unchanged (566 at `20261220`); every moved test keeps its name and assertions (the diff outside `tests/helpers/` and the cap files is moves and imports only); no test file over 1,600 lines except the two overrides; `npm run test:ui` passes.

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
- `styles/01-base-shell.css` .. `styles/09-passport-quiz.css` (new; replaces `styles.css`)
- `index.html`
- `ts/server.ts`, `ts/pwa.ts`, `ts/sw.ts`
- `tests/pwa.test.ts`, `tests/chat.test.ts`, `tests/story-title-gap.test.ts`, `tests/file-size-budget.test.ts`
- F5: `tests/helpers/voiceDockHarness.ts` (new); `tests/askOutLoud.test.ts` (deleted) → `tests/ask-out-loud-api.test.ts`, `tests/ask-out-loud-budget.test.ts`, `tests/kame-hold-stages.test.ts`, `tests/kame-hold-controller.test.ts`, `tests/kame-hold-hint.test.ts`, `tests/voice-hygiene.test.ts` (+ `tests/kame-voice-test-mode.test.ts` if needed); `tests/sim-spotlights.test.ts` → + `tests/sim-spotlights-phase2.test.ts`, `tests/sim-episode-telemetry.test.ts`; `tests/fixtures/file-size-budget.json`
- `package.json`
- `ARCHITECTURE.md`, `plans/fixes/micro/README.md`, `plans/weekly_checks/CONFIG.md`

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
`N/A — no routing, state, or interactive behavior changes.`

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Zero visual/cascade change:** Concatenation of `styles/01-*.css`..`styles/09-*.css` matches pre-split `styles.css` byte-for-byte; `<link>` order in `index.html` matches `01`..`09`.
- [x] **PWA & static-server parity:** All 9 CSS sheets are served with HTTP 200 by `ts/server.ts`, included in `trackedFiles` for build-hash invalidation, and precached in `ts/pwa.ts` (`SHELL_CACHE` bumped).
- [x] **File-size guard active:** `tests/file-size-budget.test.ts` enforces ≤ 1,600 lines on `styles/**/*.css` and passes.
- [x] **F5 test split is behaviour-neutral:** same passing test count before and after; moved tests keep names and assertions; the voice-dock harness exists once (`tests/helpers/voiceDockHarness.ts`); `testCap` is 1,600 with only the two recorded overrides.

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-20 | 577/577 unit tests pass (576 baseline + 1 new CSS budget guard), 0 fail; `npm run test:ui` PASS 49/49 (`score: 0`) |
| Byte-for-byte CSS concat check (`cat styles/0*.css \| diff -u <pre-split> -`) | PASS | 2026-12-20 | Zero diff across all 10,295 lines |
| F5 test-name diff (sorted test names before vs after: zero diff; pass count unchanged) | PASS | 2026-12-20 | 576/576 sorted leaf test names exact 0-diff match |
| Live browser check (`1280×800`, `390×844`, `844×390` landscape; zero 404s, zero visual diff) | PASS | 2026-12-20 | Verified on Antigravity server `:8129` across all 3 viewports; all 9 `styles/0*.css?v=63` HTTP 200, zero 404s |
| Local checkpoint commit (`fix(split-hotties-followup): implemented`) | PASS | 2026-12-20 | `3017ad4` (clean git tree before review) |
| `/check-code <base-branch> plans/fixes/split-hotties-followup` | PASS | 2026-12-20 | Reviewed `3017ad4`; Must-Fix: 0; deferred: none (NTH: stale `styles.css` comment in `tests/sim-atlas-navigation.test.ts`) |
| `/check-ui plans/fixes/split-hotties-followup <base-branch> <url>` | PASS (Vijay accepted: T4, T10; carded: `popover-stacking-esc-order`, `back-nav-stale-dom-cache`) | 2026-12-21 | Reviewed `3017ad4` (built from `3017ad4`, Antigravity `:8129`); Must-Fix: 0 open (T4 popover stacking/Esc & T10 Back-nav `#quick-tour-icon` crash accepted as pre-existing and carded); Should-Fix → `parental-gate-popover-overlap`, `atlas-marker-badge-overlap` (NTH: T5 Krill asterisks); blocked: T9 (rig-throttled rAF — real-GPU check pending per Vijay) |
| Opus post-implementation review ("Micro Benchmark day" thread, files read on the ThinkPad) | PASS (1 Should-Fix) | 2026-12-21 | Independently verified: `cat styles/0*.css` is byte-identical to the pre-split `styles.css` (10,295 lines); 9 sheets start at the spec's headers, largest 1,430; `index.html` links 01–09 in order at `?v=63`; `ts/server.ts` allowlist + `trackedFiles`, `ts/pwa.ts` precache + `classifySwRequest`; `testCap` 1,600 with the two overrides and the matching assertion; CSS guard added; `tests/helpers/voiceDockHarness.ts` has `makeEl({ recordListeners, rect })` per F5a and is imported by the 3 controller test files; `askOutLoud.test.ts` gone, largest new voice file 686 lines; `test:one`, ARCHITECTURE §0 and micro README rules present. Taken from AG's rows, not re-run: test counts, test-name diff, live check. **S1:** ARCHITECTURE §0 maps canvas-only surfaces (Hero Divers → `03-hud-globe.css`, Rare Episodes (Sim) and Spotlights → `04-story-dock-modals.css`) to CSS sheets; set those to `—` so agents don't read a sheet for nothing. |
