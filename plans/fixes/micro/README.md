# Micro-Specs (`plans/fixes/micro/`)

A **micro-spec** is a one-page fix card, small and exact enough that a small local model (Qwen 3.6 35B via opencode) can build it alone, without needing the rest of the project in its head. It is a lean form of [`FIX_TEMPLATE.md`](../FIX_TEMPLATE.md): the same gates apply (*"Spec approved"* before code; *"Run the batch"* or *"Start implementation"* covers the way to the merge into the daily branch), but the card spells out every file, test and command so nothing has to be guessed.

## Batch lifecycle & states
Cycle: `/build-micro-batch` → **Gate 1:** *"Spec approved"* → **Gate 2:** *"Run the batch"* (or `/run-micro-batch`) → `/check-micro-fixes`, which archives and merges what passed (a fresh sub-agent runs it when the batch is done). Gate 2 covers that; `/wrap-daily` and `main` stay Vijay's. `/check-micro-batch` shows read-only status at any point. Only `/check-micro-fixes` takes an argument, and it is optional: a batch record path.
- **One active batch at a time.** Gate 1 and Gate 2 are separate explicit messages; approving a batch never starts it.
- **States** (`- **State:** <state>` in `plans/fixes/micro/batches/<YYYYMMDD>-<slug>.md`): `Draft`, `Ready`, `Running`, `Needs review`, `Reviewed`, `Archived` (final), `Cancelled` (final). Older batch files without `State` are history and count as final.
- **Tracking lines:** `- **Result:** <Passed | Failed> — <p> of <N> passed, <f> failed, <nr> not run` (empty until run ends), `- **Ran by:** <agent> (<user>)`, `- **Reviewed by:** <agent> (<user>)`.
- **Which copy counts:** unmerged `<batch>-review` branch if present; else unmerged `<batch>-batch` branch; else the daily branch.
- **Overrides global §6 spec-branch rule:** `/build-micro-batch` writes cards and the batch file directly on the daily branch without a `-spec` branch; the `Draft` state serves that role (Vijay, 2026-12-21).

## Night runs (agreed 2026-12-20)
Local-ok cards are built overnight (about 8–10 pm to 8 am) and reviewed in Vijay's daytime.
- **Batches of 5** cards, run one after another (15–20 cards a night). `touch $AGENT_HOME/agents/tools/reports/STOP` ends the run after the current card (not in the worktree: that would make the tree dirty); a card cut short is marked *interrupted*, not failed.
- **Build:** the headless local agent (`fix-bug`) gets **20 min** per card and **one attempt** a night. On a pass it commits its own work and the runner moves on; on a fail the runner saves the diff as a patch, reverts, marks the card and moves on. No big model runs at night.
- **Precheck:** the local self-review gets **10 min** and is notes only: its flags go into the morning summary and never fail a card. A precheck timeout keeps the build commit and is listed as a tooling problem. Prechecks that run long (over ~5 min) are analysed and improved later.
- **Morning:** `/check-micro-fixes` reviews every locally built card (a local pass can still FAIL there) and analyses every failure. Each failure gets one action, with the reason written on the card: (1) the big model fixes it, or (2) fix the process (card wording, precheck, tooling) and re-run on the small model the next night.
- **Two strikes:** after two failed attempts (local or `/check-micro-fixes`, in any mix) the big model fixes the card on the same branch, updates the spec, and its review row uses `/check-code`.
- Big-model time (`/check-micro-fixes`, analysis) never counts against the 20 or 10 minutes.
- Decision log: Vijay, 2026-12-20: "we can set "20 mins" as the upper bound per ticket. Fail once and you are done", "do them in batches of 5", "lets go with your 10 mins".

## Card format (`plans/fixes/micro/<id>/DESIGN.md`, under ~60 lines)

