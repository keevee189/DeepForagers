# Fix Spec: How skills end, and two reminders in the evening (`skill-endings`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-30 | Vijay: *"Spec approved"* · committed `spec(skill-endings): approved` |
| 2a — Build & Polish | Ready for review | 2026-12-30 | Built on `20261230-skill-endings` (after `sweep-qualify` merged); `agents@152cb9b` |
| 2b — Checkpoint & Review | PASS | 2026-12-30 | Built by Antigravity (Gemini Helium (Medium)); reviewed by Antigravity (Gemini Neon (Medium)), adversary. Checkpoint: `884ee4be`, `agents@f7d1b96`; fixes at `agents@b1a7ad5` |
| Archived | Implemented | 2026-12-30 | Vijay: `"1"` (to archive and run ship-build), `"yes"` (to merge `agents` `main` at `b1a7ad5`). Moved to `plans/fixes/shipped/skill-endings/`. |

- **Track:** `Process / Tooling`
- **Size:** `M` · one new small script with a timer, one new line in `daily.mjs`, wording in seven skills
- **Source:** Vijay, 2026-12-30: *"we should stop presenting check-daily as an option at the end of running a skill. it is done only once and at the end of the day"*, *"one great thing to offer at the end of ship-it is query-daily output and provide show-ready as an option for the next command"*
- **Order:** not at the same time as `sweep-qualify`. Both change `project-summary.mjs` and `check-daily/SKILL.md`. It doesn't need a `/check-daily` first.

## 1. Problem & Root Cause
`/check-daily` and `/wrap-daily` run once a day, in the evening, and only Vijay starts them. Yet they are offered all day long:

| Where | What it says today |
| :--- | :--- |
| `skills/bug-run/references/fix.md`, *The end*, 4 | "**Next step:** `/check-daily`" |
| `tools/bug-run.mjs`, the saved report of a run (line 1228) | "`/check-daily`, then `/wrap-daily`, once everything of the day is in." |
| `skills/ship-build/SKILL.md`, *Safe Branch Cleanup* | a sentence about starting `/wrap-daily` |
| `tools/project-summary.mjs` (`decisions`, `runNext`, the state of `main`) | `/check-daily` for each waiting group, `/wrap-daily` |
| Global `AGENTS.md`, Guardrail 3 | "Name the command and stop." |
| Messages of the agents | often, without any rule |

What would help at that moment is missing: what is new now, how much the day has already, and what can be built next. And nothing reminds Vijay in the evening, when it is time.

## 2. Proposed Fix & Files Touched
### Decision Log
| Date | Decision | Rejected alternatives | Why |
| :--- | :--- | :--- | :--- |
| 2026-12-30 | **No skill offers `/check-daily`. Only `/check-daily` offers `/wrap-daily`** | Offer them after each change, as today | Vijay: *"we do not want to show that for every little fix we do"* |
| 2026-12-30 | **The status "waits for `/check-daily`" stays** | Another wording | It is a state, not an offer, and the scripts look for exactly these words |
| 2026-12-30 | **"Can only be built after tonight's check" may be said** | Never mention it | Else work that depends on it lies around, and nobody knows why |
| 2026-12-30 | **After shipping: only what is new, and one line for the day** | The whole `/query-daily` table each time | By the fifth change it would be mostly old rows. The whole table comes once, at the end of `/check-daily` |
| 2026-12-30 | **`/check-daily` names `/wrap-daily` in the text,** without *"Type 1"* and without a button | Both, as for other next steps | Guardrail 5 stays: a quick `1` must not move `main` |
| 2026-12-30 | **Reminders at 20:00 and 22:00** | 16:00 (the old project rule), 18:00 | Vijay: *"typically i want to run check-daily at 8pm, wrap-daily at 10pm and may be a quick bug-run after if needed"* |
| 2026-12-30 | **A timer on this computer and a desktop message** | A scheduled task in Claude or Antigravity | It costs no compute budget, and works with both apps closed. It does not reach the phone |
| 2026-12-30 | **The reminder only reads and tells** | Start `/check-daily` itself | Only Vijay starts it (Guardrail 3) |

### 2.1 The rule
In the global `AGENTS.md`, Guardrail 3, in place of "Name the command and stop.":

> **Don't offer them either.** No skill and no message names `/check-daily` as the next step, and only `/check-daily` names `/wrap-daily`. Saying that something *waits for `/check-daily`*, or can only be built after it, is fine: that is a fact. Exceptions: the user asks about it; `/prepare-daily`, if the day before was not wrapped; finishing the repair of something that `/check-daily` or `/wrap-daily` found.

