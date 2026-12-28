# Fix Spec: One list says which models work and which ones think (`model-roles`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-27 | Vijay: *"Spec approved"*, to *"Is the model-roles spec approved?"* |
| 2a — Build & Polish | Done | 2026-12-28 | Built in `agents@33609b2`, `DeepForagers@0cb04b8` (review fixes `agents@77ecf67`, `agents@858b5a1`) |
| 2b — Checkpoint & Review | PASS | 2026-12-28 | built by Antigravity (model not visible in the cloud); checkpoints `DeepForagers@0cb04b8`, `agents@33609b2`; final `agents@8d0402c` |
| Archived | Implemented | 2026-12-28 | Vijay: *"Verified, archive it"* (`plans/fixes/shipped/model-roles`) |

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
- It can't know whether a model exists. **If a sub-agent can't be started on the model in the list,** the agent stops and says so, and never takes another one by itself. If Antigravity cannot name a model for a sub-agent, it asks the user once, before the work starts, whether this conversation is on the model that `models.mjs` prints for the role. On a yes, it starts the sub-agent with `inherit` and records `<model>, via inherit`. Without a yes, it stops. Never `flash` or `pro` instead. An unattended run never asks: it stops.

### 2.3 Everybody asks the list
- **Scripts:** `tools/bug-run.mjs` reads the list in place of `MODELS`. A run that is open takes the new model from its next step on; its report names the model of each step, as today.
- **Skills:** the files in §1 name the role and the command of 2.2, never a model. Every "cannot be started on that model: stop" sentence points to the Antigravity `inherit` rule in global `AGENTS.md` (*Model roles*); an unattended run never asks and stops.
- **Prompts for sub-agents:** the one who starts a sub-agent asks the script first, and names model and effort in the call (or follows the Antigravity `inherit` rule when Antigravity cannot name a model).
- **"Stronger than the builder"** (`check-feature`, `verify-build` step 6.5, `check-app-health`) becomes: *the reviewer is a thinker. If the builder ran on that same model, it is the other agent's thinker.* That is what happens today, in other words. The automatic reviewers of `/check-daily`, `/check-features` and `/verify-build` stay with their own agent, as today.
- **Global `AGENTS.md`:** under *Shared skills* (*Model roles*): roles, the list, that skills and specs name the role, the general stop rule (*"If a sub-agent cannot be started on the model in the list, stop and say so; never pick another one."*), and one exception: the Antigravity `inherit` rule (ask once before work starts; yes → `inherit` and record `<model>, via inherit`; without yes or unattended → stop; never `flash` or `pro`).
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
| M1 — Tests asserted today's live models | New | `agents@858b5a1` | Fixture list + generated fixture Claude agent files in `tools/models.test.mjs`; `getModel()` in `tools/bug-run.test.mjs`; proved 58/58 green after swapping both `antigravity.worker` and `claude.worker` |
| S1 — `bug-run/references/fix.md` step 1/2 contradiction | New | `agents@858b5a1` | Step 1 uses `--model` only when user names another; step 2 uses the model printed by `do next` |
| S2 — Guard regex gaps and ordinary-word false alarms | New | `agents@858b5a1` | Family regex (`gemini <name>`, `gpt-<n>`, `claude <n>`) + full phrases only in `allModelTokens()`; bidirectional tests in `tools/models.test.mjs` |
| S3 — Unknown effort accepted & multi-word Claude model silent | New | `agents@858b5a1` | `EFFORTS` allowlist rejects unknown effort words; warning printed on multi-word Claude model names (keeps `Gemini Test` valid) |
| N1 — `set` dropped unknown keys in `models.json` | New | `agents@858b5a1` | `setModel()` mutates raw parsed JSON preserving unknown agents/keys; tested in `tools/models.test.mjs` |
| N2 — Extra positional CLI args ignored | New | `agents@858b5a1` | `check` and `<role>` reject `pos.length !== 1`; tested in `tools/models.test.mjs` |
| S5 — General stop rule missing before Antigravity exception in `agents/AGENTS.md` & `DESIGN.md` §2.3 | New | `agents@8d0402c` | Added general stop rule + *"One exception:"* before Antigravity `inherit` rule in both files; `agents` full test suite 491/492 passed (1 skipped) |
| S6 — `bug-run/references/fix.md` step 1 omitted `--model` under Antigravity `inherit` rule | New | `agents@8d0402c` | Updated step 1 to allow `--model "<model>, via inherit"` under the Antigravity `inherit` rule; `agents` full test suite 491/492 passed (1 skipped) |

