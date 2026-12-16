# Fix Spec: Commit-to-Plan, Interactive Guardrail & Observed Test Summary for `check-ui` (`check-skills-update`)

> **How to use:** Active process/tooling spec (`Status: Approved`). Keep in `plans/fixes/check-skills-update/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/check-skills-update/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-16 | User: *"fix spec approved."* (scope: `check-ui`; `check-weekly` deferred) |
| 2a — Build & Polish | Done | 2026-12-16 | Updated `$AGENT_HOME/agents/skills/check-ui/SKILL.md` and `AGENTS.md`; 510/510 tests pass (non-UI fix, proceeding straight to 2b) |
| 2b — Checkpoint & Review | In Progress | 2026-12-16 | Commit (`fix(check-skills-update): implemented`): `3d2e5bd`; resolving `/check-code` Must-Fix #1 + Should-Fix #1–3 |
| Archived | Pending | | |

- **Track:** `Process / Tooling` (Track A & Track B both `N/A` — see §3)
- **Governing standards (if Track B):** N/A — shared review-skill and process-doc update only (no rendered app behavior or shipped client bundle changes).
- **Coordination notes:**
  - **Scope:** Restricted to `check-ui` for now. `check-weekly` will adopt the validated pattern in a follow-up once `check-ui` has been exercised.
  - **Orthogonal to `plans/fixes/micro-issues/DESIGN.md`:** `micro-issues` plans to append a `## Non-Blocking Candidates` footer to `skills/check-ui/SKILL.md`. This spec modifies Arguments, Pre-flight / Test Plan Gate, Execution truthfulness rules, and the top-of-report Test Status Summary, leaving the footer area untouched so both compose cleanly.
  - **`AGENT_HOME`:** Shared skills live strictly at `$AGENT_HOME/agents/skills/check-ui/SKILL.md` (never hardcode a host-specific path; if `AGENT_HOME` is unset at edit time, stop and ask the user to set it).

## 1. Problem & Root Cause
Today, `$AGENT_HOME/agents/skills/check-ui/SKILL.md` launches directly from pre-flight + fresh build into a browser walk (*"From `DESIGN.md`, list what should be seen and done, then check each item"*). Four problems show up in practice:

1. **Opaque browser runs:** During a multi-minute browser walk, the user sees the agent clicking pages, opening modals, or running scripts without knowing *which* feature or test objective each step belongs to.
2. **Silent test omissions:** Without an explicit upfront list of planned tests paired with a mandatory end-of-run status row for each test, long browser runs quietly drop checks (mobile `390×844`, keyboard/`Esc` parity, audio metering, or comparison smoothness samples).
3. **False `PASS` pressure:** Without an explicit requirement to record direct observed evidence per test and explicit guidance that `FAIL` and `BLOCKED` are valid, honest outcomes, agents feel implicit pressure to report green rows even when a check failed or could not be observed in the test environment.
4. **No interactive vs. automation switch:** There is no `--interactive=true|false` flag to pause for human review/guardrails by default while allowing unattended scripts or batch runners to run non-interactively.

## 2. Proposed Fix & Files Touched

