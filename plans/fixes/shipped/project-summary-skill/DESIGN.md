# Fix Spec: `/project-summary` morning report (`project-summary-skill`)

> **How to use:** Process/tooling spec. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits `spec(project-summary-skill): approved`, then stops. No code until *"Start implementation"*.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-22 | Revision 2, Vijay: "Spec approved". Revision 1 was approved 2026-12-16: "fix spec approved. just commit it in the main repo. i will let anti gravity take it over from there" |
| 2a — Build & Polish | Done | 2026-12-22 | Vijay: "/build", then "can you build it in a worktree"; "Ready for review" |
| 2b — Checkpoint & Review | PASS | 2026-12-22 | `fix(project-summary-skill): implemented`, plus `agents@b68a68e` and `agents@1452348` (shorter progress). Reviewer: Antigravity |
| Archived | Archived | 2026-12-22 | Vijay: "Verified, archive it". The trial mornings continue; notes go in §8 |

- **Track:** `Process / Tooling` (Track A and Track B: N/A — no app code or shipped files change)
- **Builder:** Claude. **Reviewer:** Antigravity (`/check-code`). **Runner:** Vijay starts it by hand each morning, in whichever agent is open.

### Decision Log
- **2026-12-21 (superseded by revision 2):** micro-card status comes from the card folders only, not the old guide index. Vijay: "Yes, do it". *Still true; now read through `check-batch.mjs`.*
- **2026-12-21 (kept):** a stuck re-check is a per-item `(2/2)` count, or the legacy `re-check 2/2`. Vijay: "yes please".
- **2026-12-22, why a revision:** the lifecycle skills, statuses, batch tools and merge gates changed after 2026-12-16, so revision 1 would sort specs wrongly. Vijay: "we will carefully revise this and activate this skillset from tomorrow".
- **2026-12-22, builder:** Claude builds instead of Antigravity. Vijay: "this week you can build a lot".
- **2026-12-22, objective:** a full lay of the land, not only decisions. Vijay: "get a good lay of the land", with a 10-item list (now §4).
- **2026-12-22, length:** two pages at most, terse. Vijay: "How about 2, definitely not more than 2". Rejected: one screen.
- **2026-12-22, patterns:** failure patterns come from every check that looks for bugs, micro runs included. Vijay: "general failure patterns observed in your check-code and check-ui. Might help us prioritize \"fixes\". It should include micros too"; "all of them, where we go looking for bugs". Each bug counts once, and the report shows which check found it. Vijay: "agree with your rules".
- **2026-12-22, goals:** agreed in a conversation, on Friday or during the week; the report only tracks them. Vijay: "i think it needs us having a conversation".
- **2026-12-22, success:** all three tests in §1. Vijay: "A, B , C. I am hoping we benefit in all of those".
- **2026-12-22, runner:** Vijay starts it by hand. Vijay: "i will run it with my coffee cup in my other hand :)". So the skill must work the same in any agent.
- **2026-12-22, proposed by Claude, settled by Vijay's "Spec approved":** no `Priority:` / `Blocked by:` template fields, `ui-issues/` dropped as a source, the section order and trimming rule (§4), and the goals file format (§3.8).
- **2026-12-22, build place:** worktrees in both repos, branch `20261222-project-summary-skill` in each. Vijay: "can you build it in a worktree". Reaching the agents repo's `main` is a separate step after review.
- **2026-12-22, build details Claude added (not in the approved text):**
  - An item that is ready to build shows "started on `<branch>`" when its build branch exists, so nothing is started twice. Its bucket does not change.
  - An episode with only 1a or 1b approved counts as `Exploring`; only 1c makes it ready to build.
  - A card without a `Source:` line can take its source from a "Carded from …" sign-off note (`back-nav-stale-dom-cache`, `popover-stacking-esc-order`).
  - "This week" says how many items are already listed under "Last day", so the numbers add up.
