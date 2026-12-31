# Fix Spec: `shots.mjs`: the overview picture becomes one very long row (`shots-overview-wraps`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-25 | *"yes please write one for yourself and let it help you observe the site better :)"* (`bug-run --qualify`) |
| 2a — Build & Polish | Built | 2026-12-30 | User: `/build 6 shots-overview-wraps`. Tool worktree checkpoint `ae2301d`. |
| 2b — Checkpoint & Review | PASS | 2026-12-30 | User: `1` to “Type 1 if you want to run verify-build.” Checkpoints `fa958f8a`, `agents@ae2301d`. Built by gpt-6.2-sol (low). |
| Archived | Implemented | 2026-12-30 | “Verified, archive it: /ship-build shots-overview-wraps”. Vijay separately approved merging `20261231-shots-overview-wraps` into `agents/main` (`ae2301d`), then said “Yes, finish: archive shots-overview-wraps and merge it into 20261231 in DeepForagers. No push.” |

- **Track:** `Process / Tooling`
- **Source:** `20261224-bug-consultation` F1
- **Prepared:** 2026-12-25, claude, at b1fd979

## 1. Problem & Root Cause
With many moments, `overview.jpg` gets so wide that nothing can be read: 43 moments gave 18,248 px.
- Cause: `$AGENT_HOME/agents/tools/shots.mjs`, `overviewHtml` (about line 224): rows wrap only in `index.html`, not in the picture (`sheet`).

## 2. Proposed Fix & Files Touched
**Decided** (2026-12-25, --qualify): rows wrap in the overview picture too. Vijay: *"yes please write one for yourself and let it help you observe the site better :)"*. The approval covers only this.

- Wrap the row of moments of each screen at a readable width; screens stay below each other, each picture keeps its caption.
- With few moments the picture looks as it does now.
- Files: `$AGENT_HOME/agents/tools/shots.mjs`, `$AGENT_HOME/agents/tools/shots.test.mjs`. **They are in the `agents` repo:** merging there needs a separate OK that names it.

## Must-run tests
- `$AGENT_HOME/agents/tools/shots.test.mjs`: with 60 moments, no row is wider than the limit and all 60 are there; with 4 moments, one row as today. The first fails today.
- Trial: 60 moments of one story at `390×844`: every caption in `overview.jpg` can be read.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
N/A — tool only

### Track B — Visual, Simulation & Standards Retrofit
N/A — tool only

### Track C — Process / Tooling (replaces A and B)
- [ ] **Where it lives:** `agents` repo, `tools/shots.mjs` and its test, merged into its `main` on a separate OK; this card here.
- [ ] **Who runs it:** Claude and Antigravity, from `check-ui`, `bug-run` and by hand.
- [ ] **What it can change:** only the pictures it writes into its own output folder.
- [ ] **Trial:** `node $AGENT_HOME/agents/tools/shots.mjs` with 60 moments of one story at `390×844` on the agent's own port; expected: readable rows, 60 pictures.
- [ ] **Undo:** revert the commit in the `agents` repo.

## Decision Log

- 2026-12-30 — Vijay chose the separate Codex worktree in each repo: “Location decision: keep .codex/worktrees/20261231-shots-overview-wraps, in DeepForagers for the spec record and in $AGENT_HOME/agents for the code.”

## Also fixed
*(Leave empty. The reviews add what they fixed beyond this spec, and the next reviewer checks every row.)*
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-30 | DeepForagers `0fe856db`: all 60 essential unit test files and all 158 exhaustive unit tests passed. Agents `ae2301d`: all 656 tests across 21 files passed, including the 25 shots tests. No app browser tests were selected for this tool-only change. |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | N/A | 2026-12-30 | Tool-only change. See Trial. |
| Trial (`Process / Tooling` only; replaces the browser check and `/check-ui`) | PASS | 2026-12-30 | Builder and Antigravity both matched the approved trial at `agents@ae2301d`. Antigravity repeated Brinicle at 390×844 on port 34005: 60 captures, 1661×4681 JPEG, 9 rows, captions 1 s–60 s. The four-capture run produced a 956×600 JPEG with one row. Both JPEGs were checked visually, with no out-of-bounds captions or app errors. |
| Local checkpoint commit (`fix(<id>): implemented`) | Recorded | 2026-12-30 | DeepForagers `fa958f8a`, agents `ae2301d`. |
| `/check-code 20261231 plans/fixes/shots-overview-wraps` | PASS | 2026-12-30 | By Antigravity (Gemini Helium (Medium)), adversary. Reviewed `0fe856db`, `agents@ae2301d`. Must-Fix: 0, Should-Fix: 0, Nice-to-have: 0. Episode standards were outside this tool review. |
| `/check-ui plans/fixes/shots-overview-wraps 20261231` | N/A — nothing shipped changed | 2026-12-30 | See Trial. |


### Live agents verification

After the fast-forward to `agents@ae2301d`, all 25 shots tests passed from the live checkout. The full live run failed its model-name audit because it reads ignored files in `skills/.system/` and `tools/reports/`. The audit and the reported files are outside this change. Vijay approved continuing archival with the failure recorded. Finding [X.261230201848](../../findings/20261230-shots-overview-wraps/findings.md) asks the audit to check only files tracked by Git.

### Builder trial command

Run from the built DeepForagers worktree with its own server on a free random port. Set `TOOL_TREE` to the agents worktree path, `PORT` to that port, and choose a fresh output directory for a repeat.

```bash
node "$TOOL_TREE/tools/shots.mjs" --repo "$PWD" \
  --url "http://127.0.0.1:$PORT/?episode=brinicle&test=true" \
  --size phone --at "$(seq -s, 1 60)" --out "$PWD/.reports/shots-overview-wraps-trial"
```
