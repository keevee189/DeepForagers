# Fix Spec: One list says which models work and which ones think (`model-roles`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-27 | Vijay: *"Spec approved"*, to *"Is the model-roles spec approved?"* |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(model-roles): implemented`): |
| Archived | Pending | | |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2026-12-27: *"when new models come in, we will change who they are. For all our current work, we can assume: workers = helium(medium) or opus(medium), thinkers = neon(medium) or opus(medium)"*, and *"have a common record where we once specify this config and they should be picked up by all our skills, scripts and prompts"*
- **Order:** after `tool-review-before-live` and `small-process-fixes`, which change the same files (`ready.md` is `fix.md` by then). Not at the same time as `faster-check-daily`.

## 1. Problem & Root Cause
Model names are written by hand in the `agents` repo, in nine skill files, one script and its test. A new model means finding them all, and they already disagree:

| Where | Says today | By the new roles |
| :--- | :--- | :--- |
| `tools/bug-run.mjs`, `MODELS` | Opus and Neon build the fixes | Opus and **Helium** (worker) |
| `skills/bug-run/references/ready.md` | the same, in a table; the conversation itself on Neon | worker; the conversation: thinker |
| `skills/bug-run/references/prepare.md` | Opus and Neon prepare a card | thinker |
| `skills/bug-run/agents/claude/bug-builder.md` | **Sonnet** | Opus (worker) |
| `skills/bug-run/agents/claude/bug-checker.md` | Opus | thinker |
| `skills/verify-build/SKILL.md` | Neon reviews; *a stronger model than yours* | thinker |
| `skills/check-features/SKILL.md` | *your strongest model*: Opus, Neon | thinker |
| `skills/check-feature/SKILL.md`, `skills/check-app-health/SKILL.md` | *stronger than the builder's*, with names as examples | thinker, see 2.3 |
| `skills/run-micro-batch/SKILL.md` | Opus and Neon check a batch | thinker |

`tools/check-features.mjs` also knows model names, to tell from old records which agent built something.

## 2. Proposed Fix & Files Touched

### 2.1 The list: `$AGENT_HOME/agents/models.json`
The only place where today's models are named:
```json
{
  "claude":      { "worker": "Opus (Medium)",          "thinker": "Opus (Medium)" },
  "antigravity": { "worker": "Gemini Helium (Medium)", "thinker": "Gemini Neon (Medium)" }
}
```
- **Worker:** builds and repairs.
- **Thinker:** reviews, checks, and prepares bug cards.
- The effort stands in brackets, always.

### 2.2 The script: `tools/models.mjs`, with tests
- **`models.mjs`** prints the list as a small table.
- **`models.mjs <worker|thinker> --agent <claude|antigravity>`** prints one line, ready for the call. Claude: ``model `opus`, effort `medium` ``. Antigravity: ``the built-in `self` on `Gemini Neon (Medium)` ``.
- **`models.mjs set <agent> <role> "<Model> (<Effort>)"`** changes the list, and with it the two settings files in `skills/bug-run/agents/claude/`, because Claude Code reads model and effort from there (`bug-builder`: worker, `bug-checker`: thinker). It shows the change and the commit command, and commits nothing. An agent runs it only on the user's words.
- **`models.mjs check`** says whether those two files agree with the list.
- **A missing or broken list,** an unknown role or no effort: it stops with a clear message. It never guesses a model.
- It can't know whether a model exists. **If a sub-agent can't be started on the model in the list,** the agent stops and says so, and never takes another one by itself.

### 2.3 Everybody asks the list
- **Scripts:** `tools/bug-run.mjs` reads the list in place of `MODELS`. A run that is open takes the new model from its next step on; its report names the model of each step, as today.
- **Skills:** the files in §1 name the role and the command of 2.2, never a model.
- **Prompts for sub-agents:** the one who starts a sub-agent asks the script first, and names model and effort in the call.
- **"Stronger than the builder"** (`check-feature`, `verify-build` step 6.5, `check-app-health`) becomes: *the reviewer is a thinker. If the builder ran on that same model, it is the other agent's thinker.* That is what happens today, in other words. The automatic reviewers of `/check-daily`, `/check-features` and `/verify-build` stay with their own agent, as today.
- **Global `AGENTS.md`:** one line in *Shared skills*: roles, the list, and that skills and specs name the role.
- **`tools/check-features.mjs`:** besides the names it knows, it takes those in the list. The old names stay, because old records use them.
- **A test** fails if a model name stands anywhere else in `skills/` or `tools/`. Allowed: the list, the two settings files, `check-features.mjs`, the skill `side`, test data, `skills/synced/`.

### 2.4 What does not change
- **Records name the real model,** never the role: review rows, commits, reports, clocks. Otherwise nobody could compare runs later.
- **The model of the user's own conversation** is the user's choice. The list is for sub-agents, and for the recommendations that skills give.
- `/ideate` on High, which Vijay sets himself; the skill `side`, where the user names a model; the local model of the micro batches (opencode).

## 3. Track Checklists
Tracks A and B: `N/A — process only`.

### Track C — Process / Tooling
- [x] **Where it lives:** agents repo, `models.json`, `tools/models.mjs`, and the files in §1 and 2.3, into its `main` on a separate OK that names the repo; this spec in DeepForagers, into the day branch. DeepForagers' `AGENTS.md`, *Second Review*: *a stronger model than the builder's* becomes *a thinker*.
- [x] **Who runs it:** Claude and Antigravity, both system users, in every project. The list is read each time, so a change counts at once.
- [x] **What it can change:** only `set` writes: the list and two settings files. The rest reads.
- [x] **Trial:** §4.
- [x] **Undo:** `git revert` the commit in the agents repo. One model back: `models.mjs set`.

