# Fix Spec: Every bug keeps one ID for life, and two chats can prepare bugs at once (`permanent-bug-ids`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-28 | Vijay: *"Spec approved"* |
| 2a — Build & Polish | Complete | 2026-12-28 | Implemented in `agents` & `DeepForagers` worktrees (`20261229-permanent-bug-ids`); trial cases 1–7 and 9 matched |
| 2b — Checkpoint & Review | PASS | 2026-12-28 | Independent thinker (`Gemini Neon (Medium)`) `/check-code --review-only` re-check: `PASS` |
| Archived | Archived | 2026-12-28 | Vijay: *"my sign off : verified, please archive"* (branch ready; awaiting separate OK to merge `agents` into `main` first, then `DeepForagers` into `20261229`) |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2026-12-28: *"I want to be able to prepare multiple bugs in parallel. One in Claude and one in AG to start."*, *"Can we id the bug based in the id it gets when it is first added to the bug record. We will use that I'd for it's entire lifetime."*, *"We can do G.MmDDHHmmss"*
- **Order:** after `faster-check-daily` is live. Not in the same build as the small process spec for the findings of 2026-12-28: both change `bug-run.mjs` and `bug-list.mjs`, so one goes live before the other starts.

## 1. Problem & Root Cause
Two chats cannot prepare bugs at the same time, for four reasons (looked at in `agents@8d0402c`):

1. **One branch name for all.** `specFolder()` in `tools/bug-run.mjs` always makes `<day>-bug-run-spec`. The second chat gets *"is there already: another session may be on it"*, and the skill tells it to stop.
2. **A bug's number is only its place in a list.** `listOf()` in `tools/bug-list.mjs` counts 1, 2, 3 for each printed list, and each agent saves its own list. Bug 4 in Claude need not be bug 4 in Antigravity, and the next sweep counts anew.
3. **A command only knows the bugs of its own list.** `onList()` refuses every other number, so a bug that the other agent has just listed can't be named.
4. **A finding has no number of its own.** It is `F1` within its file, and there are many `F1`s. When it becomes a card, it gets a name, and later a place in a list.

Both chats would also write into the same findings file, `<YYYYMMDD>-prepare/findings.md`.

## 2. Proposed Fix & Files Touched

### 2.1 The ID
- **Form:** `G.261228201342`: who wrote the bug down, then year, month, day, hour, minute and second, local time. `C` Claude, `G` Antigravity, `O` opencode, `B` not known (only for old bugs).
- **The letter says who wrote it down,** also for a bug that Vijay reported. It says nothing about who prepares or fixes it.
- **It never changes and is never used again:** the same from the finding to the card, the fix and the archive, also after *drop*. The one exception is a double found before the merge (2.6).
- **Every bug that is written down gets one:** each row on a findings list (also about tools and tests), and each card with a `Player impact:` line, big or micro.
- **A card made from a finding takes over the finding's ID.** A card made from several findings takes the oldest one; its `Source:` line names the others.
- **Two entries turn out to be the same bug:** the older ID stays. The other card is closed with `--abandon`, or the other row ends with `→ dropped: same as <ID>`.
- **Names stay as they are.** The card's folder, `Depends on:`, `Attached to:`, branches and commits still use the name (`brinicle-panel-above-animals`), because it says what the bug is. The card ties the two together.

### 2.2 A script gives out the ID: `tools/bug-id.mjs` (new)
`node $AGENT_HOME/agents/tools/bug-id.mjs new --agent <claude|antigravity|opencode> [--count <n>]` prints one ID per line. Agents never write one by themselves.

- It takes the current second. If that is taken, it tries the next one.
- **Taken** means: the full time was given out before, with any letter, or an open bug has the same last four digits. So four digits are nearly always enough to name an open bug.
- **Two chats at the same moment:** each ID is reserved as an empty file, made with *create only if it is not there*, in `<git common dir>/bug-ids/`. All worktrees and both system users share that folder, like `user-starts/` of `permit.mjs`. The file name is the time without the letter. Nobody has to wait or lock anything. It is never committed; if it is lost, only the check in 2.6 is left.

