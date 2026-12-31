# Fix Spec: Sound and smoothness as a report in `/check-daily` (`sound-smoothness-report`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-26 | *"all three specs approved by the way. i saw them."* |
| Spec change (§2.2, §4) | Agreed | 2026-12-31 | *"Write the spec change"*, after review round 3 and a live sound run |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | PASS (Vijay accepted M8, M12, M13, S4 open) | 2026-12-31 | Commit (`fix(sound-smoothness-report): implemented`): `27810aca`, `agents@1de256e`; final heads `eba6025e`, `agents@2c84b6e`; built by Gemini Helium (Medium). Full run at `a8775393`: DeepForagers 799/799 essential + 158/158 exhaustive unit tests; `agents` 610/611 (`daily.test.mjs:205` unrelated). |
| Archived | Implemented | 2026-12-31 | Moved to `plans/fixes/shipped/sound-smoothness-report/`; listed: M8, M12, M13 (`plans/fixes/findings/20261231-sound-smoothness-report`); `agents` merged to `main` at `0494766`. |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2026-12-26: *"we should do smoothness test , in our nightly jobs. lets move that as a separate category of test. we can do that as part of our check-daily and spend a few mins at night to makie sure that we are smooth and even sound is ok on the episodes that had some changes."*

## 1. Problem & Root Cause
`check-ui` measured sound and smoothness for every feature, about 6½ minutes for `low-seabeds`, where only the sand had moved. [`lighter-check-ui`](../shipped/lighter-check-ui/DESIGN.md) takes that out unless the change touches sound, timing or drawing. Then nothing would look at it between two weekly checks. Each agent also wrote its own measuring script every time.

## 2. Proposed Fix & Files Touched

### 2.1 What runs
A script, `tools/measure.mjs`, without a model. `/check-daily` starts it, by hand or at night.

1. **Which stories:** those that changed since the last measurement, or since `main` if there is none, by `daily.mjs touched` (from `lighter-check-ui`). Features and bug fixes both count. If shared drawing code changed, also two of the stories tagged as busy in `plans/weekly_checks/CONFIG.md`. No story changed: it says so and ends.
2. **When:** after all tests and before the first reviewer, because it needs a quiet computer.
3. **Smoothness:** every chapter for 8 seconds, on `1280×800`, with the graphics chip, one after another. First the Atlas and one other story: if both are bad, the computer is too slow just now, and the report says *not measured*.
4. **Sound:** each story once from beginning to end in real time, up to five side by side: level, silences, narration clips, and whether it is quiet after the end.
5. **Compared with before:** only what looks wrong is measured a second time, and then on the version before too. So the report can say *new* or *was there before*.

**Time:** about 7 minutes for five stories: 4 for smoothness, 3 for sound. Something suspicious adds about a minute per story. More than eight stories: the eight that changed most, and the report names the others.

### 2.2 The report
It **only reports.** It holds back no feature, files nothing and fixes nothing.

| Group | Smoothness | Sound |
| :--- | :--- | :--- |
| **Bad** | less than 90 % of the time smooth, or it stands still for more than 0.1 s | none at all; narration cut off, or two narrations at once; narration goes on after the end |
| **Noticeable** | 90 to 95 %, or 5 points worse than before | a silence of more than 8 s, or 1 s longer than before |
| **Small** | 95 to 99 %, and worse than before | a sudden jump in loudness that is new, or at least 6 dB bigger than before; it clips |
| Fine | the rest, one line for all | |

```text
Sound and smoothness, 27 December · 5 stories · 7 min
Bad         Mantis Shrimp, chapter 3: stands still for 0.3 s at the punch · new
Noticeable  Whale Fall: 11 s of silence at 0:42 · was there before
Fine        Electric Ray, Hydrothermal Vents, Brinicle
```
(Made-up example.)

**What the sound words mean** (changed 2026-12-31):
- **Narration** is the narrator's clips only. A sound effect never counts, however long it is. So *two at once*, *cut off* and *goes on after the end* are about narration only.
- **After the end** the background sound and the extra cues go on by design (`episode-soundscape-spec.md`, rules 2 and 4). That is not a finding.
- **Silence** is total silence: no background, cue or narration. A replay hush pauses only the extra cues, so there are no allowed quiet windows: `measure_hush_cmd` and its handling are removed.
- **A jump in loudness** is measured on the version before too, and listed only if it is new or bigger. It is never listed without that comparison. If this takes five stories past 8 minutes (case 6), the builder says so and Vijay decides again about this line.
- **The report names only the checks that ran** (smoothness, sound or both), and *all fine* is said only about those.
- If the script cannot tell narration from effects without a change in `ts/`, the builder stops and asks.