### Design Principles (Settled in Ideation, 2026-12-16)
- **Agent owns the QA plan:** The user is not designing the test suite. The agent reads `DESIGN.md`, `REQUIREMENTS.md`, `rules/standards/*.md`, `text-review.md`, and the skill's 8 test objectives, and independently decides what features are in scope (**List 1**) and what UI tests are needed to verify them (**List 2**).
- **Interactive pause = visibility & optional guardrail:** In interactive mode (`--interactive=true`, default), the agent prints List 1 and List 2 and pauses before building or opening the browser so the user can see the plan and optionally steer or trim it (or simply say *"go"*). In non-interactive mode (`--interactive=false` / `--no-interactive`), the agent still prints List 1 and List 2 so automation logs stay self-explanatory, then proceeds immediately.
- **No tunnel vision during execution:** The approved test list is a committed floor, not blinders. If the agent observes an unexpected visual, layout, audio, or console anomaly mid-run, it remains fully in charge to investigate and append a discovered test row (`T<n+1> (discovered during T<k>)`) to the final summary.
- **Truthful observation eliminates false reporting:** `check-ui` is read-only — honest `FAIL` and `BLOCKED` results are successful reviews, never agent failures. Every row in the final summary must cite brief direct **Observed** evidence; no evidence, no `PASS`.
  - **`PASS`**: Ran and directly observed meeting the spec/standard (non-blocking Should-Fix / Nice-to-have notes stay `PASS` with `(Should-Fix: …)` in Observed and still appear under Should-Fix).
  - **`FAIL`**: Ran and directly observed a Must-Fix defect — the app didn't work, couldn't complete the flow, errored, or violated the spec/standard (even if it cannot be worked around). Never downgrade an app failure to `BLOCKED` or rationalize it into `PASS`.
  - **`BLOCKED`**: Could not be executed or observed due to test-environment or sensor limits (e.g., rig-throttled rAF confirmed by comparison sample, browser sandbox/hardware restriction). Never mark as `PASS`; state the exact blocker for the user. Ear-only subjective checks stay in *"Listen checks for you"* rather than a blocking gate. **Verdict rule:** `PASS` requires zero Must-Fix **and** zero `BLOCKED` core feature or Must-Fix repro tests (expected sensor-only `BLOCKED` rows like rig-throttled rAF may still `PASS` if explicitly noted in the review row; any `BLOCKED` core feature or repro test prevents an unqualified `PASS` and is handed to the user with manual repro steps).

### A. In `$AGENT_HOME/agents/skills/check-ui/SKILL.md`

1. **Arguments:**
   - Keep existing positional args for Feature mode (`<feature-folder> <base-branch> <live-url>`), Merge mode (`--merge <base-branch> <live-url>`), and Re-check mode.
   - Add optional flag **`--interactive=true|false`** (default **`true`**; also accept `--no-interactive` as shorthand for `--interactive=false`), accepted anywhere in the invocation so positional arguments never shift.

2. **Pre-flight + Commit-to-Plan Gate (reordered so build & browser happen *after* approval):**
   - **Pre-flight (fast, diff-blind):**
     1. Clean tree (`git status --porcelain`) & record `git rev-parse --short HEAD`.
     2. Branch matches feature (names only, never content) — if no shipped file changed, report `"N/A — nothing shipped changed"` and stop.
     3. Check that browser automation is available (stop early if none) and read `DESIGN.md`, `REQUIREMENTS.md` (plus `<feature-folder>/REQUIREMENTS.md` if present), `rules/standards/*.md`, and `text-review.md` (if present) for behavior only (stay strictly diff-blind).
   - **Test Plan (agent-owned — printed in BOTH interactive and non-interactive modes):**
     - State explicitly that the agent owns the test design from the spec docs and the 8 test objectives (Built to spec, Layout & rendering, 60 Hz Smoothness & performance, Errors, Controls parity, Metered sound, On-screen science & copy, Regression smoke pass) — never ask the user to invent tests.
     - **Paragraph 1 — Features under test (List 1, numbered list, one feature per line):** `1.`, `2.`, … (referred to as `F1`, `F2`, …) summarizing every user-visible feature/behavior in scope from `DESIGN.md` (in `--merge` mode: one per merged feature + shared integration seams; in Re-check mode: only previously failed features/Must-Fix items).
     - **Paragraph 2 — Planned UI tests (List 2, numbered list, referencing List 1 at the end of each line):** Compact, scenario-level list (`T1`, `T2`, …, typically ~6–15 concrete tests rather than micro-assertions), tagging viewport or heavy sampling inline where helpful (e.g., `(1280×800 + 390×844)`, `(60 Hz rAF)`, `(Audio meter)`), and ending every line with its Feature ID(s) from List 1 — e.g., `[F1, F2]` or `[Smoke / Baseline]` for shared checks (continuous console/network errors, comparison smoothness sample, regression smoke).
   - **Interactive Approval Gate:**
     - If `--interactive=true` (default): **stop and wait for user approval** (user may say *"go"* or adjust/drop/add items) before building or opening the browser.
     - If `--interactive=false` (or `--no-interactive`): proceed immediately after printing List 1 and List 2.
   - **Fresh build & hard reload (moved immediately after approval):**
     - Run the project's build command (`npm run build`), then load `<live-url>` with a hard reload so no stale bundle or service-worker cache is served. Stop if `<live-url>` fails to load.

