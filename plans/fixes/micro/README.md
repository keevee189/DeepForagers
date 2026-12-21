# Micro-Specs (`plans/fixes/micro/`)

A **micro-spec** is a one-page fix card, small and exact enough that a small local model (Qwen 3.6 35B via opencode) can build it alone, without needing the rest of the project in its head. It is a lean form of [`FIX_TEMPLATE.md`](../FIX_TEMPLATE.md): the same gates apply (*"Spec approved"* before code; *"Verified, archive the fix"* to archive), but the card spells out every file, test and command so nothing has to be guessed.

## Batch lifecycle & states
Cycle: `/build-batch` → **Gate 1:** *"Spec approved"* → **Gate 2:** *"Run the batch"* (or `/run-batch`) → `/check-fixes` → merge (Vijay). `/check-batch` shows read-only status at any point. All four skills take no arguments.
- **One active batch at a time.** Gate 1 and Gate 2 are separate explicit messages; approving a batch never starts it.
- **States** (`- **State:** <state>` in `plans/fixes/micro/batches/<YYYYMMDD>-<slug>.md`): `Draft`, `Ready`, `Running`, `Needs review`, `Reviewed`, `Archived` (final), `Cancelled` (final). Older batch files without `State` are history and count as final.
- **Tracking lines:** `- **Result:** <Passed | Failed> — <p> of <N> passed, <f> failed, <nr> not run` (empty until run ends), `- **Ran by:** <agent> (<user>)`, `- **Reviewed by:** <agent> (<user>)`.
- **Which copy counts:** unmerged `<batch>-review` branch if present; else unmerged `<batch>-batch` branch; else the daily branch.
- **Overrides global §6 spec-branch rule:** `/build-batch` writes cards and the batch file directly on the daily branch without a `-spec` branch; the `Draft` state serves that role (Vijay, 2026-12-21).

## Night runs (agreed 2026-12-20)
Local-ok cards are built overnight (about 8–10 pm to 8 am) and reviewed in Vijay's daytime.
- **Batches of 5** cards, run one after another (15–20 cards a night). `touch $AGENT_HOME/agents/tools/reports/STOP` ends the run after the current card (not in the worktree: that would make the tree dirty); a card cut short is marked *interrupted*, not failed.
- **Build:** the headless local agent (`fix-bug`) gets **20 min** per card and **one attempt** a night. On a pass it commits its own work and the runner moves on; on a fail the runner saves the diff as a patch, reverts, marks the card and moves on. No big model runs at night.
- **Precheck:** the local self-review gets **10 min** and is notes only: its flags go into the morning summary and never fail a card. A precheck timeout keeps the build commit and is listed as a tooling problem. Prechecks that run long (over ~5 min) are analysed and improved later.
- **Morning:** `/check-fixes` reviews every locally built card (a local pass can still FAIL there) and analyses every failure. Each failure gets one action, with the reason written on the card: (1) the big model fixes it, or (2) fix the process (card wording, precheck, tooling) and re-run on the small model the next night.
- **Two strikes:** after two failed attempts (local or `/check-fixes`, in any mix) the big model fixes the card on the same branch, updates the spec, and its review row uses `/check-code`.
- Big-model time (`/check-fixes`, analysis) never counts against the 20 or 10 minutes.
- Decision log: Vijay, 2026-12-20: "we can set "20 mins" as the upper bound per ticket. Fail once and you are done", "do them in batches of 5", "lets go with your 10 mins".

## Card format (`plans/fixes/micro/<id>/DESIGN.md`, under ~60 lines)

