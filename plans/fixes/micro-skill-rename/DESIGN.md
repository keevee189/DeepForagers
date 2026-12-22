# Fix Spec: Put "micro" in the batch skill names (`micro-skill-rename`)

> **How to use:** Process/tooling spec. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits `spec(micro-skill-rename): approved`, then stops. No skill, script or test changes until *"Start implementation"*.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-22 | Vijay: *"Spec approved: rename"*. Draft asked for with *"ok. sounds good"*, in answer to "Want me to write these two specs" |
| 2a — Build & Polish | Done | 2026-12-22 | Vijay: `/build @plans/fixes/micro-skill-rename/`, then *"Ready for review"*. Branch `20261222-micro-skill-rename` in both repos |
| 2b — Checkpoint & Review | In review | 2026-12-22 | Commit (`fix(micro-skill-rename): implemented`): `05bbfca`, `agents@ada090f` |
| Archived | Pending | | |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2026-12-22: *"if we want to be clear, we can even rename"*. Ships before [`fix-bugs-skill`](../fix-bugs-skill/DESIGN.md), which uses the new names.

## 1. Problem & Root Cause
Four skills run the local model's small fix cards, but none of their names says so. `fix-bugs`, planned next, is for big bugs. Beside it, `check-fixes` would sound like its review, when that is really `/verify-build`.

## 2. Proposed Fix & Files Touched

### 2.1 New names

| Now | New | What it does |
| :--- | :--- | :--- |
| `build-batch` | `build-micro-batch` | Picks the cards and writes the batch |
| `run-batch` | `run-micro-batch` | Runs the local model |
| `check-batch` | `check-micro-batch` | Shows progress |
| `check-fixes` | `check-micro-fixes` | Reviews the results |

The script `tools/check-batch.mjs` and its test get the new name too (`check-micro-batch.mjs`). `oc-card.mjs` keeps its name.

What the skills do, their gates and the approval words (*"Spec approved"*, *"Run the batch"*) stay the same. The old commands stop working; there are no aliases.

### 2.2 Old records still count
`check-fixes` is written into review rows and batch tables, and code reads it there. Each place below accepts both names; new records use only the new one.

| Place | What it reads |
| :--- | :--- |
| agents `tools/project-summary.mjs` | Review rows (`parseDoc`), the verdicts taken from them (`bucketSpec`, `bucketCard`), the check named on a card's Source line, and the `check-fixes` column of batch tables |
| agents `tools/check-micro-batch.mjs` | The final-`PASS` row (`hasFinalPass`) |
| agents `skills/scaffold-project/templates/tests/standards-sync.test.ts` | The review row of archived specs |
| DeepForagers `tests/standards-sync.test.ts` | The same |

Missing one would make a reviewed card look unreviewed, so each place gets a test with an old row and a new row.

### 2.3 Files

| Repo | File | Change |
| :--- | :--- | :--- |
| agents | `skills/{build-batch,run-batch,check-batch,check-fixes}/` | `git mv` to the new names; `name:`, title, commands and links inside |
| agents | `tools/check-batch.mjs`, `tools/check-batch.test.mjs` | `git mv`; the next steps it prints |
| agents | `tools/{project-summary,bug-sweep,oc-card}.mjs` and their tests | Import path, printed commands, §2.2 |
| agents | `skills/{build,ideate,ship-build}/SKILL.md`, `opencode/commands/precheck.md` | Names |
| agents | `skills/scaffold-project/templates/tests/standards-sync.test.ts` | §2.2 |
| agents | `AGENTS.md` | Names, plus one line giving the old names, so old records can be understood |
| DeepForagers | `AGENTS.md`, `plans/fixes/micro/README.md` | Names |
| DeepForagers | `tests/standards-sync.test.ts` | §2.2 |

### 2.4 Left as they are
- **History:** `shipped/`, `abandoned/`, `batches/`, code reviews, `micro/HISTORY.md` and `tools/reports/*.csv`.
- **Open cards and specs.** Editing them would change approved cards, and make the next `/bug-sweep` ask for each bug's description again. A `/check-fixes` row on an open card is filled in as it is.
- **opencode's `fix-bug`, `fix-flags` and `precheck` commands** keep their names.

### 2.5 Timing
- Build and merge only while `check-batch.mjs` reports no active batch.
- `scaffold-lifecycle-sync` is approved and also changes the scaffold template. Whichever ships second merges the other's change and re-runs its tests.
- The two merges (agents `main` and the day branch) happen back to back. In between, DeepForagers' `AGENTS.md` names skills that no longer exist.

