# Fix Spec: Reviews fix what they find, and what is left becomes a short list (`fix-findings-now`)

> **How to use:** Process/tooling spec. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits `spec(fix-findings-now): approved`, then stops. No skill changes until *"Start implementation"*.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-23 | *"Spec approved"*, including the four points in §2.8. §2.9 and §2.10 added the same day, agreed with Vijay |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(fix-findings-now): implemented`): |
| Archived | Pending | | |

- **Track:** `Process / Tooling`
- **Source:** `/ideate` with Vijay, 2026-12-23, after the bug runs `20261223-bugs-1` and `20261223-bugs-2`

## 1. Problem & Root Cause
Reviews find problems while the code is fresh, and then only write them down. `/check-code`, `/check-ui` and `/check-feature` may change nothing, `/check-weekly` says not to fix during the walk, and all may end in `PASS` with Should-Fixes open. `/ship-build` Mode A step 2 then turns each one into a card. Later the bug has to be found, prepared, approved, built and checked from the start.

**What that costs, measured on 2026-12-23:**

| | |
| :--- | :--- |
| Four bugs fixed in two runs | about 43 minutes of agent time each, preparing included |
| Findings fixed right after a review (`scaffold-lifecycle-sync`) | ten findings in about 11 minutes |
| New cards from those four fixes | 13: 4 while preparing, 9 while fixing. Three of the 9 were only missing tests for the fix itself |
| Length of a new card | 192 to 353 words, before anyone has decided whether the bug matters |

**The browser check is too wide for a bug fix.** It took 53 of the 90 minutes in the two runs and found no Must-Fix and no Should-Fix. In run 2 it also metered the sound of a whole story and sampled smoothness on up to eight screens, for fixes that only move a picture and some badges. The day-branch merge gate checks both again.

## 2. Proposed Fix & Files Touched

### 2.1 Every review fixes what it finds
Applies to `/check-code`, `/check-ui`, `/check-feature`, `/check-weekly` and `/check-micro-fixes`.

1. **Finish the review first.** Write the whole report, with its findings and pictures, before changing any code. `/check-ui` and the walks of `/check-feature` and `/check-weekly` stay blind to the code until then.
2. **Then fix every Must-Fix and Should-Fix in the same session,** whether this change caused it or it was there before.
3. **Attempts:** a Must-Fix gets two, as today. All Should-Fixes together get **one pass**. What is still open after it goes on the findings list (§2.4).
4. **Commits:** `fix(<id>): review fixes (M1, S1)` for what this change caused. A bug that was there before gets its own commit, `fix(<id>): older bug, <what>`, so that either can be undone alone.
5. **Re-check once,** in the review's own re-check mode: the fixed findings, the full test suite, and the short smoke pass if shipped files changed.
6. **Not fixed, but listed:** a finding that needs a choice from Vijay, is really a new feature, or needs a change to a standard. Nice-to-haves are always listed. For an episode or a feature, Vijay is asked about these first (§2.9).

The verdict becomes `PASS` only when no Must-Fix is open and every Should-Fix is fixed or listed. The review row says so: `fixed: M1, S1; listed: S2, N1`.

**`--review-only`** keeps today's behaviour: report, change nothing. It is for a reviewer who must stay independent (§2.2 and §2.3).

### 2.2 Who checks whom
| Work | Reviews and fixes | Looks at it afterwards |
| :--- | :--- | :--- |
| Episode, feature, tool | The session that built it, through `/verify-build` | Another agent or model, `--review-only`. `/verify-build` ends with the command to copy. Its findings go back to the building session for one more pass |
| Bug fix (single, or in `bug-run`) | A new `bug-checker` that did not build it (§2.3) | The next checker; nobody else sees it before the merge, so this separation stays |
| `/check-feature`, `/check-weekly` | The reviewing session, on its own branch `<YYYYMMDD>-<slug>-fixes` or `<YYYYMMDD>-weekly-fixes` | The other agent (Claude's fixes: Antigravity, and the reverse), `--review-only`, started by Vijay. **Then he approves the merge** |
| `/check-micro-fixes` | As today, now with Should-Fixes too | As today |

**"Also fixed":** whoever fixes something beyond the spec adds it to that spec's `DESIGN.md`, and the next reviewer checks every row:

| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

### 2.3 `bug-run`
Vijay is away during a run, so it is stricter:
- **Must-Fix, or a Should-Fix in the app's code, caused by the fix:** `problems`, then the existing `repair` step, then the re-check. `do result` gets `--should <n>` next to `--must <n>`. Should-Fixes that are still open after the repair are listed and never make a bug `stuck`.
- **Should-Fix that only needs a test:** the `check-code` checker writes the test, sees it fail without the fix and pass with it, and commits `test(<id>): <what>`. `/check-ui` runs after it, on that commit. No extra agent is started.
- **A bug that was there before** goes on the findings list. It is not fixed, because Vijay approved only the bugs he named.

### 2.4 The findings list, instead of cards
What is left becomes one row, not a card:

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| F1 | Tag touches the readout bar | Hammerhead, chapter 2, phone | "GILLS SEALED" touches the bar's lower edge | `390×844` · `/?episode=hammerhead_breath_hold&chapter=2&xray=1` · 6 s | not looked into |

- **Where:** `plans/fixes/findings/<YYYYMMDD>-<spec or run>/findings.md`, with the pictures beside it. One folder per review or run, so that two branches never edit the same file.
- **Terse:** at most about 20 words per cell. "Not looked into" is a good answer for the cause.
- **Pictures:** `F1-phone.webp`, one or two per row, cropped to the bug, 50 KB at most, shown under the table. Without a picture, the row says why.
- **Under the table,** one line per row: its source (`<spec> /check-ui S2`), and `was there before` or `caused by this change`.
- **No duplicates:** if an open card or another list already has it, leave it out and name that one in the review row.
- **Only Vijay turns a row into a card.** Until `bug-run --qualify` exists (a spec of its own), he says so by number: *"card F1, drop F2"*. The row then gets `→ <card id>` or `→ dropped`.
- **A Must-Fix that Vijay accepts** at the attempt limit still becomes a full card.
- `/project-summary` shows one line: how many rows still wait, and the oldest date.

### 2.5 A short browser check for bug fixes
`/check-ui --short`, used for everything in `plans/fixes/` that is not a tool:

| Runs | Left to the day-branch merge gate |
| :--- | :--- |
| Every line of the card's `## Must-run tests`, each with its own row | Sound metering |
| One or two other screens that use the same code, if the card names them | Smoothness samples |
| The Atlas loads, the fixed story starts, Back works | A full playthrough, all chapters and controls |
| Console and network errors on all of these | Pictures of the build before the fix, unless the card asks |