```markdown
# Micro-Spec: <Title> (`<id>`)
- **Status:** Exploring | Approved | Needs decision | Parked | Implemented
- **Suitability:** local-ok | needs bigger model — <one-line reason>
- **Track:** A (UI / Routing / State) | B (Visual / Simulation) | Test-only
- **Source:** where the finding came from (report path + item)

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

## Acceptance
Exact commands, all green: the targeted test, then `npm run typecheck && npm test` (`npm run build` is denied to the local agent; `/check-fixes` runs it on the batch tip).

## Out of scope
What not to touch, even if it looks related.

## Stop-and-ask triggers
Situations the card does not cover. Stop and report instead of guessing.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| `/check-fixes <batch>` (or `/check-code <base-branch> plans/fixes/micro/<id>` if built by a big model) | | | Reviewed sha; verdict; deferred |
| `/check-ui` | | | Batch run if visible, else `N/A — nothing shipped changed` |
```

**Review-born cards:** cards created from open Should-Fixes at archive time (`/ship-build` Mode A step 2) start as `Status: Exploring` and carry a `Source:` line (`<spec> /check-ui <date>`). `/check-weekly` lists `Exploring` cards older than 7 days for a fix-or-abandon call.

On *"Verified, archive the fix"* (or *"Verified, archive the batch"*), move the card to `plans/fixes/shipped/<id>/` (not a `micro/shipped/` folder): `tests/standards-sync.test.ts` checks every folder there for a final-`PASS` `/check-fixes` or `/check-code` row, so the Review record must be filled in first.

## Rules for the builder
1. **Batch branching (Vijay, 2026-12-20):** collect cards during the week. On run day, re-check and tag the qualifying cards against the **latest** daily branch (`micro-size` must pass there), cut one batch branch `<YYYYMMDD>-<slug>-batch` from that daily, build, update the cards, and merge back into the same daily. Never build fixes on, or keep them on, older daily branches. Benchmark replays on pinned old commits are throwaway and never merged. The batch branch lives in its own worktree via `/run-batch` (local agent), or is `<YYYYMMDD>-micro-escalated` via `/build --all-micro-issues` (big model), with one commit `fix(<id>): implemented` per card.
2. Write the failing test first, run it, confirm it fails for the stated reason.
3. Make the smallest change in **Allowed files** that turns it green. No refactors, no renames, no reformatting.
4. Run the Acceptance commands. All must pass. Run a single topic test quickly with `npm run test:one -- dist-test/tests/<file>.test.js` (or `npm run build:tests && node --test dist-test/tests/<file>.test.js`), reserving full `npm test` for final verification.
5. Commit locally as `fix(<id>): implemented`. Do not push. Review afterwards via `/check-fixes <batch>` (local-agent batches) or `/verify-build` (big-model cards), including `/check-ui` when shipped files changed.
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

**Checked, not trusted:** `/build-batch` and `/run-batch` run `micro-size` on every card before the batch starts and skip any card that fails, with the reason in the batch record. A card may carry `Budget override: <reason> (Vijay, <date>)` for deliberate experiments (for example calibration cards); the check then warns instead of skipping.

**Feedback loop:** when a card trips the night limits (not green in 20 min, or context past ~70k), the morning `/check-fixes` analysis adds one line under "Sizing misses" below: the card, what blew up (reads, thinking or edits), and which Budget item or red flag should have caught it. If none would have, add one.

**Sizing misses:**
- 2026-12-19 `ask-out-loud-hint-tests`: Write was ~400 lines (mock copied into 3 tests), 3 goals, 336-line read in a 1,935-line file. Caught now by Write (copies count), Goals, New test doubles and the "verbatim" red flag.
- 2026-12-20 `voice-mock-budget-unit-test` (attempt 1): fake-timer controller test with no shared helper; 67k context, vacuous test. Caught now by New test doubles.