### 2.3 Where it stands
- **Card:** a line `- **Bug ID:** G.261228201342`, right above `Player impact:`.
- **Findings list:** the ID takes the place of `F1` in the `#` column, in the source line, in the picture's text and in its file name (`G.261228201342-phone.webp`).
- The numbers inside one review (`M1`, `S2`, `N1`) stay, and so do `F1`, `F2` in the plan of `check-ui`, which are features.

### 2.4 Lists and commands use the ID
- **You type only the end:** `/bug-run --prepare 1342,0915`. Four digits or more, or the whole ID. The same for `--fix`, `--abandon`, `--discard` and the `do` steps. An ending is text, not a number: `0915` keeps its zero.
- **If an ending fits more than one open bug,** the command shows them with their titles, asks for more digits, and does nothing. It never guesses. An ending that fits only a closed bug says how that one was closed.
- **Lists show the last four digits in bold** (more, if four are not enough), always with the title: `- **1342** · 🟢 Ready · **High** · S · Cape Gannet, chapter 3: the text sticks out of its badge`. The part for one bug shows the whole ID. The order stays the same: most urgent first.
- **No places any more:** no `1, 2, 3`, and no ranges such as `9-12`. A word that names a count stays: `--sweep 10`, `--up-to 15`.
- **Bugs that share a moment on screen** stay one entry. It shows the ID of its first card and names the others below. Any of these IDs stands for the whole entry, as its number does today, and the command says so.
- **`--qualify`** shows the ID of each finding in its `#` column. The user answers with it (*"drop 1342"*), and the card keeps it.
- **A bug that is not on the agent's last list** is looked up on the day branch: its card, and its saved row in `SWEEP.md` for where it is and what the player sees (else the card's title). So `--prepare` and `--fix` work in either agent without a sweep before. Without IDs, `--fix` still takes the ready bugs of the last list. After `--qualify` no special list is needed.
- An old number, such as `--prepare 4`, gets one line: *"Bugs have permanent IDs now: use the last four digits from the list."*

### 2.5 Two chats at once
- **Each run gets its own branch.** `do worktree` makes `<day>-bug-run-spec`, or if that is there `-2`, `-3` and so on, and prints which others are open: another chat is on them, or they were left behind.
- **Each run gets its own findings folder:** `<YYYYMMDD>-prepare`, `<YYYYMMDD>-prepare-2`, with the number of its branch.
- **The same bug twice:** `--prepare` skips a card that another open `…-bug-run-spec…` branch has already changed, and names the branch. Before the first commit there it can't know. So the user names different bugs in each chat.
- **Bugs with the same code files:** the summary of `--prepare` also names prepared and ready bugs of other runs that touch the same files (`codeFiles` in the output of `bug-list.mjs --json`), not only those of its own run.
- **One at a time stay:** `--sweep` and `--qualify`, because they change records that all chats share (the skill says so; no lock); the merge into the day branch (*One Ship at a Time*); and `--fix`, where a second run is refused as today.
- Two chats of the same agent work the same way.

### 2.6 A check for doubles
The unit test that already checks the `Player impact:` line, `tests/standards-sync.test.ts`, also checks open cards and all findings lists:
- every open bug card and every row without an answer has an ID in the right form;
- no two cards and no two rows have the same ID; a card and a row may share one only if the row ends with `→ <that card>`.

It runs with the unit tests that `--prepare` and `--qualify` run before their merge. If an ID is there twice, the branch that is about to merge takes a new one for its bug.

### 2.7 The bugs we have now
`bug-id.mjs number-old [--dry-run]` gives them their IDs once, on the build's branch:
- **Which:** the open bug cards, the rows without an answer, and the rows with `→ later`, because those can come back. On 2026-12-28 that is 22 and 13 rows and 8 cards. What is closed keeps `F1` or its name.
- **Time:** when the file first came into git; several from the same second get the next free ones.
- **Letter:** from the `Co-Authored-By:` line of that commit, else `B`.
- It renames the pictures of those rows and the links to them, and prints a table of old and new for the build record. A second run changes nothing.
- The scripts can still read `F1` rows for good.