### 2.2 How each command ends
| Command | Ends with |
| :--- | :--- |
| `/ship-build` | 2.3, then **Type 1 if you want to run `/show-ready`.** |
| `bug-run --fix` | Its list as today, the line for the day (2.3), then the same Type 1 line. The saved report ends the same way, without the two commands |
| `/check-daily`, by hand | The `/query-daily` table of the day. If everything went in, one sentence: "The day is ready for `/wrap-daily`." If something holds: what it is and who does what, as today, and no word about `/wrap-daily` |
| `/check-daily --tests` and `--night` | As today, neither the table nor the sentence |
| `/wrap-daily` | As today, the question about the push first. The point after it: `/prepare-daily` if there is no new day, else `bug-run --fix` with the number of ready bugs, else `/show-ready` |
| `/project-summary` | One line for everything that waits: "4 changes wait for tonight's check". A check that found something wrong keeps its own line. The state of `main` says "not in `main` yet", and names `/wrap-daily` only if the last wrap failed or was answered with *no* |

- **Nothing is ready to build:** the Type 1 line is left out. "Nothing is ready to build." stands there instead.
- **`/ship-build` for a tool:** the line comes at the very end, after the merge into the tool repo. If a *"Type 1"* question about that merge is still open, only that one is shown.
- **A stop, a conflict or a failed test** ends as today.

### 2.3 What is new, and the line for the day
```
**Shipped: Animal names in Vertical Migration**
Each animal has its name on its circle while the story passes it.
Where you see it: Vertical Migration, all chapters · Try it: http://localhost:8124/?episode=dvm

Today so far: 4 changes in the feature branch, 5 tools. All of them: `/query-daily`

**Type 1 if you want to run /show-ready.**
```
- **What is new:** one or two sentences in the player's words, from the spec. The link only if the always-on server is up to date (`live.mjs status`), else no link.
- **A tool:** one sentence about what is different now, without *Where you see it*.
- **The line for the day** comes from a new option, `daily.mjs did --line`, and is shown as it is. It counts like `did`: features and fixes together are *changes*, tools stand by themselves. A part with 0 is left out. If features or fixes are in the day branch already, it says "3 changes in the day branch, 1 in the feature branch".

### 2.4 The reminders
A new script, `tools/remind.mjs`, with one systemd user timer:

| When | Shown only if | Message |
| :--- | :--- | :--- |
| 20:00 to 21:59 | Changes wait on the newest `<YYYYMMDD>-feature` | "4 changes wait for /check-daily" |
| 22:00 to 23:59 | The newest day branch has commits that are not in `main` | "`20261230` is ready for /wrap-daily". If changes still wait: "4 changes wait for /check-daily, and `20261230` is not wrapped" |

- **Silent** also if: the day was wrapped (the newest day branch is dated after today, or has nothing that `main` lacks); a `/check-daily` or `/wrap-daily` started in the last three hours is still running (its permit); it is any other time of day.
- **One timer with both times.** If the computer sleeps or is off at 20:00, the timer runs when it is back (`Persistent=true`). The script looks at the clock, so there is one message, the right one for that hour, and none after midnight.
- **It only reads** the branches, with the functions that `night.mjs status` and `daily.mjs look` use. It starts no command, writes no file and never asks anything. The message is plain text, without buttons.
- **Commands:**