- **2026-12-22, review order:** merge into the day branch before review; Antigravity runs `/check-feature` once its current feature is done, and findings are fixed here afterwards. Not archived until then. Vijay: "we can merge it on daily. i am breaking process here as AG is busy with a feature. I will ask it to d a check-feature as soon as it is done. and we can come back and fix anything if needed based on its findings."
- **2026-12-22, shorter progress (first morning's feedback):** sections 8 and 9 give features and episodes a line each, fixes share one comma-separated line, and micros are only a count. Vijay: "the work for yesterday and month seems to be quite long. wondering if we should just restrict ourselves to features and a one liner at the bottom that lists all the "fixes" in a comma separated format", then "Sure. that looks much better."
- **2026-12-22, unfinished goals:** the goals conversation starts with last week's unfinished ones and Vijay chooses which to keep. Rejected: copying them over automatically, because stale goals would pile up. Skill text only, no script change. Vijay, to the offer to add it: "awesome."
- **2026-12-22, shorter micros:** the micro plan (section 3) and the open micros list (section 6) become one block: how many are open, one line per kind with its count, and one closing line where the model gives its read of the pipeline. Only the next batch is named, 5 cards at most; the night-by-night schedule is dropped. Vijay: "we might have to shorten the whole micro block. it can quickly get unwieldy"; "1. number of issues 2. issues ready for batching 3. issues with other categorization"; "we want one bullet for each and may be a bullet of your assessment at the end of the pipeline in general". Supersedes the 10-section order.
- **2026-12-22, tools section:** tooling and process specs get their own section and their own line under the progress sections, so app work and tool work are separate. They are recognised by the existing `Track: Process / Tooling` line; a new `Type:` tag was offered but is not needed. Vijay: "wondering if we should have a tools section in the summary", then "yes please. lets do that". Rejected: a `plans/tools/` folder, because the skills and tools expect today's three trees.
- **2026-12-22, which branch:** the report always reads the day branch, whatever branch the folder is on. Vijay: "lets for now, just use our current daily branch for the reports". Rejected for now: also reading each active branch, because there can be many, on different computers, so it could not be accurate. Work on a build branch shows as "started on <branch>" until it is merged.
- **2026-12-22, fixes after the `/check-feature` review:** (1) a `/check-feature` result now counts: it stands in when no code review was done, and one that is not a pass always shows (§3.3). (2) A shipped tooling spec with a `Suitability:` line counts under Tools (§3.6). (3) Outdated wording corrected. (4) A test runs the report from a linked worktree. Vijay: "Fix all four".

## 1. Objective
**Each morning, in two pages at most, give Vijay a good lay of the land:** what is open, what is blocked or needs a decision, what keeps going wrong, what runs next, and what got done.

| Success test | When | If it fails |
| :--- | :--- | :--- |
| Everything is in the right place, nothing is missing, at most two pages | Every morning | Fix the same day, with a new fixture test |
| Vijay did not have to open spec folders or ask an agent where things stand | After 3 mornings | Change or cut sections |
| It changed what Vijay chose to work on at least once | After 2 weeks | Change or cut sections |

**Design rule:** a script does all collecting, sorting and counting, and the model prints its report unchanged. The model writes only three parts: a one-line micro assessment (§3.9), failure patterns (§3.7) and up to 3 lines of suggested focus.

**Why not just use the existing commands:** `/check-batch`, `/check-weekly`, and the no-argument `/build` and `/verify-build` lists each cover one stage. None shows the whole picture.

## 2. Files
| Repo | File | Change |
| :--- | :--- | :--- |
| agents | `tools/project-summary.mjs` | New. Node, no packages, read-only except the saved report |
| agents | `tools/project-summary.test.mjs` | New. Fixture tests (§6) |
| agents | `skills/project-summary/SKILL.md` | New. Run, print, add the micro assessment, patterns and focus, stop. Also holds the weekly goals conversation (§3.8) |
| agents | `AGENTS.md` | Add `/project-summary` to "Other global skills" |
| DeepForagers | `.gitignore` | Add `.reports/` |
| DeepForagers | `plans/fixes/FIX_TEMPLATE.md` | Add `Process / Tooling` to the `Track:` line |

Usage: `node $AGENT_HOME/agents/tools/project-summary.mjs [--repo <path>] [--day-branch <name>] [--json | --markdown] [--save]`
- `--save` writes `<repo>/.reports/project-summary/<YYYYMMDD>.md` and keeps the newest 14; the model then adds its three parts to that file. It refuses if `.reports/` is not gitignored, so it can never dirty the tree.
- Without `--save` it writes nothing. It never commits, switches branches, fetches, or stops processes.
- If `AGENT_HOME` is unset, stop and ask.
- New files under `$AGENT_HOME` follow the global shared-permissions rule.

## 3. Reading the data
### 3.1 Sources
| Source | Used for |
| :--- | :--- |
| `plans/{fixes,features,episodes}/<id>/DESIGN.md` or `EXPLORATION.md` (not `shipped/`, `abandoned/`, `micro/`, `ui-issues/`) | Open specs |
| `listCandidates()` from `check-batch.mjs` | Micro cards: status, suitability, attempts, final PASS, `micro-size` result |
| `inspectBatch()` from `check-batch.mjs` | Batch verdict, headline, next step |
| `plans/merge_gates.md` | Last gate, last merge to `main`, gate failures |
| `plans/weekly_checks/LEDGER.md` and `<date>/report.md` | Date of the last weekly check, its findings |
| `plans/code_reviews/*_feature_check/report.md` | `/check-feature` findings |
| `plans/fixes/micro/batches/*.md` | Micro run results and failures |
| `plans/goals/<YYYYMMDD>.md` | This week's goals (§3.8) |
| git (local refs only) | Build commits, branches, worktrees, dirty tree |

Import the two `check-batch.mjs` functions; do not copy their parsing. A missing optional source prints `n/a`, never an error. Folders with no `DESIGN.md` or `EXPLORATION.md` (such as `quick-tour/raw`) are skipped.

**Which branch:** always the day branch: the newest local `YYYYMMDD`, or `--day-branch`. If the folder is on it, the folder is read, so plan edits not committed yet count. Otherwise the script reads a temporary copy of the day branch and deletes it afterwards. The branch, worktree and dirty-tree lines still describe the real folder. The script never fetches, so work pushed from another computer shows only after a pull.

### 3.2 Reading a spec
- **Status:** the `Fix Spec` / `Feature Spec` / latest `1a`–`1c` table row. If there is none, a line that itself starts with `Status:` after any `>`, `-` or `*`. Text that only mentions `Status: Exploring`, like the template's "How to use" note, does not count.
- **Review rows:** only rows whose first cell starts with `/check-code`, `/check-ui`, `/check-fixes` or `/check-feature`, inside a review or verification section. Take the last row of each kind that has a verdict.
- **Verdict:** the cell under the table's `Result` or `Verdict` heading, found by name because its position varies. Remove backticks and `**`, then match the start of the cell. A blank cell is no verdict, even when the row's notes say `PASS` or `N/A`.
- **Accepted passes:** `PASS (…)` is a pass, including `PASS (Vijay accepted: …; blocked: …)`. `PASS AFTER FIXES` is not.
- **Built:** the `2a` row is filled (not blank or `Pending`), or a verification row has a result, or either repo has a commit starting `fix(<id>)` or `feat(<id>)`.
- **Age:** days since the last dated sign-off row, else since the last commit touching the file.
- **Tools:** a spec in `plans/fixes/` or `plans/features/` whose `Track:` starts with `Process / Tooling` or `Tooling` is listed under Tools and process, not under fixes. Its bucket rules are the same. A tooling micro card stays a micro.

### 3.3 Buckets for open specs (first match wins)
| # | Signal | Bucket |
| :-: | :--- | :--- |
| 1 | Status `Implemented` or `Abandoned`, but not archived | Tidy |
| 2 | Only `EXPLORATION.md`, or status `Parked` | Parked (counted only) |
| 3 | Status `Needs decision` | **You:** decide |
| 4 | Latest verdict not a pass, with an item at `(2/2)` or legacy `re-check 2/2` | **You:** stuck |
| 5 | Latest verdict `BLOCKED` | **You:** clear or accept the blocker |
| 6 | Latest verdict `FAIL` or `PASS AFTER FIXES` | **Agents:** fix and re-check |
| 7 | Code review passed, UI check passed or `N/A`, status names a step (`Approved (step 1)`) | **You:** decide the next step |
| 8 | Code review passed, UI check passed or `N/A` | **You:** archive |
| 9 | Built, reviews incomplete | **Agents:** review |
| 10 | Status `Approved` or `Implementation Ready` | **Agents:** build |
| 11 | Status `Exploring` | **You:** triage |
| 12 | Anything else | Tidy: status not understood (show the text) |

**Code review** means the latest `/check-code` or `/check-fixes` verdict, or `/check-feature` when neither has one. A `/check-feature` verdict that is not a pass counts in rows 4–6 even when the code review passed.

Unknown wording always lands in row 12, so it is shown rather than silently dropped.

### 3.4 Buckets for micro cards (first match wins)
| # | Signal | Bucket |
| :-: | :--- | :--- |
| 1 | Final PASS | **You:** archive |
| 2 | Card is in the active batch | Shown by the batch line only |
| 3 | `Needs decision` | **You:** decide |
| 4 | `Parked` | Parked |
| 5 | `Approved`, and `needs bigger model` or 2+ attempts | **Agents:** big model |
| 6 | `Approved`, `local-ok`, `micro-size` passes or warns | **Agents:** Qwen batch |
| 7 | `Approved`, `local-ok`, `micro-size` fails | Tidy: card over budget, with the reason |
| 8 | `Exploring` | **You:** triage |
| 9 | Anything else | Tidy |

### 3.5 Batch, gate and weekly
- **Batch:** `Draft` → **You:** approve. `Ready` → **You:** run. `needs-merge` → **You:** merge. `needs-review` → **Agents:** `/check-fixes`. `failed`, `died`, `stuck?`, `start-failed`, `conflict` → **You**. Otherwise show the headline only.
- **Gate:** it counts as valid only if the last gate row for the day branch is `PASS` and every later commit touches only `plans/merge_gates.md` (same rule as `/ship-build merge-main`). Valid and not in `main` → **You:** merge to main. Last row `FAIL` → **Agents:** fix and re-run. Otherwise show "gate needed before merge" when the day branch is ahead of `main`.
- **Weekly check:** last one more than 7 days ago → **You:** run `/check-weekly`.
- **Day branch:** the newest local branch named `YYYYMMDD`, unless `--day-branch` is given. If the current branch differs, say so in the header, and that the report reads the day branch.

### 3.6 Progress
- **Shipped** means the item's `DESIGN.md` was added under a `shipped/` folder, dated by that commit. Count each ID once.
- **Last day:** since 00:00 yesterday, so late-night work is not lost.
- **This week:** since Monday 00:00. Items already under "Last day" are not repeated, only counted.
- **Both sections:** one line per feature and episode, then one comma-separated line of fix IDs, one of tool IDs, then a count of micros.
- An archived micro card is recognised by its `Suitability:` line. A tooling spec with that line is a tool, unless its title starts with `# Micro-Spec`.

### 3.7 Failure patterns
The script gathers findings from the last 14 days; the model groups them.
- **Sources:** review rows that are `FAIL`, `PASS AFTER FIXES` or `BLOCKED`, or that list Must-Fix or Should-Fix items; cards and specs with a `Source:` line naming a check; `Attempt` notes on micro cards; failed cards in batch records; Must-Fix and Should-Fix sections of `/check-weekly` and `/check-feature` reports; `FAIL` rows in `plans/merge_gates.md`.
- Shipped specs count too, since fixed bugs still show a pattern.
- **Count each bug once.** When a finding has a card, the card stands for it. Findings that name the same spec, check and item number are one finding.
- **Each finding carries:** ID, check that found it, date, one-line text, open or fixed.
- **The model names at most 3 patterns**, one or two lines each: what keeps happening, the IDs (at least 2, all from the script's list), which checks found them, and a suggested next step. With no real pattern it writes "No clear pattern".
- A bug found by `/check-weekly` or `/check-feature` in shipped work got past `/check-code` and `/check-ui`. Several of these is itself a pattern.

### 3.8 Weekly goals
- File: `plans/goals/<YYYYMMDD>.md`, named for that week's Monday, with 3–5 lines: `- [ ] <goal> — <spec ids, optional>`.
- **Status:** with IDs, "n of m shipped", and done when all are shipped. Without IDs, the checkbox decides.
- **Setting them:** Vijay asks to set goals. The agent first lists last week's unfinished goals and asks which to keep, then suggests some from the current report. They talk it through, and it writes the file only once Vijay agrees. The report never writes or changes goals.
- No file for this week prints "No goals set".

### 3.9 Micros
One line per kind that has cards, so the block stays the same size however many are open. The counts always add up to the number in the heading.
- **In the active batch:** only when there is one: card count, headline and next step.
- **Ready to batch:** always shown: the count and the oldest 5 cards in the Qwen bucket (§3.4 row 6), then "+<n> more".
- **Every other kind in §3.4:** a count, with no names. Triage also shows the age of its oldest card. Cards to decide or archive are named in section 1; cards over budget or with an unknown status in section 10.
- **Assessment (model-written, one line):** whether the pipeline is moving or piling up, and where it is stuck, using only the counts and ages in the report.
- It is only a proposal. `/build-batch` and `/run-batch` keep their approvals.

## 4. Report (two pages: at most 120 lines, with one line per item)
```
# Morning summary — <date> · day branch <name>

## 1. Blockers and decisions (<n>)
- [stuck | blocked | decide | archive | merge | weekly] <id> — <age>d → <what to say or do>
- [triage] <n> Exploring (<n> specs, <n> cards; <n> older than 7 days)

## 2. Goals this week
- <goal> — <n of m shipped | done | open>

## 3. Micros (<n> open)
- <n> · Ready to batch: <up to 5 ids> → /build-batch
- <n> · To triage, oldest <n>d
- <n> · <each other kind that has cards>
- Assessment: <model-written, one line>

## 4. Open features and episodes (<n>)
- <id> — <state>, <age>d
## 5. Open fixes (<n>)
- <id> — <state>, <age>d

## 6. Tools and process (<n>)
- <id> — <state>, <age>d

## 7. Failure patterns, last 14 days (model-written, max 3)
- <pattern> — <ids> · found by <checks> → <suggestion>

## 8. Last day (<n>)
- <id> — <title>          (features and episodes)
- Fixes (<n>): <ids>
- Tools (<n>): <ids>
- Micros: <n>
## 9. This week (<n> shipped)
- <id> — <title>          (features and episodes)
- Fixes (<n>): <ids>
- Tools (<n>): <ids>
- Already listed under Last day: <n> · Micros: <n>

## 10. Branches and tidying
- Gate: <state> · Weekly check: <age>d ago
- Unpushed / not merged into day branch / safe to delete / worktrees / dirty tree
- Tidy: <file> — <reason>

Suggested focus (model-written, max 3 lines)
```
- **States:** needs you, ready to build, needs fixes, in review, exploring, parked. They come from the buckets in §3.3 and §3.4.
- **Order in section 1:** stuck, blocked, batch, merge, decide, archive, weekly, triage. Oldest first within each. Triage is one line, because `/ship-build` creates `Exploring` cards automatically and they would bury real decisions.
- **Staying within two pages:** the script leaves 10 lines for the model's parts. If the report is too long, it shortens sections 9, 8, 10, 6, 5, then 4, ending each with "+<n> more". Sections 1 to 3 are never shortened. Headings always show the full count.
- An empty section prints "Nothing".

## 5. Out of scope for v1
- Running tests, deploy status, file-size budgets, scheduling, and other repos.
- `Priority:` and `Blocked by:` template fields. Add them only if the feedback log shows they are missed.
- `plans/fixes/ui-issues/` (history only). Two rows there still read `Open` (`bluefin_tuna`, `narwhal`): Vijay decides separately whether to card or close them.
- Changing any spec or card. The report points at problems; it does not fix them.

## 6. Verification
Tests build small temporary git repos, so they do not go stale when live specs ship. Cover at least:
- every row of §3.3 and §3.4, and every line of §3.5;
- progress across midnight and across Monday; goals with and without IDs, and no goals file; the micros block with 0, 4 and 12 ready cards, with every other kind, and with an active batch;
- findings: the same bug in a review, its card and a gate row counts once; findings older than 14 days are left out;
- a very long report is shortened to 120 lines in the stated order;
- the traps: blank review rows whose notes say `PASS` or start with `N/A`; `PASS (Vijay accepted: …; blocked: …)`; both column orders; the "How to use" note; a `FAIL` row followed by a `PASS` row; a gate row made stale by a later commit;
- a missing optional source, `--save` refusing when `.reports/` is not ignored, and pruning to 14.

**Trial on DeepForagers.** Hand-sorted on 2026-12-22 at `f2b491c`; run the script on a detached worktree at that commit:

| Bucket | Expected |
| :--- | :--- |
| You: decide | `dedupe-render-chrome` (step 1 passed), `autoplay-unlock-skip-mute-click`, `barreleye-lens-compact` |
| You: triage | 7 specs: `atlas-marker-badge-overlap`, `back-nav-stale-dom-cache`, `depth-preview-card-coverage`, `micro-issues`, `parental-gate-popover-overlap`, `popover-stacking-esc-order`, `google-sign-in`; and 9 cards |
| You: weekly | `/check-weekly` (last run 2026-12-07) |
| Agents: review | `micro-size-check` |
| Agents: build | `gannet-landscape-telemetry-overlap`, `kame-challenges`, `live-captions`, `project-summary-skill` |
| Agents: big model | `barreleye-dome-label-clearance` |
| Agents: Qwen | `chapter-toast-instant-hide-on-voice`, `episode-cycle-key-docs`, `orca-scale-bar-dock`, `story-panel-off-landscape-guard` |
| Tidy | `voice-off-card-clear-on-cancel` (fails `micro-size`) |

| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `node --test $AGENT_HOME/agents/tools/project-summary.test.mjs` | PASS | 2026-12-22 | 92/92, after the review fixes |
| Trial buckets match the table above exactly | PASS | 2026-12-22 | Detached worktree at `f2b491c`; all 30 open items accounted for |
| Runs in under 5 s; leaves `git status` unchanged, with and without `--save` | PASS | 2026-12-22 | 0.8 s; `git status` identical with and without `--save` |
| Report is at most 120 lines, model parts included | PASS | 2026-12-22 | 91 lines with both model parts (Claude) |
| Model-written patterns cite only IDs from the script's list, at least 2 each | PASS | 2026-12-22 | 3 patterns; 6, 4 and 4 ids, all in the list of 82 findings |
| Shipped lists for last day and this week match a hand check of `git log` | PASS | 2026-12-22 | 22 of 22 against a separate `git ls-tree` comparison |
| DeepForagers `npm test` (`.gitignore` and `plans/` changed) | PASS | 2026-12-22 | 622/622, after `npm run build` (a new worktree has no `dist/`) |
| `/check-code 20261222 plans/fixes/project-summary-skill` | PASS (Vijay accepted: `/check-feature` in place of `/check-code`) | 2026-12-22 | `/check-code` itself was not run: Vijay merged before review and chose `/check-feature` (below). Vijay, 2026-12-22: "Yes, I accept it" |
| `/check-feature plans/fixes/project-summary-skill` | PASS | 2026-12-22 | Antigravity. Reviewed `570b5e9` on `20261222` and `agents@e2eb0d7` on `main`; Must-Fix: 0; report: `plans/code_reviews/20261222_project-summary-skill_feature_check/report.md`. S1, S2, S3 and N1 confirmed by Claude and fixed in `agents@a484f7d` and this spec. Correction: the report also names `lifecycle-polish` for S2, but that spec has no `Suitability:` line |
| `/check-feature` re-check of the S1, S2, S3 and N1 fixes | PASS | 2026-12-22 | Antigravity, asked to review `8c5245c` and `agents@a484f7d`. Vijay relayed the verdict only: "Re-check Verdict: PASS" |
| `/check-ui` | N/A — nothing shipped changed | 2026-12-22 | Only tooling, `.gitignore` and `plans/` |

## 7. Rollout
1. **Mornings 1–3:** Vijay runs `/project-summary` and notes in §8 what was useful, ignored or wrong.
2. **During the first week:** the goals conversation, whenever it suits Vijay.
3. **After 3 mornings and after 2 weeks:** check the tests in §1 and adjust. If a small model is ever used to run it, check its patterns against a bigger model's first.

## 8. Morning feedback log
| Date | Acted on | Ignored | Wrong / missing |
| :--- | :--- | :--- | :--- |
| 2026-12-22 (first run) | | | Progress too long: 22 lines for last day, only 3 of them features. Shortened the same day |
| 2026-12-22 (second look) | Branch cleanup info is useful | | Micro block too long, and it will grow. Now a fixed-size summary |
| 2026-12-22 (branches) | | | It read whichever branch the folder was on, so it missed a spec just approved on the day branch. Now it always reads the day branch |