```markdown
# Micro-Spec: <Title> (`<id>`)
- **Status:** Exploring | Approved | Needs decision | Parked | Implemented
- **Suitability:** local-ok | needs bigger model — <one-line reason>
- **Track:** A (UI / Routing / State) | B (Visual / Simulation) | Test-only
- **Source:** where the finding came from (report path + item, e.g. `Should-Fix S1`)
- **Bug ID:** `<L>.<YYMMDDHHMMSS>` *(from `node $AGENT_HOME/agents/tools/bug-id.mjs new --agent <claude|antigravity|codex|grok|opencode>`; takes over the finding's ID if made from one)*
- **Player impact:** blocked | looks wrong | no visible effect · on opening | using a feature | unusual steps · stays | clears itself · everyone | some players
- **Size:** S | M | L | XL · <few-word reason>

![<what is wrong, in words>](shots/<id>-<screen>.webp)
*<screen size> · <link or steps> · <when it shows> · `<commit>` · <date>*

## Goal
One line.

## Budget (required for local-ok)
| Item | Value |
| :--- | :--- |
| Goals | 1 |
| Files | `ts/a.ts`, `tests/a.test.ts` |
| Read | `ts/a.ts:120-180`; `tests/a.test.ts:1-40, 300-360` |
| Write | ~45 lines (new or changed, copied code included) |
| New test doubles | 0 |
| Open decisions | 0 |

## Background & evidence
What is wrong, with `file:line` **and** a symbol name (line numbers drift; search for the symbol).

## Allowed files
The only files the change may touch (the files in the Budget; ≤ 3) — name the exact source TS file, `styles/0*.css` sheet (if any), and topic test file (`tests/<topic>.test.ts`). Touching any other file is a stop-and-ask trigger.

## Failing test first
Exact test file and what it asserts. Write it first and see it fail on current code (a compile error on a missing export counts as failing).

## Must-run tests (only for `needs bigger model`)
The test above, then the UI tests for what the fix changes and could break, each with its screen size. Approved with the card; `bug-run` fixes no card without them.

## Acceptance
Exact commands, all green: the targeted test, then `npm run typecheck && npm test` (`npm run build` is denied to the local agent; `/check-micro-fixes` runs it on the batch tip).

## Out of scope
What not to touch, even if it looks related.

## Stop-and-ask triggers
Situations the card does not cover. Stop and report instead of guessing.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| `/check-micro-fixes <batch>` (or `/check-code <base-branch> plans/fixes/micro/<id>` if built by a big model) | | | Reviewed sha; verdict; deferred |
| `/check-ui` | | | Batch run if visible, else `N/A — nothing shipped changed` |
```

**Bug picture (visible bugs only; otherwise leave the two lines out):** one small crop of the bug, never of the fix, copied from the check's `.reports/shots/` folder to `plans/fixes/micro/<id>/shots/<id>-<screen>.<ext>` (`desktop`, `phone` or `landscape`; WebP or JPEG, ≤ 50 KB; a second one only if phone and desktop differ). The text must be enough on its own: the local model may not see images. `tests/standards-sync.test.ts` checks size, count, name and that the card shows it.

**Player impact (every card):** pick one word of each group and keep the order; `bug-run --sweep` works out the bug's place from it. For another card about the same moment on the same screen, add ` · with <card-id>`. A card that only changes tests, docs or code structure says `not a bug`. Meanings: `$AGENT_HOME/agents/skills/bug-run/references/player-impact.md`. `tests/standards-sync.test.ts` checks the line on every open card.

**Attached to (only if a bigger open spec will solve this bug):** `- **Attached to:** <spec id>`, under *Player impact*. No batch, sweep or bug run takes such a card while that spec is open. When it is archived, `/ship-build` closes the card with it, or takes the line away if the bug is still there.

**Review-born cards:** reviews write what they could not fix as rows in `plans/fixes/findings/`, not as cards. Vijay turns a row into a card by its permanent ID (*"card 1342"*); it starts as `Status: Exploring`, keeps the finding's `Bug ID:`, and carries a `Source:` line (`<spec> /check-ui <date> (Should-Fix S1)`). `/check-app-health` lists `Exploring` cards older than 7 days for a fix-or-abandon call.

When a card is archived, move it to `plans/fixes/shipped/<id>/` (not a `micro/shipped/` folder): `tests/standards-sync.test.ts` checks every folder there for a final-`PASS` `/check-micro-fixes` or `/check-code` row, so the Review record must be filled in first.

## Rules for the builder
1. **Batch branching (Vijay, 2026-12-20):** collect cards during the week. On run day, re-check and tag the qualifying cards against the **latest** daily branch (`micro-size` must pass there), cut one batch branch `<YYYYMMDD>-<slug>-batch` from that daily, build, update the cards, and merge back into the same daily. Never build fixes on, or keep them on, older daily branches. Benchmark replays on pinned old commits are throwaway and never merged. The batch branch lives in its own worktree via `/run-micro-batch` (local agent), or is `<YYYYMMDD>-micro-escalated` via `/build --all-micro-issues` (big model), with one commit `fix(<id>): implemented` per card.
2. Write the failing test first, run it, confirm it fails for the stated reason.
3. Make the smallest change in **Allowed files** that turns it green. No refactors, no renames, no reformatting.
4. Run the Acceptance commands. All must pass. Run a single topic test quickly with `npm run test:one -- dist-test/tests/<file>.test.js` (or `npm run build:tests && node --test dist-test/tests/<file>.test.js`), reserving full `npm test` for final verification.
5. Commit locally as `fix(<id>): implemented`. Do not push. Review afterwards via `/check-micro-fixes <batch>` (local-agent batches) or `/verify-build` (big-model cards), including `/check-ui` when shipped files changed.
6. If a stop-and-ask trigger fires, stop, write what you found under a `## Builder notes` heading in the card, and hand back.

