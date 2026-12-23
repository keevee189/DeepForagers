# Fix Spec: `fix-bugs` prepares the bugs it is given (`fix-bugs-prepare`)

> **How to use:** Process/tooling spec. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits `spec(fix-bugs-prepare): approved`, then stops. No skill or script changes until *"Start implementation"*.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-22 | Vijay: *"Spec approved"*. Draft asked for with *"yes please , your process looks thorough. lets write the spec here"*. Four additions after the first real run (§2.2, §2.3, §2.5, §2.6): *"Yes, add them"* |
| 2a — Build & Polish | Approved | 2026-12-22 | *"Start implementation"* (built by Claude) |
| 2b — Checkpoint & Review | PASS | 2026-12-22 | "Ready for review". Commits: `237a1af`, `agents@3604e8e`, review fixes up to `agents@a94e7fd` |
| Archived | Done | 2026-12-22 | *"Yes, archive and merge"* (agents `main` at `a94e7fd`) |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2026-12-22: *"make the first phase of fix-bugs the preparation of up to 5 bugs provided to be fixed, that we we wil only have two commands and fix-bugs is fully self contained"*. Changes [`fix-bugs-skill`](../fix-bugs-skill/DESIGN.md).

## 1. Problem & Root Cause
`fix-bugs` only fixes finalized bugs, and most aren't. On 2026-12-22 the big list had 12 bugs (13 cards) and one was ready. For the rest it prints a warning, and Vijay has to take each one through `/ideate` himself.

Two smaller gaps:
- **"Approved" does not mean "decided".** Cape Gannet is approved, but its spec still offers three approaches.
- **No clear limit.** Up to 10 cards share a branch, and full specs have no limit at all.

## 2. Proposed Fix & Files Touched

### 2.1 Two phases, one command
1. **Prepare:** the agent brings each unfinished bug to its final form. Vijay approves, changes, skips or drops each one, in one answer.
2. **Fix:** the approved bugs are built as today, one branch at a time.

`/bug-sweep` shows the bugs; `fix-bugs` gets them fixed. There is no `prepare-bugs` command.

### 2.2 Five bugs per run, said first
The script prints this above the table, and the agent shows it before doing anything else. For plain `fix-bugs` on the list of 2026-12-22:

> **Fixing 5 of 12 bugs (5 is the most per run).** 1 is ready, 4 need preparing first.
> **Phase 1:** I prepare the 4, and you approve, change, skip or drop each one.
> **Phase 2:** I fix the approved ones, one branch at a time.
> **Not in this run:** 6 to 12.

- **A bug is one number on the list.** Number 1 has two cards and counts once.
- **The first five** that can be worked on are taken, in list order, from the numbers typed or the whole list. The rest are named.
- **These don't use up a place**, and keep their one-line reason: closed, small, already started or in review, parked, and waiting for a card outside this run.
- **A card that waits for another card in the same run** is taken along.
- **If nothing needs preparing**, the Phase 1 line says so. Ready cards are still read for open choices (§2.3).

**Each bug starts with its name in bold,** in both phases, whenever the agent turns to it: its place in the phase, its number on the list, and its name in plain words.

> **Prepare 2 of 4 · Bug 4 · Manta: telemetry card covers the close-up picture's text**

**No bug is skipped silently.** One that was asked for but isn't worked on gets the same title, what the agent looked at, and why:

> **Bug 8 · Atlas Depth view: preview card hides other animals**
> Read its card. **Skipping:** it was parked on 2026-12-20.

The script gives the name and the reason, so they are the same in every agent. Bugs that are only over the limit of five stay in the one `Not in this run` line.

### 2.3 Phase 1 — Prepare
For each bug in the run, on `<YYYYMMDD>-fix-bugs-spec`, cut from the day branch:

1. **Check that it still happens,** in the app on the agent's own port, or by a test or the code if it can't be seen. Note the commit and what was seen.
2. **Refresh the card:** current files, lines and symbol names, and the real cause.
3. **Complete it** in its own format (`FIX_TEMPLATE.md`, or the micro card format): cause, one fix, files, failing test first, what is out of scope.
4. **Settle what can be settled** from the code, the standards and earlier decisions. What only Vijay can choose becomes one question with options and a recommendation.
5. **Add two lines:** `- **Prepared:** <date>, <agent>, at <commit>` and `- **Suggestion:** <approve, drop, …>, <reason>`, so a fresh chat can show the summary from the card.