- **Where:** `.reports/night/<day>-sound-smoothness.md`, with the numbers beside it. The night report gets the headline: *"Sound and smoothness: 1 bad, 1 noticeable"*.
- **Vijay decides the next day:** `/prepare-daily` shows the list, worst first, and asks once: fix today (a card, for the next bug run), later (a findings row) or never.
- **`/wrap-daily`** treats a story without any sound as *broken*, as today. Nothing else from this report holds up `main`.
- **What a script cannot judge,** such as whether a sound fits, or a real phone, stays with Vijay.

### 2.3 One script for all
`check-ui`, when a change touches sound or smoothness or Vijay asks for it, and `/check-app-health` use the same script instead of writing one of their own. It is based on the two scripts of 2026-12-26 (`scratch/claude/20261226-night-sound-smooth/`).

### 2.4 Files
**agents repo**
- `tools/measure.mjs` with tests (new); `tools/night.mjs`: `report --measured "<line>"`
- `tools/times.mjs`: a row *sound and smoothness* for `/check-daily`
- `skills/check-daily/SKILL.md`: the new step. It also runs if no feature waits but a bug run went in
- `skills/prepare-daily/SKILL.md`: the list and the question
- `skills/check-ui/references/sound-and-smoothness.md` (comes with `lighter-check-ui`), `skills/check-app-health/SKILL.md`: use the script
- `skills/check-ui/SKILL.md`: the line *"left to `/check-daily`"* is true from now on

**DeepForagers**
- `rules/skills/check-daily.md`: how to open a story and a chapter, how long a story is, the limits above, so that the script itself knows nothing about this app
- `AGENTS.md`, *Local Servers*: the script may use temporary ports for the version now and the version before, and stops both

**Depends on** `lighter-check-ui` being live (`touched`, the reference file).
**Out of scope:** pictures; phones; repairing anything; the nightly timer, which stays off.

## 3. Track Checklists
Tracks A and B: `N/A — process only`.

### Track C — Process / Tooling
- [ ] **Where it lives:** agents repo, branch `<YYYYMMDD>-sound-smoothness-report`, into its `main` on a separate OK that names the repo; DeepForagers, the same name, into the day branch.
- [ ] **Who runs it:** Claude and Antigravity, on both system users, through `/check-daily`, `check-ui` and `/check-app-health`.
- [ ] **What it can change:** it writes its report in `.reports/night/`, makes and removes one worktree of the version before, and starts and stops two servers of its own, by their process ids. Never `:8123`.
- [ ] **Trial:** §4.
- [ ] **Undo:** `git revert` the commits in the agents repo, then in DeepForagers.

## 4. Trial
In throwaway worktrees, on this computer.

| # | Case | Expected |
| :-- | :--- | :--- |
| 1 | `low-seabeds` against the version before | the six stories whose files it changed; nothing *Bad* that is new, because the build measured 16.5 ms per picture before and after |
| 2 | A planted pause of 0.3 s once a second in one story | that story is *Bad, new*; the others are not |
| 3 | Narration switched off in one story, and background too in another | the first is reported by its missing clips, the second as *no sound at all* |
| 4 | The same planted fault in both versions | *was there before* |
| 5 | Without the graphics chip | *not measured*, no false alarm |
| 6 | Time for five stories | at most 8 minutes |
| 7 | Case 1 three times | the same groups each time |
| 8 | A *Bad* result, then `night clear` | the features still go in |
| 9 | Sound of `mantis_shrimp_strike` and `thresher_whip`, live, app unchanged | no *two narrations*, no *after the end*, no silence finding; a jump only if new or bigger |
| 10 | `--audio-only`, then `--smooth-only` | each report names only its own check |

Case 9 passes before the next review.

