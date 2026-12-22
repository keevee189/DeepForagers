# Fix Spec: Fix the big bugs by their number in the list (`fix-bugs-skill`)

> **How to use:** Process/tooling spec. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits `spec(fix-bugs-skill): approved`, then stops. No skill or script changes until *"Start implementation"*.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-22 | Vijay: *"Spec approved: fix-bugs"*. Build only after `micro-skill-rename` has shipped. Draft asked for with *"ok. sounds good"*, in answer to "Want me to write these two specs" |
| 2a — Build & Polish | Built, waiting for review | 2026-12-22 | Vijay: *"lets first finish all the builds"* |
| 2b — Checkpoint & Review | In review | 2026-12-22 | Vijay: *"Ready for review"*. Commit (`fix(fix-bugs-skill): implemented`): `3a4a533`, `agents@6c73e50` |
| Archived | Pending | | |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2026-12-22: *"i want an easy way to say fix-bugs [list], that should fix the list of bugs ided in the list from the recent bug-sweep list"*. Builds on [`bug-sweep`](../shipped/bug-sweep/DESIGN.md).
- **Needs first:** [`micro-skill-rename`](../shipped/micro-skill-rename/DESIGN.md) shipped. This spec uses the new names.

## 1. Problem & Root Cause
1. **No step from the list to the fix.** `/bug-sweep` shows numbered bugs, but fixing one means finding its card name and picking the right command.
2. **The list mixes two routes.** Small cards go to the local model in batches; the rest go to a big agent. Both get numbers.
3. **The list shown is not saved.** "Only Low" was filtered by hand on 2026-12-22, so nothing on disk knew which bugs Vijay was looking at.
4. **Most bugs aren't ready.** Of the 12 big stops that day, one was finalized and free to start. A command that just fixed everything would skip Vijay's approvals.

## 2. Proposed Fix & Files Touched

### 2.1 Big and small
- **Small:** a micro card marked `local-ok` with fewer than two failed attempts, the same rule `/build` uses.
- **Big:** every other bug. That is full fix specs, cards that need a bigger model, and small cards that failed twice.

A stop with several cards is big if any of them is.

### 2.2 `/bug-sweep` shows the big ones

| The user says | List |
| :--- | :--- |
| `/bug-sweep`, `/bug-sweep 3` | Big bugs only, or the top 3 of them |
| *"only Low"*, *"high priority ones"* | Big bugs with that rating, **keeping their numbers from the full list** |
| `/bug-sweep small` | Small bugs only, so they can still be walked, rated and marked Later |

- **One line for the rest**, under the list, without numbers:
  > *Small bugs, for `/build-micro-batch`: 6 (2 High: Humpback Bubble-Net story, chapter 1 · Antarctic Orca story, desktop and tablet). Say "small" to see them.*
- **Finalized bugs are marked** ` · ready` in the list, so it is clear which numbers `fix-bugs` can fix. This only means the card passes the script's checks in §2.4.
- The last line of the list also offers `fix-bugs <numbers>`.
- The agent still describes new and changed small bugs. `SWEEP.md` keeps its format and still holds every bug.

### 2.3 The list is saved
Each time a list is printed, the script writes `$AGENT_HOME/scratch/<agent>/bug-sweep/<repo folder name>.json`, replacing the last one. It holds the time, the repo, the filter, and for each number its card ids, card versions, place, sentence and rating.

- Each agent has its own file, so Claude and Antigravity never use each other's numbers.
- *"Move 7 to 2"* changes only the walk. The numbers stay those of the printed list.
- The sweep still never edits a card, and still asks before writing `SWEEP.md`.

### 2.4 `fix-bugs`

| The user says | What happens |
| :--- | :--- |
| `fix-bugs 5,12` (also `5 12`, `[5,12]`, `9-12`) | Shows what each number means, then starts. Typing the numbers is the go-ahead |
| `fix-bugs` | Takes every bug on the last list, shows them, and waits for one yes. Bugs marked Later or Drop are left out |

**It asks for one yes even with numbers** if the list is from an earlier day, or a picked card has changed since the list was shown. The numbers still point to the right cards, but Vijay may be thinking of an older version. A card he approved after seeing the list also counts as changed, so that costs one extra yes.

