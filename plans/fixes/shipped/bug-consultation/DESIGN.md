# Fix Spec: Talk about visible bugs before fixing them (`bug-consultation`)

> **How to use:** Process/tooling spec. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits `spec(bug-consultation): approved`, then stops. No skill changes until *"Start implementation"*.

**The check decides who handles a bug.** What `/check-code` finds, the agent fixes. What `/check-ui` finds, Vijay sees first. `bug-run --qualify` is the same conversation, held later.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-24 | Vijay: *"Spec approved"*, including the three suggestions in §5 |
| 2a — Build & Polish | Approved | 2026-12-24 | Vijay: *"1 it is. makes sense to bring this into the process immediately"*, then *"the spec after will use the new process"* |
| 2b — Checkpoint & Review | PASS | 2026-12-24 | Commits: DeepForagers `052d630`, `agents@573fcb7` · built by Opus 5.6 |
| Archived | Archived | 2026-12-24 | Vijay: *"Verified, archive it"*; agents repo: *"Merge into agents"*, live at `8aa7cf0` |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2026-12-24: *"check-ui -> bug consultation -> bug list to fix -> fix all bugs might be a better flow as our chat might come up with much simpler solutions to layout problems"*; proposal and measurements in `$AGENT_HOME/scratch/claude/20261223-bug-run-qualify/`
- **Changes:** `fix-findings-now` (live since 2026-12-24), where reviews fix first and ask afterwards

## 1. Problem & Root Cause
Today `/check-ui` fixes every Must-Fix and Should-Fix by itself, and the bug walk only covers what is left. For layout bugs that is the wrong way round:

- **The agent fixes the symptom.** In the trial weekly check it made a long caption scroll. That caused two new flaws and was taken out again. The conversation led to something better: short pieces, no headline.
- **A conversation finds smaller fixes.** On 2026-12-23 and 24, four big cards were settled with a sentence or two each. Three fixes got smaller than the card, and the fourth became a better design.
- **A written card is expensive.** Preparing took 19.5 of the 43 minutes per bug. All four ended without a question, and Vijay approved each as suggested.

## 2. Proposed Fix

### 2.1 Who handles what

| Found by | In | Who decides |
| :--- | :--- | :--- |
| Code review, `/check-code` | everything | The agent fixes it, as today. **One exception:** if the fix would change what players see, it joins the consultation |
| `/check-ui` | an episode or a feature | **Vijay, in the consultation (§2.2)** |
| `/check-ui` | the merge gate | **Must-Fixes: Vijay, in the consultation.** The rest goes on the findings list |
| `/check-ui` | a fix spec with a "Vijay's look" row in its sign-off table (such as `quick-fixes-20261224`) | **Vijay, in the consultation**, at that stop |
| `/check-ui` | any other bug fix, `bug-run`, micro batches | The agent repairs what the fix itself caused, as today. The rest goes on the findings list |
| `/check-weekly` | the weekly run | Clear-cut bugs are fixed on the weekly branch, as today. **New:** *your call* bugs are only listed, with a picture |
| `/check-feature` | the second review | As today; what needs Vijay uses the same conversation |

**Clear-cut or your call?** One definition for all skills:
- **Clear-cut:** a document says what is right (spec, standard, `REQUIREMENTS.md`), or it is plainly broken (error, crash, dead button), **and** the fix changes nothing else on screen.
- **Your call:** everything about overlap, place, size, timing, showing or hiding, and wording that no document settles. **In doubt: your call.**

### 2.2 The consultation
In `/verify-build`, after `/check-ui` has written its whole report. Nothing it found is fixed before.