3. **Walk the feature (truthfulness & full agency):**
   - Execute every approved `T#` across `1280×800` and `390×844` (touch) against the existing 8 objectives (all 8 preserved unchanged).
   - Add explicit **Execution & Truthfulness** rules:
     - **Full agency, no tunnel vision:** If you observe an unexpected symptom while running `T<k>`, investigate it and add a discovered test row (`T<n+1> (discovered during T<k>)`) to the final summary.
     - **Report only what you directly observed:** Never infer `PASS` from `DESIGN.md` or another state.
     - **Honest `FAIL` / `BLOCKED` is expected:** `check-ui` is read-only — if something doesn't work or cannot be observed/verified here, reporting `FAIL` or `BLOCKED` is the right outcome, never an agent failure. Do not rationalize failures into `PASS`, and do not mislabel an app breakage as `BLOCKED`.

4. **End-of-Run Test Status Summary (top of Report format):**
   - Add a mandatory **Test Status Summary** table at the top of the report (before Must-Fix / Should-Fix / Nice-to-have findings and Verdict) with one row per approved `T#` (none silently omitted) plus any discovered `T<n+1>` rows:
     ```markdown
     | Test ID | Test | Feature | Status | Observed |
     | :--- | :--- | :--- | :--- | :--- |
     | T1 | ... | F1 | PASS / FAIL / BLOCKED | <concise direct observation / evidence> |
     ```
   - Keep existing Findings tiers, Smoothness & Audio tables, *"Listen checks for you"*, Verdict (`PASS` / `PASS AFTER FIXES` / `FAIL`), and ready-to-paste `DESIGN.md` review row intact, adding the explicit `BLOCKED` verdict rule: `PASS` requires zero Must-Fix **and** zero `BLOCKED` core feature or Must-Fix repro tests (expected sensor-only limits like rig-throttled rAF may still `PASS` if noted in the review row; ear-only checks stay in *"Listen checks for you"*; any `BLOCKED` core feature or repro test is handed to the user instead of emitting `PASS`).

5. **Re-check mode & Merge mode alignment:**
   - State explicitly in both **Re-check mode** and **Merge mode** that they follow the exact same **List 1 → List 2 → `[--interactive gate]` → Fresh build & walk → Test Status Summary** flow (including re-reading any updated spec/copy docs in Re-check pre-flight, and refusing to count a `BLOCKED` Must-Fix repro as verified/`PASS`):
     - **Re-check mode:** List 1 = previously failed features/Must-Fix items; List 2 = each Must-Fix repro test (`[F#]`) + regression smoke pass (`[Smoke / Baseline]`).
     - **Merge mode:** List 1 = each merged feature (found by changed `DESIGN.md` names) + cross-feature integration seams; List 2 = smoke pass (`[Smoke / Baseline]`) + per-feature walk/smoothness/audio tests + seam tests (`[F#]`).

#### Draft Wording for the New/Updated Sections in `skills/check-ui/SKILL.md`

