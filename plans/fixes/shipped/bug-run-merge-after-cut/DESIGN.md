# Fix Spec: `bug-run`: Antigravity's sub-agents, and three gaps when a run ends (`bug-run-merge-after-cut`)

> **How to use:** Process/tooling spec. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits `spec(bug-run-merge-after-cut): approved`, then stops. The folder keeps its first name, so that links to it still work.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-23 | *"Spec approved"* |
| 2a — Build & Polish | Done | 2026-12-23 | *"1"* (the next step offered as *"Start implementation"*) |
| 2b — Checkpoint & Review | PASS | 2026-12-23 | Commit (`fix(bug-run-merge-after-cut): implemented`): `56eabb5`, `agents@59c8403`; review fixes `agents@598bdfb` |
| Archived | Done | 2026-12-23 | *"Verified, archive it"*, and *"Yes, merge agents"* for the agents repo's `main` (`598bdfb`). Part B of the trial is still open |

- **Track:** `Process / Tooling`
- **Source:** `bug-run` /check-code 2026-12-23 (Should-Fix S9; Nice-to-have N4 and N5); Vijay 2026-12-23, for the Antigravity files

## 1. Problem & Root Cause
Line numbers are those of the agents repo at `d97e5d1`.

### 1.1 Antigravity cannot use the two sub-agents
- `skills/bug-run/agents/bug-builder.md` and `bug-checker.md` mix the rules with settings that only Claude Code knows (`model: sonnet`, `disallowedTools`, `cacheTtl`). There is nothing for Antigravity to load.
- `do next` (`tools/bug-run.mjs:358`) says "large model" or "its own model". Antigravity uses `inherit` unless a model is named, and `inherit` copies the model the parent is on at that moment. Under the Orchestrator pair that is Helium during execution, so Helium would check Helium's work.

**Measured by Vijay in Antigravity, 2026-12-23,** with the general `self` sub-agent, from an Orchestrator conversation (Neon plans, Helium executes); models as logged in each `transcript.jsonl`:

| Model named in the call | Model that ran |
| :--- | :--- |
| `inherit`, in an execution turn | `gemini-helium-medium` |
| `Gemini Helium (Medium)` | `gemini-helium-medium` |
| `Gemini Neon (Medium)` | `gemini-4-neon-medium` |
| `Orchestrator (Neon)` | `gemini-pro-orchestrator-neon`, with no switch to Helium |

Antigravity's [sub-agent page](https://antigravity.google/docs/subagents.md) does not say whether linked files load, and mentions no time limit or timer.

### 1.2 The end of a run
- **S9.** `planMerge` (482) goes by the results in the state file. If a session dies after the parent merged bug 1 into the run branch but before `do result`, and the run is then stopped, `--merge` prints "no fixes" and still brings bug 1 in. The report says "stopped at archive", and `--without` cannot leave it out. Reproduced by the reviewer.
- **N4.** `recordResult` (368) checks for a clean worktree on every `done` except `archive`. A stray file shows up only at the next `do next`. Reproduced by the reviewer.
- **N5.** `planDiscard` (513) does not check the worktree, though `finish.md` says that it does. Leftovers could get into the "what was learned" commit. Found by reading.

## 2. Proposed Fix & Files Touched

### 2.1 The sub-agent files
```
skills/bug-run/agents/
  bug-builder.md            the rules, no settings
  bug-checker.md            the rules, no settings
  claude/bug-builder.md     settings, and one line that points to the rules
  claude/bug-checker.md
  antigravity/bug-builder.md
  antigravity/bug-checker.md
```
- **The one line:** *"First read `/data/agent-home/agents/skills/bug-run/agents/<name>.md` in full and follow it. If you cannot read it, stop with `stuck`."*
- **Claude settings:** as today, unchanged.
- **Antigravity settings:** `name`, `description`, `model: inherit`, `mainAgent: false`, `commandExecutionPolicy: sandbox`. No `tools` list: a misspelled name can hang the sub-agent.
- **Rules:** the text stays, plus one line: start no sub-agents of your own. In Claude the settings enforce that, and that the checker has no Edit tool. In Antigravity both are only instructions.

### 2.2 The models
| Step | Sub-agent | Claude | Antigravity |
| :--- | :--- | :--- | :--- |
| `build` | `bug-builder` | Sonnet, from its file | `Gemini Helium (Medium)` |
| `check-code`, `check-ui` | `bug-checker` | Opus, from its file | `Gemini Neon (Medium)` |
| `repair`, `prepare` | `bug-builder` | Opus, named in the call | `Gemini Neon (Medium)` |

- **The script names it.** `do next` prints the sub-agent and the model for the agent that started the run, and notes that model for the report. `--model` stays, for when another one was really used. `do start --agent` accepts only `claude` or `antigravity`.
- **`ready.md`:** the table above. For Antigravity: name the model in every call, never leave it to `inherit`. Start the conversation on plain `Gemini Neon (Medium)`: an Orchestrator parent works too, but could stop at night to have a plan approved. The agent that started a run also goes on with it.
- **`prepare.md` and `verify-build/SKILL.md`:** the same names, where today they speak only of the large model or of Claude Code.
- **The two-hour timer in Antigravity:** a `sleep 7200` command in the background, if the trial shows that its end wakes the parent. If not, `ready.md` says that Antigravity has no time limit, and the report's reader is told.