**Sizing a `local-ok` card (agreed 2026-12-20).** A card is `local-ok` only if its Budget fits all of these. Otherwise it is a fix for a bigger model, or it gets split.

| Budget item | Limit | Why |
| :--- | :--- | :--- |
| Goals | 1 | Each extra goal adds reads, reasoning and edits. |
| Files | ≤ 3 | |
| Read | ≤ ~400 lines in total, as ranges | ≈ 10k tokens. Setup is ~14k; Qwen needs ~25–30k to work; past ~55k it slows to ~13 tok/s. |
| Write | ≤ 80 lines, **copied code included** | What Qwen must generate is what costs time; a "verbatim copy" is written code. |
| New test doubles (mocks, fake DOM, fake timers) | 0 | Use a helper in `tests/helpers/`; if none exists, land it first (big model). |
| Open decisions | 0 | Every choice is made in the card. |

**Red flags (any one makes it a fix, not a micro):** a goal with "and" in it; any "copy … verbatim" or "copy the entire" instruction; fake timers or a DOM mock with no shared helper; a read of a file over 1,000 lines with no range; more than 3 stop-and-ask triggers (the writer is unsure); a Budget the writer had to guess.

**Checked, not trusted:** `/build-micro-batch` and `/run-micro-batch` run `micro-size` on every card before the batch starts and skip any card that fails, with the reason in the batch record. A card may carry `Budget override: <reason> (Vijay, <date>)` for deliberate experiments (for example calibration cards); the check then warns instead of skipping.

**Feedback loop:** when a card trips the night limits (not green in 20 min, or context past ~70k), the morning `/check-micro-fixes` analysis adds one line under "Sizing misses" below: the card, what blew up (reads, thinking or edits), and which Budget item or red flag should have caught it. If none would have, add one.

**Sizing misses:**
- 2026-12-19 `ask-out-loud-hint-tests`: Write was ~400 lines (mock copied into 3 tests), 3 goals, 336-line read in a 1,935-line file. Caught now by Write (copies count), Goals, New test doubles and the "verbatim" red flag.
- 2026-12-20 `voice-mock-budget-unit-test` (attempt 1): fake-timer controller test with no shared helper; 67k context, vacuous test. Caught now by New test doubles.

