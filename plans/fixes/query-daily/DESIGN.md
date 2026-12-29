# Fix Spec: `/query-daily`: what has changed on a day, in plain words (`query-daily`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-29 | Vijay: *"Spec approved"* |
| 2a — Build & Polish | Complete | 2026-12-29 | Implemented in `agents` worktree `20261229-query-daily` (`5e7a296`); trials 1–5 matched |
| 2b — Checkpoint & Review | Pending | 2026-12-29 | Commit (`fix(query-daily): implemented`): `9afb56ea`, `agents@5e7a296` (built by Gemini Helium (Medium)) |
| Archived | Pending | | |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2026-12-29: *"i want a new skill query-daily, that will look at the daiy-feature branch and say what all have changed on that day (in the branch)"*

## 1. Problem & Root Cause
Features and fixes of a day collect on `<YYYYMMDD>-feature`, often built by several chats. No command says in plain words what is new there and where to look at it. `/project-summary` is about open work; `/check-daily` and `/wrap-daily` list changes only while they run.

The facts are there already: `changes()` in `$AGENT_HOME/agents/tools/daily.mjs` gives `/wrap-daily` its list. Tried on 2026-12-29 in a scratch copy with a free starting point:

| Day | From..to | Found | Time |
| :--- | :--- | :--- | --: |
| 20261229 (still open) | `main`..`514cb383` | 1 feature, 6 fixes, 3 tools | 0.3 s |
| 20261228 | `437ecda2`..`6ab9278e` | the 7 changes and 6 tools of its wrap record | 0.3 s |
| 20261227 | `989e7bc1`..`437ecda2` | the 7 fixes and 5 tools of its wrap record, and `app-above-phone-bar`, which was taken out again | 0.3 s |

## 2. Proposed Fix & Files Touched

### What the user sees
`/query-daily` is today, `/query-daily 20261228` another day. Example, shortened:

