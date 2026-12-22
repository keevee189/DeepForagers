# Fix Spec: `/project-summary` morning report (`project-summary-skill`)

> **How to use:** Process/tooling spec. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits `spec(project-summary-skill): approved`, then stops. No code until *"Start implementation"*.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | 2026-12-22 | Revision 2, awaiting *"Spec approved"*. Revision 1 was approved 2026-12-16: "fix spec approved. just commit it in the main repo. i will let anti gravity take it over from there" |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | Pending | | |
| Archived | Pending | | |

- **Track:** `Process / Tooling` (Track A and Track B: N/A — no app code or shipped files change)
- **Builder:** Claude. **Reviewer:** Antigravity (`/check-code`). **Morning runner:** Antigravity, later Qwen.

### Decision Log
- **2026-12-21 (superseded by revision 2):** micro-card status comes from the card folders only, not the old guide index. Vijay: "Yes, do it". *Still true; now read through `check-batch.mjs`.*
- **2026-12-21 (kept):** a stuck re-check is a per-item `(2/2)` count, or the legacy `re-check 2/2`. Vijay: "yes please".
- **2026-12-22, why a revision:** the lifecycle skills, statuses, batch tools and merge gates changed after 2026-12-16, so revision 1 would sort specs wrongly. Vijay: "we will carefully revise this and activate this skillset from tomorrow".
- **2026-12-22, builder:** Claude builds instead of Antigravity. Vijay: "this week you can build a lot".
- **2026-12-22, proposed by Claude, settled only by "Spec approved":** the objective and success measure (§1), four sections instead of seven (§4), Antigravity as first runner (§7), no `Priority:` / `Blocked by:` template fields, and `ui-issues/` dropped as a source.

## 1. Objective
**In under two minutes, Vijay knows which decisions only he can make today, and what agents can start without him.** Anything that does not serve this is left out.

**Success, over the first 3 mornings:** no item in a wrong bucket, nothing missed that was waiting on Vijay, and at least one item acted on each day.

**Design rule:** a script does all collecting, sorting and counting. The model prints the script's report unchanged and adds at most 3 lines of "Suggested focus". It never counts or re-sorts.

**Why not just use the existing commands:** `/check-batch`, `/check-weekly`, and the no-argument `/build` and `/verify-build` lists each cover one stage. None shows what waits on Vijay across all of them.

## 2. Files
| Repo | File | Change |
| :--- | :--- | :--- |
| agents | `tools/project-summary.mjs` | New. Node, no packages, read-only except the saved report |
| agents | `tools/project-summary.test.mjs` | New. Fixture tests (§6) |
| agents | `skills/project-summary/SKILL.md` | New. Run, print, add focus lines, stop |
| agents | `AGENTS.md` | Add `/project-summary` to "Other global skills" |
| DeepForagers | `.gitignore` | Add `.reports/` |

Usage: `node $AGENT_HOME/agents/tools/project-summary.mjs [--repo <path>] [--day-branch <name>] [--json | --markdown] [--save]`
- `--save` writes `<repo>/.reports/project-summary/<YYYYMMDD>.md` and keeps the newest 14. It refuses if `.reports/` is not gitignored, so it can never dirty the tree.
- Without `--save` it writes nothing. It never commits, switches branches, fetches, or stops processes.
- If `AGENT_HOME` is unset, stop and ask.
- New files under `$AGENT_HOME` get `chmod ug+rwx`.

## 3. Reading the data
### 3.1 Sources
| Source | Used for |
| :--- | :--- |
| `plans/{fixes,features,episodes}/<id>/DESIGN.md` or `EXPLORATION.md` (not `shipped/`, `abandoned/`, `micro/`, `ui-issues/`) | Open specs |
| `listCandidates()` from `check-batch.mjs` | Micro cards: status, suitability, attempts, final PASS, `micro-size` result |
| `inspectBatch()` from `check-batch.mjs` | Batch verdict, headline, next step |
| `plans/merge_gates.md` | Last gate and last merge to `main` |
| `plans/weekly_checks/LEDGER.md` | Date of the last weekly check |
| git (local refs only) | Build commits, branches, worktrees, dirty tree |

Import the two `check-batch.mjs` functions; do not copy their parsing. A missing optional source prints `n/a`, never an error. Folders with no `DESIGN.md` or `EXPLORATION.md` (such as `quick-tour/raw`) are skipped.

