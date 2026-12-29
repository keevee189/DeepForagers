# Fix Spec: `bug-run --prepare` says how big a bug is before it starts (`prepare-warns-about-size`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | 2026-12-28 | Vijay: *"can you pls warn me of the bug size when we run the prepare command. that way , i can plan for it better"*, *"we should make it part of the bu-run skil"*; to a card with the three points of section 2: *"yes please. will also help me plan it. i can run a couple of L at night"*. *"Spec approved"* → `Implementation Ready` + commit `spec(prepare-warns-about-size): approved` |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(prepare-warns-about-size): implemented`): |
| Archived | Pending | | |

- **Track:** `Process / Tooling`
- **Source:** Vijay, during `bug-run --qualify S` and `--prepare` on 2026-12-28
- **Player impact:** not a bug

## 1. Problem & Root Cause
Vijay cannot see beforehand which bug takes long to prepare, so he cannot choose when and in which agent to run it.

**What happened on 2026-12-28:** Claude suggested `bug-run --prepare 0334,3209,3210` in one go. 0334 was already marked `L · shared drawing code, every story with a big word uses it`, but nothing said what that means in time:

| Bug | Size | Preparing took |
| :--- | :--- | --: |
| 3210 | S | 2.5 minutes |
| 3209 | S | 5 minutes |
| 0334 | L | 60 minutes, stopped by hand; about 47 of them making pictures |

Antigravity had its full quota that day, and Vijay would have run 0334 there.

**Cause:** `renderPick()` in `$AGENT_HOME/agents/tools/bug-run.mjs` prints *ID, Rating, Bug, Card, State* for `--prepare`, and no size, although the script knows it (`bugSize`). `prepare.md` begins with the work at once, whatever the size.

## 2. Proposed Fix & Files Touched
**Agreed with Vijay** (2026-12-28), the three points:

1. **The size in the table.** `--prepare` prints a `Size` column: the letter and the reason from the card, such as `L · shared drawing code, every story with a big word uses it`. A bug without a size shows `no size yet`.
2. **A stop at L.** If an L or XL is in the list, the agent starts nothing yet: no worktree, no sub-agent. It says in one or two plain sentences what makes each of them big, and asks: prepare it here, leave it out, or run it in the other agent. It prints the command to copy for that. S and M alone start at once, as today. The question comes at the very beginning, so that a run started in the evening then goes on without anyone until its summary.
3. **Earlier too.** Where `--qualify` and `--sweep` end with commands to copy, the L bugs get a `--prepare` command of their own, with a few words on their size, so that they do not slip in with the small ones and can be started for the night as they are. XL bugs are not in any of them: `/ideate`, as today.

The agent cannot see how much quota the other one has left: which agent takes an L is always Vijay's decision.

**Files, all in the `agents` repo** (merging there needs a separate OK that names it):
- `$AGENT_HOME/agents/tools/bug-run.mjs` (`renderPick()`, only for `--prepare`; the table of `--fix` stays) and `$AGENT_HOME/agents/tools/bug-run.test.mjs`
- `$AGENT_HOME/agents/skills/bug-run/references/prepare.md` (step 1), `qualify.md` (step 4), `sweep.md` (step 5)

**Not decided: three ways to save time with an L.** Claude suggested them on 2026-12-28, and Vijay has not answered yet. Ask him before *"Spec approved"*, and take out what he does not want:
- Let a test without a browser look for the places where something overlaps, and take pictures only of the doubtful ones.
- Take the pictures of all stories once, at the end, not after every trial.
- A time limit for each bug, such as 20 minutes; then the sub-agent saves what it knows on the card and hands back.

**Out of scope:** how sizes are decided (`size.md`), the night timer, several sub-agents at the same time.

## Must-run tests
- `$AGENT_HOME/agents/tools/bug-run.test.mjs`:
  - `--prepare` with an S and an L bug: both sizes and their reasons are in the table. Fails today.
  - `--prepare` with a card without a `Size:` line: `no size yet`. Fails today.
  - `--fix`: its table is unchanged.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
N/A — tool only

### Track B — Visual, Simulation & Standards Retrofit
N/A — tool only

### Track C — Process / Tooling (replaces A and B)
- [ ] **Where it lives:** `agents` repo, `tools/bug-run.mjs` with its test and three pages of the skill, merged into its `main` on a separate OK; this card here.
- [ ] **Who runs it:** Claude and Antigravity, in `bug-run --prepare`, `--qualify` and `--sweep`.
- [ ] **What it can change:** only what is printed and asked. No card, branch or saved list.
- [ ] **Trial:** in a throwaway repo, `--prepare` with S bugs only (starts at once), and with an S and an L (table with sizes, then the question, nothing created before the answer).
- [ ] **Undo:** revert the commit in the `agents` repo.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| Tests of the `agents` repo | | | |
| Trial (`Process / Tooling` only; replaces the browser check and `/check-ui`) | | | Command, commit, expected vs. actual; repeated by the reviewer |
| Local checkpoint commit (`fix(prepare-warns-about-size): implemented`) | | | Clean git tree before review |
| `/check-code <base-branch> plans/fixes/prepare-warns-about-size` | | | Reviewed sha; Must-Fix resolved and re-checked to `PASS`; deferred items |