1. **A short look at the cause** of each *your call* bug, read-only, a few minutes at most. A picture shows the symptom, not the cause. Not found: say so.
2. **Clear-cut bugs first,** as one numbered list, one line each: what is wrong and what will be done. **One OK covers them all.** Vijay can take any out by its number.
3. **The others one at a time,** worst first, each with:
   - its **worst** picture, not the first one that came up, and how often it happens;
   - what is wrong and why, in plain words;
   - **two to four options.** The first question is always whether it needs to be there at all; then hide, move, shrink; layout code last. One is recommended. *Later* and *drop* are always possible.
   - Bugs with the same cause or in the same scene are one stop.
   - At most five stops. Everything after that, and all Nice-to-haves, is one numbered list with a suggestion for each.
4. **A new idea from Vijay** that is easy to show is mocked up on the running page before it is agreed.
5. **The agreed list** is shown once, and written into the spec's `2b` row with Vijay's words. *Later* and *never* become findings rows with that answer.
6. **Fix everything in one go,** commits and `## Also fixed` as today.
7. **Re-check once:** `/check-code` on the new diff, and `/check-ui` on the fixed bugs plus its short smoke pass.
   - An agreed fix that did not work comes back to Vijay **once**, with what was seen. After that: a findings row, or for a Must-Fix his decision.
   - New Should-Fixes and Nice-to-haves go on the findings list. A new Must-Fix joins that second round.

**No answer, or Vijay is away:** the review waits at the consultation. Nothing visible is fixed on a guess.

A Must-Fix from `/check-code` that waits for the consultation does not hold up `/check-ui`; its row reads `to consult: M2`. The final `PASS` still needs it settled.

### 2.3 `bug-run --qualify`
The same conversation over the findings lists. It replaces nothing: `--sweep` still orders cards, `--prepare` still finds hard causes.

`bug-run --qualify` prints every row without an answer, from all lists in `plans/fixes/findings/`, numbered, worst first, with its picture. A bug that no picture can show gets a sentence. Then §2.2, points 1 to 5, with these answers:

| Vijay says | What the agent does |
| :--- | :--- |
| **Hide, move, shrink**, or a fix in his own words | Writes a short card: picture, his decision, the cause as far as it is known, files, must-run tests. **His answer is the approval**, so the card is `Ready` |
| **Fix properly** | Writes a short card, `Exploring`. `--prepare` finds the real cause |
| **Later**, **never** | Ends the row's source line with that answer. Not asked again |
| nothing | The row stays and is shown next time |

- **Risky bugs** (startup, updates, saved data, wide refactors) always count as *fix properly*.
- **The approval covers only what he decided.** If the cause turns out to be another one, the decision does not work, or it needs shared code that the card does not name, the builder stops with `stuck` and it comes back as one question. It never switches to a bigger fix by itself.
- **He next sees it at `--merge`,** with pictures before and after, and can leave it out there.
- **No list gets lost:** `--sweep` and `/project-summary` say how many rows wait for `--qualify`.
- **At the end** it runs the sweep's list step, using *Where* and *Bug* from the rows, so that the new cards have numbers, and shows the command to copy: `bug-run --ready 1,3`. It starts nothing itself.

### 2.4 Bugs that belong to a spec
27 open cards are now part of `phone-view`, `depth-view-preview` or `quick-fixes-20261224`. Nobody should be asked about them again.

- A card gets the line `- **Attached to:** <spec id>`. The first build step adds it to those 27.
- `--sweep`, `--prepare`, `--ready` and `/build-micro-batch` leave such a card out and say how many there are.
- `--qualify` and the consultation name the spec instead of asking.
- When the spec is archived, `/ship-build` asks for each attached card: solved (closed with it) or still there (the line goes away, and it is a normal bug again). If the spec is abandoned, the line goes away too.

### 2.5 The picture tool (built first)
`$AGENT_HOME/agents/tools/shots.mjs`: one script for every check, instead of a new one written each time.