## 3. Track Checklists
Track A: `N/A — no app change`. Track B: `N/A — no app change`.

### Track C — Process / Tooling
- [ ] **Where it lives:** §2.3. DeepForagers is the home repo (day branch). agents merges into `main`, which makes it live for every agent and needs its own OK.
- [ ] **Who runs it:** Vijay, in Claude (`vijay`) or Antigravity (`vijay_oci`). `project-summary` and `bug-sweep` use the script.
- [ ] **What it can change:** nothing new. Skills and scripts keep the permissions they have today.
- [ ] **Trial:** §4.
- [ ] **Undo:** `git revert` of the named commits in both repos. If a card was reviewed under the new name in between, keep the changes in §2.2, or its row is no longer recognised.

## 4. Trial (expected results written before the build)
Run from the worktree copies, against a clone of the day branch:

| # | Case | Expected |
| :-- | :--- | :--- |
| 1 | `project-summary.mjs` and `check-micro-batch.mjs --json`, before and after | The same output, apart from the new names and the time |
| 2 | `bug-sweep.mjs` with the saved `SWEEP.md`, before and after | The same 18 stops in the same order; no card needs describing again |
| 3 | In the clone, a card with a final `PASS` row: once `/check-fixes b1`, once `/check-micro-fixes b1` | Both read as reviewed, by `project-summary`, `check-micro-batch --candidates` and `npm test` |
| 4 | A batch table with a `check-micro-fixes` column holding a failure | `project-summary` counts it as it does today |
| 5 | Search both repos for the old names, leaving out §2.4 | Only the lines from §2.2, their tests, and the one line in `AGENTS.md` |
| 6 | A fresh agent follows `check-micro-batch/SKILL.md` | "No active batch", next step `/build-micro-batch` |

**After it is live:** the four new names appear in Claude and in Antigravity, and the old ones are gone.

## 5. Decision Log
| Date | Decision | Why / rejected |
| :--- | :--- | :--- |
| 2026-12-22 | Rename the three batch skills | Vijay: *"if we want to be clear, we can even rename"* |
| 2026-12-22 | Rename `check-fixes` too | Vijay: *"Yes, all four"*. Leaving it would keep the most confusing name of the four |
| 2026-12-22 | Its own change, before `fix-bugs` | Vijay: *"ok. sounds good"* |
| 2026-12-22 | Rename the script `check-batch.mjs` too | Proposed by Claude: its command is shown to Vijay during a run |
| 2026-12-22 | Leave open cards as they are | Proposed by Claude: see §2.4 |
| 2026-12-22 | The choices above marked "Proposed by Claude" | Settled by Vijay's *"Spec approved: rename"*. It covers this spec only, not `fix-bugs-skill` |
| 2026-12-22 | `project-summary` reads the old and new review names as one check, shown as `check-micro-fixes` | Found while building: as two checks, a FAIL under the old name would stay open after a PASS under the new one |

## 6. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `node --test tools/*.test.mjs` (agents) | 157/157 pass | 2026-12-22 | agents `b201349` |
| `npm run typecheck && npm run build && npm test` | 640/640 pass | 2026-12-22 | DeepForagers `46959cb` |
| Trial (§4; replaces the browser check and `/check-ui`) | Builder: matched | 2026-12-22 | agents `b201349`, DeepForagers `46959cb`, in clones of the day branch. **1:** `project-summary.mjs`, `check-micro-batch.mjs --json` and `--candidates` differ only in names and time. **2:** `bug-sweep.mjs --json`, then `--judged` with `{}`: same 18 stops and order, 0 cards to describe. **3:** open and shipped cards with each name read as reviewed by all three, `npm test` 640/640; a FAIL row under the new name is rejected. **4:** a FAIL under either column is one open "micro run" finding. **5:** `git grep` finds only the §2.2 lines, their tests and the `AGENTS.md` note. **6:** a fresh agent got "No active batch", next `/build-micro-batch`. Use a real folder as `AGENT_HOME`: through a symlink the script prints nothing, which `check-batch.mjs` on `main` also does |
| Local checkpoint commit (`fix(micro-skill-rename): implemented`) | Done | 2026-12-22 | `05bbfca`, `agents@ada090f`; the WIP commits named in this table, squashed with the same content |
| `/check-code <base-branch> plans/fixes/micro-skill-rename` | | | Reviewed sha; Must-Fix resolved and re-checked to `PASS`; deferred items |
| `/check-ui` | N/A — nothing shipped changed | | |