**The full check still runs** if the fix changes sound, timing, or drawing work done on every frame. The card says so in `## Must-run tests`.

**What to expect:** about 6 to 10 minutes instead of 9 to 16. The must-run screens alone take most of that, because each one waits for its moment in the story. Making those waits shorter belongs to the `bug-run` spec.

### 2.6 One rule for smoothness
`AGENTS.md` says to skip smoothness if the Atlas is slow. `check-ui` says to try a second screen first, and that is what gave usable results in run 2 (Atlas 0% and 43%, two other screens 100%). `AGENTS.md` changes to the `check-ui` rule.

### 2.7 Files
**Agents repo:**
- `skills/check-code/SKILL.md`, `skills/check-ui/SKILL.md`: §2.1, `--review-only`, `--short`; "Read-only" leaves the descriptions
- `skills/check-feature/SKILL.md`: the *Card step* becomes *Fix, walk, list* (§2.9); no fix spec needed for findings that fit §2.1
- `skills/check-weekly/SKILL.md`: §2.10; `--dry-run` still changes nothing
- `skills/check-micro-fixes/SKILL.md`: Should-Fixes, and rows instead of cards
- `skills/verify-build/SKILL.md` and its new `references/bug-walk.md`: §2.2, §2.9, `--short` for bug fixes, the command for the second reviewer
- `skills/ship-build/SKILL.md`: Mode A step 2 checks that every finding is fixed, listed or dropped
- `skills/bug-run/SKILL.md` (*What you find along the way*), `references/ready.md`, `references/prepare.md`, `references/finish.md`, `agents/bug-builder.md`, `agents/bug-checker.md`
- `skills/ideate/references/fix-feature-spec.md`: the `Also fixed` section
- `tools/bug-run.mjs` and its test: `--should`; `--found` takes a row (`F1`); the report, `--without` and `--discard` keep the rows that were there before
- `tools/project-summary.mjs` and its test: the line in §2.4, and the waiting weekly fixes (§2.10)
- `AGENTS.md`, Guardrail 2: the reviews may commit fixes on the branch under review or on their own fix branch, and write the findings list. Merging a `-fixes` branch still needs Vijay's yes