**Card-writing rules for `local-ok` cards (from batch `20261219-micro-bench`):**
- Acceptance lists only commands the local agent may run: `npm run test:one -- dist-test/tests/<file>.test.js`, `npm run build:tests`, `node --test …`, `npm run typecheck`, `npm test`. Never `npm run build` (opencode denies it; check-micro-fixes runs it on the batch tip). All three cards in that batch listed it and the builders hit 2–3 denials each.
- A test that needs a big mock (`dom`, hooks, fake timers) is not `local-ok` unless a shared helper already exists in `tests/helpers/` (e.g., import `tests/helpers/voiceDockHarness.ts` for voice-dock tests — never copy a harness verbatim; see Sizing). The local agent writes assertions, not harnesses. `ask-out-loud-hint-tests` timed out twice: Attempt 1 hand-built a reduced mock (constructor crashes); Attempt 2 copied the ~40-field literal into each test, which made every edit 2–11k tokens (one took 591 s) on a machine that generates at ~13 tok/s past 50k context.
- Add a retry stop to every card with more than one new test: "the same test fails with the same error on 3 runs → stop, write `## Builder notes`, hand back." Without this the agent burns the whole build limit (20 min in a night run).
- When the card adds a pure helper, say in Acceptance that the production code must call it (precheck C13 draft).
- Before handing a card over, grep `tests/` for every literal the card moves or rewrites; name any guard test that will see the change and say how it should be updated (`cuttlefish-pill-vs-tier4-card`: the replay-pill guard stopped a correct build).
- Test-only cards must include a mutation check (break the guarded line, confirm the new test fails, restore) and must say "do not change expected values to match what you see" (`voice-mock-budget-unit-test`, Attempt 1: vacuous test, `1/4` silently changed to `1/1`).
- A card that makes something focusable names the focus style and lists its stylesheet under `Allowed files` (the browser's default ring may be invisible).
- A mutation check must still compile: give a mutation that keeps every name in use, so `npm run test:one` can run it.
- A second attempt needs a new id: `fix-bug` stops when git history already has a `fix(<id>)` commit, so a card whose first attempt was committed and reverted becomes `<id>-2` and keeps its `Attempt 1` line.

Open cards are the folders next to this file; each card's own `Status:` line is the current state. Past batches and their card tables are in [`HISTORY.md`](./HISTORY.md).

## Local agent playbook (opencode + Qwen 3.6 35B via Ollama)
**Run a batch:** Use `/build-micro-batch` (Gate 1: *"Spec approved"*) → `/run-micro-batch` (Gate 2: *"Run the batch"*) to run approved `local-ok` cards (`< 2` local failures) in an isolated batch worktree (never in the main folder). Check live status any time with `/check-micro-batch`. Keep opencode config and commands frozen between runs you want to compare so Ollama's prompt cache hits.

**Escalate to a big model:** Cards marked `Suitability: needs bigger model` or with `≥ 2` local failures stay in `plans/fixes/micro/` and are swept in a batch with `/build --all-micro-issues` (or built individually via `/build <card>`).

**Measure (read-only):**
- `node $AGENT_HOME/agents/tools/ollama-run-stats.mjs --since "YYYY-MM-DD HH:MM" --until "…"` reads `journalctl -u ollama` and prints one line per session: requests, prompt tokens reused (%), prefill s, generation s.
- Per turn: copy `~/.local/share/opencode/opencode.db*` to a scratch folder and read only `session_message` (time created / firstToken / completed, tokens) and `session_part` (tool timings and status). Delete the copy after: the DB also holds credentials.
- Report waiting (created → first token), generating (minus tool time), tools, turns, and denied calls.

**Review:** Run `/check-micro-fixes <batch-record>` for local-agent batches (building and serving any visible cards on the reviewing agent's own port from `AGENTS.md`, never `8123`), or `/verify-build` for `/build --all-micro-issues` branches. Write the final review rows into each card before archiving.

**Baselines (2026-12-14):**

| Card | Wall | Turns | Waiting | Generating | Tools | Notes |
| :--- | --: | --: | --: | --: | --: | :--- |
| `replay-pill-top-clamp` | 673 s | 43 | 185 s | 417 s | 70 s | ~20 explore turns, re-read the same areas |
| `canvas-type-scale-guard` | 699 s | 35 | — | — | — | cold cache (0 %); 84 s wait after untrimmed `npm test` output; `build:tests` denied ×4 |
| `replay-badge-below-pill` | 553 s | 24 | 134 s | 369 s | 50 s | 89 % reused, 6 explore turns; `build:tests` still denied ×4 |

**Lessons:**
- Pipe every test or build command through `| tail -30`; full output costs a long prefill on the next turn.
- Opencode permission rules: the last matching rule wins. `npm run build *` also catches `npm run build:tests`, so add `"npm run build:tests*": "allow"` **after** the deny lines.
- Fail-first: every new assertion must fail on the unfixed code, and that run goes in the summary (often skipped: check it).
- Read once: cards state checked facts and exact `file:line` sites, so the agent shouldn't re-explore. Explore turns fell from ~20 to 6 once this was a rule.
- The trailer `Co-Authored-By: opencode (Qwen 3.6 35B Coding) <noreply@opencode.ai>` is often forgotten: check every commit.
- The first turn waits ~70 s (title call plus cold start, since `OLLAMA_NUM_PARALLEL=1`). Generation is ~15–25 tok/s, so long test files and multi-edit turns are now the main cost.

### Test skeleton
New card tests start from this (helpers from `test-helpers`):
```ts
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { repoRoot, scanSources } from './helpers/repo.js';
import { someExport } from '../ts/path/to/module.js';

describe('<card id>', () => {
  it('<behaviour>', () => {
    assert.equal(someExport(/* input */), /* expected */);
  });
  it('no copies left', () => {
    assert.deepEqual(scanSources('ts/render/episodes', '<needle>'), []); // throws if it scanned 0 files
  });
});
```
Run every new assertion on the unfixed code first and confirm each one fails.