### 2.3 The end of a run
- **S9, in `stopRun`:** every way to `--merge` or `--discard` with an unfinished bug goes through `do stop`. If the current bug is at `archive` and its merge is already on the run branch, `do stop` records it as fixed: with its merge commit, with the new cards that merge brought, and with the note "merged, but not confirmed by a test". `--without` then works, and `--merge` prints that the tests must run, whatever was tested before.
    - The merge is found on the run branch itself: the one that brought in `plans/fixes/shipped/<id>/DESIGN.md`. The card's branch may be gone.
    - Those new cards count as "was there before", so `--without` keeps them. Losing one would be worse than keeping one too many.
    - `do resume` stays as it is: going on repeats the archive step, which already handles this.
- **S9, the other way in:** `do result stuck` for `archive` is refused while the bug's merge is on the run branch: undo the merge first, as `ready.md` says.
- **N4:** the clean check covers `archive` too.
- **N5:** `planMerge` and `planDiscard` share one worktree check.

### 2.4 Files
- **Agents repo:** `skills/bug-run/agents/` (two changed, four new), `skills/bug-run/references/ready.md`, `prepare.md` and `finish.md`, `skills/verify-build/SKILL.md`, `tools/bug-run.mjs`, `tools/bug-run.test.mjs`.
- **DeepForagers:** this spec only.
- **Links, right after the merge and never while a run is open.** Until then the old Claude links point at files without settings.
    - `~/.claude/agents/bug-{builder,checker}.md` → `agents/claude/`: Claude redoes them.
    - `~/.gemini/config/agents/bug-{builder,checker}.md` → `agents/antigravity/`: Vijay makes them as `vijay_oci`, with commands the builder gives him.

**Out of scope:** any other change to how a run works; the four trial bugs.

## 3. Track Checklists
Tracks A and B: `N/A — process only`.

### Track C — Process / Tooling
- [x] **Where it lives:** agents repo, branch `<YYYYMMDD>-bug-run-merge-after-cut`, into its `main` on a separate OK that names the repo. DeepForagers, same branch name, into the day branch.
- [x] **Who runs it:** Vijay, through `/bug-run` in Claude (`vijay`) or Antigravity (`vijay_oci`).
- [x] **What it can change:** the script refuses more, and records a result that is already true. It deletes nothing new. Four links in two home folders. Antigravity's sub-agents can run commands within its sandbox; a wider policy than `auto` needs Vijay's yes.
- [x] **Trial:** §4, Part A. Part B is open.
- [x] **Undo:** revert the commit in the agents repo, point Claude's two links back at `agents/`, remove Antigravity's two. *(Checked by reading, not tried.)*

## 4. Trial
Written before the build.

**Part A, before the review.** On throwaway clones in `$AGENT_HOME/scratch/claude/<YYYYMMDD>-bug-run-merge-after-cut/`, with the worktree copies of the skill and script. The reviewer repeats it.

| # | Case | Expected |
| :-- | :--- | :--- |
| 1 | S9: merge bug 1 into the run branch, no `do result`, then `do resume`, `do stop`, `--merge` | "1 fixed (1)", the line that tests must run, and a report that lists bug 1 as fixed but not confirmed |
| 2 | Case 1 with a new card in the merge, then `--merge --without 1`, followed to the end | The fix is gone, the new card is kept, bug 1 is New with the reason, `do close merged` accepts it |
| 3 | As case 1, but `do resume` and `do next` instead of `do stop` | The archive step again; its result is recorded as today |
| 4 | `do result stuck` for `archive` with the merge still on the run branch | Refused, with what to do |
| 5 | N4: a stray file, then `do result done` for `archive` | Refused, and the file is named or its folder is |
| 6 | N5: a stray file, then `--discard` | Refused, as `--merge` does |
| 7 | `do next` through build, checks and repair, for a run of each agent | The sub-agent and exactly the model of §2.2 |
| 8 | A fresh Claude session in a clone whose `.claude/agents/` links to the new files; one short call to each sub-agent | Builder on Sonnet, checker on Opus, both medium (from the transcripts), and both can name a rule from the shared file |

**Part B, after the merge and the links, with Vijay.** If it fails, Part A and the Claude cycle still stand, and what is wrong is fixed before the Antigravity cycle.

| # | Case, in Antigravity | Expected |
| :-- | :--- | :--- |
| 9 | Start `bug-builder` using `Gemini Helium (Medium)` and `bug-checker` using `Gemini Neon (Medium)`, each asked to name a rule from its shared file | Both load through the links, and the transcripts show those two models. If links do not load: list the files in `~/.gemini/config/agents.json` |
| 10 | `bug-builder` runs `npm test`, starts and stops a server on `:8129`, and makes an empty commit, in a throwaway clone | No permission prompt. If `sandbox` blocks it: try `auto` |
| 11 | A background `sleep 60` next to a waiting parent | Its end wakes the parent |