**Card-writing rules for `local-ok` cards (from batch `20261219-micro-bench`):**
- Acceptance lists only commands the local agent may run: `npm run test:one -- dist-test/tests/<file>.test.js`, `npm run build:tests`, `node --test …`, `npm run typecheck`, `npm test`. Never `npm run build` (opencode denies it; check-fixes runs it on the batch tip). All three cards in that batch listed it and the builders hit 2–3 denials each.
- A test that needs a big mock (`dom`, hooks, fake timers) is not `local-ok` unless a shared helper already exists in `tests/helpers/` (e.g., import `tests/helpers/voiceDockHarness.ts` for voice-dock tests — never copy a harness verbatim; see Sizing). The local agent writes assertions, not harnesses. `ask-out-loud-hint-tests` timed out twice: Attempt 1 hand-built a reduced mock (constructor crashes); Attempt 2 copied the ~40-field literal into each test, which made every edit 2–11k tokens (one took 591 s) on a machine that generates at ~13 tok/s past 50k context.
- Add a retry stop to every card with more than one new test: "the same test fails with the same error on 3 runs → stop, write `## Builder notes`, hand back." The oc-card timeout is 40 minutes; without this the agent burns all of it.
- When the card adds a pure helper, say in Acceptance that the production code must call it (precheck C13 draft).
- Before handing a card over, grep `tests/` for every literal the card moves or rewrites; name any guard test that will see the change and say how it should be updated (`cuttlefish-pill-vs-tier4-card`: the replay-pill guard stopped a correct build).
- Test-only cards must include a mutation check (break the guarded line, confirm the new test fails, restore) and must say "do not change expected values to match what you see" (`voice-mock-budget-unit-test`, Attempt 1: vacuous test, `1/4` silently changed to `1/1`).
- A card that makes something focusable names the focus style and lists its stylesheet under `Allowed files` (the browser's default ring may be invisible).
- A mutation check must still compile: give a mutation that keeps every name in use, so `npm run test:one` can run it.

## Batch `20261221-micro-night-1` (cards re-checked 2026-12-21 at `2325ea7`)
**Result: 5 of 5 PASS, archived 2026-12-21** ([batch record](./batches/20261221-micro-night-1.md)).
All five pass `micro-size`, and each card's test was proven in a scratch copy (fails first or caught by its mutation check, then 582/582 green). Approved by Vijay, 2026-12-21: "Spec approved".

| # | Card | Shape | Visible |
| :-: | :--- | :--- | :--- |
| 1 | [`expressive-routes-6flag-comments`](../shipped/expressive-routes-6flag-comments/DESIGN.md) | 3 comments + scan test | no |
| 2 | [`real-speed-badge-test-scan-helper`](../shipped/real-speed-badge-test-scan-helper/DESIGN.md) | test-only rewrite | no |
| 3 | [`quick-tour-q-over-passport`](../shipped/quick-tour-q-over-passport/DESIGN.md) | one guard line + test | yes |
| 4 | [`quick-tour-stage-keyboard`](../shipped/quick-tour-stage-keyboard/DESIGN.md) | 3 attributes + key listener + test | yes |
| 5 | [`voice-mock-budget-unit-test-2`](../shipped/voice-mock-budget-unit-test-2/DESIGN.md) | test-only, attempt 2 | no |

Not in the batch: [`autoplay-unlock-skip-mute-click`](./autoplay-unlock-skip-mute-click/DESIGN.md) (needs decision: cannot be reproduced as written), [`quick-tour-overlay-guards`](./quick-tour-overlay-guards/DESIGN.md) and [`quick-tour-a11y-focus-trap`](./quick-tour-a11y-focus-trap/DESIGN.md) (bigger model: no shared DOM helper).

**Renaming for a second attempt:** `fix-bug` stops when git history already has a `fix(<id>)` commit, so a card whose first attempt was committed and reverted needs a new id (`<id>-2`) that keeps its `Attempt 1` line.

## Status (2026-12-19, re-checked at `8374bfb`)
Every open card was re-read against today's code after this week's file splits; paths and line numbers are current as of `8374bfb`. The dated tables below are the history.

**Ready for the local-agent benchmark (Approved, `local-ok`, refreshed):**

| Card | Shape | Comparable Dec 14 baseline |
| :--- | :--- | :--- |
| [`passport-live-resize-reflow`](../shipped/passport-live-resize-reflow/DESIGN.md) | pure helper + one listener + test | `replay-badge-below-pill` (553 s) |
| [`story-title-gap`](../shipped/story-title-gap/DESIGN.md) | one CSS line + source-assertion test | `canvas-type-scale-guard` (699 s, cold cache) |
| [`ask-out-loud-hint-tests`](../shipped/ask-out-loud-hint-tests/DESIGN.md) | 2-line fix + several harness tests | none (largest card) |

**Need Vijay's *"Spec approved"* (Exploring, `local-ok`):**

| Card | Shape | Comparable baseline |
| :--- | :--- | :--- |
| [`real-speed-badge-clear-telemetry`](../shipped/real-speed-badge-clear-telemetry/DESIGN.md) | shared helper + 4 call sites + test (redrafted as local-ok) | `replay-pill-top-clamp` (673 s) |
| [`narwhal-tusk-tap-prey`](../shipped/narwhal-tusk-tap-prey/DESIGN.md) | predicate + gate + 3 copy branches + catalog refresh (new) | none |
| [`cuttlefish-pill-vs-tier4-card`](../shipped/cuttlefish-pill-vs-tier4-card/DESIGN.md) | pure helper + one call + test; **also needs the option pick** (1 = shorter phone label, default) | `replay-badge-below-pill` |
| [`voice-mock-budget-unit-test-2`](../shipped/voice-mock-budget-unit-test-2/DESIGN.md) | one unit test (carded from `quiz-shuffle-voice-hygiene` review) | none |

**Needs a decision or a bigger model (not for the benchmark):**
- [`barreleye-lens-compact`](./barreleye-lens-compact/DESIGN.md): **Needs decision.** Still reproduces at 390×844, but `r = 56` would clip the inset's own labels and probably not clear the dome label. Options in the card (recommended: move the inset above the Story Dock on phones).
- [`barreleye-dome-label-clearance`](./barreleye-dome-label-clearance/DESIGN.md): needs bigger model; paths refreshed; waits on the lens decision.
- [`depth25d-all-chapters-test`](./depth25d-all-chapters-test/DESIGN.md) (new): widening the 2.5D test to all 4 chapters exposes a real `orca_wave_wash` chapter 4 seek drift (+13 px); cause not traced.

**Archived 2026-12-20** to `plans/fixes/shipped/`: passport-live-resize-reflow, story-title-gap, ask-out-loud-hint-tests, real-speed-badge-clear-telemetry, cuttlefish-pill-vs-tier4-card, narwhal-tusk-tap-prey. New card from the archive Should-Fix: [`real-speed-badge-test-scan-helper`](../shipped/real-speed-badge-test-scan-helper/DESIGN.md) (Exploring, local-ok).

**Built but never closed out:**
- Dec 14 afternoon batch, built by opencode, **never reviewed** with `/check-fixes`: `test-helpers` (`8891f2b`), `font-floor-iguana-thermometer` (`96c2b01`, `1054b1d`), `font-floor-mantis-phase-badge` (`416d4fd`, `6edd5a4`), `font-floor-manta-lens-caption` (`f88251e`), `font-floor-manta-card-labels` (`bc7dd82`), `font-floor-ray-card-labels` (`b4bd332`, code already fixed), `font-floor-dolphin-card-labels` (`1d0cb5c`). The new font sizes are in today's code (no 8.6 / 8.8 / 9.6 px left in `ts/render/`).
- Built and reviewed `PASS`, not archived: `replay-pill-top-clamp`, `replay-badge-below-pill`, `canvas-type-scale-guard`, `field-guide-hunter-tag`, `bluefin-waterline-pill-clearance`.

## Index (2026-12-14, cut from `20261214` @ `77013ac`)

| # | Id | Goal | Status | Suitability |
| :-: | :--- | :--- | :--- | :--- |
| 2 | [`replay-pill-top-clamp`](./replay-pill-top-clamp/DESIGN.md) | Replay pills clear the mobile telemetry bar | Implemented (`0ff33e6`, `19cb474`, `4130008`); review PASS | local-ok |
| 4 | [`field-guide-hunter-tag`](./field-guide-hunter-tag/DESIGN.md) | Field Guide names the diver that really hunts a prey | Implemented (`4c3bae1`) | local-ok |
| 5 | [`bluefin-waterline-pill-clearance`](./bluefin-waterline-pill-clearance/DESIGN.md) | Bluefin X-ray pills stay off the wave crest | Implemented (`859a682`) | needs bigger model |
| 8 | [`canvas-type-scale-guard`](./canvas-type-scale-guard/DESIGN.md) | Test that flags canvas font sizes off the scale | Implemented (`5903d33`) | local-ok |
| 9 | [`replay-badge-below-pill`](./replay-badge-below-pill/DESIGN.md) | Replay-time badges stack below the replay pill on phones (review Must-Fix) | Implemented (`4130008`); review PASS | local-ok |
| 10 | [`cuttlefish-pill-vs-tier4-card`](../shipped/cuttlefish-pill-vs-tier4-card/DESIGN.md) | Cuttlefish replay pill clears its Tier 4 card on phones | Exploring | needs bigger model |
| 11 | [`real-speed-badge-clear-telemetry`](../shipped/real-speed-badge-clear-telemetry/DESIGN.md) | 1.0× REAL SPEED badges clear the phone telemetry bar | Exploring | needs bigger model |

### Afternoon batch (2026-12-14, cut from `20261214-micro-specs` @ `19cb474`)
The 6 `font-floor-*` cards are deliberately the same shape (one font string + one baseline entry), so they double as a fair test of local-agent KV caching. They depend on `canvas-type-scale-guard` landing first.

| Id | Goal | Status | Suitability |
| :--- | :--- | :--- | :--- |
| [`test-helpers`](./test-helpers/DESIGN.md) | Shared `repoRoot()` / `scanSources()` for tests; run this first | Approved | local-ok |
| [`font-floor-iguana-thermometer`](./font-floor-iguana-thermometer/DESIGN.md) | `TURN BACK` 9 → 9.5 px | Approved | local-ok |
| [`font-floor-mantis-phase-badge`](./font-floor-mantis-phase-badge/DESIGN.md) | Mantis phase badge 9.2 → 9.5 px | Approved | local-ok |
| [`font-floor-manta-lens-caption`](./font-floor-manta-lens-caption/DESIGN.md) | Manta lens caption 9.6 → 9.5 px | Approved | local-ok |
| [`font-floor-manta-card-labels`](./font-floor-manta-card-labels/DESIGN.md) | Manta card labels 8.8 → 9.5 px | Approved | local-ok |
| [`font-floor-ray-card-labels`](./font-floor-ray-card-labels/DESIGN.md) | Electric ray card labels 8.6 → 9.5 px | Approved | local-ok |
| [`font-floor-dolphin-card-labels`](./font-floor-dolphin-card-labels/DESIGN.md) | Dolphin card keys (+ hidden mobile value) 9 → 9.5 px | Approved | local-ok |
| [`barreleye-lens-compact`](./barreleye-lens-compact/DESIGN.md) | Emerald Lens inset r 74 → 56 on phones | Approved | local-ok |
| [`barreleye-dome-label-clearance`](./barreleye-dome-label-clearance/DESIGN.md) | Gimbal badge clears `FLUID SHIELD DOME` | Approved | needs bigger model |

### 2026-12-16 (cut from `20261216` @ `2774d02`)

| Id | Goal | Status | Suitability |
| :--- | :--- | :--- | :--- |
| [`ask-out-loud-hint-tests`](../shipped/ask-out-loud-hint-tests/DESIGN.md) | Per-episode Kame hold-hint tests, remove dead `holdHintShown` key, clear active bubble in `resetTrip()` | Approved | local-ok |
| [`story-title-gap`](../shipped/story-title-gap/DESIGN.md) | Consistent `6px` gap between `.story-title` and `.story-text` | Approved | local-ok |

### 2026-12-18 (cut from `20261218`)

| Id | Goal | Status | Suitability |
| :--- | :--- | :--- | :--- |
| [`quiz-title-phone-clip`](../abandoned/quiz-title-phone-clip/DESIGN.md) | Quiz modal title never slides under the `1 / 10` · Score pills | Abandoned: duplicate of [`quiz-shuffle-voice-hygiene`](../quiz-shuffle-voice-hygiene/DESIGN.md) F5 | — |
| [`passport-live-resize-reflow`](../shipped/passport-live-resize-reflow/DESIGN.md) | Re-render Passport modal when `window.innerWidth` crosses `640px` while open | Approved | local-ok |

Recommended order: `test-helpers` → the 6 `font-floor-*` (`canvas-type-scale-guard` landed in `5903d33`) → `barreleye-lens-compact`. Then [`dedupe-render-chrome`](../dedupe-render-chrome/DESIGN.md), a full fix spec for Claude or Gemini Neon, not a micro card; it lands before `split-giant-files`.

## Local agent playbook (opencode + Qwen 3.6 35B via Ollama)
**Run a batch:** Use `/build-batch` (Gate 1: *"Spec approved"*) → `/run-batch` (Gate 2: *"Run the batch"*) to run approved `local-ok` cards (`< 2` local failures) in an isolated batch worktree (never in the main folder). Check live status any time with `/check-batch`. Keep opencode config and commands frozen between runs you want to compare so Ollama's prompt cache hits.

**Escalate to a big model:** Cards marked `Suitability: needs bigger model` or with `≥ 2` local failures stay in `plans/fixes/micro/` and are swept in a batch with `/build --all-micro-issues` (or built individually via `/build <card>`).

**Measure (read-only):**
- `node /data/agent-home/tools/ollama-run-stats.mjs --since "YYYY-MM-DD HH:MM" --until "…"` reads `journalctl -u ollama` and prints one line per session: requests, prompt tokens reused (%), prefill s, generation s.
- Per turn: copy `~/.local/share/opencode/opencode.db*` to a scratch folder and read only `session_message` (time created / firstToken / completed, tokens) and `session_part` (tool timings and status). Delete the copy after: the DB also holds credentials.
- Report waiting (created → first token), generating (minus tool time), tools, turns, and denied calls.

**Review:** Run `/check-fixes <batch-record>` for local-agent batches (building and serving any visible cards on the reviewing agent's own port from `AGENTS.md`, never `8123`), or `/verify-build` for `/build --all-micro-issues` branches. Write the final review rows into each card before archiving.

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

Candidates checked and found already fixed on `20261214` (no card):
- **1. Atlas legend counts:** `#atlas-legend-divers` / `#atlas-legend-episodes` are now set from the live entries in `_syncTotalCountLabels()` (`ts/ui/controllers.ts:2891`), added in `b28ce8f`.
- **3. Atlas ↑/↓ sideways jump:** `findNextAtlasTarget` (`ts/atlasMap.ts:1376`) caps the fallback at `perp <= 2.5 * along`, with the Bluefin → Electric Ray regression test in `tests/atlasMap.test.ts`; shipped in `6d244c8`.
- **6. Humboldt ch3 card over halo:** `humboldtCardRect` (`ts/episodes.ts:10550`) now docks the phone card top-left; test `P.ui2` in `tests/simulation.test.ts` checks it clears the halo in all 4 chapters (`c3bd3be`).
- **7. 2.5D test only checks brinicle:** `All episodes 2.5D parity & seek determinism` (`tests/depth25d.test.ts:321`) now walks every `EPISODE_CATALOG` entry with its own spotlight keys (`00f9e81`). It still only checks Ch 2 keys; extending it to all 4 chapters is an optional follow-up.
