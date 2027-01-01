# Fix Spec: Ignore an Empty Sandbox Browser Folder & Say Why a Browser Test Skips (`codex-grok-playwright-skip`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits the spec locally (`spec(<id>): approved`), then stops. Do not modify production code until *"Start implementation"* (Phase 2a). Keep in the active folder after implementation until it is archived on *"Verified, archive it"* (move to `plans/fixes/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2027-01-01 | `"1"`, to *"Type 1 if you want to approve the spec"*. Rewritten after the cause was found; `"1"`, to *"Type 1 if you want to rewrite the spec around this cause"*. The earlier approval (`09b9eeec`, shared cache) no longer counts |
| 2a — Build & Polish | Complete | 2027-01-01 | `agents@7a810ca`; awaiting `/verify-build` adversarial review and Grok Trial 4 |
| 2b — Checkpoint & Review | PASS | 2027-01-01 | `5d83acb8`, `agents@7a810ca` (S1/N1 test fix: `agents@8ec6f02`); built by Gemini Helium (Medium) |
| Archived | Implemented | 2027-01-01 | Merged `agents@8ec6f02` into `agents` `main`; archived on `2027-01-01` (`"1"` to *"Type 1 if you want to archive it and run ship-build."*, `"1"` to *"Type 1 if you want to merge it into main of the agents repo."*) |

- **Track:** `Process / Tooling`
- **Source:** `20270101-agents-md-size` `G.270101024501` (`agents-md-size` /check-code S3)
- **Bug ID:** `G.270101024501`
- **Player impact:** `not a bug`
- **Size:** `S` · one small helper, its test, and the four places that load or check Playwright

## Decision Log
- **2027-01-01 (`/ideate`):** Chose **Option A** (shared `$AGENT_HOME/ms-playwright` cache + clear skip diagnostics) over **B** (per-agent browser installs, rejected to avoid ~1 GB duplicate caches) and **C** (diagnostic-only first). Trade-off accepted: all agents share one browser cache directory (requires `g+rwX` and coordinating Playwright version upgrades); sandboxes must still mount `$AGENT_HOME/ms-playwright`.

- **2027-01-01 (scope):** Grok Build first: done means it works there. Codex is not checked and not part of this fix (user: *"lets get grok build to fully integrate first"*). The id keeps `codex` in its name.
- **2027-01-01 (rewrite):** Dropped the shared `$AGENT_HOME/ms-playwright` cache (Option A). It rested on "another user or home folder", which is wrong: Grok runs as `vijay` with `HOME=/home/vijay` and launches Chromium from `~/.cache`. It would also not have helped, because it only set `PLAYWRIGHT_BROWSERS_PATH` when unset, and in the failing shell it was set. Rejected: a 2 GB copy, launcher settings, and only telling reviewers to run `env -u PLAYWRIGHT_BROWSERS_PATH` (each would have to remember it).
- **2027-01-01 (scope):** This fix is for Grok Build only. Codex will be investigated later if needed. (user: *"the current fix is only being done for 'grok build'. we will conduct an investigation later for codex if needed"*).

## 1. Problem & Root Cause
`node --test $AGENT_HOME/agents/tools/*.test.mjs` gave `616/616, 0 skipped` for the builder and `608 tests, 607 pass, 1 skipped ('no project with Playwright')` for Grok's review of `agents-md-size`, over three rounds. The reviewer could not confirm the builder's count (`S3`).

**Cause:** in that review shell, `PLAYWRIGHT_BROWSERS_PATH` pointed at a sandbox cache folder with no Chromium in it. Playwright then looks only there, not in `~/.cache/ms-playwright`.

- Grok's later review (`ask-question-buttons`) recorded it: *"Round-1 608/607/1 skip was PLAYWRIGHT_BROWSERS_PATH pointing at a missing sandbox Chromium."*
- Reproduced at `agents@c071094`: `PLAYWRIGHT_BROWSERS_PATH=/tmp/none node --test tools/shots.test.mjs tools/old-build.test.mjs` → `24 tests, 23 pass, 1 skipped`. Without the variable: `32 tests, 32 pass, 0 skipped`.
- Playwright reads the variable when it is first loaded. Changing it after `require('playwright')` has no effect (checked).

The skip message names neither the path nor the variable, so the cause stayed hidden. **Codex:** not checked, not part of this fix.

## 2. Proposed Fix & Files Touched
All in `$AGENT_HOME/agents`.
1. **New `tools/playwright.mjs`,** used before Playwright is loaded:
   - If `PLAYWRIGHT_BROWSERS_PATH` is set, is not `0`, and that folder is missing or holds no `chromium*` entry: remove the variable for this process and print one line saying so, with the path. Playwright then uses its normal folder.
   - Otherwise leave it alone. A folder that holds a Chromium is a deliberate choice.
   - A skip reason for the tests: `neither SHOTS_TEST_REPO nor AGENT_HOME is set`, `playwright not found in <folder>: <short error>`, or `browser missing: <path>`.
