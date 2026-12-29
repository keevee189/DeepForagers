# Fix Spec: Test mode shows the exact second, and a link jumps to it (`test-mode-clock`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-29 | Vijay: *"in test mode add the seconds at the bottom. so that it is easy to quickly go there or to see what you report in your bug report […] we should have it to the first decimal, so that both of us can report to each other the exact place where something happens"*; to the proposal in section 2: *"sure. very good ideas. precise time may not work on random forages, but is still helpful in other episodes for precise debugging"*. Approved 2026-12-29: *"Spec approved, both"* |
| 2a — Build & Polish | Complete | 2026-12-29 | Built on `20261229-test-mode-clock` (from `20261229-feature`) |
| 2b — Checkpoint & Review | PASS | 2026-12-29 | Commit (`fix(test-mode-clock): implemented`): `371ce8a6` (round 1 fixes `5b43ff96`, round 2 fixes `bcdad70c`); built by Gemini Helium (Medium) |
| Archived | Implemented | 2026-12-29 | Merged into `20261229-feature` via `/ship-build` |

- **Track:** `Process / Tooling`; it changes app files, but only what shows with `?test=true`
- **Source:** Vijay, 2026-12-29
- **Player impact:** not a bug

## 1. Problem & Root Cause
Vijay and the agents cannot name the same moment. The reports say "17 s", counted from when the page was opened, and nothing on the screen shows a time. There is also no link to a moment, only to a chapter.

## 2. Proposed Fix & Files Touched
**Agreed with Vijay** (2026-12-29). Everything only with `test=true`; without it, the app is unchanged and ignores `t`.

1. **The clock,** at the bottom center, with one decimal: `ch 2 · 17.3 s`. It counts from the start of the chapter, on the story's own time (`elapsed` minus the chapter's start in `chapterBoundariesSec`), so it stops on pause and follows the playback speed. In a dive: the step and the seconds since it began.
2. **The link:** `&chapter=2&t=17.3` opens the story at that moment, paused. Without `chapter`, `t` counts from the start of chapter 1. A `t` beyond the chapter's end stops at its end; anything that is not a number is ignored.
3. **Tap the clock to copy the link** to the moment it shows, with the story, chapter, X-Ray and `test=true`. A short "Copied" in the clock itself.
4. **"bar 0px" moves into the same line,** so that test mode has one label: `ch 2 · 17.3 s · bar 0px`.

**The 8 dives:** prey and depth are partly random, so `t` is ignored there, and the copied link opens the start of the step.

**To watch for in the build:**
- `seekEpisodeToSec()` jumps in steps of 0.25 s and then clears the labels and splash words. Opened that way, the link would show the moment **without** the very words it is for. So: jump to about 5 s before the moment, then play the rest in normal small steps, without drawing or sound, and pause.
- The clock must not lie over the progress line, the chapter circle, Kame or a splash word at the bottom right. Tapping it must not count as a tap on the canvas.
- Change its text at most 10 times a second, and only when it differs. The smoothness numbers of test mode must not get worse from it.
- `tests/ui/phoneViewContract.ts` reads the text of `#sys-bar-test-readout`: keep that element for the bar, or change the test with it.

**Files:** `ts/app/bindings.ts` or a small new file for the clock (then also in `SHELL_PRECACHE_URLS`, `ts/pwa.ts`), `ts/routing.ts` (`t`), `ts/app.ts` (opening at `t`), `styles/01-base-shell.css`, `tests/ui/phoneViewContract.ts`, `README.md` (test mode).

**After it is live,** a separate OK for the `agents` repo: bug reports and cards name the moment as chapter and second, with the `t` link.

**Out of scope:** exact jumps in dives, a clock for players.

## Must-run tests
- Routing: `t=17.3` with `test=true` is read; without `test=true`, or as `abc` or `-1`, it is ignored.
- A story opened at chapter 2, 17.3 s shows `ch 2 · 17.3 s` and is paused.
- **The same picture:** `/?episode=hammerhead_breath_hold&chapter=2&xray=1&test=true&t=7.0` shows "GILLS SHUT!" and the same labels as the story played from the start of chapter 2 to 7.0 s.
- Pause: the clock stands still. Speed 2: it runs twice as fast.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
- [ ] **Omitted vs. Explicit Inputs:** without `t`, everything opens as today.
- [ ] **Idempotency & Re-Entry:** Back and Forward do not jump to `t` again in a running story; the app's own address changes do not carry `t` along.
- [ ] **History & Focus Hygiene:** copying adds nothing to the history.
- [ ] **Panel-Swap Consistency:** N/A — no panel.