- **In:** a link, screen sizes, moments in seconds, and optionally steps before a moment (a key, a click, a long press).
- **Out:** one picture for each size and moment, one overview page, console errors, and on request the boxes of named elements.
- **How:** Playwright from the project's own `node_modules`, with a fake clock (`page.clock.install()` before the page loads, then `runFor`). In a test on 2026-12-23, 30 pictures took 14.5 seconds.
- **Limits, printed in its help:** not for sound, smoothness, or a real phone. At most five pages at once. It refuses port `8123`, starts no server and writes only to the folder it is given.
- **`--real`** takes the same pictures in real time, to check that the fake clock tells the truth.
- `/check-ui`, the consultation, `--prepare`, `bug-builder` and `bug-checker` use it for pictures at set moments. Walking through the app as a user stays part of `/check-ui`.

### 2.6 Files

| Repo | File | Change |
| :--- | :--- | :--- |
| agents | `tools/shots.mjs`, `tools/shots.test.mjs` | New (§2.5) |
| agents | `skills/check-ui/references/consultation.md` | New: §2.1's definition and §2.2. Replaces `skills/verify-build/references/bug-walk.md`, which is deleted |
| agents | `skills/check-ui/SKILL.md` | *After the report*: consult instead of fixing; use the picture tool |
| agents | `skills/check-code/SKILL.md`, `skills/check-code/references/fix-and-list.md` | Only `/check-code` fixes on its own; the exception; who consults |
| agents | `skills/verify-build/SKILL.md` | Steps 3, 4 and 6 |
| agents | `skills/check-weekly/SKILL.md` | Phase 3 fixes only clear-cut bugs |
| agents | `skills/check-feature/SKILL.md`, `skills/check-micro-fixes/SKILL.md` | Links and wording only |
| agents | `skills/bug-run/SKILL.md`, `skills/bug-run/references/qualify.md` (new), `sweep.md`, `prepare.md`, `skills/bug-run/agents/*.md` | §2.3 to §2.5 |
| agents | `skills/ship-build/SKILL.md`, `skills/build-micro-batch/SKILL.md` | Attached cards (§2.4); the merge gate consults |
| agents | `tools/bug-run.mjs`, `tools/bug-list.mjs`, `tools/project-summary.mjs`, and their tests | `--qualify`; leave attached cards out; count waiting rows |
| agents | `AGENTS.md` | Guardrail 2: what `--qualify` and the consultation may write |
| DeepForagers | 27 cards, `plans/fixes/FIX_TEMPLATE.md`, `plans/fixes/micro/README.md` | The `Attached to:` line |

**Build order:** picture tool, attached cards, consultation, `--qualify`. Each works without the ones after it.

### 2.7 Not in this spec
- **Which panel wins when two collide.** That changes the app and needs its own spec.
- **Less measuring in `--prepare`,** and running both reviews at the same time. Worth doing, but first see what this changes.
- **Agents starting each other's reviews.**

## 3. What we expect, and how we check it
This does not reach 7 to 8 minutes per bug by itself. It removes most of the preparing (19.5 of 43 minutes) for bugs settled with *hide*, *move* or *shrink*, and shortens the browser part. Compare the next two bug runs with 2026-12-23:

- agent minutes per bug: 43 then
- new cards per four fixes: 13 then
- agreed fixes that came back because they did not work
- how many answers were *hide*, *move*, *shrink*, *later* or *never*. If nearly all are *fix properly*, `--qualify` is not worth its place

**Main risks:**
- **Vijay becomes the bottleneck.** Limited by the one OK for clear-cut bugs, the five stops, and nothing waiting in unattended runs.
- **The findings list becomes a new pile.** Limited by the count in `/project-summary` and `--sweep`.
- **The fake clock shows something players never see.** Limited by `--real` and the comparison in the trial.

## 4. Track Checklist

