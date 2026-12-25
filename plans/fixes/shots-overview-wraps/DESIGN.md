# Fix Spec: `shots.mjs`: the overview picture becomes one very long row (`shots-overview-wraps`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-25 | *"yes please write one for yourself and let it help you observe the site better :)"* (`bug-run --qualify`) |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(shots-overview-wraps): implemented`): |
| Archived | Pending | | |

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

## Also fixed
*(Leave empty. The reviews add what they fixed beyond this spec, and the next reviewer checks every row.)*
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | | | |
| Trial (`Process / Tooling` only; replaces the browser check and `/check-ui`) | | | Command, commit, expected vs. actual; repeated by the reviewer |
| Local checkpoint commit (`fix(<id>): implemented`) | | | Clean git tree before review |
| `/check-code <base-branch> plans/fixes/<id>` | | | Reviewed sha; Must-Fix resolved and re-checked to `PASS`; deferred items |
| `/check-ui plans/fixes/<id> <base-branch> <url>` (whenever shipped files changed; else `N/A — nothing shipped changed`) | | | Fresh build; Must-Fix resolved and re-checked to `PASS` |
