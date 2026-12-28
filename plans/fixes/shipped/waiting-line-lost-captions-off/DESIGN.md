# Fix Spec: A waiting line of narration is lost when captions are switched off (`waiting-line-lost-captions-off`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-25 | *"Yes, both"* (`bug-run --qualify`) |
| 2a — Build & Polish | Complete | 2026-12-27 | Implemented in `bug-run` (`20261227-bugs-2`) |
| 2b — Checkpoint & Review | PASS (2026-12-27, plans/code_reviews/20261227_fixes_check/report.md) | 2026-12-27 | Commit `8c4080e` |
| Archived | Archived | 2026-12-27 | `plans/fixes/shipped/waiting-line-lost-captions-off/` (`20261227-bugs-2`) |

- **Track:** `Track A — UI / Routing / State`
- **Source:** `20261224-quick-fixes-20261224` F8
- **Player impact:** blocked · unusual steps · stays · everyone
- **Prepared:** 2026-12-25, claude, at b1fd979

## 1. Problem & Root Cause
With the voice just switched on, the next chapter's line can still be waiting for a silent caption to end. If captions are switched off in that moment, the line is never spoken.
- Cause: `ts/narrator.ts`, `setLiveCaptionsEnabled(false)` calls `stop()`, and `_halt()` clears `deferredMajorCue`. Read in the code, not heard.
- `syncLiveCaptionsState` (`ts/app/settings.ts`) calls the same function when the Story Panel is hidden, so hiding the panel does it too.

## 2. Proposed Fix & Files Touched
**Decided** (2026-12-25, --qualify): the waiting line is kept and spoken. Vijay: *"Yes, both"*. The approval covers only this.

- Keep the waiting line when captions go off with the voice on, and speak it once, through `_flushDeferredMajorCue()`.
- With the voice off, or after a real stop (leaving the story, new trip), it is still dropped, as today.
- Files: `ts/narrator.ts`.

## Must-run tests
- `tests/liveCaptions.test.ts`: voice off, silent caption active, next line waits, voice on, captions off: the waiting line is spoken exactly once. Fails today.
- `tests/liveCaptions.test.ts`: the same with the voice off, and after leaving the story: nothing is spoken.
- `1280×800`, any story: captions off and on again during a line; no line is spoken twice, no error.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** Omitted optional flags (`null`/`undefined`) preserve existing user state (`localStorage`, active toggles) rather than resetting to `false` — `setLiveCaptionsEnabled(flag)` takes a required boolean and leaves `enabled` / `localStorage` untouched.
- [x] **Idempotency & Re-Entry:** Firing a route, action, or `popstate` for the *already active* experience preserves in-flight state — repeated `setLiveCaptionsEnabled(false)` calls after flushing the deferred cue are no-ops because `isSilentCaptionActive` is already `false`.
- [x] **History & Focus Hygiene:** Subsidiary/overlay transitions avoid flooding browser history and move focus out of newly hidden elements — no history or focus code touched; Settings `Esc` verified in live browser check.
- [x] **Panel-Swap Consistency:** N/A — no panel swap touched.

### Track B — Visual, Simulation & Standards Retrofit
N/A — nothing drawn changes

### Track C — Process / Tooling (replaces A and B)
N/A — app code

## Also fixed
*(Leave empty. The reviews add what they fixed beyond this spec, and the next reviewer checks every row.)*
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-27 | 851/851 passing (new `tests/liveCaptions.test.ts` test failed before fix, passes after) |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | PASS | 2026-12-27 | Worktree server `:36775` (`shots.mjs`): Brinicle at `1280×800`, `390×844`, `844×390` (2, 5, 8, 28 s), toggling Voiceover ON and Live Captions OFF/ON + `Esc`; 0 app errors |
| Trial (`Process / Tooling` only; replaces the browser check and `/check-ui`) | | | Command, commit, expected vs. actual; repeated by the reviewer |
| Local checkpoint commit (`fix(<id>): implemented`) | Complete | 2026-12-27 | `8c4080e` |
| `/check-code <base-branch> plans/fixes/<id>` | PASS (2026-12-27, plans/code_reviews/20261227_fixes_check/report.md) | 2026-12-27 | Merged into `20261227-feature` via `20261227-bugs-2` |
| `/check-ui plans/fixes/<id> <base-branch> <url>` (whenever shipped files changed; else `N/A — nothing shipped changed`) | PASS (2026-12-27, plans/code_reviews/20261227_fixes_check/report.md) | 2026-12-27 | Merged into `20261227-feature` via `20261227-bugs-2` |
