# Fix Spec: Split the hot files — follow-up (`split-hotties-followup`)

> **How to use:** `Status: Exploring`. Runs **after** [`plans/fixes/shipped/split-hotties/DESIGN.md`](../shipped/split-hotties/DESIGN.md) lands. Do not modify production code until signed off (*"Fix spec approved"*). Keep in the active folder after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/split-hotties-followup/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | 2026-12-15 | Follow-up refactor plan targeting Qwen's 5-minute micro-card budget after `split-hotties` (H0–H4) |
| 2a — Build & Polish | Pending | | |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(split-hotties-followup): implemented`): |
| Archived | Pending | | |

- **Track:** `Track B — Visual / Simulation / Retrofit` (pure CSS move + test/tooling/docs; zero behavior or visual change)
- **Follows:** [`plans/fixes/shipped/split-hotties/DESIGN.md`](../shipped/split-hotties/DESIGN.md) (H0–H4) and [`plans/fixes/shipped/split-giant-files/DESIGN.md`](../shipped/split-giant-files/DESIGN.md)
- **Branch:** `20261215-refactor-plan` (or successor day branch once `split-hotties` lands)

## Decision Log
| Date | Decision | Rejected | Why |
| :--- | :--- | :--- | :--- |
| 2026-12-18 | **Postponed to the end of the week of 2026-12-21, as the final refactor.** Before then, run a batch of micro cards as a local-agent benchmark on the post-`split-hotties` code (Vijay: *"can we postpone that to end of next week as the final refactor. i want this week to do a bunch of our micros to evaluate how much better the performance has gotten from the two big refactors we did this week"*). | Split `styles.css` now. | A CSS split mid-benchmark would mix a third change into the measurement and clash with pending CSS edits (`quiz-shuffle-voice-hygiene` F5, `story-title-gap`). **Before approval, redo the F1 cut table:** `styles.css` is now 9,794 lines at `e35aee0` (was 8,374), so every range and section below is stale. |

## 1. Problem & Root Cause
Even after `split-hotties` (H0–H4) breaks up `tests/simulation.test.ts`, `ts/ui/controllers.ts`, `ts/app.ts`, and `ts/renderer.ts`, four remaining bottlenecks still slow down small local-agent (opencode + Qwen) micro cards past the ~5-minute target:
1. **`styles.css` (8,374 lines; 93 commits since Nov 20, and #1 in recent churn at 31 touches in the last 80 commits):** Remains 2× larger than any other file in the repo and is touched by almost every UI/layout card.
2. **No size guard on CSS:** `tests/file-size-budget.test.ts` (after H0) guards `ts/` and `tests/`, leaving CSS unguarded against re-growing into a monolith.
3. **Slow edit-test iteration & discovery rounds for Qwen:** Running full `npm test` on every intermediate edit wastes time once `simulation.test.ts` is split, and Qwen spends 2–4 discovery turns grepping across ~100 files to locate the right controller + CSS sheet + test file for a UI surface.
4. **Emerging hot files watchlist:** `ts/voiceDock.ts` (1,046 lines, 10 recent touches) and `index.html` (1,034 lines, 17 recent touches) are trending upward and should stay comfortably below 1,600 lines as new features land.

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

### Watchlist (No Refactor Planned Yet)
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
- `package.json`
- `ARCHITECTURE.md`, `plans/fixes/micro/README.md`, `plans/weekly_checks/CONFIG.md`

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
`N/A — no routing, state, or interactive behavior changes.`

### Track B — Visual, Simulation & Standards Retrofit
- [ ] **Zero visual/cascade change:** Concatenation of `styles/01-*.css`..`styles/07-*.css` matches pre-split `styles.css` byte-for-byte; `<link>` order in `index.html` matches `01`..`07`.
- [ ] **PWA & static-server parity:** All 7 CSS sheets are served with HTTP 200 by `ts/server.ts`, included in `trackedFiles` for build-hash invalidation, and precached in `ts/pwa.ts` (`SHELL_CACHE` bumped).
- [ ] **File-size guard active:** `tests/file-size-budget.test.ts` enforces ≤ 1,600 lines on `styles/**/*.css` and passes.

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Byte-for-byte CSS concat check (`cat styles/0*.css \| diff -u <pre-split> -`) | | | Zero diff |
| Live browser check (`1280×800`, `390×844`, `844×390` landscape; zero 404s, zero visual diff) | | | |
| Local checkpoint commit (`fix(split-hotties-followup): implemented`) | | | Clean git tree before review |
| `/check-code <base-branch> plans/fixes/split-hotties-followup` | | | Reviewed sha; Must-Fix resolved and re-checked to `PASS`; deferred items |
| `/check-ui plans/fixes/split-hotties-followup <base-branch> <url>` | | | Fresh build; Must-Fix resolved and re-checked to `PASS` |