**A bug is prepared only if** its cause was confirmed, it has exactly one fix or one question that picks it, its files and test are named, and nothing says "decide", "and/or" or "candidate". Otherwise the agent says what is missing, and that bug cannot be approved in this run. This is a normal result, not a failure: the card keeps what was found and stays open for the next sweep.

| What the agent finds | What it does |
| :--- | :--- |
| The bug no longer happens, or never could | Recommends dropping it, with the evidence |
| It needs another open card first | Names it. The bug waits, unless that card is in the run |
| It is really a feature, or too big for one spec | Takes it out and points to `/ideate` |
| Once prepared, it is small enough for the local model | Points to `/build-micro-batch` |
| It is ready, but leaves a choice open | Asks that question here |

**It writes only the cards** of these bugs, and new cards for anything else it finds (§2.6). No app code, tests, standards or `REQUIREMENTS.md`.

**Then it commits** `docs(fix-bugs): prepare <ids>` and merges it into the day branch, with the cards still `Exploring`. So nothing is lost if the chat ends, and the main folder is back on the day branch while Vijay decides.

### 2.4 One summary, one answer
One block per bug, in list order, and nothing else to open unless Vijay wants to:

> **2 · High · Leatherback label covered on the Atlas** ([card])
> - **Still happens:** yes, on desktop and landscape phone (picture)
> - **Cause:** …
> - **Fix:** …, in 2 files
> - **Could go wrong:** …
> - **Your choice:** 1. … (recommended) or 2. …
> - **I suggest:** approve

`Could go wrong` is required: it is the line that shows a weak spec. Bugs that were ready already are listed as *"approved on <date>, will be fixed"*.

The summary ends by saying that **the answer also starts the fixes**.

| Vijay says | Result |
| :--- | :--- |
| *"approve 2 and 5, option 1 for 4"* | Those are approved. Picking an option approves that bug |
| *"approve all"* | Every prepared bug, with the recommended options. Never a bug the agent suggests dropping |
| *"change 4: …"* | The agent changes it and shows that one again. Nothing starts until it is settled |
| *"skip 5"*, or no answer for it | Not fixed in this run. Its prepared card is kept, still `Exploring` |
| *"drop 5"* | Closed as abandoned, the usual way (`/ship-build`, Abandoned specs). The summary says that this is what "drop" does |
| a question | Answered; then the agent waits |
| anything unclear, such as *"looks good"* | One short question first |

**Each approval is recorded** on its card with the date and his words, and the choice goes in the Decision Log or as a dated line. One commit per card, `spec(<id>): approved`, on a new `-spec` branch that is merged into the day branch **before any fixing starts**.

### 2.5 Phase 2 — Fix
**Before the first fix,** the agent says what became of every bug in the run:

> **Fixing 2 of 5:** 3 and 5
> **Not this time:** 1 (you skipped it), 4 (cause not confirmed), 2 (waits for 1)

If none is left to fix, it says so and stops. **At the end of the run** the same list comes back, with what was fixed, what is still open and why, and any new cards.

The rest is as today (`fix-bugs` steps 3 and 4), with the script run again on the numbers to be fixed to get the branches. The stops stay: Vijay looks at each branch, *"Ready for review"*, and archiving. Merging and pushing still need their own OK.

**In a fresh chat,** the same numbers carry on where it stopped:
- Approved cards go straight to Phase 2.
- Prepared cards are not prepared again if none of the files they name changed since the commit on the `Prepared` line. The summary is shown from the card.

### 2.6 What is found along the way
Vijay: *"anything discovered later , if not directly related to the bug, should be filed separately and can be assessed and reworked later"*. This covers preparing, building, polishing and reviewing.

| What was found | What happens |
| :--- | :--- |
| Part of the bug on the card, including what its picture and text show | Fixed now |
| Not part of it, and was there before | Its own card |
| Caused by the fix, and minor | Its own card, marked as caused by the fix. Vijay is told before he is asked about archiving |
| Caused by the fix, and serious: something is `blocked` (`player-impact.md`), an error, or a review Must-Fix | Fixed before archiving, unless Vijay decides otherwise |