### 3.2 Reading a spec
- **Status:** the `Fix Spec` / `Feature Spec` / latest `1a`–`1c` table row. If there is none, a line that itself starts with `Status:` after any `>`, `-` or `*`. Text that only mentions `Status: Exploring`, like the template's "How to use" note, does not count.
- **Review rows:** only rows whose first cell starts with `/check-code`, `/check-ui` or `/check-fixes`, inside a review or verification section. Take the last row of each kind that has a verdict.
- **Verdict:** the cell under the table's `Result` or `Verdict` heading, found by name because its position varies. Remove backticks and `**`, then match the start of the cell. A blank cell is no verdict, even when the row's notes say `PASS` or `N/A`.
- **Accepted passes:** `PASS (…)` is a pass, including `PASS (Vijay accepted: …; blocked: …)`. `PASS AFTER FIXES` is not.
- **Built:** the `2a` row is filled (not blank or `Pending`), or a verification row has a result, or either repo has a commit starting `fix(<id>)` or `feat(<id>)`.
- **Age:** days since the last dated sign-off row, else since the last commit touching the file.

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
- **Day branch:** the newest local branch named `YYYYMMDD`, unless `--day-branch` is given. If the current branch differs, say so in the header, because plans are read from the current checkout.

## 4. Report (one screen, at most 60 lines)
```
# Morning summary — <date> · on <branch> · day branch <name>

## 1. Waiting on you (<n>)
- [stuck]   <id> — <item>, <age>d → <what to say or do>
- [decide]  <id> — <age>d → …
- [archive] <id> — reviews passed <date> → "Verified, archive it"
- [triage]  <n> Exploring (<n> specs, <n> cards; <n> older than 7 days). Oldest: <id>, <id>, <id>

## 2. Ready for agents (<n>)
- [fix] / [review] / [build] <id> — <age>d → <command>
- [big model] <n> cards → /build --all-micro-issues
- [Qwen] <n> cards: <up to 5 ids> → /build-batch

## 3. Batch and gate
- Batch: <headline>
- Gate: <state> · Weekly check: <age>d ago

## 4. Branches and tidying
- Unpushed / not merged into day branch / merged and safe to delete / worktrees / dirty tree
- Tidy: <file> — <reason>

Suggested focus (model-written, max 3 lines)
```
- Triage is one line, because `/ship-build` creates `Exploring` cards automatically and they would bury real decisions. `/check-weekly` handles the full list.
- Order in section 1: stuck, blocked, batch, merge, decide, archive, weekly, triage. Oldest first within each.
- Any list over 5 items shows 5 and "+<n> more". The headings always show the full count.
- `[triage]` counts as one item in the section 1 total.
- An empty section prints "Nothing".

## 5. Out of scope for v1
- Running tests, deploy status, file-size budgets, scheduling, and other repos.
- `Priority:` and `Blocked by:` template fields. Add them only if the feedback log shows they are missed.
- `plans/fixes/ui-issues/` (history only). Two rows there still read `Open` (`bluefin_tuna`, `narwhal`): Vijay decides separately whether to card or close them.
- Changing any spec or card. The report points at problems; it does not fix them.

## 6. Verification
Tests build small temporary git repos, so they do not go stale when live specs ship. Cover at least:
- every row of §3.3 and §3.4, and every line of §3.5;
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
| `node --test $AGENT_HOME/agents/tools/project-summary.test.mjs` | | | |
| Trial buckets match the table above exactly | | | |
| Runs in under 5 s; leaves `git status` unchanged, with and without `--save` | | | |
| Report is at most 60 lines | | | |
| DeepForagers `npm test` (`.gitignore` and `plans/` changed) | | | |
| `/check-code 20261222 plans/fixes/project-summary-skill` | | | Must also name `agents@<sha>` |
| `/check-ui` | | | `N/A — nothing shipped changed` expected |

## 7. Rollout
1. **Mornings 1–3:** Antigravity runs `/project-summary`. If something is wrong, the cause is then the script or these rules, not a small model.
2. Vijay notes each morning in §8 what was useful, ignored or wrong. Wrong buckets are fixed the same day, each with a new fixture test.
3. **After 3 mornings:** check §1's success measure, cut ignored sections, then try Qwen as the runner.

## 8. Morning feedback log
| Date | Acted on | Ignored | Wrong / missing |
| :--- | :--- | :--- | :--- |
