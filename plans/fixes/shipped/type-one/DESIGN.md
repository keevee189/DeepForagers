# Fix Spec: Type 1 to go on (`type-one`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-29 | Vijay: *"Spec approved"* · committed `spec(type-one): approved` |
| 2a — Build & Polish | Done | 2026-12-30 | `agents@f8be89a` |
| 2b — Checkpoint & Review | PASS | 2026-12-30 | Checkpoint: `57aeca4a`, `agents@f8be89a` (HEAD `7924d201`); built by Antigravity (Gemini Helium (Medium)); reviewed by Antigravity (Gemini Neon (Medium)), adversary |
| Archived | Implemented | 2026-12-30 | `/ship-build` · `agents` `main` fast-forwarded `cc63581..f8be89a` on Vijay: *"yes"* |

- **Track:** `Process / Tooling`
- **Size:** `S` · one rule and one line at each stop, only text in skills
- **Source:** Vijay, 2026-12-29, after a day of running Antigravity from his phone: *"i wish we can do is to have a bunch of buttons like you have so that during a session, i do not have to type to move from 2a, to 2b, to ship etc"*, *"would make interaction on mobile much easier"*

## 1. Problem & Root Cause
From the idea to the shipped build, Vijay types an approval at every stop: *"Spec approved"*, *"Ready for review"*, *"Verified, archive it"*, the merge into `agents`. On a phone that is slow, and he has to remember what each stop wants to hear. The skills end with a `### Next Steps` list, but its items are explanations with several ways on, not something to answer. Antigravity has no answer buttons.

## 2. Proposed Fix & Files Touched
### Decision Log
| Date | Decision | Rejected alternatives | Why |
| :--- | :--- | :--- | :--- |
| 2026-12-29 | **One line at the end of a stop:** *"Type 1 if you want to …"* | Buttons; a list of 1, 2, 3 at every stop; `/next` | Antigravity can't draw buttons. Vijay: *"we can just have 1 and if the response is not 1, we can assume that the final decision point is not reached. I can type 1 whenever we reach that point"* |
| 2026-12-29 | **The wording** is *"Type 1 if you want to <action>."* | *"1 = Run verify-build"* | Vijay: *"we can just say at the end : type 1 if you want to <action>"* |
| 2026-12-29 | **The line depends on how the step ended** | The same line every time | Vijay: *"we should list next actions based on the current output"* |
| 2026-12-29 | **`/ideate` too,** from the idea to the approved spec | Only build, verify, ship | Vijay: *"Also for ideate, we should do the same"* |

### 2.1 The rule (`AGENTS.md`, Guardrail 5)
> **Type 1 to go on:** when a skill stops and there is one clear next step, the last line of the message is, in bold: *"Type 1 if you want to <that step>."* It names exactly what will happen, with the skill or the repo in it.
> - **`1`** is the user's yes to that step, and only to that one. It counts like the full words (*"Spec approved"*, *"Verified, archive it"*). In the log: `"1"`, to *"Type 1 if you want to approve the spec"*.
> - **Anything else** means that the user isn't there yet. Answer it or do it, then end with the line again if it still fits. The full words still work, and so does a plain yes.
> - **It counts only for your last message.** If something has changed since, say what, and ask again.
> - **No line** if there is no safe next step, if the user has to choose between things (ask, and name the choices with letters), or if a list with numbers waits for an answer.
> - **Never** in the line: a push, `/check-daily`, `/wrap-daily`, deleting something, or two approvals in one.

- **An app with buttons** may show them as well. The line is still there, because he may be on the phone.
- **Where the next step is in another session,** the thing to copy comes last, and there is no line: the prompt for a build, and the block of `/review-and-report`.

### 2.2 The lines
| Skill | How it ended | Last line: *"Type 1 if you want to …"* |
| :--- | :--- | :--- |
| Any | An idea, without `/ideate` | start /ideate for this |
| `/ideate` | The idea is settled, nothing written | write the spec |
| | The spec is written, and its open points stand above | approve the spec |
| | An episode after 1a, 1b, 1c | approve the concept · the storyboard · the spec |
| | Approved and merged | *no line:* the prompt from `show-ready.mjs <number>`, to copy |
| `/build` | Feature, episode or tool built, tests pass | run verify-build |
| | A test fails, and the cause is known | let me fix <what> |
| | A test fails, cause unknown, or the spec leaves something open | *no line:* a question |
| `/verify-build` | Waits for the other agent | *no line:* the block, to copy |
| | Passed | archive it and run ship-build |
| | A finding that he has to decide on | *no line:* the question, choices with letters |
| | The retry cap is reached | *no line:* what is open, and a question |
| `/ship-build` | A tool: its own archive is approved, `agents` is next | merge it into main of the agents repo. It goes live for every agent at once |
| | Conflict, or another ship is busy | *no line:* what is in the way |
| | All done | see what is ready to build |

