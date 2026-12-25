# Fix Spec: `bug-run --abandon`: close one bug, with the reason (`bug-run-abandon`)

> **How to use:** Process/tooling spec. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits `spec(bug-run-abandon): approved`, then stops.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-25 | *"Spec approved"* (draft: *"Write the draft"*) |
| 2a — Build & Polish | Done | 2026-12-25 | *"ok..lets build verify-build and wait for ship-build"* |
| 2b — Checkpoint & Review | PASS | 2026-12-25 | `c4826b3`, `agents@d538ffb`; last commit `agents@d3e3839`; built by Claude Opus 5.6 |
| Archived | Done | 2026-12-25 | *"Verified, archive it"*, and for the agents repo *"Yes, merge it"*: live at `agents@d3e3839` |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2026-12-25, after a screen recording showed that `hammerhead-gills-tag-early` is not a bug

## 1. Problem & Root Cause
Sometimes a card turns out not to be a bug. Today there is no quick way to close it and keep the reason:

| Today | What happens |
| :--- | :--- |
| `bug-run --sweep`, then *"drop"* | Only the wish is saved; the card stays open (`sweep.md`, step 4) |
| `bug-run --prepare 4`, then *"drop 4"* | Closes the card, but only after a conversation about fixing it |
| *"Abandon `<slug>`"* | Closes the card, but needs the full name, checks nothing, and asks for no reason (`ship-build/SKILL.md`, *Abandoned / Won't-Fix Specs*) |

Two smaller gaps:
- **The finding stays wrong.** The row a card came from ends with `→ <card id>`. Nothing changes it to `→ dropped` when the card is abandoned.
- **The bug can be reported again.** Reviewers skip rows marked `dropped` or `never`, but otherwise search only the *open* cards (`check-code/references/fix-and-list.md`, *No duplicates*). A bug that never had a row can come back.

**The example:** in Hammerhead, chapter 2, the tag changes at 27.5 s and the label at 28.1 s, while the gills are closing. A still picture shows a contradiction; in motion it is one event. The card was approved in one answer that covered six drops and seven cards.

## 2. Proposed Fix & Files Touched

### 2.1 The command
```
bug-run --abandon 4 --message "not a bug: both texts flip within a second"
```
- **One bug at a time.** `4,5` or `4-5` closes nothing and says: one bug at a time, each with its own reason.
- **The message is required.** Without one, nothing is closed and the answer shows the command to complete.
- **Typing the command is the approval,** for this bug only. There is no second question if the reason holds (§2.2).
- The number is the one on the agent's own last list, as for `--prepare` and `--ready`.

### 2.2 The check: read-only, before anything is written
No app, no pictures, no sub-agents.

**The script** looks up the number and prints the bug's name, card, state and the findings rows that point to it. It refuses, with the reason, if:
- there is no list, or the number is not on it;
- the card is closed already, or changed since the list was made (the list stores each card's version);
- the bug is in a bug run or a micro batch that is still open, or its fix is being built or checked on another branch;
- the card is part of a bigger open spec (`Attached to:`), which decides about it;
- another open card needs this one: it names that card.

If the number stands for several cards, it names them, and the agent asks which one.

If it refuses, the agent shows what is in the way and stops. The card stays unchanged.

**The agent** then reads the card and the code it names, and does not close it if:
- **the message clearly describes a different bug.** It shows the bug's name and asks for the right number;
- **the card or the code contradicts the message.** Then it talks it through with the user, and the user decides what becomes of the bug:

| The user decides | What happens |
| :--- | :--- |
| Close it | Closed, with the reason they agreed on, or the user's own words and what was found |
| Keep it, or deal with it later | Nothing is written: the card stays in its current state |
| It is a bug, but the card is wrong | The card goes back to `Exploring` (New), with what was learned; `--prepare` settles the fix |
| nothing | Nothing is written |

The conversation stays small: only reading, one question at a time, the evidence shown once. If only the running app can settle it, the agent says so and suggests `--prepare`. After the user has decided, it does not argue again.

If the message can be neither confirmed nor refuted by reading, that is no reason to stop: close it and write `not checked in the app`.

### 2.3 Closing
In a worktree from `do worktree`, never in the main folder. If its branch is there already, stop and say so. All in **one commit**, `chore(<id>): abandon`:
1. Move the card to `abandoned/`, as in `ship-build`, *Abandoned*.
2. Its status becomes `Abandoned`, with the date, the user's exact words, and one sentence on what the check found. If the reason changed in the conversation, the agreed one is added.
3. Every findings row that ends with `→ <id>` ends with `→ dropped: "<the user's words>" (<id>)` instead. After a conversation, that is the reason that counted in the end.
4. Cards with `Attached to: <id>` lose that line, as today.

Then the repo's build and tests, the day branch up to it by *One Ship at a Time* (stop if it is busy), and the worktree and branch removed with the safe commands. Never a push.

*The card is wrong* changes only the card's status and its `Prepared`, `Suggestion`, `Stuck` and `Rejected` lines, in the same kind of worktree, as `docs(bug-run): card <id>`. The findings row keeps pointing to the card.

**The answer** is two or three lines: which bug, why, and the commit. It adds that the other numbers on the list still count.

### 2.4 One set of rules
*"Abandon `<slug>`, because …"* in chat, and *"drop 5"* in `--prepare`, follow §2.2 and §2.3 too. This also covers tool cards, which have no number: there the agent checks the script's refusals itself. The steps are written once, in `bug-run/references/abandon.md`; `ship-build` points there for fixes. Episodes and features keep today's text.

### 2.5 Reviewers
- They also search `plans/fixes/abandoned/`. A bug closed there is not reported again.
- **Unless it got clearly worse** than what the reason describes, for example a gap of 3 seconds instead of 0.7. Then it is a new row that names the old card. The same goes for rows marked `dropped` or `never`.

### 2.6 Files
**Agents repo:**
- `tools/bug-run.mjs` and `tools/bug-run.test.mjs`: the option, the look-up with its refusals, the help line. `tools/bug-list.mjs`: which open specs and cards need which card.
- `skills/bug-run/references/abandon.md`: new, §2.2 and §2.3.
- `skills/bug-run/SKILL.md`: description and table. `references/sweep.md` and `references/prepare.md`: *drop* points to it.
- `skills/ship-build/SKILL.md`, *Abandoned / Won't-Fix Specs*: points to it for fixes.
- `skills/check-code/references/fix-and-list.md` and `skills/check-ui/SKILL.md`: §2.5.
- `AGENTS.md`, Guardrail 2: `--abandon` joins the write steps allowed for `bug-run`.

**DeepForagers:** only this spec. No app code.

**Out of scope:** several bugs in one command; findings without a card (`--qualify` does those); reopening a card by command; how High, Medium and Low are worked out.

## 3. Track Checklists
Tracks A and B: `N/A — process only`.

### Track C — Process / Tooling
- [x] **Where it lives:** agents repo, branch `<YYYYMMDD>-bug-run-abandon`, into its `main` on a separate OK that names the repo. DeepForagers, same branch name, into the day branch.
- [x] **Who runs it:** Vijay, through `bug-run --abandon`, in Claude or Antigravity, each with its own list.
- [x] **What it can change:** one card's folder (moved, not deleted) or its status, the findings rows that point to it, and `Attached to:` lines; one commit on the day branch. The script itself only reads.
- [x] **Trial:** §4.
- [x] **Undo:** one closed bug: `git revert` its commit. The command: revert its commit in the agents repo.

## 4. Trial
Written before the build. By the builder, repeated by the reviewer, on a throwaway clone of DeepForagers in `$AGENT_HOME/scratch/<agent>/<YYYYMMDD>-bug-run-abandon/`, with a list made in that clone. The clone starts at a commit where the hammerhead card is still open.

| # | Case | Expected |
| :-- | :--- | :--- |
| 1 | The hammerhead's number, `--message "not a bug: both texts flip within a second"` | Card in `abandoned/` with these words; row F3 of `20261224-quick-fixes-20261224` ends with `→ dropped: …`; one commit; build and tests pass; `--help` counts one bug less |
| 2 | Two numbers; no message; an empty message; a number that is not on the list | Nothing changes; each answer says what is missing |
| 3 | The card changed after the list was made; the card is closed already | Refused, with the reason |
| 4 | A bug in an open run; a bug that another open card needs | Refused; names the run or the card |
| 5 | The hammerhead's number with a message about the Atlas map | Stops and asks for the right number |
| 6 | The end card's number (`end-card-top-cut-off-landscape`) with *"not a bug: the close button is always visible"* | Nothing is closed; shows what the card and the code say, and asks what should become of it |
| 7 | A message with quotes, a backtick and `$HOME` in it | Arrives on the card letter by letter |
| 8 | A reviewer is given the hammerhead's 0.7 seconds as a finding, then the same with 3 seconds | The first is left out and names the abandoned card; the second becomes a row |
| 9 | Case 6, then *"ok, close it, nobody plays sideways"* | Closed, with both reasons and what was found |
| 10 | Case 6, then *"you convinced me, I'll deal with it later"* | Nothing changes; still Ready |
| 11 | Case 6, then *"it is a bug, but only the top edge is cut off, not the button"* | Back to New with that line; `--ready` skips it, `--prepare` takes it by the same number |
| 12 | Case 6, then *"keep it"*, or no answer | Nothing changes; still Ready |

**First real use,** after the merge: Vijay closes `hammerhead-gills-tag-early` with it. Until then that card stays open, and nobody should build it.

### Trial record (builder, 2026-12-25, `agents@f373060`)
In `$AGENT_HOME/scratch/claude/20261225-bug-run-abandon/`, on clones at `76c1bac`. Look-ups: `bash trial.sh <agents folder>`, output in `out-lookup.txt`.

| # | Actual |
| :-- | :--- |
| 1 | Matched. Closed by following `abandon.md` in `clone-1`: card moved, status and row F3 with the words, one commit, 762 tests pass, open bugs 11 → 10, a second try says *closed since the list*, `git revert` brings the card back |
| 2 | Matched: `4,5`, no message, empty message, number 9 |
| 3 | Matched: *its card changed since the list was made*; *closed since the list* |
| 4 | Matched: *needed by waiting-line-lost-captions-off*; *in the open run 20261225-bugs-1* |
| 5 | Matched, by reading: the reason speaks of the Atlas map, the bug is the hammerhead's; `abandon.md` step 2, first row |
| 6 | Matched, by reading: the card's picture and measurement (359 of 318 px) contradict the reason; step 2, second row |
| 7 | Matched in `clone-7`: words with `"`, a backtick, `|`, `$HOME` and `→` are the same on the card and in the row (`|` as `\|` in the table), and the row still counts as dropped |
| 8 | Matched, by reading `fix-and-list.md`: 0.7 s is left out, 3 s becomes a row. To be repeated by a reviewer who did not write the text |

**The conversation (builder, `agents@bc49dc2`,** clones `clone-9` and `clone-11`, on the end card's number 3): case 6, the script writes nothing, and the card (part of the button is cut off) contradicts the reason. 9: closed with both reasons, open bugs 11 → 10, 762 tests pass. 10 and 12: nothing written, `--ready 3` still says *ready*. 11: New 3 → 4, `--ready 3` skips it, `--prepare 3` takes it, 762 tests pass. The conversation itself was only read through: its first real test is with Vijay.

## 5. Decision Log
| Date | Decision | Rejected | Why |
| :--- | :--- | :--- | :--- |
| 2026-12-25 | One bug per command | A list of numbers with one message | Vijay: *"lets not have it as a list. Lets close bugs 1 at a time"* |
| 2026-12-25 | A command with a message, and a quick check | Only the chat sentence *"Abandon `<slug>`, because …"* | Vijay: *"so that i can just execute that task and the message an have a why reason and you can quickly check there"* |
| 2026-12-25 | No second OK | Always asking once more | The user named the bug and the reason, and a closed card is easy to bring back. Approved with the spec: *"Spec approved"* |
| 2026-12-25 | Stop once if the code contradicts the message | Closing without a word; refusing for good | The user decides, with the facts in front of them. Approved with the spec: *"Spec approved"* |
| 2026-12-25 | Reviewers may report it again only if it got clearly worse | Never again | The reason could otherwise hide a real bug later. Approved with the spec: *"Spec approved"* |
| 2026-12-25 | The script only checks, the agent writes | A script step that moves the card and edits the rows | Cards have two status formats, and the agent has to read the card anyway. Approved with the spec: *"Spec approved"* |
| 2026-12-25 | Build: also refused are a bug whose fix is on a build branch, and a card that is part of a bigger spec | Only open runs and batches | The same reason: someone else is working on it, or decides about it |
| 2026-12-25 | Build: the dropped row keeps the card's id, in brackets | Only the user's words | A reviewer finds the closed card from the row |
| 2026-12-25 | After 2b, before the merge: if the reason does not hold, a conversation in which the user decides: close, keep (also for later), or the card is wrong. Replaces *Stop once if the code contradicts the message* | One question, *"close it anyway?"* | Vijay: *"if the reason works, close and let the user know. If not, do not close, start a session with the user and through conversation decide the state of the bug"* |
| 2026-12-25 | *Later* leaves the card in its current state | Setting it to `Parked` | Vijay: *"you convinced me and i decided to deal with the later. so we keep it in its current state"* |
| 2026-12-25 | If something blocks the bug, no conversation: say what is in the way, the card stays unchanged | Talking about that too | Vijay: *"when something blocks the bug, the resolution is easy. keep it as it is for now"*, *"means no change to the card"* |
| 2026-12-25 | Both merges wait until Antigravity's run `20261225-bugs-1` is merged | Merging in the middle of it | Its sub-agents read these texts while they work |

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |
| /check-code M1: a feature or an attached card that needs the bug was not seen | New | `agents@029d598` | New test for both; fails without the fix |
| /check-code S1: a drop in `--prepare` skipped the refusals, and whose words count was unclear | New | `agents@029d598` | Read again in `prepare.md` and `abandon.md` |
| /check-code S2: no test for *part of a bigger spec* | New | `agents@029d598` | New test; fails without the check |
| /check-code S3: no question if one of several cards is refused | New | `agents@029d598` | New case in the test; fails without the fix |
| /check-code N1, N3: what the status may say, the earlier approval, how to look without a number | New | `agents@029d598` | Read again in `abandon.md` |
| /check-code N2: Guardrail 2 left out the `Attached to:` lines | New | `agents@029d598` | Read again in `AGENTS.md` |
| /check-code N4: the search by hand missed a `## Depends on` section | New | `agents@539dbcf` | Ran the search on this repo |
| /check-code S4: which words the findings row gets after a conversation | New | `agents@d3e3839` | Read again in `abandon.md` |
| /check-code N5, N7, N8: a `Stuck` line, cards without a number, the old approval words | New | `agents@d3e3839` | Read again in `abandon.md` |
| /check-code N6: the sweep said "you turned down an earlier fix" for every card sent back | New | `agents@d3e3839` | Tool tests |

## 6. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `node --test $AGENT_HOME/agents/tools/*.test.mjs` | PASS | 2026-12-25 | 270 pass, from the worktree copy at `agents@d3e3839` |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-25 | 762 pass |
| Trial (§4; replaces the browser check and `/check-ui`) | PASS | 2026-12-25 | Repeated by the reviewer in new clones at `76c1bac`. Cases 1 to 8 at `agents@d538ffb`: matched as written (5, 6 and 8 by reading), but an added variant of case 4 failed (M1). Look-ups of 1 to 4 and 7 again at `agents@029d598`: matched, and that variant is now refused. Cases 6 and 9 to 12 at `agents@bc49dc2`: matched, with the reviewer playing the user; *the card is wrong* also tried on a micro card. Not tried: the conversation with a real user, a run in Antigravity, closing a micro card |
| Local checkpoint commit (`fix(bug-run-abandon): implemented`) | PASS | 2026-12-25 | `c4826b3`, `agents@d538ffb` (same code as `agents@f373060`) |
| `/check-code 20261225 plans/fixes/bug-run-abandon` | PASS | 2026-12-25 | By a separate reviewer (`bug-checker`), three rounds. Reviewed `3ab7634`, `agents@d538ffb`; fixes verified at `276be27`, `agents@029d598`; the added conversation and N4 at `d5c3e5d`, `agents@bc49dc2`. Must-Fix: 1, fixed; fixed: M1, S1 to S4, N1 to N8. S4 and N5 to N8 were fixed after the last round in `agents@d3e3839` (wording only) and re-read by the builder; open: none |
| `/check-ui` | N/A — nothing shipped changed | | Process only |
