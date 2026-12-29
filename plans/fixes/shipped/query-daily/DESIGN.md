# Fix Spec: `/query-daily`: what has changed on a day, in plain words (`query-daily`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-29 | Vijay: *"Spec approved"* |
| 2a — Build & Polish | Complete | 2026-12-29 | Implemented in `agents` worktree `20261229-query-daily` (`5e7a296`); trials 1–5 matched |
| 2b — Checkpoint & Review | PASS | 2026-12-29 | Commit (`fix(query-daily): implemented`): `9afb56ea`, `agents@5e7a296` (fixes `agents@09f3b40`, built by Gemini Helium (Medium)) |
| Archived | Implemented | 2026-12-29 | Vijay: *"/ship-build"* + *"yes"* (merged into `agents` `main` at `09f3b40`, archived to `plans/fixes/shipped/query-daily/`) |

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
| M1 (round 1) | new (`tools/daily.mjs`) | `09f3b40` | Verified by reviewer: `wrapsByDay(root, main)` scans only `main`; unit test + throwaway clone NO-wrap |
| S1 (round 1) | new (`tools/daily.mjs`) | `09f3b40` | Verified by reviewer: `firstUsable` returns `null` when `< 2` wrapped days; unit test |
| S2 (round 1) | new (`tools/daily.mjs`) | `09f3b40` | Verified by reviewer: `firstParagraph()` tracks `inFence`; unit test + `did 20261226` `skill-time-tables` |
| N1 (round 1) | new (`tools/daily.mjs`) | `09f3b40` | Verified by reviewer: wrapped header uses `main` + short SHA; unit test + `did 20261228` |
| N2 (round 1) | new (`tools/daily.mjs`) | `09f3b40` | Verified by reviewer: `did()` validates `/^\d{8}$/`; unit test + `did main` |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `node --test $AGENT_HOME/agents/tools/daily.test.mjs`, and the home repo's `npm test` | PASS | 2026-12-29 | `daily.test.mjs`: 45/45 pass (outside sandbox, at `agents@09f3b40`); DeepForagers `npm run typecheck && npm run build && npm test`: 863/863 pass (at `16c53204`). All tests passed at `16c53204` |
| Trial (`Process / Tooling` only; replaces the browser check and `/check-ui`) | PASS (steps 1–5; step 6 live & step 7 full `npm test` verified) | 2026-12-29 | Repeated by reviewer (Antigravity, Gemini Neon (High)) in throwaway clone at `agents@09f3b40`: steps 1–5 matched (`did 20261228`/`20261227`, `did 20261229` open & merged, `did 20261220`, `daily.mjs list` identical), NO-wrap + `did 20261226` + `did main` verified, `git status` clean; `daily.test.mjs` 45/45 pass outside sandbox; step 7 DeepForagers `npm test` 863/863 pass; step 6 live `/query-daily` waits until merged |
| Local checkpoint commit (`fix(query-daily): implemented`) | PASS | 2026-12-29 | `9afb56ea` / `16c53204`, `agents@5e7a296` (fixes `agents@09f3b40`); clean git tree in both repos |
| `/check-code 20261229 plans/fixes/query-daily` | PASS | 2026-12-29 | By Antigravity (Gemini Neon (High)). Reviewed 16c53204, agents@5e7a296, fixes verified at agents@09f3b40; standards read: 0 of 7, not canvas-callouts, dimensional-rendering, episode-pacing-and-continuity, episode-platform-and-ux, episode-soundscape, high-speed-replay, x-ray; fixed: M1, S1, S2, N1, N2; listed: none |
| `/check-ui` | N/A — nothing shipped changed | | A skill and an agent script only |