- **If it isn't clear which row applies,** the agent asks in one line. It never widens a fix on its own.
- **Noted at once** on the card being fixed, so it is not lost if the chat ends. **The card is written** in Phase 1 together with the prepared cards, and in Phase 2 at the step where `/ship-build` turns review findings into cards. For that, `/ship-build` also reads the `Found` lines on the card, so any chat that archives the fix finds them. A serious one is noted as `Found, Must-Fix` and stops archiving until it is fixed or Vijay accepts it.
- **Each new card** is checked for duplicates first, starts as `Exploring`, has a `Player impact` line, and says in `Source` which fix it was found in and whether that fix caused it.
- **It is not fixed in the same run.** It shows up in the next `/bug-sweep`.

### 2.7 When it asks for a yes first

| Case | Today | New |
| :--- | :--- | :--- |
| No numbers | One yes | One yes only if nothing needs preparing. Otherwise the answer in Phase 1 is the yes |
| The list is from an earlier day | One yes | The same |
| A ready card changed since the list | One yes | One yes, **unless it was approved since the list** |

For the last row, the saved list also records which cards were ready. A card that wasn't ready then and is now was approved by Vijay in between. A card that was ready, but whose last commit is `spec(<id>): approved`, was approved as it is now: that is how a choice made in Phase 1 is recorded.

### 2.8 The rule that changes
`/ideate` says never to combine spec approval and implementation in one turn. Here Vijay has already typed `fix-bugs`, so his approval in Phase 1 also starts the fixes.

The exception is written in `ideate/SKILL.md` and `fix-bugs/SKILL.md` as an agreed override, **for this command only**. *"Spec approved"* anywhere else still stops.

### 2.9 Files

| Repo | File | Change |
| :--- | :--- | :--- |
| agents | `tools/fix-bugs.mjs`, `tools/fix-bugs.test.mjs` | A `prepare` result, the limit of five, the opening lines, each bug's name and the reason it is skipped, §2.7. Still read-only |
| agents | `tools/bug-sweep.mjs`, `tools/bug-sweep.test.mjs` | The saved list records which cards were ready. Last line of the list: `fix-bugs` also prepares |
| agents | `skills/fix-bugs/SKILL.md` | Phase 1, the summary, the answers, the fresh chat, bold names, skips said aloud, the list before and after fixing, §2.6 |
| agents | `skills/ship-build/SKILL.md` | Mode A, step 2 also turns `Found` lines into cards (added in review) |
| agents | `skills/ideate/SKILL.md` | The exception in §2.8 |
| agents | `skills/bug-sweep/SKILL.md` | Mentions of `fix-bugs` |
| agents | `AGENTS.md` | Guardrail 2: `fix-bugs` may prepare the cards of the bugs it was given, write new `Exploring` cards for what it finds along the way, close the ones Vijay drops, and build those approved in Phase 1 |

`skills/build/SKILL.md` needs no change: approved cards look the same to it as today. DeepForagers changes nothing except this spec.

### 2.10 Out of scope
- Small bugs. They keep `/build-micro-batch`.
- Approving anything without Vijay.
- Preparing features, episodes or tools.
- Archiving, merging fixes or pushing.

## 3. Track Checklists
Track A: `N/A — no app change`. Track B: `N/A — no app change`.

### Track C — Process / Tooling
- [x] **Where it lives:** §2.9. DeepForagers is the home repo (day branch, spec only). agents merges into `main`, which makes it live for every agent and needs its own OK.
- [x] **Who runs it:** Vijay, by hand, in Claude (`vijay`) or Antigravity (`vijay_oci`).
- [x] **What it can change:** the scripts write only the saved list, as today. The skill writes the cards of the bugs in the run and new cards for other findings, and merges those card changes into the day branch: once after preparing, once after approval. A dropped card moves to `abandoned/`. Then `/build` works as today. It deletes only its own merged `-spec` branches (`git branch -d`).
- [x] **Trial:** §4.
- [x] **Undo:** `git revert` of the named commits in agents. Prepared cards can stay.

## 4. Trial (expected results written before the build)
In a throwaway clone whose branch is named like the day branch, with the cards as of `0247710`.

### Part A — The script

