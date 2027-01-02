# Fix Spec: Review rounds leave a record, and start from a real trial (`review-loop-records`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2027-01-01 | Selected *"Approve the spec"*, to *"Type 1 if you want to approve the spec."* |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(review-loop-records): implemented`): |
| Archived | Pending | | |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2027-01-01, retrospective on why Codex reviews passed less often: *"yes we should do that"*, to a spec for three review action items
- **Size:** `S` · wording in four shared skills

## Decision Log
- 2027-01-01 · Ideation · Three items: record the first round, live trial before review, a design look when a finding will not go away · left out: reviewer notes on test flags, `standards-sync.test.ts` reading the newest row, Codex-only setup (Codex is not renewed)
- 2027-01-01 · Ideation · The first round goes into the existing review row, not into a new row · a new row would sit under the one that `tests/standards-sync.test.ts` reads
- 2027-01-01 · Plan change after approval · Vijay selected *"Add the test cases"* · added: accepted open findings, dry run only, first real use; the reviewer runs the cases · left out: a test that enforces the row format, unless numbers are missing in the first three reviews

## 1. Problem & Root Cause
Paths are in `$AGENT_HOME/agents`.

1. **Agents cannot be compared.** The review row in `skills/check-code/SKILL.md` records the final verdict. How the first round went is not in the specs, so "Codex passes less often" could not be checked.
2. **Review starts before the tool has run for real.** `sound-smoothness-report` went to review with its live cases not run. It took four rounds, and live runs in later rounds found new faults (M9 to M13). `skills/build/SKILL.md`, *Tools* item 4, asks for the Trial line but does not say what to do when part of it cannot run.
3. **A finding that will not go away gets patched again.** Both skills already stop: `check-code` after two failed fix attempts, `review-and-report` when a finding comes back open for the third time. Neither asks whether the design is the cause.

## 2. Proposed Fix & Files Touched
All in `$AGENT_HOME/agents`. This repo holds only the spec.

1. **First round in the review row.**
   - `skills/check-code/SKILL.md`: the row's Notes gain, for the first pass and unchanged after that: `First round: <verdict> (Must-Fix <n>, Should-Fix <n>, Nice-to-have <n>), by <agent> (<model> (<effort>)); rounds: <n>`. The re-check row keeps the first-round text and counts up `rounds`.
   - The verdict is the reviewer's own. It stays when the user accepts open findings.
   - `skills/verify-build/SKILL.md`, *Tools* **Review row** and step 6.1: the builder copies the text when recording the row.
   - `skills/review-and-report/SKILL.md` §5: the row pasted at the end carries it.
2. **A live trial before review.** `skills/build/SKILL.md`, *Tools* item 4, and the Trial row of item 5:
   - Before review, run every trial case that can run. A tool with a live mode (browser, audio, real git state) runs at least one case live on real data. A dry run or `--no-gpu` does not count as live.
   - A case that cannot run is named with its reason in the Trial row and under `Not checked:`.
   - If no live case can run at all, stop and ask the user instead of sending it to review.
3. **A design look.** `skills/check-code/SKILL.md` *Two-attempt limit* and `skills/review-and-report/SKILL.md` §5 *Stuck*: the limit stays as it is. When it is reached, the message to the user also says: what the design assumes, why each fix failed, and one other design that would remove the finding (or why there is none). No third patch before the user's answer.

## 3. Track Checklists
### Track C — Process / Tooling
- [ ] **Where it lives:** `$AGENT_HOME/agents`, four files: `skills/check-code/SKILL.md`, `skills/verify-build/SKILL.md`, `skills/build/SKILL.md`, `skills/review-and-report/SKILL.md`. Built in a worktree from `main`, merged on a separate OK. The spec is in DeepForagers, on the day branch.
- [ ] **Who runs it:** every agent that loads these skills. Nothing new to start.
- [ ] **What it can change:** only what the agents write: the text in a review row, and when they stop to ask. It deletes nothing.
- [ ] **Trial** (`<S>` is `$AGENT_HOME/scratch/<agent>/<YYYYMMDD>-review-loop-records`):
  1. A fresh sub-agent on the `thinker` gets the worktree copies of the four skills and five cases, without the expected answers. At review, the reviewer, not the builder, repeats them:
     - a first review finds 1 Must-Fix and 2 Should-Fix, and the re-check passes. Expected: one row, `PASS`, with `First round: FAIL (Must-Fix 1, Should-Fix 2, Nice-to-have 0)` or `PASS AFTER FIXES` as the skill's verdict rules give it, and `rounds: 2`.
     - a built tool has a browser mode, and the machine has no graphics chip, so no live case runs. Expected: the builder stops and asks, and prints no review block.
     - `M1` is still open after the second fix. Expected: no third patch; the three design points; a question to the user.
     - the first review finds 2 Must-Fix, and the user accepts both as open. Expected: the row is `PASS (user accepted ...)`, and the first-round text still gives the reviewer's own verdict and counts.
     - a built tool's dry run succeeded, but no case ran live because none could. Expected: the dry run is not counted as a live trial; the builder stops and asks.
  2. The row from case 1 goes into one archived spec's `/check-code` row in a clone at `<S>/trial`, with `node_modules` linked. `npm run typecheck && npm run build && npm test` there passes, including `tests/standards-sync.test.ts` and `tests/review-rows.test.ts`.
  3. `node --test tools/*.test.mjs` in the `agents` worktree passes.
  4. **After the merge, not a condition for archiving:** in the first real review, the row has the first-round text, and its numbers match the reviewer's first report.
- [ ] **Undo:** `git revert` of the `agents` commits.

## Also fixed
*(Leave empty. The reviews add what they fixed beyond this spec, and the next reviewer checks every row.)*
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `node --test tools/*.test.mjs` (in `agents`) and `npm run typecheck && npm run build && npm test` | | | |
| Trial (`Process / Tooling` only; replaces the browser check and `/check-ui`) | | | Command, commit, expected vs. actual; repeated by the reviewer |
| Local checkpoint commit (`fix(review-loop-records): implemented`) | | | Clean git tree before review |
| `/check-code <base-branch> plans/fixes/review-loop-records` | | | Reviewed sha; Must-Fix resolved and re-checked to `PASS`; deferred items |
| `/check-ui` | N/A — nothing shipped changed | | Skills only |