- **A single fix** runs through without a stop, as today. It only gets a line where it stops.
- **Build done:** the try-it link stands right above the line, so that he looks first. With it, `1` counts as *"2a approved"*.
- **The `### Next Steps` blocks** of these four skills go away. What is still worth knowing (such as the second review by `/check-daily`, or that only he starts `/wrap-daily`) becomes one sentence above the line.
- **Other skills** (`/bug-run`, `/check-ui`, the daily ones) are not changed now. If this works well, they can follow.

### Files Touched
- **`$AGENT_HOME/agents`** (from and into its `main`, on Vijay's separate OK):
  - `AGENTS.md`: Guardrail 1 (the offer of `/ideate`) and Guardrail 5 (the rule)
  - `skills/ideate/SKILL.md` with `references/fix-feature-spec.md` and `references/episode-spec.md`
  - `skills/build/SKILL.md`, *Handoff*
  - `skills/verify-build/SKILL.md`, steps 1 and 6
  - `skills/ship-build/SKILL.md`, the triggers, *Safe Branch Cleanup* and *Tool Repos* step 2
- **DeepForagers:** only this spec.

## 3. Track Checklists
Track A and B: N/A — nothing in the app changes.

### Track C — Process / Tooling
- [x] **Where it lives:** the files above, in `agents`. The home repo is DeepForagers.
- [x] **Who runs it:** Claude and Antigravity, in every session, from the moment it is live. A session that was open before keeps the old text.
- [x] **What it can change:** nothing new. `1` replaces typed words at stops that exist already. No stop goes away, and none is added.
- [x] **Trial:** below. Cases 1 to 5 by the builder in a throwaway clone, with a small tool as the example; 6 and 7 by Vijay.
- [x] **Undo:** `git revert` of the build's commit in `agents`.

| # | Do | Expected |
| :--- | :--- | :--- |
| 1 | A small tool from the idea to shipped, only with `1` | Each stop ends with the right line from §2.2. Every approval is in the log with the line it answered |
| 2 | At *"approve the spec"*, ask for a change instead | The change is made, the spec is not approved, and the line comes again |
| 3 | At *"archive it"*, type `1` | The home repo's part is approved. `agents` still asks with a line of its own |
| 4 | Type `1` after a message without the line | Nothing is approved. The agent asks what is meant |
| 5 | A build with a failing test of unknown cause | No line. *"run verify-build"* isn't offered |
| 6 | Vijay, on the phone in Antigravity: the next real build | He gets to the end by typing only `1`, apart from copying between sessions |
| 7 | Vijay: is it always clear what `1` will do? | Yes. If not, that line is reworded |

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-30 | At `7924d201`: 871/871 essential unit tests, 38/38 exhaustive unit tests (non-blocking), 0 browser tests (none; nothing players see changed). `agents@f8be89a`: 548/549 pass after re-running transient `live.test.mjs` port race; 1 unrelated sandbox failure in `tools/daily.test.mjs:205` (`alive(pid)` after SIGKILL in subshell; no `.mjs` touched) |
| Trial | PASS | 2026-12-30 | By Antigravity (Gemini Neon (Medium)), adversary. Repeated cases 1–5 in a throwaway clone of `agents@f8be89a`: all 5 matched DESIGN.md §3; `models.test.mjs` 10/10 pass; `local-tests.mjs` 25/25 pass (3 of 75 files). Cases 6–7 stay with Vijay. |
| Local checkpoint commit (`fix(type-one): implemented`) | PASS | 2026-12-30 | `57aeca4a`, `agents@f8be89a` (clean trees before review) |
| `/check-code 20261230 plans/fixes/type-one` | PASS | 2026-12-30 | By Antigravity (Gemini Neon (Medium)), adversary. Reviewed `7924d201`, `agents@f8be89a`; standards read: 0 of 7, not canvas-callouts-spec.md, dimensional-rendering-spec.md, episode-pacing-and-continuity-spec.md, episode-platform-and-ux-spec.md, episode-soundscape-spec.md, high-speed-replay-spec.md, x-ray-spec.md; Must-Fix: 0; open: none |
| `/check-ui` | N/A — nothing shipped changed | 2026-12-30 | Tooling/skills-only change |