**It stops without starting anything** if:
- there is no saved list, or it belongs to another repo
- a number is not on the list
- the folder is not on the day branch, or has uncommitted changes

**What it checks on each card.** The script reads the card as it is now; the first match wins:

| Card | Result |
| :--- | :--- |
| Closed since the list | Says so |
| Small | Points to `/build-micro-batch` |
| Already started: a build branch, or an unmerged `fix(<id>): implemented` commit on any local branch | Names the branch |
| Skipped by an earlier run: an unmerged `docs(<id>): builder notes (skipped)` commit | Names the branch with the notes |
| In review, needs fixes, or waiting to be archived | Says so, with its next step |
| Not finalized: exploring, needs a decision, parked, needs tidying | **Warns that it needs finalizing**, with the exact next step |
| Names another open card under `Depends on` | Warns and names it, unless that card is ready and in the same run on the shared branch. Then the other card is built first |
| Otherwise | Ready |

For a stop with several cards, each card gets its own result.

**Then the agent reads each ready card.** If it still leaves Vijay a choice, such as "either move the panel or hide the card", the agent asks before building that one. A script can't see this.

If nothing is ready, it shows the warnings and stops.

### 2.5 Building
`fix-bugs` adds no new way of building. It calls `/build` with the cards already picked:

1. **Cards that need a bigger model** share one branch, `<YYYYMMDD>-micro-escalated`, using `/build`'s Batch Mode: failing test first, smallest fix, one commit per card. At most 10 per run; it names any left over.
2. **Each full spec** gets its own `/build <id>`, branch and review.
3. **One branch at a time**, in list order. The shared branch takes the place of its first card. After each branch, the usual stops apply: Vijay looks at it and says *"Ready for review"*, then `/verify-build`. The next branch starts once that one has its `PASS`, or when Vijay says *"next"*.
4. At each stop it says which picked bugs are still to come. If the session is lost, `fix-bugs` with the same numbers carries on: bugs already started are skipped.

**Never:** approve or edit a card's spec, archive, merge or push. `/build` still writes its usual notes on the cards it builds.

**A new `/build` option:** `/build --cards <id> <id>…` runs Batch Mode on exactly those cards, and refuses any that is not finalized. When `fix-bugs` calls it, the go-ahead has been given, so it does not ask again.

### 2.6 Files

| Repo | File | Change |
| :--- | :--- | :--- |
| agents | `skills/fix-bugs/SKILL.md` | New |
| agents | `tools/fix-bugs.mjs`, `tools/fix-bugs.test.mjs` | New. Reads the saved list and prints the result for each number. Read-only |
| agents | `tools/bug-sweep.mjs`, `tools/bug-sweep.test.mjs` | Big and small, `--only <rating>`, `--small`, `--list <file>`, the small line, the ready mark |
| agents | `tools/project-summary.mjs` and its test | Pass on a card's number of attempts |
| agents | `skills/bug-sweep/SKILL.md` | §2.2 and §2.3 |
| agents | `skills/build/SKILL.md` | `--cards` |
| agents | `AGENTS.md` | `/fix-bugs` in the skill list, and in guardrail 2 as a go-ahead for the bugs it names |

```text
node $AGENT_HOME/agents/tools/fix-bugs.mjs [--repo <path>] --list <saved list> [<numbers>] [--json]
```

DeepForagers changes nothing except this spec.

### 2.7 Out of scope
- Fixing small cards, or starting a batch.
- Approving or finalizing cards from `fix-bugs`.
- Features, episodes, tools, and cards that are `not a bug`.
- Renaming opencode's `fix-bug` command. It builds one small card for the local model; the new skill says it is not for that agent.

## 3. Track Checklists
Track A: `N/A — no app change`. Track B: `N/A — no app change`.

### Track C — Process / Tooling
- [ ] **Where it lives:** §2.6. DeepForagers is the home repo (day branch, spec only). agents merges into `main`, which makes it live for every agent and needs its own OK.
- [ ] **Who runs it:** Vijay, by hand, in Claude (`vijay`) or Antigravity (`vijay_oci`). The agent he asks does the building.
- [ ] **What it can change:** the scripts write only the saved list in scratch, replacing the last one, plus `SWEEP.md` as today. The skill cuts build branches and commits on them through `/build`. It deletes nothing.
- [ ] **Trial:** §4.
- [ ] **Undo:** `git revert` of the named commits in agents. Saved lists in scratch do no harm if they stay.