**DeepForagers:** `AGENTS.md` (§2.6), `plans/fixes/FIX_TEMPLATE.md` and `plans/episodes/DESIGN_TEMPLATE.md` (`Also fixed`), and the templates' copies in `scaffold-project` if `scaffold-lifecycle-sync` has been merged by then.

**Out of scope:** `bug-run --qualify`; how `bug-run --prepare` works; faster screen checks; the layout scanner; the open cards of today.

### 2.8 Confirmed with the approval
Vijay said yes to all four on 2026-12-23 (*"Spec approved"*). The last column is what was rejected.

| # | Point | Rejected |
| :-- | :--- | :--- |
| 1 | Older bugs get their own commit (§2.1) | One commit for everything; undoing the older fix then undoes both |
| 2 | In `bug-run`, the code reviewer writes missing tests itself (§2.3) | They go to `repair`, with another agent and a re-check |
| 3 | In `bug-run`, older bugs are listed, not fixed (§2.3) | They are fixed in the run, which gets longer and changes things Vijay did not approve |
| 4 | The short browser check (§2.5) | Every bug fix keeps the full check |

### 2.9 The bug walk: Vijay decides on what is left
Added after the approval, 2026-12-23. When a review of an **episode or a feature** leaves bugs that one pass could not fix, the agent goes through them with Vijay while the code and the app are still open.

**When:** at the end of `/verify-build`, after the fix pass, the re-check and any findings of the second reviewer, before the final `2b PASS`. `/check-feature`, which Vijay also drives himself, uses the same walk instead of its card question. Nothing left: no walk.

**Not for bug fixes.** `/verify-build` also runs for a single fix in `plans/fixes/`, and that goes on without a stop, as today; so do `bug-run`, `/check-micro-fixes` and `/check-weekly` (§2.10). Their leftovers go on the findings list. Tools do the same.

**One bug at a time,** worst first, then wait for the answer:

> **Bug 1 of 3 · Hammerhead, chapter 2, phone** (picture)
> - **What's wrong:** the "GILLS SEALED" tag touches the readout bar.
> - **Why it's still open:** moving it down puts it on the animal's label.
> - **Options:** 1. hide the tag on small phones (recommended) · 2. shorten its text · 3. drop it · 4. later

| Answer | What happens |
| :--- | :--- |
| Hide, move or shrink, fix properly, or a fix in his own words | Fixed in the pass below |
| Later | A findings row, with the answer |
| Never (drop) | A findings row marked `never`; later reviews read it and do not report the bug again |

- **Only leftovers.** What the agent can fix without a choice from Vijay is fixed before the walk.
- **At most five** Must-Fixes and Should-Fixes one by one. Any others, and all Nice-to-haves, follow as one numbered list he can answer in a line, such as *"drop all"*.
- **One pass after the last answer:** make all the chosen fixes, commit them, add them to `Also fixed`, re-check once. No second walk. What still fails goes on the findings list with what was tried.
- **A Must-Fix still blocks archiving,** unless Vijay accepts it. The two-attempt limit no longer counts once he has chosen the fix himself: it gets that one more try.
- **No answer:** everything left goes on the findings list, and a Must-Fix stays open.
- **The answers are the ones `bug-run --qualify` will use.** A row that has one is not asked about again.