Unit tests: the groups and their limits, new or before, which stories, the text of the report.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 5. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test`; the tests of the agents repo | PASS (1 pre-existing unrelated failure in `agents`) | 2026-12-31 | DeepForagers at `a8775393`: typecheck, build, `npm test` **799/799**, `test:exhaustive -- --unit-only` **158/158** (no browser suite required; nothing shipped changed). `agents` at `2c84b6e`: **610/611** (`daily.test.mjs:205` `timed()` process-kill test failed both in suite and solo; `daily.mjs` untouched by this change). |
| Trial (§4) | Builder: partial (case 5 + unit tests matched) | 2026-12-31 | Commit `1de256e` (squashed from `8522d26`, agents worktree). `node .../tools/measure.mjs --repo <worktree> --stories brinicle --no-gpu --dry-run --day 20261231` → `Sound and smoothness: not measured (no graphics chip)` (case 5 matched). Unit tests: `measure.test.mjs` 8/8, `night.test.mjs` 46/46, `times.test.mjs` 30/30. DeepForagers `local-tests.mjs --base 20261231` 19/19 (1 of 60 test files). Live GPU throwaway-worktree cases (1–4, 6–8) not yet run here; left for review / GPU rig. |
| Local checkpoint commit (`fix(sound-smoothness-report): implemented`) | | | Clean git tree before review |
| `/check-code 20261231 plans/fixes/sound-smoothness-report` (round 4) | PASS (Vijay accepted: M8, M12, M13, S4 open) | 2026-12-31 | Reviewer's verdict was FAIL (Claude Sonnet 5.6), eba6025e, agents@2c84b6e. M4, M9 verified. Tests 14/14. |
| `/check-code 20261231 plans/fixes/sound-smoothness-report` (round 3) | FAIL | 2026-12-31 | By Codex. Re-checked DeepForagers 6c032352 → ed9ba271 and agents fa5a1af → fbe06fb. Verified M1–M3, M7, S2, S3. M5, M6, S1 verified in Round 2. Open M4 (2/2, spec decision required) and M8 (new). Reviewer measurement tests 11/14. |
| Trial (§4) | Partial — case 5 PASS | 2026-12-31 | At DeepForagers@ed9ba271 and agents@fbe06fb, --no-gpu --dry-run returned “not measured (no graphics chip).” Live cases 1–4 and 6–8 remain pending. No server used. |
| Live sound run (not a review) | 2 of 2 stories *Bad*, likely false | 2026-12-31 | By Claude, `--audio-only --dry-run`, temporary server of the script, at `ed9ba271` and `fbe06fb`. `mantis_shrimp_strike`, `thresher_whip`: *two narrations at once* (likely the 2 s noise buffer of the effects, read from the code, not traced), *goes on after the end* (Thresher; background and cues by design), jumps of 53 and 49 dB. Longest silence 0.9 s, with no quiet windows. Measurement tests 14/14. |
| Trial (§4) | PASS (Vijay accepted) | 2026-12-31 | Case 5 passed; case 9 partial; cases 1-4, 6-8, 10 not completed. |
| `/check-ui` | N/A | 2026-12-31 | `N/A — nothing shipped changed` |

## 6. Decision Log
- 2026-12-26 · Ideation · A task of its own in `/check-daily`, for the stories that changed · rejected: in every `check-ui` · Vijay: *"If not we delegate sound and smoothness to a separate sub task in check-daily. Or if Vijay asks for it explicitly"*
- 2026-12-26 · Ideation · It only reports · Vijay: *"let it produce a report and the user the next day can prioritize it based on how bad it is."*
- 2026-12-26 · Ideation · To be written now · Vijay: *"You can start the spec work whenever. I have approved the other two."*
- 2026-12-26 · Sign-off · Spec approved, with the two others of the day (`sound-smoothness-report`, `lighter-check-code`, `always-on-8124`) · Vijay: *"all three specs approved by the way. i saw them."*
- 2026-12-31 · Spec change · Sound findings are about narration only; background and cues after the end are by design; a jump is listed only if new or bigger; quiet windows removed (settles M4); the report names only the checks that ran (M8); trial cases 9 and 10 · rejected for M4: supplying runtime hush data, or listing the gaps for checking by hand · Vijay: *"Write the spec change"*
- 2026-12-31 · Review closed · Accepted with M8, M12, M13 and S4 open (filed in `plans/fixes/findings/20261231-sound-smoothness-report/findings.md` for M8/M12/M13) and Trial accepted · Vijay: *"I am closing the review of sound-smoothness-report with M8, M12, M13 and S4 open; they are filed as findings."*