| Command | Does |
| :--- | :--- |
| `remind.mjs now --repo <path> [--at HH:MM] [--print]` | What the timer runs. `--at` pretends another time, `--print` writes to the terminal instead of the desktop |
| `remind.mjs install --repo <path>` | Writes `deepforagers-remind.service` and `.timer` (named after the repo's folder) to `~/.config/systemd/user/` and switches the timer on |
| `remind.mjs uninstall --repo <path>` | Switches it off and removes these two files |
| `remind.mjs status --repo <path>` | On or off, the next time, and whether the last run failed |

- **The times** are in the project, `rules/skills/check-daily.md`, as `` - `remind_check`: `20:00` `` and `` - `remind_wrap`: `22:00` ``. After changing them, run `install` again. Without these lines, `install` refuses.
- **The build doesn't switch it on.** After the merge the agent asks: *"Switch on the reminders at 20:00 and 22:00?"* Only on Vijay's yes does it run `install`, as his system user.
- **The full path of `node`** goes into the service, because a timer doesn't know the shell's settings. If `node` moves with an update, the run fails: `status` says so, and `install` repairs it.
- **After two weeks** ask Vijay whether he uses them. If he mostly clicks them away: `uninstall`.

### 2.5 The evening, in the project rules
`rules/skills/check-daily.md`, *The usual evening*, instead of "about 4 pm":
- `/check-daily` about 20:00, `/wrap-daily` about 22:00.
- **A quick bug run after the wrap** belongs to the next day: its fixes go into the new `<YYYYMMDD>-feature` and are checked the next evening.
- **A fix that must go into `main` the same evening** is made before the wrap, and then `/check-daily` runs once more.

### Not in this spec
Messages to the phone, starting anything automatically, `/check-daily --night`, the endings of the micro batch skills, and the bigger refactor of `/project-summary`.

### Files Touched
- **`$AGENT_HOME/agents`** (from and into its `main`, on Vijay's separate OK):
  - `AGENTS.md`: 2.1
  - `skills/ship-build/SKILL.md`, `skills/bug-run/references/fix.md`, `skills/check-daily/SKILL.md`, `skills/wrap-daily/SKILL.md`: 2.2, 2.3
  - `skills/project-summary/SKILL.md` and `skills/query-daily/SKILL.md`: only if their text no longer fits
  - `tools/daily.mjs` and its test: `did --line`
  - `tools/bug-run.mjs` (the end of the saved report) and `tools/project-summary.mjs` (`decisions`, `runNext`, the state of `main`), with their tests
  - `tools/remind.mjs` and `tools/remind.test.mjs` (new)
- **DeepForagers** (into the day branch): `rules/skills/check-daily.md`
- **On this computer,** only on Vijay's yes: the two files in `~/.config/systemd/user/`

## 3. Track Checklists
Track A and B: N/A — nothing in the app changes.

### Track C — Process / Tooling
- [x] **Where it lives:** the two repos above. The home repo is DeepForagers.
- [x] **Who runs it:** the endings: Claude and Antigravity, whenever these skills run. The reminder: a timer of the system user `vijay`, on the desktop.
- [x] **What it can change:** the endings: nothing. `remind.mjs now`: nothing. `install` and `uninstall`: only their own two files in `~/.config/systemd/user/`, and whether that timer is on.
- [x] **Trial:** below, before the merge into `main` of `agents`.
- [x] **Undo:** first `remind.mjs uninstall`, then `git revert` of the build's commits in both repos.

**Trial cases** (the builder first writes down what waits in the real repo at that time):

| # | Do | Expected |
| :--- | :--- | :--- |
| 1 | `daily.mjs did --line` in the real repo, and beside it `did` | One line, the same numbers as in the header of `did` |
| 2 | The same in a throwaway clone: a day with nothing finished; only tools; one fix in the day branch and one in the feature branch | "nothing finished yet"; no *0 changes*; both branches named |
| 3 | `remind.mjs now --print --at 20:00`, `--at 22:00`, `--at 15:00`, `--at 00:30` in the real repo | The message for that hour with the right number, or nothing if nothing waits; nothing at 15:00 and 00:30 |
| 4 | In a clone: the day is wrapped and the next day branch is there, with one new fix on its feature branch | Silent at 20:00 and 22:00 |
| 5 | In a clone: nothing on the feature branch, one tool commit in the day branch | Silent at 20:00, "ready for /wrap-daily" at 22:00 |
| 6 | In a clone: an open permit of `/check-daily`, one hour old, then four hours old | Silent, then the message |
| 7 | `remind.mjs now --at 20:00` without `--print`, once, after telling Vijay | A message on his desktop |
| 8 | `install`, `status`, `uninstall` with `XDG_CONFIG_HOME` in the scratch folder and a stand-in for `systemctl` | Exactly two files, valid for `systemd-analyze verify`, then none. The real folder is unchanged |
| 9 | `install` without the two lines in the rules | Refused in one line |
| 10 | In a throwaway clone: a small tool through `/ship-build`, and the end of a `bug-run --fix` | The endings of 2.2 and 2.3. Neither command is offered. The clone's `npm test` passes |
| 11 | `project-summary.mjs` in the real repo, old and new | One line for what waits. No other line changes, but for the state of `main` |
| 12 | Search all skills, tools and `AGENTS.md` for both commands | Each place that is left is a state, a fact, an exception of 2.1, or the skill itself. The list goes into the review record |

`/check-daily` and `/wrap-daily` are not run for the trial: only Vijay starts them. Their new endings are checked by reading, and on the first real evening.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `node --test tools/*.test.mjs` (`agents`) | 566/566 passed | 2026-12-30 | Full suite at `agents@b1a7ad5` (99 suites, 0 failed) |
| `npm run typecheck && npm run build && npm test` | 780/780 passed | 2026-12-30 | Clean typecheck, build, and unit suite on `884ee4be` (only `DESIGN.md` changed since) |
| Trial | PASS | 2026-12-30 | Builder + Reviewer: matched. Reviewer (Antigravity, Gemini Neon (Medium)) repeated Trials 1–6, 8–9, 11–12 at `agents@f7d1b96` and re-verified M1 repro + Trial 8 (mode `0644`, `systemd-analyze verify` exit 0, zero warnings) at `agents@b1a7ad5`. Trial 7 (live `notify-send`) awaits user OK. |
| Local checkpoint commit (`fix(skill-endings): implemented`) | Done | 2026-12-30 | `884ee4be` (`DeepForagers`), `agents@f7d1b96`, fixes at `agents@b1a7ad5` |
| `/check-code 20261230` | PASS | 2026-12-30 | By Antigravity (Gemini Neon (Medium)), adversary. Reviewed `9f5207d7`, `agents@f7d1b96`, fixes verified at `agents@b1a7ad5`; standards read: 0 of 7, not x-ray, canvas-callouts, episode-pacing-and-continuity, episode-platform-and-ux, high-speed-replay, dimensional-rendering, episode-soundscape; fixed: M1, S1, N1; listed: none |
| `/check-ui` | N/A — nothing shipped changed | 2026-12-30 | Process / Tooling only |