### Track C — Process / Tooling
- [ ] **Where it lives:** this repo; the feature collecting branch.
- [ ] **Who runs it:** Vijay and all agents, by opening a link with `test=true`.
- [ ] **What it can change:** only what test mode shows.
- [ ] **Trial:** open the Hammerhead link above, tap the clock, open the copied link in a second tab: the same picture and the same time.
- [ ] **Undo:** revert the commit.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |
| `M1` — `applyEpisodeMomentSeek()` left Chapter 1 Story Dock text on `&chapter=2..4&t=` and let spotlight overwrite `lastMainStory` | new | `5b43ff96` | Unit test in `tests/test-mode-clock.test.ts` + live reviewer Trial (`THE LIVING THERMOS` on `chapter=2&t=7.0`, `t=0`, `t=999`) |
| `S1` — `.sys-bar-test-readout` overlapped `.story-card` bottom edge when Story Panel was ON | new | `5b43ff96` | Live reviewer Trial on `1280×800` & `390×844` (`top: 2px`, `overlapsStoryCard: false`) |
| `S2` — dead `syncLiveRouteUrl(host)` call inside `applyEpisodeMomentSeek()` | new | `5b43ff96` | Code diff & live Trial (`t=` stripped by initial `_syncUrl('replace')`) |
| `M2` — `seekEpisodeToMoment()` cleared `triggeredMilestones` for passed beats in `chapterIndex`, suppressing Beat 2/3 spotlights | new | `bcdad70c` | Beat 2/3 unit tests in `tests/test-mode-clock.test.ts` + reviewer `probe.mjs` (`27/27`) and live Trial |
| `S3` — Story-Panel-ON `top: 2px` overlapped `.top-bar` buttons on `390×844` and stayed at top when rotated to `844×390` | new | `bcdad70c` | Live reviewer Trial on `1280×800`, `768×1024`, `390×844`, `844×390` |
| `S4` — `bottom: calc(var(--sys-bar, 0px) + 8px)` double-counted `--sys-bar` inside `#app` | new | `bcdad70c` | Reviewer CDP `safe-area-inset-bottom=48` check (`gapAboveAppBottom=8px`, `gapAboveRailTop=3px`) |
| `N1` — dive `stepKey` lacked `simRuntime.tripNumber`, so Replay (`R`) on step 1 did not reset the timer | new | `bcdad70c` | Live reviewer whale dive Replay (`1.5 s → 0.1 s`) |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS (`867/867`) | 2026-12-29 | At `bcdad70c` (earlier `npm run test:ui:built` at `5b43ff96`: `62/64` pass; 2 pre-existing on `20261229-feature` unrelated to `test-mode-clock`: `view-shortcuts` and `quick-tour-and-highlights-contract`, both tied to `modals-block-shortcuts`) |
| Live browser check (`1280×800`, `390×844` & `844×390`; Back) | PASS | 2026-12-29 | Verified inside independent reviewer Trial (`1280×800`, `768×1024`, `390×844`, `844×390`; zero console/page errors) |
| Trial | PASS (Reviewer: matched) | 2026-12-29 | Round 1 matched at `5b43ff96` (`127.0.0.1:43403`); Round 2 matched at `bcdad70c` (`M2` `27/27`, `S3` clear across 4 viewports, `S4` CDP `safe-area-inset-bottom=48` → `8px` above `#app` bottom, `N1` Replay resets step 1 timer). Minor `N2` listed: on `390×844` with Story Panel ON, `top: 112px` touches top-left `28×10 px` corner of `#btn-scene-card` (`y=120..167.5`). |
| Local checkpoint commit (`fix(test-mode-clock): implemented`) | `371ce8a6` | 2026-12-29 | Round 1 fixes `5b43ff96`, round 2 fixes `bcdad70c` |
| `/check-code 20261229-feature plans/fixes/test-mode-clock` | PASS | 2026-12-29 | By Antigravity (`Gemini Neon (High)`). Reviewed `ce0de2b7` (`5b43ff96`), fixes verified at `bcdad70c`; standards read: 4 of 7, not `x-ray-spec.md`, `high-speed-replay-spec.md`, `dimensional-rendering-spec.md`; fixed: `M2`, `S3`, `S4`, `N1`; listed: `N2` (`G.261229112144`, `20261229-test-mode-clock`) |
| `/check-ui plans/fixes/test-mode-clock 20261229-feature` | N/A — nothing shipped changed | 2026-12-29 | `Track: Process / Tooling` (`?test=true` only); live checks ran in independent Trial above |