> **20261229: 1 feature, 6 fixes, 4 tools.** `20261229-feature` at `514cb383`, still open. To try out: `localhost:8124`, up to date.
>
> | | What changed | Where you see it | |
> | :--- | :--- | :--- | :--- |
> | ✨ | The Atlas starts on a marker with free space around it | Atlas, Americas & Hawaii, wide map | waits for `/check-daily` |
> | 🐞 | "Ring Size" no longer touches its value | Dolphin, upright phone · [open](http://localhost:8124/?episode=dolphin_mud_ring&chapter=2&xray=1) | waits for `/check-daily` |
>
> **Tools:** `permanent-bug-ids`: every bug keeps one ID for life · …

- One row for each finished change: ✨ feature or episode, 🐞 fix, 🔧 a test-mode or developer change in the app. Features first, then fixes; then the tools, one short sentence each. The rows say what a player notices, never how the code does it.
- **State:** `waits for /check-daily` (only on the collecting branch), `in the day branch`, or `in main`. From git only, not from reports.
- **Link:** only if the spec names one, never invented. Without a running, up-to-date server of this agent (`live.mjs status`): the path without the host, and one line that says so. It never starts or moves a server.
- **App changes without a finished spec** (a revert, a hand edit) are listed under *Without a spec*, by their commit message.
- **Nothing finished yet:** one line that says so.

### Which changes belong to a day
- A day goes **from the wrap before it to its own wrap**, not from midnight to midnight: what is finished after Monday's `/wrap-daily` is Tuesday's. The end of a wrap is its commit `chore(wrap-daily): <day>` (the last one, if there are several).
- **The open day:** from `main` to `<day>-feature`, together with what is only in the day branch (tools and urgent fixes go there). If the day was cut from a day that is not in `main` yet, it starts at that one's tip.
- Never compared with the day branch alone: the list would be empty after `/check-daily`.
- **A day without a wrap record of this form** (before 20261225): it says that it cannot tell, and names the first day that works.

### Files (`$AGENT_HOME/agents`)
- `tools/daily.mjs`: `changes()` takes a starting point (default as today, so `/wrap-daily` stays the same); new read-only command `did [<YYYYMMDD>]`. For each change it prints: id, kind, state, title, the first paragraph of the problem and of the fix (cut at 400 characters each), the stories it names and the links in its spec.
- `tools/daily.test.mjs`: tests for the rules above.
- `skills/query-daily/SKILL.md` (new, at most 40 lines): run `did`, write the sentences from its output, stop. It opens a spec only if the output does not say what changed. No sub-agent, no build, no browser, no tests.
- `AGENTS.md`: the name in *Other global skills*.

### Not in this spec
Builds that are not finished, what is still to do (`/project-summary`), and whether the changes are good (`/check-daily`).

## 3. Track Checklists
### Track C — Process / Tooling
- [x] **Where it lives:** the files above, into the `main` of `$AGENT_HOME/agents` on a separate OK. This spec in DeepForagers, into the day branch.
- [x] **Who runs it:** the user, in Claude or Antigravity. Agents may use it too: it is read-only, so the rule for `/check-daily` and `/wrap-daily` does not apply.
- [x] **What it can change:** nothing. It writes no file, and moves no branch and no server.
- [x] **Trial:** in a throwaway clone of DeepForagers with today's branches:
  1. `daily.mjs did 20261228` and `did 20261227`. Expected: the changes and tools in the table of section 1, all `in main`; the reverted `app-above-phone-bar` of the 27th under *Without a spec*.
  2. `daily.mjs did 20261229` with the collecting branch at `514cb383` and the day branch at `d9781472`. Expected: `atlas-clear-initial-focus` and the 6 fixes `waits for /check-daily`; 4 tools, with `verify-build-adversary-prompt` from the day branch.
  3. The same after merging the collecting branch into the day branch. Expected: the same list, now `in the day branch`.
  4. `daily.mjs did 20261220`. Expected: one line that it cannot tell.
  5. `daily.mjs list` before and after the change, on the same commit. Expected: the same output.
  6. `/query-daily` once in each agent. Expected: under a minute, `git status` and all branches unchanged, no server started.
  7. The clone's own unit tests pass.
- [x] **Undo:** `git revert` of the commit in `$AGENT_HOME/agents`.

## Decision Log
| Date | Decision | Why, and what was rejected |
| :--- | :--- | :--- |
| 2026-12-29 | A skill of its own, `query-daily` | Vijay's words. Rejected: a part of `/project-summary`, which is to show only what still needs doing |
| 2026-12-29 | From wrap to wrap | The day branches work this way: what is built after Monday's wrap goes into Tuesday's branch, also before midnight |
| 2026-12-29 | Reuses the list of `/wrap-daily` | It is tested, and both then always name the same changes |

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `node --test $AGENT_HOME/agents/tools/daily.test.mjs`, and the home repo's `npm test` | | | |
| Trial (`Process / Tooling` only; replaces the browser check and `/check-ui`) | Builder: matched | 2026-12-29 | `agents@5e7a296` (same code as `babb5cc`); throwaway clone of DeepForagers: (1) `did 20261228` (6 fixes, 6 tools, 1 without a spec, all `in main`) & `did 20261227` (7 fixes, 5 tools, `app-above-phone-bar` revert+impl under Without a spec, all `in main`); (2) `did 20261229` (`514cb383` / `d9781472`: 1 feature + 6 fixes `waits for /check-daily`, 4 tools `in the day branch` incl. `verify-build-adversary-prompt`); (3) after merging collecting into day branch: same list, all `in the day branch`, header shows `20261229`; (4) `did 20261220`: cannot tell, first usable `20261226`; (5) `daily.mjs list` identical before/after. Leave `PASS` to `/verify-build` |
| Local checkpoint commit (`fix(query-daily): implemented`) | | | Clean git tree in both repos before review |
| `/check-code <base-branch> plans/fixes/query-daily` | | | By the adversary; reviewed `<sha>`, `agents@<sha>` |
| `/check-ui` | N/A — nothing shipped changed | | A skill and an agent script only |
