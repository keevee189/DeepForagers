# Fix Spec: Show progress bar when `/check-code` or `/check-ui` runs inside `/review-and-report` (`review-and-report-progress-bar`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2027-01-01 | `"1"`, to *"Type 1 if you want to approve the spec."* |
| 2a — Build & Polish | In progress | 2027-01-01 | `/build 26 review-and-report-progress-bar`. Built `agents@da0e298` (`skills/review-and-report/SKILL.md` §2 + §3 + §4, including Closed-before-verdict). |
| 2b — Checkpoint & Review | Pending | 2027-01-01 | `e574d78f`, `agents@da0e298` (after Closed-verdict change; earlier squash `c60f163a`, `agents@f6378cb`) |
| Archived | Pending | | |

- **Track:** `Process / Tooling`
- **Source:** Observed on `DeepForagers` tool review `bug-run-prepare-proof-check` round 1 (Grok 4.7, 2027-01-01): `/check-code … --review-only` ran inside `/review-and-report` without showing the `progress.mjs` chat block.
- **Size:** `S · 1 file in $AGENT_HOME/agents (skills/review-and-report/SKILL.md)`

## 1. Problem & Root Cause
`fix(progress-bar-in-chat)` (`agents@52ebbf7`) updated `skills/check-code/SKILL.md:13-15` and `skills/check-ui/SKILL.md:13-15` to require:
- Copying every chat block printed by `progress.mjs` into the reply as it is, in a code block.
- Putting the block from `progress done` into a sub-agent's report so the parent copies it into its reply.

Two gaps in `skills/review-and-report/SKILL.md` undermine that when an adversarial review runs inside `/review-and-report`:
1. **§2 (`The reviewer`, line 31)** tells the reviewer to run `/check-code … --review-only` (and `/check-ui … --review-only` if players see the change) without mentioning `progress.mjs`, leaving it unclear whether the reviewer must include the `progress` chat block in its report and reply.
2. **§4 (`The block`, line 43)** says *"Then **one** code block, the last thing in the message"*, which directly conflicts with `check-code`/`check-ui` instructing the agent to paste the progress bar in a code block.

A later check of that same round found `.reports/progress/bug-run-prepare-proof-check-check-code.json` still open: 0 of 14 items ticked, never closed. Asking only for the `progress done` block would not have finished that run, and a `PASS` was still given.

## 2. Proposed Fix & Files Touched
In `$AGENT_HOME/agents`:
- **`skills/review-and-report/SKILL.md`:**
  1. In **§2 (`The reviewer`)** step 2: add that `/check-code` / `/check-ui` keeps its `progress.mjs` tracking and chat block — include the block from `progress done` in the report (if a report is written) and paste it into the reply **above** the trailing `/review-and-report` block. The reviewer gives no verdict until `progress done` says `Closed`, and puts that Closed block above the verdict. If `progress.mjs` itself fails, go on as `check-code` / `check-ui` already say.
  2. In **§4 (`The block`)**: clarify that *"one code block, the last thing in the message"* applies to the paste-ready `/review-and-report` block; the `progress` chat block from `/check-code` / `/check-ui` sits above it in the plain-words answer.
  3. In **§3 (`The builder`)**: a reviewer `PASS` without that Closed `progress done` block does not count.

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
N/A — Process / Tooling spec.

### Track B — Visual, Simulation & Standards Retrofit
N/A — Process / Tooling spec.

### Track C — Process / Tooling (replaces A and B)
- [x] **Where it lives:** Home repo `DeepForagers` (`plans/fixes/review-and-report-progress-bar/DESIGN.md`); tool repo `$AGENT_HOME/agents` (`skills/review-and-report/SKILL.md`, edited in a worktree from `main` and merged into `main` on a separate OK).
- [x] **Who runs it:** All agents (`claude`, `antigravity`, `codex`, `grok`) when running `/review-and-report`.
- [x] **What it can change:** Skill instructions only (`skills/review-and-report/SKILL.md`). Changes no code, files, branches, or tools.
- [x] **Trial:** Read the updated `skills/review-and-report/SKILL.md` §2, §3 and §4 from the worktree copy alongside `skills/check-code/SKILL.md:13-15`, confirming no contradiction remains about the code block count, that `progress done` placement is unambiguous, and that a verdict waits for `Closed`; live behavior is confirmed on the next adversarial `/review-and-report` round.
- [x] **Undo:** `git revert` of the fix commit in `$AGENT_HOME/agents`.

## Decision Log
- **2027-01-01 (ideation):** Fix the conflict in `skills/review-and-report/SKILL.md` (§2 + §4) rather than duplicating `progress.mjs` rules from `check-code`/`check-ui` (the single-source-of-truth progress instructions already live in `check-code`/`check-ui` from `agents@52ebbf7`).
- **2027-01-01 (build):** After Claude's spec review, the user approved only: *"§2: no verdict until progress done says Closed; Closed block above the verdict; PASS without it does not count"*. Tick-as-you-go wording and a live-trial rewrite were not approved.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| Trial (`Process / Tooling` only; consistency walk of `review-and-report/SKILL.md` vs `check-code/SKILL.md`) | Builder: matched | 2027-01-01 | Throwaway clone of `agents@da0e298`. Read `skills/review-and-report/SKILL.md` §2, §3 and §4 alongside `skills/check-code/SKILL.md:13-15`. Expected: no contradiction about the code-block count; `progress done` placement unambiguous; no verdict until `Closed`. Actual: §2 keeps progress tracking, puts the `progress done` block in the report and above the trailing block, and forbids a verdict until `Closed`; §3 says a `PASS` without that Closed block does not count; §4 keeps the paste-ready block last and puts the Closed block above the verdict. `check-code` still requires copying every progress chat block and no `PASS` before close. Matched. Live behavior waits for the next adversarial `/review-and-report` round. |
| Local checkpoint commit (`fix(review-and-report-progress-bar): implemented`) | `e574d78f`, `agents@da0e298` | 2027-01-01 | Clean trees. Home merge-base `aac97779`; agents merge-base `8b89d08`. |
| `/check-code main plans/fixes/review-and-report-progress-bar` | | | Reviewed sha; Must-Fix resolved and re-checked to `PASS` |
| `/check-ui` | N/A — nothing shipped changed | | Skill markdown only |
