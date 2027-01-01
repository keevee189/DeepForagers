# Fix Spec: Shared Playwright Browser Cache & Clear Skip Diagnostics (`codex-grok-playwright-skip`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits the spec locally (`spec(<id>): approved`), then stops. Do not modify production code until *"Start implementation"* (Phase 2a). Keep in the active folder after implementation until it is archived on *"Verified, archive it"* (move to `plans/fixes/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2027-01-01 | "1", to *"Type 1 if you want to approve the spec"* (Option A chosen during `/ideate` from `G.270101024501`) |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(codex-grok-playwright-skip): implemented`): |
| Archived | Pending | | |

- **Track:** `Process / Tooling`
- **Source:** `20270101-agents-md-size` `G.270101024501` (`agents-md-size` /check-code S3)
- **Bug ID:** `G.270101024501`
- **Player impact:** `not a bug`
- **Size:** `M` · 2 tool test files + shared `$AGENT_HOME/ms-playwright` cache setup + env/doc note

## Decision Log
- **2027-01-01 (`/ideate`):** Chose **Option A** (shared `$AGENT_HOME/ms-playwright` cache + clear skip diagnostics) over **B** (per-agent browser installs, rejected to avoid ~1 GB duplicate caches) and **C** (diagnostic-only first). Trade-off accepted: all agents share one browser cache directory (requires `g+rwX` and coordinating Playwright version upgrades); sandboxes must still mount `$AGENT_HOME/ms-playwright`.

## 1. Problem & Root Cause
Running `node --test $AGENT_HOME/agents/tools/*.test.mjs` produces different test counts across agents (with **0 failures** in all cases):
- **Antigravity (and Claude):** `616 tests, 616 pass, 0 fail, 0 skipped`
- **Grok (and reportedly Codex):** `608 tests, 607 pass, 0 fail, 1 skipped ('no project with Playwright')`

Measured on 2027-01-01 (Antigravity, `vijay_oci`):
- `PLAYWRIGHT_BROWSERS_PATH`: `undefined` (unset)
- `chromium.executablePath()`: `/home/vijay_oci/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome`
- Zero references to `PLAYWRIGHT_BROWSERS_PATH` or `ms-playwright` anywhere in `$AGENT_HOME/agents/`

Both tool test files share the same guard:
- `agents/tools/shots.test.mjs:126-129,157` (`describe('with a browser', { skip: ... })`)
- `agents/tools/old-build.test.mjs:149-151` (`it('puts the same moment of both versions side by side, and counts the round', { skip: ... })`)

```js
const REPO = process.env.SHOTS_TEST_REPO ?? path.join(process.env.AGENT_HOME ?? '/nowhere', 'DeepForagers');
const hasBrowser = (() => {
  try { return fs.existsSync(createRequire(path.join(REPO, 'package.json'))('playwright').chromium.executablePath()); } catch { return false; }
})();
```

Because Playwright defaults to `$HOME/.cache/ms-playwright` when `PLAYWRIGHT_BROWSERS_PATH` is unset, any agent running under a different OS user, `$HOME`, or sandbox that doesn't mount `/home/vijay_oci/.cache/ms-playwright` sees `hasBrowser === false` and prints the misleading generic reason `'no project with Playwright'` — hiding whether `AGENT_HOME` was unset, `playwright` couldn't be resolved, or the Chromium binary path was inaccessible.

## 2. Proposed Fix & Files Touched
1. **Shared browser cache (`$AGENT_HOME/ms-playwright`):**
   - Set up `/data/agent-home/ms-playwright` with `chmod -R g+rwX` (copy/install Chromium there; do **not** delete `/home/vijay_oci/.cache/ms-playwright`).
   - Do not modify any user shell dotfiles automatically; document `PLAYWRIGHT_BROWSERS_PATH=$AGENT_HOME/ms-playwright` for Codex/Grok launcher configs.