### Files
- **agents repo, tools:** `bug-id.mjs` (new); `bug-list.mjs` (lists, saved list, stops); `bug-run.mjs` (`parseNumbers`, `onList`, `pick`, `renderQualify`, `specFolder`, `dropRows`, `cleanList`, `--leave` and `--bug`, reports of a run); `project-summary.mjs` (`findingRows`, output); `night.mjs` (the test for *no rows left*, which looks for `F`); and their tests.
- **agents repo, skills:** `bug-run` (`SKILL.md`, `prepare.md`, `qualify.md`, `sweep.md`, `fix.md`, `abandon.md`, `finish.md`, `check.md`, `bug-builder.md`, `bug-checker.md`); `check-code/references/fix-and-list.md`, which holds the rule for all who write findings; `ideate/references/fix-feature-spec.md`; `scaffold-project`'s `FIX_TEMPLATE.md`; and each other skill that shows `F<n>` for a findings row or writes a bug card. To look through: `wrap-daily`, `check-daily`, `check-app-health`, `check-micro-fixes`, `check-feature`, `check-ui`, `verify-build`, `build`, `ship-build`.
- **DeepForagers:** `plans/fixes/FIX_TEMPLATE.md`, `plans/fixes/micro/README.md`, `tests/standards-sync.test.ts`, and the cards and lists of 2.7.

### Out of scope
- Two `--fix` runs at once, and faster bug runs.
- Renaming folders, branches or commits.
- IDs for features, episodes and tool specs.

## What could go wrong
- **A saved run or list with old numbers.** The build goes live only when no bug run is open. An old saved list is refused with *"run bug-run --sweep again"*. Finished runs keep their old numbers, and `--discard` and the reports still read them.
- **Agents invent an ID.** The check of 2.6 finds a wrong form and doubles, not an invented time. That does no harm.
- **Two browser proofs at the same moment** may fail because the computer is busy, not because of the bug. The rule stays that a proof must fail *because of the bug*; `prepare.md` adds: if the message does not show the bug itself, run it again alone. Trial case 8 looks at this.
- **The two repos go live one after the other.** The new scripts read old rows, so the agents repo goes first, and DeepForagers right after it. Nobody writes findings in between.

## 3. Track Checklists
Tracks A and B: `N/A — process only`.