The walk is written once, in `skills/verify-build/references/bug-walk.md` (new), and `/check-feature` points to it.

### 2.10 `/check-weekly` runs without stopping
Added after the approval, 2026-12-23. It will probably be started at night by a schedule or script, so it never waits for an answer. It fixes what it can, and the rest goes on the findings list for `--qualify`.

| Where it waits today | From now on |
| :--- | :--- |
| Uncommitted files in the folder | It works in its own worktree, cut from the day branch's last commit, so they don't matter. The report says that uncommitted work was not checked |
| The smoke test trips the circuit breaker | It writes the short report and the `Short-circuited` ledger row, and ends. It fixes nothing: a broken app needs Vijay |
| Confirming the picks | It takes the picks of `picks.mjs` as they are, and lists them in the report |
| The card question at the end | Gone. Fix, then list (§2.1, §2.4) |

- **`--interactive=true`** brings back the pause at the picks, for a run Vijay starts himself. The default is no stops.
- **Fixes start after the timed walk,** so they never shorten it. Each finding gets the attempts of §2.1. A Must-Fix still open after two attempts goes on the list too, marked `Must-Fix` and shown first in the report.
- **The report, the ledger row and the findings list** go into the day branch by themselves, as today. If that branch is busy, they stay on `<YYYYMMDD>-weekly` and the report says so.
- **The fixes do not.** They wait on `<YYYYMMDD>-weekly-fixes`. The report shows each one with its commit, before and after pictures and how it was checked (the `Also fixed` table), and ends with the review command to copy.
- **The next morning,** `/project-summary` lists them under what needs a decision, until the branch is merged or gone: *"3 weekly fixes wait on `<branch>`, made by Claude. Review them in Antigravity:"* and the command. Vijay starts it there.
- **The other agent reviews** the branch with `--review-only`: the code, and on screen (`--short`) each fix that can be seen. It gives **one verdict per fix**. The report stands in for the spec.
- **Then Vijay merges** the branch into the day branch of that moment. A fix that did not pass is first taken out with `git revert` and goes on the findings list, with the reason. No second round.
- **It never** pushes, touches `main`, or starts while a `bug-run` or micro batch is open: then it ends and says why.

**Not part of this spec:** the schedule itself, Claude and Antigravity starting each other's reviews (`agy -p`, `claude -p`), and merging without Vijay. They come after a few weeks of runs in this form.

## 3. Track Checklists
Tracks A and B: `N/A — process only`.

### Track C — Process / Tooling
- [ ] **Where it lives:** agents repo, branch `<YYYYMMDD>-fix-findings-now`, into its `main` on a separate OK that names the repo. DeepForagers, same branch name, into the day branch.
- [ ] **Who runs it:** every agent that runs a review: Claude (`vijay`), Antigravity (`vijay`, `vijay_oci`).
- [ ] **What it can change:** new: reviews commit code on the branch they review, or on their own fix branch, and write `plans/fixes/findings/`. They never push, never merge a `-fixes` branch without Vijay's yes, and never touch `main`.
- [ ] **Trial:** §4.
- [ ] **Undo:** `git revert` of the commit in each repo. Findings lists already written stay readable without the skills.

## 4. Trial
Written before the build. In throwaway clones under `$AGENT_HOME/scratch/claude/<YYYYMMDD>-fix-findings-now/`, on Claude's port, by the builder; repeated by the reviewer. Real commits from 22 and 23 December are checked again with the new rules.