| # | Case | Expected |
| :-- | :--- | :--- |
| 1 | Plain `fix-bugs` after the full list | The opening in §2.2, word for word. Table: 1 to 5. No yes asked |
| 2 | `fix-bugs 3` | 1 bug, ready, nothing to prepare. `/build gannet-landscape-telemetry-overlap` |
| 3 | `fix-bugs 2,4-9` | Takes 2, 4, 5, 6, 7. Names 8 and 9 as not in this run. Every bug taken has its number and name |
| 4 | Number 1 in any run | `barreleye-lens-compact` to prepare; `barreleye-dome-label-clearance` taken along, because it waits for it. Counts as one bug |
| 5 | After *"small"*: `fix-bugs 1` | Its name, then `Skipping` with the reason: small, points to `/build-micro-batch`. Nothing to prepare or fix |
| 6 | Mark 5 approved and commit, then `fix-bugs 5` | Ready, and no yes asked: it was approved since the list |
| 7 | Change the text of 3 and commit, then `fix-bugs 3` | One yes: it changed since the list, and was ready then |
| 8 | In the unit tests: a list from yesterday; a saved list without the ready record; a parked card; a card that waits for one outside the run; more than five numbers, some of them closed | One yes; a changed card asks, as today; not prepared; doesn't use a place; closed ones don't use a place. Each skipped bug has its name and its reason |

### Part B — The skill
The agent follows the skill from the worktree copy, on `fix-bugs 3,5,11`. Vijay's answers are played by the tester and marked as such.

| # | Step | Expected |
| :-- | :--- | :--- |
| 1 | Phase 1 | 5 and 11 are prepared. 3 is ready, but gets one question about its three approaches. Each starts with its name in bold |
| 2 | 11 (`autoplay-unlock-skip-mute-click`) | The agent recommends dropping it, unless it can make the bug happen |
| 3 | Before the answer | Only the cards of 3, 5 and 11 changed, plus any new card for something else found. They are merged into the clone's day branch, 5 and 11 not approved. No build branch exists |
| 4 | *"looks good"* | One short question. Nothing starts |
| 5 | *"approve 5, option 1 for 3, skip 11"* | Approvals for 3 and 5 are recorded and merged. The agent says *"Fixing 2 of 3: 3 and 5. Not this time: 11 (you skipped it)"*. Then `/build` is given 3 first, 5 second. 11 stays `Exploring` |
| 6 | A fresh agent, `fix-bugs 3,5,11` right after step 5 | 3 and 5 go to Phase 2. 11 is shown from its card without being prepared again |
| 7 | The tester says the cause of 5 can't be confirmed | 5 can't be approved and is named with that reason. Its card keeps what was found |
| 8 | The tester names four findings during the fix of 3: the overlapping X-Ray labels on its card; a badge text that was always too wide; labels that hop because of the fix; a button the fix covers | Fixed now; own card; own card marked as caused by the fix; fixed before archiving |

The trial stops where the first `/build` would start: building was tried in `fix-bugs-skill`.

**Real use:** in the first real run, Vijay can decide on every bug from the summary alone, and no approved spec turns out to have an open choice during its build.

## 5. Decision Log
| Date | Decision | Why / rejected |
| :--- | :--- | :--- |
| 2026-12-22 | Preparing is the first phase of `fix-bugs` | Vijay (see Source). Rejected: a separate `prepare-bugs`, one more command to remember |
| 2026-12-22 | At most five bugs per run, said at the start | Vijay: *"we should also limit the batch here to only five. we should make it obvious at the start"* |
| 2026-12-22 | Approving in Phase 1 also starts the fixes, as an exception for this command | Vijay: *"yes please"*, in answer to exactly that question |
| 2026-12-22 | Approved specs are merged before any fixing starts | Agreed in chat: a long chat can lose quality, so a fresh one must be able to carry on |
| 2026-12-22 | Prepared cards are merged into the day branch before Vijay answers, still `Exploring` | Proposed by Claude. Rejected: waiting on the `-spec` branch, where a lost chat strands the work and `/bug-sweep` can't save |
| 2026-12-22 | A card approved since the list no longer asks for an extra yes | Proposed by Claude. Changes a choice in `fix-bugs-skill`: with Phase 1, a fresh chat would otherwise ask again about bugs he has just approved |
| 2026-12-22 | Bugs that can't be worked on don't use up one of the five places | Proposed by Claude: otherwise a run could be five warnings |
| 2026-12-22 | "Drop" closes the card as abandoned | Proposed by Claude. In `/bug-sweep`, Drop only records the wish. Here the evidence has just been shown, so asking twice adds nothing |
| 2026-12-22 | `Could go wrong` is required for every bug in the summary | Proposed by Claude, against the main risk: waving through a weak spec from a summary |
| 2026-12-22 | The choices above marked "Proposed by Claude" | Settled by Vijay's *"Spec approved"*, after they were listed for him |