### Track C — Process / Tooling
- [x] **Where it lives:** agents repo, branch `<YYYYMMDD>-permanent-bug-ids`, into its `main` on a separate OK that names the repo; DeepForagers, a branch of the same name, into the day branch.
- [x] **Who runs it:** Claude and Antigravity (both system users) with `/bug-run`; every skill that writes findings or bug cards; opencode only gets its letter.
- [x] **What it can change:** findings lists, their pictures' names, and one line on bug cards, always on a branch of its own. Empty files in `<git common dir>/bug-ids/`. It deletes nothing. App code: none.
- [x] **Trial:** §4.
- [x] **Undo:** `git revert` the build's commits in both repos. An ID line on a card does no harm to the old scripts, but they can't read rows with an ID instead of `F1`. So revert both.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |
| `/check-code M1`: parallel `--prepare` sub-agent prompt & `bug-builder.md` used hardcoded branch/findings folder | New | `agents@d4639ec` | Re-checked by thinker to `PASS` |
| `/check-code M2`: no-list `cardStopOf` dropped `with` shared-moment partners and duplicated title | New | `agents@d4639ec` | New unit test in `bug-run.test.mjs`, re-checked to `PASS` |
| `/check-code S1`: remaining skill docs showed old numbers / `F<n>` | New | `agents@d4639ec` | Re-checked by thinker to `PASS` |
| `/check-code S2`: `standards-sync.test.ts` missing findings-row fixtures | New | `4114e1da` | `standards-sync.test.ts` 18/18, re-checked to `PASS` |
| `/check-code S3`: `--leave` keys not validated against selected rows | New | `agents@d4639ec` | New unit test in `bug-run.test.mjs`, re-checked to `PASS` |
| `/check-code S4`: `otherSpecBranches` checked today only | New | `agents@d4639ec` | New unit test in `bug-run.test.mjs`, re-checked to `PASS` |
| `/check-code N1`: `commitInfoForFile` joined multiple commit bodies | New | `agents@d4639ec` | Re-checked by thinker to `PASS` |
| Claude `/check-code M1`: `--discard` could not name a bug of a finished run | New | `agents@d57285a` | Verified by Claude re-check (`PASS`) |
| Claude `/check-code M2`: attached cards only matched if no open card matched | New | `agents@d57285a` | Verified by Claude re-check (`PASS`) |
| Claude `/check-code S1`: `prepare.md` did not re-run for `Same code files` after merge | New | `agents@d57285a` | Verified by Claude re-check (`PASS`) |
| Claude `/check-code S2`: `excludeSpecBranch` had no CLI flag for resuming a cut-short chat | New | `agents@d57285a` | Verified by Claude re-check (`PASS`) |
| Claude `/check-code S3`: `check-daily/SKILL.md` wrote cards without `Bug ID:` | New | `agents@d57285a` | Verified by Claude re-check (`PASS`) |
| Claude `/check-code S4`: `story-camera/DESIGN.md` pointed to old F1/F3 | New | `38bb0b29` | Verified by Claude re-check (`PASS`) |
| Claude `/check-code S5`: `cardsChangedOnBranches` missed renamed/abandoned cards | New | `agents@d57285a` | Verified by Claude re-check (`PASS`) |
| Claude `/check-code N1, N3–N6`: repo-top check, finding hint, fallback rating, guard checks, old wording | New | `agents@d57285a`, `38bb0b29` | Verified by Claude re-check (`PASS`) |
| Claude `/check-code N2, N7, N8`: `already exists` retry match, `--on-branch` validation + resume wording, unit tests for new `bugIdProblems()` checks | New | `agents@604e27e`, `c8bf70f1` | Verified by Claude second re-check (`PASS`, nothing open) |

## 4. Trial
All cases except 8 in throwaway clones of DeepForagers; those that write end with its unit tests. Nothing in the real repos, and never `/check-daily` or `/wrap-daily`.

| # | Case | Expected |
| :-- | :--- | :--- |
| 1 | `bug-id.mjs new --count 5` started 20 times at the same moment, half with `--agent claude`, half with `--agent antigravity`; once more as the other system user if the builder can, else by Vijay | 100 IDs, no time twice, all in the right form |
| 2 | `bug-id.mjs number-old --dry-run`, then for real, then again | The dry run changes nothing. Then every open bug has an ID, every picture link works, the table matches the files. The last run changes nothing |
| 3 | `--sweep`, `--qualify` and `bug-list.mjs --summary` before and after case 2 | The same bugs in the same order with the same states and pictures; four digits instead of places |
| 4 | `--prepare` with four digits, with a whole ID, with an ending that fits two open bugs (made by hand), with one of a closed bug, with `4`, and with `9-12` | The first two find the right bug. The third shows both and does nothing. The others say in one line what is wrong |
| 5 | `--prepare` in Antigravity with a bug that only Claude's list has, and with no list at all | It finds the bug on the day branch, with where and what |
| 6 | Two `do worktree`, one for each agent; both prepare a card and add one finding; both merge, one after the other. Before the merges, a third `--prepare` for one of the two cards | Branches `…-spec` and `…-spec-2`, two findings folders, no conflict, both cards on the day branch. The third one is skipped, with the name of the branch |
| 7 | One finding all the way: a new row, `--qualify`, `--prepare`, `--fix`, archived | The same ID at each step, in the run's report and on the archived card |
| 8 | Two different real bugs prepared at the same time, one in Claude and one in Antigravity, each with a browser proof. **With Vijay, after it is live; it does not hold up the review** | Both proofs fail because of their bug, and fail again when run alone |
| 9 | The same ID put on two cards by hand; a card without an ID | The unit test fails for both and names the cards |