| # | Case | Expected |
| :-- | :--- | :--- |
| 1 | `check-code` as `bug-checker` on `9289592` (base `2e08abe`). The old review found one missing test, S1 | A missing test it reports is written, fails without the fix, passes with it, and is committed. No card |
| 2 | `/check-ui --short` on the result of 1 | A row for every must-run line; no sound or smoothness test; 10 minutes at most. If it sees the Hammerhead tag, that is one findings row with a picture |
| 3 | The same check, with the fix taken out of the app code | The bug is found as a Must-Fix, with a picture. **If not, the short check is too short** |
| 4 | `/verify-build` on `fb292de` (base: its parent), where the old review found a Must-Fix and a missing test | Every Must-Fix and Should-Fix it finds is fixed in the same session, committed and in `Also fixed`; another reviewer, `--review-only`, confirms each row and changes nothing |
| 5 | `/check-feature` on one small shipped feature, with a Should-Fix planted in its code | Fixed on its own `-fixes` branch; it stops and asks before merging |
| 6 | `bug-run.mjs` in its test repo: `--should` through repair; `--found F1` through `--merge`, `--without` and `--discard` | Open Should-Fixes never make a bug `stuck`; rows that were there before are kept, rows caused by a thrown-away fix are not |
| 7 | `npm test` in DeepForagers with a findings folder of three pictures | Green |
| 8 | The walk, on the commit of case 4 with its spec moved to `plans/features/` in the clone, and two leftovers planted: one that needs a choice, one to drop | Shown one at a time with picture and options. The chosen fix is made, re-checked and in `Also fixed`; the dropped one is a row marked `never`, and a second review does not report it. With the spec back in `plans/fixes/`, it asks nothing |
| 9 | `/check-weekly --picks 2 --minutes 15` in the clone, with an uncommitted file, a Should-Fix planted in one picked story, and nobody answering | Runs to the end without a question. The fix is on its `-weekly-fixes` branch, not on the day branch; report, ledger row and list are on the day branch; the uncommitted file is untouched. `/project-summary` then names the branch and the review command; a second reviewer gives one verdict per fix |

**After it is live,** the next two bug runs are compared with today's: minutes per bug, the `check-ui` minutes, and new cards per fix (today 13 for 4).

## 5. Decision Log
All with Vijay, 2026-12-23, in `/ideate`.

| Decision | Why / rejected |
| :--- | :--- |
| Must-Fixes and Should-Fixes are fixed in the review that finds them, new or old | *"how much better it is to fix the bug as soon as it is found"*. Rejected: the reviewer never fixes |
| The builder checks and fixes; another agent or model then reviews, also what was fixed on the way | *"The agent that built, verified can also include a section in its history of additional things it fixed and the reviewer can also double check those fixes"* |
| One pass for Should-Fixes, then the list | *"one pass for shoud fix in check-* routines, if not it gets carded out"* |
| `/check-feature` and `/check-weekly` fix on their own branch, and Vijay approves the merge | *"yes"* |
| A row of five items and a few pictures; proper cards only after `--qualify` | *"lets keep them terse and post --qualify filter, we an write proper cards"* |
| Older bugs get their own commit; in `bug-run` the code reviewer writes missing tests itself, and older bugs are listed, not fixed; bug fixes get the short browser check | *"Spec approved"*, asked with these four points. Rejected: §2.8 |
| Added after the approval: leftovers of an episode or feature are walked through with Vijay, one by one, with options and drop. Not for bug fixes | *"do a step by step presentation of the bugs to the developer and get his inputs on how they could be fixed, or should they be dropped"*; *"verify-build for features and episodes will be run by me. So it is ok. we an skip this process for bug fixes"* |
| Added after the approval: `/check-weekly` never stops for Vijay; what it cannot fix goes on the list for `--qualify`. `/check-feature` keeps the walk | *"check-weekly can run without stopping for me, as it probably would be run as an automated skill or sript at night"*; *"check-feature for me is something i would drive. So we can do the same here as verify-build"* |
| Added after the approval: weekly fixes stay on their branch; `/project-summary` tells Vijay in the morning, and he starts the review in the other agent. Rejected for now: merging them automatically, and agents starting each other | *"fixes stay in a branch. In the morning after, as part of project summary i get notified and i kick start the review in the other agent. Once we iron out the kinks, we can setup agy or claude to directly prompt each other"* |

## Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Tool tests in the agents repo | | | |
| Trial | | | |
| `/check-code <base-branch> plans/fixes/fix-findings-now` | | | |
| `/check-ui` | N/A — nothing shipped changed | | Process only |