## 4. Trial (expected results written before the build)
In a throwaway clone whose branch is named like the day branch, with cards and `SWEEP.md` as of `fd83f1e`.

### Part A — Lists

| # | Case | Expected |
| :-- | :--- | :--- |
| 1 | `/bug-sweep` | 12 stops, in the order below. The small line says 6, 2 of them High. Only number 3 is marked ready |
| 2 | *"only Low"* | Numbers 9, 10, 11 and 12, and the saved list holds only those |
| 3 | `/bug-sweep small` | 6 stops: `bubble-net-ch1-announce`, `orca-scale-bar-dock`, `live-captions-voice-exit-sync`, `voice-off-card-clear-on-cancel`, `chapter-toast-instant-hide-on-voice`, `story-panel-off-landscape-guard` |

| # | Card | Expected from `fix-bugs` |
| --: | :--- | :--- |
| 1 | `barreleye-lens-compact` | Needs a decision |
| 1 | `barreleye-dome-label-clearance` | Waits for `barreleye-lens-compact` |
| 2 | `atlas-marker-badge-overlap` | Not finalized |
| 3 | `gannet-landscape-telemetry-overlap` | Ready. The agent then asks which of its three approaches to use |
| 4 | `manta-lens-mobile-telemetry-overlap` | Not finalized |
| 5 | `quick-tour-a11y-focus-trap` | Not finalized |
| 6 | `parental-gate-popover-overlap` | Not finalized |
| 7 | `popover-stacking-esc-order` | Not finalized |
| 8 | `depth-preview-card-coverage` | Not finalized |
| 9 | `quick-tour-overlay-guards` | Not finalized |
| 10 | `settings-popover-locator-visibility` | Not finalized |
| 11 | `autoplay-unlock-skip-mute-click` | Needs a decision |
| 12 | `depth25d-all-chapters-test` | Not finalized |

### Part B — Fixing

| # | Case | Expected |
| :-- | :--- | :--- |
| 1 | `fix-bugs` after the full list | The table above, and one question. Nothing starts before the yes |
| 2 | `fix-bugs` after *"only Low"* | Only 9 to 12, all warned. Stops |
| 3 | `fix-bugs 2,4` | Two warnings with their next steps. Stops, with no branch |
| 4 | `fix-bugs 3,40` | Stops: 40 is not on the list |
| 5 | After `/bug-sweep small`: `fix-bugs 1` | Points to `/build-micro-batch` |
| 6 | Mark 5 and 9 Approved in the clone and commit, then `fix-bugs 5,9` | Says both changed and asks for one yes. Then one shared branch with one `fix(<id>): implemented` commit per card, and stops for Vijay to look |
| 7 | `fix-bugs 5,9` again, back on the day branch | Both already started, with the branch name |
| 8 | In the unit tests: a list from yesterday, a list from another repo, a small card that failed twice, two ready cards where one depends on the other | One yes; stops; counts as big; the other card is built first |

If a card in case 6 hits one of its own stop-and-ask triggers, it is skipped with notes, as `/build` does today. The case still passes.

**Real use:** the first real `fix-bugs` fixes only finalized bugs and gives a usable next step for the rest.