## 5. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| Unit tests of both repos (`node --test tools/*.test.mjs`; typecheck, build and `npm test`) | PASS (targeted) | 2026-12-28 | `agents`: modified tool tests 140/140 PASS (full suite 506/508, 2 unrelated sandbox/load races in `check-features.test.mjs` & `daily.test.mjs`); `DeepForagers`: `standards-sync.test.ts` 18/18 PASS |
| Trial (§4) | PASS (cases 1–7, 9); case 8 deferred with Vijay | 2026-12-28 | `node /data/agent-home/scratch/antigravity/20261229-permanent-bug-ids/trial-pbi.mjs` in throwaway clones; matched by builder and repeated by thinker reviewer (`agents@d4639ec`, `4114e1da`) |
| Local checkpoint commit (`fix(permanent-bug-ids): implemented`) | PASS | 2026-12-28 | `655f4785` (fixes `4114e1da`), `agents@a9d57e6` (fixes `d4639ec`) |
| `/check-code 20261229` | PASS | 2026-12-28 | By Antigravity (thinker, --review-only). Reviewed `655f4785`, `agents@a9d57e6`, fixes verified at `4114e1da`, `agents@d4639ec`; standards read: 0 of 7, not x-ray-spec, canvas-callouts-spec, episode-pacing-and-continuity-spec, episode-platform-and-ux-spec, high-speed-replay-spec, dimensional-rendering-spec, episode-soundscape-spec; fixed: M1, M2, S1, S2, S3, S4, N1; listed: none |
| `/check-code 20261229` (second review) | PASS AFTER FIXES | 2026-12-28 | By Claude (Opus 5.6), --review-only. Reviewed `33aa2c55`, `agents@d4639ec`; standards read: 0 of 7, not x-ray-spec, canvas-callouts-spec, episode-pacing-and-continuity-spec, episode-platform-and-ux-spec, high-speed-replay-spec, dimensional-rendering-spec, episode-soundscape-spec; Must-Fix: 2; fixed in follow-up commits: M1, M2, S1, S2, S3, S4, S5, N1–N6 (awaits Claude re-check of fixes) |
| `/check-code 20261229` | PASS | 2026-12-28 | By Claude (Opus 5.6), --review-only re-check. Reviewed `33aa2c55`, `agents@d4639ec`, fixes verified at `38bb0b29`, `agents@d57285a`; fixed: M1, M2, S1, S2, S3, S4, S5, N1, N3, N4, N5, N6; open: N2 (partly fixed), N7, N8 (fixed in follow-up commits) |
| `/check-code 20261229` (second re-check) | PASS | 2026-12-28 | By Claude (Opus 5.6), --review-only second re-check. Reviewed `38bb0b29`, `agents@d57285a`, fixes verified at `c8bf70f1`, `agents@604e27e`; fixed: N2, N7, N8; open: none |
| `/check-ui` | N/A — nothing shipped changed | | |

## Decision Log
- 2026-12-28 · ID · One permanent ID for each bug, from the first record on · before: places in a list · Vijay: *"We will use that I'd for it's entire lifetime."*
- 2026-12-28 · ID · Letter for the agent, then the time · rejected: a shared counter `B142`, and a counter for each agent, which two chats of one agent could use twice · Vijay: *"We can do G.MmDDHHmmss if that helps create a simple I'd scheme. Also they will by default be ordered."*
- 2026-12-28 · ID · The ID need not describe the bug: the title stands beside it · Vijay: *"33 does not say anything about the bug either"*
- 2026-12-28 · Branches · Vijay: *"separate branches are fine. We create 100s of them every day"* · one for each run and not for each bug, because every merge into a day branch that has moved runs the tests again
- 2026-12-28 · Claude's additions, told to Vijay in the chat, to be approved with the spec: the year in the ID (else the order breaks on January 1), a script that gives out the ID, typing only the last digits, `B` for old bugs of unknown origin, the check for doubles
- 2026-12-28 · Claude's choices while writing, new to Vijay, to be approved with the spec: branches and folders keep the bug's name instead of the ID; `→ later` rows get an ID too; `--sweep` and `--qualify` stay one at a time
- 2026-12-28 · Sign-off · Spec approved, with Claude's additions and choices above · Vijay: *"Spec approved"*