2. **`$AGENT_HOME/agents/tools/shots.test.mjs` & `$AGENT_HOME/agents/tools/old-build.test.mjs`:**
   - Replace the bare boolean `hasBrowser` check with a clear `browserSkipReason()` check (shared tiny helper or identical 6-line function in both files — prefer one minimal helper in `tools/shots.mjs` only if it keeps the diff cleaner, otherwise inline):
     - If neither `SHOTS_TEST_REPO` nor `AGENT_HOME` is set → skip with `'SHOTS_TEST_REPO and AGENT_HOME are unset'`.
     - If `process.env.PLAYWRIGHT_BROWSERS_PATH` is unset and `fs.existsSync(path.join(process.env.AGENT_HOME, 'ms-playwright'))` is `true`, set `process.env.PLAYWRIGHT_BROWSERS_PATH` before resolving `chromium.executablePath()` so agents see the shared cache even without manually exporting the variable.
     - If `require('playwright')` throws → skip with `'playwright not found in <REPO>: <short error>'`.
     - If `!fs.existsSync(exe)` → skip with `'playwright browser missing: <exe>'`.
   - Keep graceful skipping when Playwright or Chromium truly isn't installed (e.g. non-browser CI or isolated sandbox without `$AGENT_HOME/ms-playwright`).
3. **Unit test coverage:**
   - Add a focused unit test verifying the skip-reason helper distinguishes unset repo/env, missing `playwright`, and missing Chromium binary path (never returning the misleading `'no project with Playwright'` string when a more specific reason applies).
4. **Docs note (optional one-liner, keeping `AGENTS.md` ≤ 20,000 bytes):**
   - Do **not** bloat `AGENTS.md` (currently 17,146 bytes); add any short setup note in `$AGENT_HOME/agents/docs/guardrails-detail.md` or `$AGENT_HOME/agents/tools/` if helpful.

## 3. Track Checklists

### Track C — Process / Tooling (replaces A and B)
- [x] **Where it lives:**
  - Home repo (this spec): `DeepForagers`, `plans/fixes/codex-grok-playwright-skip/DESIGN.md`, merges into `20270101` on *"Spec approved"*.
  - Tool repo: `$AGENT_HOME/agents`, files `tools/shots.test.mjs`, `tools/old-build.test.mjs` (and optional small helper / unit test). Merges into `$AGENT_HOME/agents` `main` via `/ship-build` **Tool Repos** on a separate OK naming the repo.
  - Shared host dir (created during build, not committed): `$AGENT_HOME/ms-playwright` (`g+rwX`).
- [x] **Who runs it:** All 4 agents (Antigravity, Claude Code, Codex, Grok) when running `node --test $AGENT_HOME/agents/tools/*.test.mjs` or `shots.mjs`.
- [x] **What it can change:** Only the two tool test files (plus small helper/test if split out) in `$AGENT_HOME/agents`, and creates the shared `$AGENT_HOME/ms-playwright` cache directory (`g+rwX`). Does not delete `/home/vijay_oci/.cache/ms-playwright`, touch app code, or alter branches.
- [x] **Trial:**
  1. Run `node --test $AGENT_HOME/agents/tools/*.test.mjs` in a throwaway copy of the tool repo branch — expected: `616+` tests, `0` fail, `0` skipped when `$AGENT_HOME/ms-playwright` is accessible.
  2. Run with `PLAYWRIGHT_BROWSERS_PATH=/nonexistent` and `SHOTS_TEST_REPO=/nowhere` — expected: skip reason explicitly names the missing path / unset env (not generic `'no project with Playwright'`).
  3. Confirm on Grok and Codex (after merge/live): verify `node --test $AGENT_HOME/agents/tools/*.test.mjs` runs the browser tests (or prints the exact sandbox/path reason if their sandbox doesn't mount `$AGENT_HOME/ms-playwright`).
- [x] **Undo:** `git -C $AGENT_HOME/agents revert <commit>` restores the previous test guards; `$AGENT_HOME/ms-playwright` can be removed manually if no longer wanted.

## Also fixed
*(Leave empty. The reviews add what they fixed beyond this spec, and the next reviewer checks every row.)*
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `node --test tools/*.test.mjs` (in `$AGENT_HOME/agents`) | | | Verify 0 failures and exact skip count |
| Trial (`Process / Tooling` only; replaces the browser check and `/check-ui`) | | | Shared cache + explicit skip reason + Grok/Codex check |
| Local checkpoint commit (`fix(codex-grok-playwright-skip): implemented`) | | | Clean git tree before review |
| `/check-code <base-branch> plans/fixes/codex-grok-playwright-skip` | | | Reviewed sha; Must-Fix resolved and re-checked to `PASS`; deferred items |
| `/check-ui plans/fixes/codex-grok-playwright-skip <base-branch> <url>` | `N/A — nothing shipped changed` | | Tool/test repo only |