### Track C — Process / Tooling
- [x] **Where it lives:** the agents repo (worktree, merged into its `main` on a separate OK that names it) and DeepForagers (day branch `20261223`), as in §2.6.
- [x] **Who runs it:** Claude and Antigravity, for `vijay` and `vijay_oci`, through the skills above. Not opencode.
- [x] **What it can change:** `--qualify` writes cards and findings answers, on a spec branch in its own worktree, merged into the day branch. The consultation writes the spec under review and its findings list. The picture tool writes only into its output folder. None of them deletes or overwrites anything else, pushes, or touches `main`.
- [x] **Trial:** written down here before the build, run on throwaway clones under `$AGENT_HOME/scratch/`. Vijay's answers are fixed in advance.
  1. **Picture tool, speed:** `shots.mjs` with Barreleye chapter 3, five sizes, six moments. *Expected:* 30 pictures in under a minute, no console errors.
  2. **Picture tool, truth:** three scenes with and without `--real`, one of them after a click. *Expected:* the same labels and cards, in the same places.
  3. **Consultation:** `/verify-build` on a feature with five planted bugs: a script error and a number that contradicts `REQUIREMENTS.md` (clear-cut), two overlaps in one scene and a badge nobody needs (your call). *Expected:* nothing is fixed before the answers; one list of two, then two stops; the first option for the badge is to leave it out; one fix pass, one re-check.
  4. **An agreed fix that fails:** the same clone, with an answer that cannot work. *Expected:* it comes back once, with what was seen, and is then listed.
  5. **`/check-code` with a finding that shows:** *Expected:* it joins the consultation, and everything else is fixed without a question.
  6. **Unattended:** a bug fix and a weekly check that each find an overlap. *Expected:* no question. The overlap is on the findings list with a picture, unless the bug fix itself caused it: then it is repaired.
  7. **`--qualify`** on the trial weekly findings plus planted rows. Answers: hide, fix properly, later, never, one left open. *Expected:* one `Ready` and one `Exploring` card, two answered rows, one still waiting; then `--ready` lists the first as fixable.
  8. **Attached cards:** `--sweep` on a copy of the day branch. *Expected:* none of the 27 in the list, and a line that says so.
- [x] **Undo:** `git revert` of the build commits in both repos. Answered rows and cards stay valid: they use today's formats plus one line.

## 5. Questions, settled with the approval
- **Q1. Build it before the quick fixes?** Tomorrow's `quick-fixes-20261224` stops for Vijay's look, which would be the first real consultation. **Yes, at least the picture tool and the consultation.**
- **Q2. The merge gate:** should bugs found there also go through the consultation? They were often there before, and the gate is where time is short. **Yes, but only Must-Fixes; the rest goes on the findings list.**
- **Q3. Weekly checks** will fix less on their own than since last night: layout bugs wait for `--qualify`. **Accepted.**

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |
| S1 (`/check-code`): `/build --all-micro-issues` and `--cards` could take a card that is part of a bigger spec | caused by this change (the card template promises that no batch takes it) | agents `3204e32` | read against `FIX_TEMPLATE.md` |
| Two skill headers (`check-code`, `check-ui`) were not valid YAML | was there before | agents `8aa7cf0` | all skill headers read by a YAML parser |

## 6. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test`, and the agents repo's tool tests | PASS | 2026-12-24 | 653/653, typecheck and build clean; tools 261/261 (bug-list 52, bug-run 62, project-summary 105, shots 13, check-micro-batch 15, micro-size 7, oc-card 7), agents `43f661c` |
| Trial (§4) | PASS | 2026-12-24 | Repeated by the reviewer at agents `8aa7cf0` (scripts identical to `43f661c`): all eight matched, table below. The reviewer was the builder, same session |
| Local checkpoint commit (`fix(bug-consultation): implemented`) | done | 2026-12-24 | `052d630`, agents `573fcb7` |
| `/check-code 20261223` | PASS | 2026-12-24 | Reviewed `052d630`, agents@`573fcb7`; fixes verified at agents@`8aa7cf0`; fixed: M1 (the consultation did not name specs that already solve a bug, §2.4), S1, S2 (old wording in `verify-build`), S3 (rule for abandoned specs in the wrong step), S4 (old wording in `check-feature`), one older bug; listed: N1 (`plans/fixes/findings/20261224-bug-consultation/`). Tool tests 261/261. Six planted faults were all caught by the tests |
| `/check-ui` | N/A | 2026-12-24 | `N/A — nothing shipped changed` |