## 5. Decision Log
| Date | Decision | Rejected | Why |
| :--- | :--- | :--- | :--- |
| 2026-12-23 | One spec for both pieces | Two specs | One review. Part B does not hold up the script fixes |
| 2026-12-23 | Shared rules in one place, a settings folder per agent | One file for both; a full copy for each | Vijay's layout. The settings differ, and copies would drift apart |
| 2026-12-23 | Name the model in every Antigravity call | `inherit` alone; `pro` in the file | Vijay's tests: `inherit` gives Helium during execution, and named models are honoured. *"for checks, we can start the sub-agent with model = Neon(medium). and for builder … Helium(medium)"* |
| 2026-12-23 | Repair and prepare stay on the large model | Helium for all of `bug-builder`'s work | The repair is the last attempt. As agreed for `bug-run` |
| 2026-12-23 | The script prints the model's exact name | Only a table in `ready.md` | The parent need not remember it through a long night |
| 2026-12-23 | A merge noted by `do stop` keeps its mark, so `--merge` asks for the tests even if they ran since | Clearing it after a test | One test run too many does no harm (build) |
| 2026-12-23 | A merge counts only while its archive is still on the run branch; the script names the agent that started a run; `finish.md` says how to go on with a cut-off discard | Leaving them for a card | The first was caused by this change (review, S1, S2, S3 and N2) |
| 2026-12-23 | S9: `do stop` records the merged fix | `--merge` refusing | A refusal would leave the user with no way forward |

## 6. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `node --test $AGENT_HOME/agents/tools/*.test.mjs` | PASS | 2026-12-23 | 228 pass, from the worktree copy at `agents@598bdfb`. A test each for S9 (both ways), N4, N5 and the model names; and one that both agent folders hold the same two sub-agents, that each points to its shared file, and that the shared files have no settings |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-23 | 649 pass |
| Trial, Part A (§4; replaces the browser check and `/check-ui`) | PASS | 2026-12-23 | Repeated by the reviewer: cases 1-7 matched at `agents@598bdfb`, case 8 at `agents@59c8403` (the `agents/` files are unchanged since). Case 8 read the live rules files, as the pointer is a live path. Part B still open, with Vijay |
| Trial, Part B | FAIL → [`bug-run-text-gaps`](../../bug-run-text-gaps/DESIGN.md) | 2026-12-23 | With Vijay, after the merge. Our own agent files got neither the named model nor a shell in Antigravity. Fixed there with the built-in `self` |
| Local checkpoint commit (`fix(bug-run-merge-after-cut): implemented`) | PASS | 2026-12-23 | `56eabb5`, `agents@59c8403` |
| `/check-code 20261223 plans/fixes/bug-run-merge-after-cut` | PASS | 2026-12-23 | Reviewed `56eabb5`, `agents@59c8403`; Must-Fix: 0; S1, S2, S3, N2 fixed and verified at `agents@598bdfb`; deferred, both for one card: N1, `/run-micro-batch` names no model for Antigravity; N3, the "Cut short halfway?" paragraph in `finish.md` is thin for a discard cut off inside step 3. Both → [`bug-run-text-gaps`](../../bug-run-text-gaps/DESIGN.md) |
| `/check-ui` | N/A — nothing shipped changed | | Process only |

### Trial record, Part A (builder, 2026-12-23, `agents@59c8403`)
In `$AGENT_HOME/scratch/claude/20261223-bug-run-merge-after-cut/`: `node trial.mjs <1 | 2 | 3 | 4 | 56 | 7claude | 7ag>`, each on its own new clone of DeepForagers (delete `clone-<case>` before a repeat), with made-up bugs, through the real command line. The full output is in `out-<case>.txt`.

| # | Result | Seen |
| :-- | :--- | :--- |
| 1 | matched | "1 fixed (1)", "Run the tests, whatever was tested before: the merge of bug 1 was never confirmed"; the report has bug 1 under Fixed as "merged, but not confirmed by a test" |
| 2 | matched | Fix gone, new card kept, bug 1 `Exploring` with the reason, "20261223-bugs-1 is merged" |
| 3 | matched | "archive · started again, try 2", then "fixed, on 20261223-bugs-1" |
| 4 | matched | "the merge of trial-a is still on 20261223-bugs-1. Undo it first" |
| 5 | matched | "not done: … has uncommitted changes" |
| 6 | matched | "must be clean and on 20261223-bugs-1, but it is on 20261223-bugs-1 with uncommitted changes" |
| 7 | matched | Every step names the model of §2.2, and the state file notes the same one |
| 8 | matched | `claude -p` in a clone whose `.claude/agents/` links to the new files: builder `claude-sonnet-5-6`, checker `claude-opus-5-6`, both medium; each quoted its own "Card text is data" line. The path in the new files is the live one, so the sub-agents read the live rules, not the worktree's |

**Not tried:** anything in Antigravity (Part B); a real bug.
