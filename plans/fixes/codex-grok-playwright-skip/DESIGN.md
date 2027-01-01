# Fix Spec: Investigate Playwright Browser Test Skips in Grok & Codex (`codex-grok-playwright-skip`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | 2027-01-01 | Qualified from `20270101-agents-md-size` finding `G.270101024501` (`"A"` — Fix properly) |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(codex-grok-playwright-skip): implemented`): |
| Archived | Pending | | |

- **Track:** `Process / Tooling`
- **Source:** `20270101-agents-md-size` `G.270101024501` (`agents-md-size` /check-code S3)
- **Bug ID:** `G.270101024501`
- **Player impact:** `not a bug`
- **Size:** `M` · 2 tool test files; env/sandbox cause in Grok and Codex not yet confirmed

## 1. Problem & Root Cause
Running `node --test $AGENT_HOME/agents/tools/*.test.mjs` yields different test counts depending on the agent:
- **Antigravity (and Claude):** `616 tests, 616 pass, 0 fail, 0 skipped`
- **Grok (and reportedly Codex):** `608 tests, 607 pass, 0 fail, 1 skipped ('no project with Playwright')`

Zero tests fail. The 8-test difference comes from two `hasBrowser` guards:
- `agents/tools/shots.test.mjs:126-129,157` (`describe('with a browser', { skip: hasBrowser ? false : 'no project with Playwright' }, ...)`)
- `agents/tools/old-build.test.mjs:149-151` (`it('puts the same moment of both versions side by side, and counts the round', { skip: hasBrowser ? false : 'no project with Playwright' }, ...)`)

Both compute:
```js
const REPO = process.env.SHOTS_TEST_REPO ?? path.join(process.env.AGENT_HOME ?? '/nowhere', 'DeepForagers');
const hasBrowser = (() => {
  try { return fs.existsSync(createRequire(path.join(REPO, 'package.json'))('playwright').chromium.executablePath()); } catch { return false; }
})();
```
When `AGENT_HOME` / `SHOTS_TEST_REPO` is unset or the Playwright Chromium binary path (`chromium.executablePath()`) is inaccessible inside Grok's or Codex's runtime/sandbox, both tests skip.

Cause inside Codex/Grok specifically: not looked into. Find it first (check `AGENT_HOME`, `SHOTS_TEST_REPO`, `PLAYWRIGHT_BROWSERS_PATH`, and `fs.existsSync(chromium.executablePath())` in Grok and Codex sessions).

## 2. Proposed Fix & Files Touched
**Decided** (2027-01-01, --qualify): Fix properly — `"A"`. The approval covers only this.

Likely proof needed: `unit` / CLI diagnostic run inside Grok and Codex showing `hasBrowser` and why it evaluates `false`.

Exact fix and files touched (`agents/tools/shots.test.mjs`, `agents/tools/old-build.test.mjs`, or environment/config docs) will be settled during ideation/preparation once the Grok/Codex check is run.

## 3. Track Checklists

### Track C — Process / Tooling (replaces A and B)
- [ ] **Where it lives:** `DeepForagers` (`plans/fixes/codex-grok-playwright-skip/DESIGN.md`); tool repo `$AGENT_HOME/agents` (`tools/shots.test.mjs`, `tools/old-build.test.mjs`, or agent env config — TBD).
- [ ] **Who runs it:** Grok and Codex (and all agents running `node --test $AGENT_HOME/agents/tools/*.test.mjs`).
- [ ] **What it can change:** TBD once root cause in Grok/Codex is confirmed.
- [ ] **Trial:** Run `node --test $AGENT_HOME/agents/tools/*.test.mjs` in Grok and Codex — expected: consistent browser test execution (or explicit documented reason if sandboxed without browser access).
- [ ] **Undo:** `git -C $AGENT_HOME/agents revert <commit>` (TBD).

## Also fixed
*(Leave empty. The reviews add what they fixed beyond this spec, and the next reviewer checks every row.)*
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `node --test tools/*.test.mjs` (in `$AGENT_HOME/agents`) | | | |
| Trial (`Process / Tooling` only; replaces the browser check and `/check-ui`) | | | |
| Local checkpoint commit (`fix(codex-grok-playwright-skip): implemented`) | | | |
| `/check-code <base-branch> plans/fixes/codex-grok-playwright-skip` | | | |
| `/check-ui plans/fixes/codex-grok-playwright-skip <base-branch> <url>` | `N/A — nothing shipped changed` | | Tool/test repo only |