## 4. Trial
From the build's worktree of the agents repo; cases 3 and 4 with a throwaway clone of DeepForagers in `$AGENT_HOME/scratch/`.

| # | Case | Expected |
| :-- | :--- | :--- |
| 1 | `models.mjs`, and both roles for both agents | The four entries of 2.1, in the words of 2.2 |
| 2 | `set antigravity worker "Gemini Test (Medium)"`, then the same for `claude`, `check`, and back | The list and `bug-builder.md` change, nothing else; `check` agrees each time; afterwards `git diff` is empty |
| 3 | A bug run with one ready bug, up to the printed prompt, for each agent | Claude: Opus; Antigravity: Helium |
| 4 | The same run, its model changed with `set` before the next step | The next step names the new model, the report both |
| 5 | A list with a missing role, without effort, and no list | Stops with a clear message each time |
| 6 | **For real, in each agent:** start one sub-agent by the printed line, for a task of one sentence | It starts, on the named model |
| 7 | A model name written into a skill | The test of 2.3 fails, and names the file and line |
| 8 | An old record with *built by Opus 5.6*, one with *Gemini Neon* | The right agent, as today |

- **Case 6** needs one short session in each agent. The one in the agent that did not build this is Vijay's to start.
- **After going live:** the first Antigravity bug run with Helium is compared with the earlier ones: repairs needed, fixes that `/check-daily` took out, minutes per bug.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |
| S1 — `setModel()` wrote `models.json` before validating the Claude agent file | New | `agents@77ecf67` | Regression test in `tools/models.test.mjs`; reviewer re-check `PASS` |
| S2 — `parseArgs()` fell back to `process.cwd()` on missing `--dir` value | New | `agents@77ecf67` | Regression tests for `--dir` and `--agent` in `tools/models.test.mjs`; reviewer re-check `PASS` |
| N1 + N3 — Unused `allModelTokens()` and static-only guard regex | New | `agents@77ecf67` | Wired into `findHardcodedModelHits()` (excluding `gemini`/`claude` prefixes); tests #5/#6 pass; reviewer re-check `PASS` |
| N2 — Double-quoted `commitCommand` | New | `agents@77ecf67` | Single-quote shell escaping with assertion in `tools/models.test.mjs`; reviewer re-check `PASS` |

## 5. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test`; the tests of the agents repo | PASS (agents); DeepForagers `node_modules` not installed in VM | 2026-12-28 | `agents@77ecf67`: `node --test tools/*.test.mjs` → **490 tests, 86 suites, 489 passed, 0 failed, 1 skipped** (69.1 s). `DeepForagers` only changed 1 line in `AGENTS.md` (`node_modules/` absent in this VM; `typecheck`/`build`/`npm test` not run here). |
| Trial (§4) | PASS (Cases 1–5, 7–8; Case 6 Antigravity done, Claude pending Vijay) | 2026-12-28 | Repeated by reviewer from `agents@33609b2` in throwaway `/tmp` clones (cleaned up): Cases 1, 2, 3, 4, 5, 7, 8 all matched expected. **Case 6 (Antigravity):** built-in `self` sub-agent (`3c6636e47297e6560ac4b617423043ad`) started via `Model: inherit` (harness enum only exposes `inherit\|flash_lite\|flash\|pro`) and replied with 1 sentence. **Case 6 (Claude):** pending Vijay (printed line: ``model `opus`, effort `medium` ``). |
| Local checkpoint commit (`fix(model-roles): implemented`) | PASS | 2026-12-28 | `DeepForagers@0cb04b8` (base `20261228` `2a4a700`), `agents@33609b2` (base `main` `a2b290d`); clean trees before review. |
| `/check-code 20261228 plans/fixes/model-roles` | PASS | 2026-12-28 | By a new sub-agent (`bb9a7ce082cd061cbe5edb66dc65432e`, `--review-only`, `Model: inherit`). Reviewed `0cb04b8`, `agents@33609b2`; fixes verified at `agents@77ecf67`. Fixed: `S1`, `S2`, `N1`+`N3`, `N2`; open: none. Standards read: 0 of 7 (process-only). Report: `.reports/fixes/model-roles-check-code.md`. |
| `/check-ui` | N/A — nothing shipped changed | 2026-12-28 | Process/tooling only. |

## 6. Decision Log
- 2026-12-27 · Ideation · Two roles, one list, read by all skills, scripts and prompts · Vijay, *Source*
- 2026-12-27 · Ideation · In Antigravity, Helium builds the bug fixes, no longer Neon · Vijay: *"Yes, Helium builds"* · It follows from Vijay's roles, but replaces a decision in `bug-run`: *"The model that builds: the stronger one, because a builder also judges its own work"*. That reason is weaker now, because `/check-daily` has every fix checked by a new reviewer
- 2026-12-27 · Ideation · Preparing a bug card is thinker's work, because a wrong cause on the card makes the fix wrong · Claude's proposal, confirmed with *"Spec approved"*
- 2026-12-27 · Ideation · A file for scripts (JSON) and not a table in `AGENTS.md`: scripts need it, and every session would carry the table along · Claude's proposal, confirmed with *"Spec approved"*