2. **`tools/shots.mjs` and `tools/measure.mjs`:** call it before loading Playwright (`old-build.mjs` goes through `shots.mjs`).
3. **`tools/shots.test.mjs` and `tools/old-build.test.mjs`:** use it for the skip check and its reason, instead of `hasBrowser` and `'no project with Playwright'`.
4. **New `tools/playwright.test.mjs`:** empty or missing folder is dropped; folder with a Chromium, `0` and unset stay; each skip reason names its path. It needs no browser.

**Not covered:** the app's own `npm run test:ui` and scripts a reviewer writes themselves load Playwright without this helper. There the reviewer runs the command with `env -u PLAYWRIGHT_BROWSERS_PATH`. A sandbox that cannot read `~/.cache` or cannot start Chromium still skips, now with the reason.

## 3. Track Checklists

### Track C — Process / Tooling (replaces A and B)
- [x] **Where it lives:**
  - Home repo (this spec): `DeepForagers`, `plans/fixes/codex-grok-playwright-skip/DESIGN.md`, merges into `20270101` on *"Spec approved"*.
  - Tool repo: `$AGENT_HOME/agents`, files `tools/playwright.mjs`, `tools/playwright.test.mjs`, `tools/shots.mjs`, `tools/measure.mjs`, `tools/shots.test.mjs`, `tools/old-build.test.mjs`. Merges into `$AGENT_HOME/agents` `main` via `/ship-build` **Tool Repos** on a separate OK naming the repo.
- [x] **Who runs it:** All 4 agents (Antigravity, Claude Code, Codex, Grok) when running the tool tests, `shots.mjs`, `old-build.mjs` or `measure.mjs`.
- [x] **What it can change:** Only the six files above. One environment variable inside the running process. It installs, copies and deletes no browser files.
- [x] **Trial** (in a throwaway clone of the built branch):
  1. `node --test tools/*.test.mjs` → 0 fail, 0 skipped.
  2. `PLAYWRIGHT_BROWSERS_PATH=/tmp/none node --test tools/*.test.mjs` → the same counts as 1 (before the fix: 8 fewer tests and 1 skipped).
  3. `SHOTS_TEST_REPO=/nowhere node --test tools/shots.test.mjs tools/old-build.test.mjs` → skips, and the reason says Playwright was not found in `/nowhere`.
  4. Grok, in a sandboxed review shell: the command of 1 → 0 skipped. The fix is done only when this passes. Needs the user to paste it there.
- [x] **Undo:** `git -C $AGENT_HOME/agents revert <commit>`.

## Also fixed
*(Leave empty. The reviews add what they fixed beyond this spec, and the next reviewer checks every row.)*
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `node --test tools/*.test.mjs` (in `$AGENT_HOME/agents`) | `625/625 passed, 0 skipped` (Grok) | 2027-01-01 | Grok clone `agents@7a810ca`: `625/625/0 fail/0 skipped`. Builder run had 2 unrelated failures (`check-features.test.mjs:55` `EADDRINUSE`, `daily.test.mjs:205` timeout) that did not reproduce in Grok's clone. Test-only fix `agents@8ec6f02` (`tools/playwright.test.mjs`): `10/10 passed, 0 skipped` |
| Trial (`Process / Tooling` only; replaces the browser check and `/check-ui`) | PASS | 2027-01-01 | By Grok (Composer). Clone `agents@7a810ca`. (1) `625/625/0 fail/0 skipped`. (2) same counts; logged drop of `/tmp/none` twice. (3) `24/23/0 fail/1 skipped`, reason `playwright not found in /nowhere: Cannot find module 'playwright'`. (4) Grok shell, Trial 1 command, `0 skipped`; `PLAYWRIGHT_BROWSERS_PATH` was unset here |
| Local checkpoint commit (`fix(codex-grok-playwright-skip): implemented`) | PASS | 2027-01-01 | DeepForagers `5d83acb8` (head after docs/scope `d15cdd7f`), `agents@7a810ca` (test-only S1/N1 follow-up `agents@8ec6f02`). Clean trees |
| `/check-code 20270101 plans/fixes/codex-grok-playwright-skip` | PASS | 2027-01-01 | By Grok (Composer), adversary. Reviewed `d81bc4de`, `agents@7a810ca`; standards read: 0 of 7, not x-ray-spec, canvas-callouts-spec, episode-pacing-and-continuity-spec, episode-platform-and-ux-spec, high-speed-replay-spec, dimensional-rendering-spec, episode-soundscape-spec; Must-Fix: 0; S1 & N1 fixed at `agents@8ec6f02` (test-only, `10/10`); N2 fixed (checkpoint row filled). Report: `.reports/fixes/codex-grok-playwright-skip-grok-round-1.md` |
| `/check-ui plans/fixes/codex-grok-playwright-skip <base-branch> <url>` | `N/A — nothing shipped changed` | | Tool/test repo only |