## 5. Decision Log
| Date | Decision | Why / rejected |
| :--- | :--- | :--- |
| 2026-12-22 | Pick bugs by their number in the last list; without numbers, take the whole list | Vijay's request (see Source) |
| 2026-12-22 | Only finalized bugs are fixed; the rest get a warning | Vijay: *"we will only fix finalized bugs, if not the skill will just warn that the bug needs finalization"* |
| 2026-12-22 | Big bugs only; small cards keep the batch route | Vijay: *"lets separate small cards … this is for the ones to be fixed by the big agents. So we should only show the big ones here"*. Rejected: fixing small cards here too, which takes work away from the local model |
| 2026-12-22 | Full specs are fixed too, each on its own branch | Vijay: *"ok. sounds good"*. Rejected: one branch for everything, where one stuck fix holds up the others |
| 2026-12-22 | One line for the small bugs | Vijay: *"ok. sounds good"*, told it was assumed. Two of the six are High, so hiding them completely would lose sight of them |
| 2026-12-22 | A card that changed since the list asks for one yes instead of being refused | Proposed by Claude. **Differs from what was agreed in chat** (warn and don't fix). Refusing would block the most normal case: see a bug, approve it, then fix it |
| 2026-12-22 | `/bug-sweep small` | Proposed by Claude: without it, small bugs could no longer be walked, rated or marked Later |
| 2026-12-22 | Filtered lists keep the full list's numbers | Proposed by Claude: a bug has the same number in both lists. It is also how the "only Low" list was shown (12–18) |
| 2026-12-22 | The ready mark in the list | Proposed by Claude: most bugs aren't ready, so it saves trying numbers |
| 2026-12-22 | One branch at a time | Proposed by Claude: Vijay looks at each one, and two unmerged fixes to the same file could clash |
| 2026-12-22 | The choices above marked "Proposed by Claude", including the change from what was agreed in chat | Settled by Vijay's *"Spec approved: fix-bugs"*, after both were pointed out to him |
| 2026-12-22 | Two rows added to the table in §2.4: cards an earlier run skipped, and cards already in review | Found while building. As written, both would have counted as ready, so a second run would have built them again |
| 2026-12-22 | `--list` is required when printing a list, and the script refuses without it | Found while building: if it were optional, a forgotten option would leave an old list for `fix-bugs` |
| 2026-12-22 | A stop where only some cards are ready is marked ` · ready (1 of 2)` | Found while building: §2.2 did not cover it |
| 2026-12-22 | "Depends on" is read in any heading or line form, and ids are matched whole, dots included | Review M1 and S1: a missed dependency made a waiting card look ready |
| 2026-12-22 | When a card is skipped during `/build --cards`, later cards that depend on it are skipped too. A card with `## Builder notes` is asked about before it is built again | Review S2 and S5 |
| 2026-12-22 | Not changed: a micro card with a failed `/check-code` row on the day branch still counts as ready (review N1), and the ready mark also shows without a day branch (N2) | That row normally sits on an unmerged branch, which is caught. Without a day branch, `fix-bugs` refuses anyway |

## 6. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `node --test tools/*.test.mjs` (agents) | 203 of 203 pass | 2026-12-22 | `agents@6c73e50`, with `skills/check-weekly/picks.test.mjs`. The new tests failed before the code was written |
| `npm test` | 640 pass | 2026-12-22 | Only this spec changes in DeepForagers |
| Trial (§4; replaces the browser check and `/check-ui`) | Builder: matched | 2026-12-22 | `agents@6c73e50`, in a clone at `fd83f1e` (`$AGENT_HOME/scratch/claude/20261222-fix-bugs-skill/DeepForagers`), with `bug-sweep.mjs --list` and `fix-bugs.mjs --list`. **Part A:** 12 big stops in the expected order, only 3 ready, 6 small (2 High); *only Low* saved 9–12; the 6 small ids as listed; all 13 card results as expected. **Part B:** 1–5 as expected, with no branch made. 6: both cards named as changed and one yes asked for; the yes was assumed for the trial; `/build --cards` gave one branch with two `fix(<id>): implemented` commits (`bbbdaf7`, `ab2d8cd`), each with a failing test first and all 642 tests passing. 7: both already started, branch named. 8: in the unit tests. **Not tried:** a real agent asking about the three Cape Gannet approaches (Part A, 3): the skill's step 3 tells it to |
| Local checkpoint commit (`fix(fix-bugs-skill): implemented`) | `3a4a533`, `agents@6c73e50` | 2026-12-22 | Clean git tree before review |
| `/check-code 20261222 plans/fixes/fix-bugs-skill` | PASS AFTER FIXES | 2026-12-22 | Independent reviewer, `edc73b5`, `agents@6c73e50`. Must-Fix M1 (dotted ids in "Depends on") and Should-Fix S1–S5 fixed in `agents@27c9d92`; re-check pending |
| `/check-ui` | N/A — nothing shipped changed | | |