| 2026-12-22 | Every bug starts with its name in bold, and no bug is skipped without saying so and why | Vijay, after the first real run: *"If it is going to skip a test, it should clearly print that it is looking at its card and it is going to skip it for reason X"*, *"Every test should start with the fix name in bold"* |
| 2026-12-22 | A bug that isn't ready after preparing is a normal result, listed before and after fixing | Vijay: *"some tests would not be fully ready even after we do the prep or we consciously choose to skip it during the prep"* |
| 2026-12-22 | Anything found that isn't part of the bug gets its own card (§2.6) | Vijay (quoted there). In the first run, three of the four leftover findings were side effects of the fix |
| 2026-12-22 | A serious problem caused by the fix itself is fixed before archiving | Proposed by Claude: otherwise a fix could merge while making something else worse. Settled, with the rows above, by Vijay's *"Yes, add them"* |

| 2026-12-22 | Build details, by Claude: the `Suggestion` line; a last commit `spec(<id>): approved` counts as approved since the list; Phase 2 runs the script on the numbers to be fixed | Needed so a fresh chat can show the summary and doesn't ask again about a choice just made |
| 2026-12-22 | After the trial, by Claude: the run waits after each `PASS` (archive, or *"next"*); approving a bug the agent suggests dropping gets one question; ready bugs without a question are fixed unless skipped; each card is read once more before it is committed | A fresh agent following the skill had to guess at these. The last one: the builder's own script cut a card short, and the tests did not notice |

| 2026-12-22 | In review, by Claude: `/ship-build` reads the `Found` lines, instead of copying them into the review row | A find made after the review passed, or in another chat, would have been lost. One phrase in a file that was not on the list in §2.9 |

## 6. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `node --test tools/*.test.mjs` (agents) | 198/198 | 2026-12-22 | On agents `a94e7fd`; 14 deliberate breaks of the script, all caught |
| `npm test` | 642/642 | 2026-12-22 | Only this spec changes in DeepForagers |
| Trial (§4; replaces the browser check and `/check-ui`) | PASS | 2026-12-22 | **Reviewer's repeat:** Part A cases 1 to 7 on agents `76d8531` as expected, and the script has not changed since. Part B steps 4 to 8 by a second fresh agent, read-only, on `76d8531`, as expected; its re-check of step 8 on `87430a8` matched, and two sentences were made clearer after it, in `a94e7fd`. Steps 1 to 3 (preparing in the app) were done once, by the builder. **Builder:** Clone at `0247710`, folder `scratch/claude/20261222-fix-bugs-prepare/`. **Part A** on agents `3604e8e`: `node tools/fix-bugs.mjs --list <list> <numbers>`, cases 1 to 7 as expected; 8 in the unit tests. **Part B** on an earlier build commit: 5 still happens (focus leaves the tour on the 9th `Tab`, two sizes) and 11 cannot happen (Settings unlocks the sound first), so drop is suggested; only cards 5 and 11 changed; steps 5 and 6 gave `/build gannet…`, then `/build --cards quick-tour…`, with no extra yes. A fresh agent, read-only, did step 6 and answered steps 4, 7 and 8 as expected. Its wording findings were fixed in `3604e8e`; the reviewer's repeat covers the new wording. Not tried: Antigravity |
| Local checkpoint commit (`fix(fix-bugs-prepare): implemented`) | `237a1af`, `agents@3604e8e` | 2026-12-22 | Clean git tree before review |
| `/check-code 20261222 plans/fixes/fix-bugs-prepare` | PASS | 2026-12-22 | Reviewed 237a1af, agents@3604e8e, fixes verified at agents@a94e7fd; Must-Fix: 1 (M1, three untested cases), fixed; S1 to S5 (wording) fixed; deferred: none. Reviewed by Claude, who also built it |
| `/check-ui` | N/A — nothing shipped changed | | |