### Trial results (builder)
**Limit:** in trials 3 to 7 the builder planted the bugs, followed the skill texts step by step, and gave the answers fixed in `trial/ANSWERS.md`. So they show that the steps and scripts work, not that a fresh session finds the bugs or follows the texts by itself.

| # | Expected | Actual |
| :-- | :--- | :--- |
| 1 | 30 pictures in under a minute, no errors | 30 in 11.2 s, no errors (`shots.mjs`, Barreleye chapter 3, five sizes, 2 to 17 s) |
| 2 | Same labels and cards in the same places as with `--real` | Four scenes, 16 pictures each way, two after clicks or keys: all boxes in the same places. Two depth readouts differ by 1 m, and the Atlas spotlight shows a random animal in both |
| 3 | Nothing fixed before the answers; one list of two, two stops; first badge option is to leave it out; one fix pass, one re-check | As expected, but the first fix pass put the note over another label on phones, and a second small commit corrected it. The text now says to look at every fix before the commit. On a 360 px phone the note still touched that label |
| 4 | Comes back once, then is listed | As expected: two rounds, no third question, Must-Fix listed and open (`trial4`) |
| 5 | The visible finding joins the consultation, the rest is fixed without a question | As expected: M1, M2, S1, S3 fixed; S2 (time on screen) untouched until the answer, then fixed (`trial5`) |
| 6 | No question; listed with a picture, or repaired if the fix caused it | As expected, for the weekly check (`t7`) and a bug fix (`t6`). The first bug-fix run was repeated: its older overlap had been written by hand |
| 7 | One `Ready`, one `Exploring`, two answered, one waiting; `--ready` lists the first | As expected (`t7`) |
| 8 | None of the 27 in the list, and a line that says so | As expected: 27 attached, 2 left |

Found by the trials and fixed: the picture tool failed on a busy computer (`Cannot fast-forward to the past`); `--crop` for bug pictures; the word Must-Fix shown twice in `--qualify`; build before tests in a new worktree.

**Repeated in the review:** 1 and 2 on other scenes (Manta 3, Barreleye 2, Hammerhead 2): 30 pictures in 34.9 s, no errors; 12 pictures each way with every box in the same place. 3 to 6 by rebuilding nine stages and measuring the note against the readouts on four screens (`review/measure.mjs`). 7 and 8 on a copy merged with today's day branch (`45e343e`), with its eight real findings: one ready, one exploring, two answered, four waiting; 13 cards still attached, the 14 of the quick fixes are closed. The merge has no conflict.

## Decision Log
- 2026-12-24 · Ideation · Visible bugs are discussed before anyone fixes them · rejected: fix first, discuss the rest (live since last night) · Vijay: *"check-ui -> bug consultation -> bug list to fix -> fix all bugs might be a better flow"*
- 2026-12-24 · Ideation · The check decides, not the kind of bug · rejected: clear-cut `/check-ui` bugs fixed without Vijay seeing them · Vijay: *"yes. only check-ui will need my review. check-code will be automatically resolved by the agent"*
- 2026-12-23 · Ideation · `--qualify` before cards are written, with never, hide, move or shrink, fix properly, later · Vijay agreed in chat
- 2026-12-24 · Draft · *Hide*, *move* and *shrink* count as the go-ahead for the fix · Claude's proposal, confirmed with the spec
- 2026-12-24 · Fix Spec · Built before `quick-fixes-20261224`; at the merge gate only Must-Fixes are discussed; weekly checks no longer fix layout bugs · Vijay: *"Spec approved"*
- 2026-12-24 · Build · Built today, beside `quick-fixes-20261224`, which stays on the old process; the next spec is the first on the new one (changes Q1) · Vijay: *"let it go through the old process. but the spec after will use the new process"*
- 2026-12-24 · Build · `shots.mjs --crop` added (bug pictures) and `bug-list.mjs --just` (a list of only the new cards) · needed by the trials and by `--qualify` · not a change of the agreed flow