```markdown
Arguments, in order: `<feature-folder>` (e.g. `plans/episodes/<slug>`, `plans/features/<id>` or `plans/fixes/<id>`; archived ones sit in a `shipped/` subfolder of each), `<base-branch>`, `<live-url>`. Optional flag anywhere in the arguments (without shifting positional order): `--interactive=true|false` (default `true`; `--no-interactive` is shorthand for `--interactive=false`). Refer to positional arguments by name (agents number placeholders differently, so this skill uses none).
```

```markdown
**Pre-flight (stop and ask the user if any step fails):**
1. **Clean tree:** `git status --porcelain`. If dirty, warn and stop unless the user gives an explicit thumbs-up, because the live app would not match a commit. Record `git rev-parse --short HEAD`.
2. **Branch matches the feature (names only, never content).** Let `<slug>` be the last part of `<feature-folder>`. Report only pass/fail for each:
   - the feature folder changed on this branch: `<feature-folder>/DESIGN.md` appears in `git diff --name-only <base-branch>...HEAD`;
   - the commits are about this feature: `<slug>` appears in `git log --format=%s <base-branch>..HEAD`;
   - something shipped changed: at least one path in that name list is a file that ships to users (app code, HTML, CSS, audio, assets), not only plans, docs or tests. If none did, report "N/A — nothing shipped changed" and stop; that is a valid result.
3. **Browser & spec docs:** Confirm browser automation is available (a built-in browser pane, browser extension, Playwright or similar — if none is available, stop and say so rather than reviewing from documents alone), then read `DESIGN.md`, `REQUIREMENTS.md` (plus `<feature-folder>/REQUIREMENTS.md` if present), `rules/standards/*.md`, and `<feature-folder>/text-review.md` (if present) for behavior only — stay strictly diff-blind.

**Commit to the Test Plan (always printed — before building or opening the browser):**
You own the QA plan. Using the spec docs and the 8 test objectives below, independently decide what features are in scope and what UI tests are needed to verify them thoroughly — never ask the user to invent tests for you. Output two concise lists before running any build or browser step:
1. **Features under test (List 1):** A numbered list (`1.`, `2.`, …, referenced as `F1`, `F2`, …), one user-visible feature or behavior per line.
2. **Planned UI tests (List 2):** A compact, scenario-level numbered list (`T1`, `T2`, …, typically ~6–15 tests covering both viewports, key flows, smoothness, metered audio, science/copy, errors, and regression smoke). Tag viewport or heavy sampling inline where helpful (e.g. `(1280×800 + 390×844)`, `(60 Hz rAF)`, `(Audio meter)`), and end every line with its Feature ID(s) from List 1 — e.g. `[F1, F2]` or `[Smoke / Baseline]`.

- **Interactive gate (`--interactive=true`, default):** Stop after printing both lists and wait for the user's approval. The user may simply say *"go"* or adjust scope/tests before you spend build or browser time.
- **Non-interactive (`--interactive=false` / `--no-interactive`):** Print both lists so automation logs stay self-explanatory, then proceed immediately without waiting.

**Fresh build & load (right after approval):**
Run the project's build command (as documented in its `README.md` / `package.json`, e.g. `npm run build`), then load `<live-url>` with a hard reload so no stale bundle or service-worker cache is served. If `<live-url>` is a deployed URL you cannot rebuild, say so and record which build or version it reports. If `<live-url>` does not load, stop.
```

```markdown
**Execution & truthfulness rules (apply throughout the walk):**
- **Full agency, no tunnel vision:** Your committed test list is a floor, not blinders. If you spot an unexpected visual, layout, audio, or console anomaly while running `T<k>`, investigate it and add a discovered test row (`T<n+1> (discovered during T<k>)`) to the final summary.
- **Observe truthfully — no evidence, no `PASS`:** Report only what you directly observed in the live app (screenshots, DOM/console checks, rAF/audio meter output). Never infer `PASS` from `DESIGN.md` or another state.
- **Honest `FAIL` and `BLOCKED` are good outcomes, not agent failures:** This review is read-only; your job is accurate diagnosis, never turning rows green.
  - **`PASS`:** Ran and directly observed meeting the spec/standard (non-blocking Should-Fix / Nice-to-have notes stay `PASS` with `(Should-Fix: …)` in Observed).
  - **`FAIL`:** Ran and directly observed a Must-Fix defect — the app didn't work, couldn't complete the flow, errored, or violated the spec/standard (even if it cannot be worked around). Never downgrade an app failure to `BLOCKED` or rationalize it into `PASS`.
  - **`BLOCKED`:** Could not be executed or observed due to test-environment or sensor limits (e.g. rig-throttled rAF confirmed by the comparison sample, browser sandbox/hardware restriction). Never mark as `PASS`; state the exact blocker transparently for the user. Ear-only subjective cues stay in *"Listen checks for you"* (Objective 6) rather than a blocking gate.
```

```markdown
**Report format (shared with `check-code`, with `check-ui` Test Status Summary first):**
Start the report with a **Test Status Summary** containing one row for every approved `T#` (none silently omitted) plus any discovered `T<n+1>` rows:
`| Test ID | Test | Feature | Status | Observed |`
Status is strictly `PASS`, `FAIL`, or `BLOCKED`, and `Observed` states concise direct evidence (or the exact failure/blocker).

Then list findings by tier:
- **Must-Fix:** ...

End with a **Verdict** line:
- `PASS` — zero Must-Fix and zero `BLOCKED` core feature or Must-Fix repro tests (expected sensor-only limits such as rig-throttled rAF may still `PASS` if explicitly noted in the review row, e.g. `blocked: T5 (rig-throttled rAF)`).
- If any **core feature** or **Must-Fix repro** test is `BLOCKED`, do **not** emit an unqualified `PASS`: stop and hand each unverified `BLOCKED` test to the user (with the exact blocker and manual repro steps) to resolve the environment limit or verify/accept manually.
```

### B. In `DeepForagers` (this repo)
1. **`plans/fixes/check-skills-update/DESIGN.md`** (this spec).
2. **`AGENTS.md`:** Add a brief parenthetical note where `/check-ui` is described under the Archival Gate noting that `/check-ui` publishes its feature & test plan and pauses for approval by default (`--interactive=true`; pass `--interactive=false` for non-interactive scripts). Keep all existing invocation examples and `tests/standards-sync.test.ts` invariants intact.
3. **`.gitignore`:** Add `.gemini/worktrees/` (mirroring `.claude/worktrees/`, requested by user when creating this branch's worktree; commit `0501522`).

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
`N/A — process/tooling skill and documentation fix only; no app UI, routing, or runtime state is modified.`

### Track B — Visual, Simulation & Standards Retrofit
`N/A — no visual rendering, simulation, audio, or science claims are modified.`

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | Pass (510 / 510) | 2026-12-16 | All 79 suites pass, including `tests/standards-sync.test.ts` (8/8) |
| Verify skill file & symlinks (`check-ui/SKILL.md` readable via Antigravity & Claude paths) | Pass | 2026-12-16 | Verified via `~/.gemini/config/skills/check-ui/SKILL.md` → `$AGENT_HOME/agents/skills/check-ui/SKILL.md` (106 lines; orthogonal to `micro-issues` footer) |
| Live browser check (`1280×800` & `390×844`) | N/A — nothing shipped changed | | Process/tooling & docs only |
| Local checkpoint commit (`fix(check-skills-update): implemented`) | Done | 2026-12-16 | `3d2e5bd` (clean git tree before review) |
| `/check-code 20261216 plans/fixes/check-skills-update` | PASS AFTER FIXES | 2026-12-16 | Reviewed `3d2e5bd`; Must-Fix: 1 (`BLOCKED` vs `Verdict: PASS` contract in `check-ui/SKILL.md` & `DESIGN.md`); deferred: none |
| `/check-ui plans/fixes/check-skills-update 20261216 <url>` | N/A — nothing shipped changed | | Process/tooling & docs only |
