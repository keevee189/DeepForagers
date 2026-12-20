# Fix card: `micro-size` budget check for local-ok cards (`micro-size-check`)
- **Status:** Approved — Vijay, 2026-12-20: "spec approved"
- **Suitability:** needs bigger model (Sonnet) — a new ~120-line script plus a skill edit; over the 80-line Write limit, so by its own rule it is not a micro.
- **Track:** Tooling
- **Source:** "Micro Benchmark day" thread, 2026-12-20; depends on the README sizing delta (`/mnt/project-files/micro-sizing/README-delta.md`) being approved.

## Goal
Before a local batch starts, refuse any `local-ok` card whose `## Budget` is missing or over the limits in `plans/fixes/micro/README.md` § Sizing.

## Budget
| Item | Value |
| :--- | :--- |
| Goals | 1 |
| Files | `$AGENT_HOME/agents/tools/micro-size.mjs` (new), `$AGENT_HOME/agents/skills/dispatch-fixes/SKILL.md`, `$AGENT_HOME/agents/tools/micro-size.test.mjs` (new) |
| Read | `dispatch-fixes/SKILL.md` (whole, short); `plans/fixes/micro/README.md` § Card format and § Sizing |
| Write | ~150 lines |
| New test doubles | 0 (fixture cards as strings) |
| Open decisions | 0 |

## Behaviour
`node $AGENT_HOME/agents/tools/micro-size.mjs <repo> <card.md>...` prints one line per card, `PASS`, `WARN` or `FAIL`, with reasons, and exits non-zero if any card FAILs.
- FAIL when: no `## Budget` table; Goals ≠ 1; more than 3 files; any Read file missing, or a range outside the file; total Read lines > 400; a Read entry without a range for a file over 300 lines; Write > 80; New test doubles > 0; Open decisions > 0.
- FAIL on red flags in the card text: `verbatim` or `copy the entire` (case-insensitive); `setTimeout`/`fake timer`/`makeDom`/`makeEl` mentioned with no `tests/helpers/` import named; a `## Goal` line containing ` and `; more than 3 bullets under `## Stop-and-ask triggers`.
- A line `Budget override: <reason> (Vijay, <date>)` turns every FAIL into WARN.
- Line counts come from the repo files at run time, never from the card.

## Wiring
`dispatch-fixes/SKILL.md`: run `micro-size` on the selected cards before cutting the batch worktree; drop FAIL cards from the batch and list them with reasons in the batch record. Generic: no DeepForagers paths in the script.

## Tests
`micro-size.test.mjs` (node --test) with inline fixture cards: a passing card; the `ask-out-loud-hint-tests` shape (3 goals, "verbatim", 336-line read) → FAIL with those three reasons; a card over the Write limit with `Budget override` → WARN; a card with no Budget → FAIL.

## Acceptance
`node --test $AGENT_HOME/agents/tools/micro-size.test.mjs`, then a dry run over every `local-ok` card in `plans/fixes/micro/` with the output pasted into the review record.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `node --test …/micro-size.test.mjs` | PASS | 2026-12-20 | 5/5: passing card; ask-out-loud shape (Goals = 3, "verbatim", "and" goal; plus no-range read of a 1,935-line file and 2,271-line total); Write overrun FAIL → WARN with `Budget override`; no Budget → FAIL; range outside file, missing file, timers without helper, 4 stop triggers. Built by Claude (Opus 5.5 session, not Sonnet). Agents repo: `tools/micro-size.mjs` (~130 lines), `tools/micro-size.test.mjs`, `skills/dispatch-fixes/SKILL.md` size-check paragraph |
| Dry run over current local-ok cards | PASS (tool ran; 17/17 cards FAIL) | 2026-12-20 | Expected: every card predates the Budget table, so all 17 fail `no ## Budget table`. Extra red flags: `Goal has "and"` on the 6 font-floor cards, `quick-tour-a11y-focus-trap` and `replay-badge-below-pill`; `timers or DOM mock with no tests/helpers/ import` on `quick-tour-overlay-guards` and `voice-mock-budget-unit-test`. Only `quick-tour-a11y-focus-trap` (keyboard activation **and** focus trap) and the two timer cards are real; the other "and" hits are in the Goal's explanation sentences (the check reads the Goal's first line, which holds several sentences on older cards). Open cards that need a Budget before their next dispatch: `canvas-type-scale-guard`, the 6 font-floor cards, `replay-badge-below-pill`, `replay-pill-top-clamp`, `test-helpers`, `voice-mock-budget-unit-test` (Approved) and 5 Exploring cards; `field-guide-hunter-tag` is Implemented |
| `/check-code` | (pending) | | Not run: tooling in the agents repo; run before the first night batch that uses it |