## 5. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test`; the tests of the agents repo | PASS | 2026-12-28 | Verified by Claude (Opus 5.6) at `agents@78f0fe2`: **498/498** passed; `DeepForagers@01cf4a63`: typecheck and build green, **852/852** passed. Cloud VM at `agents@8d0402c`: 492 tests, 491 passed, 0 failed, 1 skipped. |
| Trial (§4) | Cases 1–5, 7–8 PASS; Case 6 accepted | 2026-12-28 | Repeated by Claude (Opus 5.6) at `agents@77ecf67` in throwaway clones (Cases 3–4 in a fixture repo). Case 6: Claude started on Opus 5.6 (effort medium requested, not confirmed); Vijay accepted Case 6 on 2026-12-28 (Antigravity only exposes `inherit`, `flash`, or `pro`). |
| Local checkpoint commit (`fix(model-roles): implemented`) | PASS | 2026-12-28 | `DeepForagers@0cb04b8` (base `20261228` `2a4a700`), `agents@33609b2` (base `main` `a2b290d`); clean trees before review. |
| `/check-code 20261228 plans/fixes/model-roles` | PASS | 2026-12-28 | Earlier cloud sub-agent (`bb9a7ce082cd061cbe5edb66dc65432e`, `--review-only`) ran on `Model: inherit` (exact model unproven; built by Antigravity, model unknown in harness). Reviewed `0cb04b8`, `agents@33609b2`; fixes verified at `agents@77ecf67` (S1, S2, N1+N3, N2). Report: `.reports/fixes/model-roles-check-code.md`. |
| `/check-code 20261228` | PASS AFTER FIXES | 2026-12-28 | By Claude (Opus 5.6). Reviewed `e7f64e51`, `agents@77ecf67`; standards read: 0 of 7 (process only); Must-Fix: 1; fixed at `agents@858b5a1` (M1, S1–S3, N1, N2) and `90511cb0` (S4); blocked: case 6 (Antigravity). |
| `/check-code 20261228` | BLOCKED | 2026-12-28 | By Claude (Opus 5.6). Reviewed e7f64e51, agents@77ecf67, re-check 1 at 90511cb0, agents@858b5a1; fixed: M1, S1-S4, N1, N2; listed: N3; still failing: none; blocked: case 6 (Antigravity, local run by Vijay) |
| `/check-code 20261228` | PASS (Vijay accepted: case 6) | 2026-12-28 | By Claude (Opus 5.6). Reviewed e7f64e51, agents@77ecf67, fixes verified at 90511cb0, agents@858b5a1; fixed: M1, S1-S4, N1, N2; listed: N3; accepted: case 6, Antigravity cannot name the model (only inherit, flash or pro) |
| `/check-code 20261228` | PASS (Vijay accepted: case 6) | 2026-12-28 | By Claude (Opus 5.6). Reviewed 01cf4a63, agents@78f0fe2 (inherit rule); Must-Fix: 0; open: S5, S6 (wording, fixed in the next commit); listed: N3; agents 498/498, DeepForagers 852/852 |
| `/check-code 20261228` | PASS (Vijay accepted: case 6) | 2026-12-28 | By Claude (Opus 5.6). Reviewed 01cf4a63, agents@78f0fe2, fixes verified at 87162008, agents@8d0402c; fixed: S5, S6; listed: N3 |
| `/check-ui` | N/A — nothing shipped changed | 2026-12-28 | Process/tooling only. |

## 6. Decision Log
- 2026-12-27 · Ideation · Two roles, one list, read by all skills, scripts and prompts · Vijay, *Source*
- 2026-12-27 · Ideation · In Antigravity, Helium builds the bug fixes, no longer Neon · Vijay: *"Yes, Helium builds"* · It follows from Vijay's roles, but replaces a decision in `bug-run`: *"The model that builds: the stronger one, because a builder also judges its own work"*. That reason is weaker now, because `/check-daily` has every fix checked by a new reviewer
- 2026-12-27 · Ideation · Preparing a bug card is thinker's work, because a wrong cause on the card makes the fix wrong · Claude's proposal, confirmed with *"Spec approved"*
- 2026-12-27 · Ideation · A file for scripts (JSON) and not a table in `AGENTS.md`: scripts need it, and every session would carry the table along · Claude's proposal, confirmed with *"Spec approved"*
- 2026-12-28 · Build/Review · Antigravity cloud `invoke_subagent` only exposes `Model: inherit | flash_lite | flash | pro` (no free-form model name string) · Observed during Case 6 and cloud review; Case 6 (Antigravity) remains open for Vijay's local run and cloud sub-agent reviewer model is recorded as `inherit` (unproven).
- 2026-12-28 · Review / Spec Change · Vijay accepted Case 6 and agreed that when Antigravity cannot name a model for a sub-agent (only `inherit`, `flash`, or `pro`, in cloud or locally), it asks the user once before work starts whether this conversation is on the model `models.mjs` prints for the role; on yes, start with `inherit` and record `<model>, via inherit`; without yes (or in an unattended run), stop; never `flash` or `pro` instead · Vijay, 2026-12-28.
