# Fix Spec: Agent-Owned Review Plans, Truthful Evidence & Status Summaries for `check-ui`, `check-code`, and `check-feature` (`check-skills-update`)

> **How to use:** Active process/tooling spec (`Status: Implemented` — awaiting explicit archival). Keep in `plans/fixes/check-skills-update/` until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/check-skills-update/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec (`check-ui`) | Approved | 2026-12-16 | User: *"fix spec approved."* (initial scope: `check-ui`; `check-weekly` deferred) |
| 2a/2b (`check-ui`) | Done | 2026-12-16 | Updated `$AGENT_HOME/agents/skills/check-ui/SKILL.md` + `AGENTS.md`; `3d2e5bd` → `732d4de`; `/check-code` `PASS` |
| Fix Spec (`check-code` addition) | Approved | 2026-12-16 | User: *"looks good. fix spec approved."* |
| 2a/2b (`check-code` + `BLOCKED` verdict) | Done | 2026-12-16 | Updated `$AGENT_HOME/agents/skills/check-code/SKILL.md` + `check-ui/SKILL.md`; `da4662c` → `460d817`; `/check-code` `PASS` |
| Fix Spec (`check-feature` addition) | Approved | 2026-12-16 | User: *"fix spec approved."* |
| 2a — Build & Polish (`check-feature`) | Done | 2026-12-16 | Updated `$AGENT_HOME/agents/skills/check-feature/SKILL.md` (102 lines); `standards-sync` 8/8 pass (510/510 suite green) |
| 2b — Checkpoint & Review (final) | Done | 2026-12-16 | Commit `c192cef` (all 3 skills: `check-ui`, `check-code`, `check-feature`); `/check-code` `PASS`; `/check-ui` `N/A — nothing shipped changed` |
| Archived | Pending | | |

- **Track:** `Process / Tooling` (Track A & Track B both `N/A` — see §3)
- **Governing standards (if Track B):** N/A — shared review-skill and process-doc update only (no rendered app behavior or shipped client bundle changes).
- **Coordination notes:**
  - **Scope:** Covers the core review triumvirate (`check-ui`, `check-code`, `check-feature`). `check-weekly` will adopt the validated pattern in a follow-up once exercised.
  - **Orthogonal to `plans/fixes/micro-issues/DESIGN.md`:** `micro-issues` plans to append a `## Non-Blocking Candidates` footer to `check-code/SKILL.md`, `check-ui/SKILL.md`, and `check-feature/SKILL.md`. This spec modifies Arguments/Pre-flight/Plan Gate, Execution truthfulness rules, and top-of-report summaries/verdicts, leaving the footer area untouched so both compose cleanly.
  - **`AGENT_HOME`:** Shared skills live strictly at `$AGENT_HOME/agents/skills/{check-ui,check-code,check-feature}/SKILL.md` (never hardcode a host-specific path; if `AGENT_HOME` is unset at edit time, stop and ask the user to set it).

## 1. Problem & Root Cause
1. **`check-ui/SKILL.md`:** Previously launched directly from pre-flight + fresh build into a browser walk (*"From `DESIGN.md`, list what should be seen and done, then check each item"*), leading to opaque multi-minute runs, silent test omissions, false `PASS` pressure, and no `--interactive=true|false` toggle for scripts.
2. **`check-code/SKILL.md`:** Previously jumped straight into Findings and `Verdict` without listing scoped requirements, chosen code checks, `file:line` evidence per check, explicit agent-ownership/truthfulness rules, or an explicit `BLOCKED` verdict.
3. **`check-feature/SKILL.md`:** Already builds a Requirement list (`R1..Rn`) and Confirm gate in Phase 0, and references `check-ui` (Phase 1) and `check-code` (Phase 2) — leaving 5 gaps now that `check-ui` and `check-code` are updated:
   - **Double-pause collision:** Phase 1 invokes `check-ui/SKILL.md` by reference, which now pauses on `--interactive=true` — causing a redundant second interactive pause after Phase 0 #5 unless Phase 0 #5 is declared the single gate.
   - **No Planned Tests/Checks (List 2) or `--interactive=true|false` flag:** Phase 0 #5 shows requirements and footprint, but not the concrete UI tests (`T1..Tm`) and code/drift checks (`C1..Ck`) tagged with `[R#]` before running, and has no `--interactive=false` flag for unattended runs.
   - **Build & test/smoke before approval:** Phase 0 #1 runs the fresh build and test/smoke suite *before* the Confirm gate, wasting time if the user steers or narrows scope.
   - **Missing explicit ownership, truthfulness & `BLOCKED` verdict:** Phase 1 allows time-boxed `unchecked` items and browser limits, yet Phase 4 Verdict still defines `PASS` solely as `no Must-Fix` (missing the explicit 4th `BLOCKED` verdict), and Phase 2's Spec Trace status list (`built / partial / missing / changed`) has no `blocked` / `unchecked` states.
   - **Re-check mode omits List 1/List 2, `--interactive`, and `BLOCKED` verdict guards.**

## 2. Proposed Fix & Files Touched

### Design Principles (Settled in Ideation, 2026-12-16)
- **Agent owns the QA plan:** The user is not designing the test suite. The agent reads `DESIGN.md`, `REQUIREMENTS.md`, `rules/standards/*.md`, `text-review.md`, and the skill's 8 test objectives, and independently decides what features are in scope (**List 1**) and what UI tests are needed to verify them (**List 2**).
- **Interactive pause = visibility & optional guardrail:** In interactive mode (`--interactive=true`, default), the agent prints List 1 and List 2 and pauses before building or opening the browser so the user can see the plan and optionally steer or trim it (or simply say *"go"*). In non-interactive mode (`--interactive=false` / `--no-interactive`), the agent still prints List 1 and List 2 so automation logs stay self-explanatory, then proceeds immediately.
- **No tunnel vision during execution:** The approved test list is a committed floor, not blinders. If the agent observes an unexpected visual, layout, audio, or console anomaly mid-run, it remains fully in charge to investigate and append a discovered test row (`T<n+1> (discovered during T<k>)`) to the final summary.
- **Truthful observation eliminates false reporting:** `check-ui` is read-only — honest `FAIL` and `BLOCKED` results are successful reviews, never agent failures. Every row in the final summary must cite brief direct **Observed** evidence; no evidence, no `PASS`.
  - **`PASS`**: Ran and directly observed meeting the spec/standard (non-blocking Should-Fix / Nice-to-have notes stay `PASS` with `(Should-Fix: …)` in Observed and still appear under Should-Fix).
  - **`FAIL`**: Ran and directly observed a Must-Fix defect — the app didn't work, couldn't complete the flow, errored, or violated the spec/standard (even if it cannot be worked around). Never downgrade an app failure to `BLOCKED` or rationalize it into `PASS`.
  - **`BLOCKED`**: Could not be executed or observed due to test-environment or sensor limits (e.g., rig-throttled rAF confirmed by comparison sample, browser sandbox/hardware restriction). Never mark as `PASS`; state the exact blocker for the user. Ear-only subjective checks stay in *"Listen checks for you"* rather than a blocking gate. **Verdict rule:** `PASS` requires zero Must-Fix **and** zero `BLOCKED` core feature or Must-Fix repro tests (expected sensor-only `BLOCKED` rows like rig-throttled rAF may still `PASS` if explicitly noted in the review row; any `BLOCKED` core feature or repro test yields `Verdict: BLOCKED` — never `PASS` or `PASS (blocked: …)` — and is handed to the user with manual repro steps).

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
   - Keep existing Findings tiers, Smoothness & Audio tables, *"Listen checks for you"*, Verdict (`PASS` / `PASS AFTER FIXES` / `FAIL`, plus explicit 4th Verdict **`BLOCKED`**), and ready-to-paste `DESIGN.md` review row (with optional `[; blocked: …]` note for sensor-only limits) intact: `PASS` requires zero Must-Fix **and** zero `BLOCKED` core feature or Must-Fix repro tests; any `BLOCKED` core feature or repro test emits `Verdict: BLOCKED` (never `PASS` or `PASS (blocked: …)`) and hands off to the user.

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
- `PASS` — zero Must-Fix and zero `BLOCKED` core feature or Must-Fix repro tests (expected sensor-only limits such as rig-throttled rAF confirmed by the comparison sample may still `PASS` if explicitly noted in the review row, e.g. `blocked: T5 (rig-throttled rAF)`).
- `PASS AFTER FIXES` — Must-Fix items exist but are small and clear. This is **not** a pass: archival stays blocked until a re-check turns it into `PASS`.
- `FAIL` — Must-Fix items need rework or a spec change; run a full review again afterwards.
- `BLOCKED` — zero Must-Fix, but one or more **core feature** or **Must-Fix repro** tests are `BLOCKED` by an environment or tooling limit. This is **not** a pass (never emit `PASS` or `PASS (blocked: …)` for a core/repro test): stop and hand each unverified test to the user (with the exact blocker and manual repro steps); once verified or accepted per the Re-check limit hand-off, record `PASS (<user> accepted: …; see plans/fixes/ui-issues/<YYYYMMDD>)`.
```

### B. In `$AGENT_HOME/agents/skills/check-code/SKILL.md` (Non-Interactive)

1. **No interactive pause:** Unlike `check-ui` (multi-minute browser walk), `check-code` is fast read-only static review. Arguments and invocation stay unchanged; the requirements list and check-status summary appear directly at the top of the report without pausing for approval.
2. **Agent-owned review plan & truthfulness rules (mirroring `check-ui`):**
   - Explicitly state that the reviewer has **complete freedom and ownership** to choose the checks it needs from `DESIGN.md`, the relevant parts of `REQUIREMENTS.md`, `AGENTS.md`, `rules/standards/*.md`, and the 7 review areas (never ask the user to invent checks).
   - **Full agency, no tunnel vision:** Your chosen checklist is a floor, not blinders. Any unexpected defect spotted in the diff outside the initial list gets its own row (`C<n+1> (spotted in diff)`).
   - **Truthful reporting is the right final result — no evidence, no `PASS`:** This review is read-only; your job is accurate diagnosis, never turning rows green. Honest `FAIL`, `BLOCKED`, and `N/A` results are expected and valuable. Every `PASS` requires direct `file:line` or test evidence from the diff/full files — never infer `PASS` from `DESIGN.md` or commit messages.
   - **Statuses:**
     - **`PASS`:** Directly verified in the diff/files, citing concise `file:line` or test evidence (non-blocking Should-Fix / Nice-to-have notes stay `PASS` with `(Should-Fix: …)` in Evidence).
     - **`FAIL`:** Found a Must-Fix defect (code bug, spec/standard violation, or missing unit test for a risky logic/state path). Never rationalize a defect into `PASS` or downgrade it to `BLOCKED`.
     - **`N/A`:** Genuinely not touched (`N/A — not touched`) or visual/audio/interactive runtime behavior whose verification belongs to `check-ui` (`N/A — deferred to check-ui`, never marked `PASS` by `check-code`, and does not block `check-code`'s `PASS`).
     - **`BLOCKED`:** A code, config, or asset requirement that belongs to `check-code` (or has no `check-ui` path) but cannot be read or verified statically (e.g. opaque binary/generated asset, missing external file, or truncated unreadable artifact). Never mark as `PASS`; emit `Verdict: BLOCKED` and state the exact blocker transparently.
3. **Top-of-Report Scope & Status Summary (before Findings & Verdict):**
   - **1. Requirements in scope (List 1):** Compact numbered list (`1.`, `2.`, …, referenced as `R1`, `R2`, …; typically ~2–8 items, one per line) of what this branch is supposed to deliver or preserve — drawn from `<feature-folder>/DESIGN.md` and only the **relevant** sections of `REQUIREMENTS.md` (never dumping the entire repo-root `REQUIREMENTS.md`).
   - **2. Review Checks & Status Summary (List 2):** Table (`C1`, `C2`, …) with one row for every check the reviewer chose to run across `R1..Rn` and the 7 review areas (plus any `C<n+1> (spotted in diff)` row):
     `| Check ID | Check | Req | Status | Evidence / Notes |`
     where `Req` cites `[R#]` (or `[Standards / Tests / Security]`), `Status` is strictly `PASS`, `FAIL`, `N/A`, or `BLOCKED`, and `Evidence / Notes` gives direct `file:line` / test proof (or the exact defect / blocker / reason for `N/A`).
4. **Verdict rule alignment with `BLOCKED`:**
   - Add **`BLOCKED`** as the 4th Verdict token: `PASS` requires zero Must-Fix **and** zero `BLOCKED` core requirements (`N/A — not touched` and `N/A — deferred to check-ui` do not block `PASS`). If any core requirement is `BLOCKED` from static verification, emit `Verdict: BLOCKED` (never `PASS` or `PASS (blocked: …)`): archival stays blocked until the blocker is resolved.
5. **Re-check mode alignment:**
   - Re-check mode stays lean: List 1 = only the open Must-Fix items (+ any new scope in `git diff <reviewed-sha>`); List 2 = one row per Must-Fix re-check + new-diff check, with `PASS` / `FAIL` / `BLOCKED` and updated `file:line` evidence. A `BLOCKED` Must-Fix check does not count as verified / `PASS`.

#### Draft Wording for the New/Updated Sections in `skills/check-code/SKILL.md`

```markdown
**Review ownership & truthfulness rules (apply throughout the review):**
- **You own the review plan:** You have complete freedom and responsibility to decide what checks are needed from `DESIGN.md`, the relevant sections of `REQUIREMENTS.md`, `AGENTS.md`, `rules/standards/*.md`, and the 7 review areas below — never ask the user to invent checks for you. (No interactive pause: report your scope and results together at the end.)
- **Full agency, no tunnel vision:** Your chosen checks are a floor, not blinders. If you spot an unexpected bug or regression in the diff outside your initial list, investigate it and add a row (`C<n+1> (spotted in diff)`) to the summary.
- **Observe truthfully — no evidence, no `PASS`:** Verify directly in the diff and full files; never infer `PASS` from `DESIGN.md` or commit messages.
- **Honest `FAIL`, `BLOCKED`, and `N/A` are good outcomes, not agent failures:** This review is read-only; your job is accurate diagnosis, never turning rows green.
  - **`PASS`:** Directly verified in the diff/files, citing concise `file:line` or test evidence (non-blocking Should-Fix / Nice-to-have notes stay `PASS` with `(Should-Fix: …)` in Evidence).
  - **`FAIL`:** Found a Must-Fix defect (code bug, spec/standard violation, or missing unit test for a risky logic/state path). Never rationalize a defect into `PASS` or downgrade it to `BLOCKED`.
  - **`N/A`:** Genuinely not touched (`N/A — not touched`) or visual/audio/interactive runtime behavior whose verification belongs to `check-ui` (`N/A — deferred to check-ui`; never mark as `PASS` here, and does not block `check-code`'s `PASS`).
  - **`BLOCKED`:** A code, config, or asset requirement that belongs to `check-code` (or has no `check-ui` path) but cannot be read or verified statically (e.g. opaque binary/generated asset, missing external file, or truncated unreadable artifact). Never mark as `PASS`; state the exact blocker transparently.
```

```markdown
**Report format (shared with `check-ui`, with `check-code` Scope & Check Status Summary first):**
Start the report with two concise sections:
1. **Requirements in scope (List 1):** A compact numbered list (`1.`, `2.`, …, referenced as `R1`, `R2`, …; typically ~2–8 items, one per line) of what this branch is supposed to deliver or preserve — drawn from `<feature-folder>/DESIGN.md` and only the relevant sections of `REQUIREMENTS.md` (do not dump unrelated repo requirements).
2. **Review Checks & Status Summary (List 2):** A table (`C1`, `C2`, …) containing one row for every check you chose to perform across `R1..Rn` and the 7 review areas (plus any `C<n+1> (spotted in diff)` rows):
`| Check ID | Check | Req | Status | Evidence / Notes |`
`Req` references `[R#]` (or `[Standards / Tests / Security]`), `Status` is strictly `PASS`, `FAIL`, `N/A`, or `BLOCKED`, and `Evidence / Notes` cites concrete `file:line` / test evidence (or the exact defect, blocker, or `N/A` reason).

Then list findings by tier:
- **Must-Fix:** ...

End with a **Verdict** line:
- `PASS` — zero Must-Fix and zero `BLOCKED` core requirements (`N/A — not touched` and `N/A — deferred to check-ui` do not block `PASS`).
- `PASS AFTER FIXES` — Must-Fix items exist but are small and clear. This is **not** a pass: archival stays blocked until a re-check turns it into `PASS`.
- `FAIL` — Must-Fix items need rework or a spec change; run a full review again afterwards.
- `BLOCKED` — zero Must-Fix, but one or more core requirements cannot be verified statically. This is **not** a pass (never emit `PASS` or `PASS (blocked: …)`): archival stays blocked until the blocker is resolved.
```

```markdown
**Re-check mode (after `PASS AFTER FIXES`):** when the user asks for a re-check and names the reviewed commit, do not repeat the whole review. Check only the Must-Fix items, plus everything `git diff <reviewed-sha>` changed since the first review, applying the same truthfulness rules. Start the report with a compact **Requirements / Must-Fix items in scope (List 1)** and **Review Checks & Status Summary (List 2)** covering only those open Must-Fix items and new-diff checks with updated `file:line` evidence. A `BLOCKED` Must-Fix check does **not** count as verified / `PASS` (emit `Verdict: BLOCKED` and flag the blocker). If every Must-Fix holds and nothing new broke, give the updated row with both commits:
`| \`/check-code <base-branch>\` | PASS | <date> | Reviewed <reviewed-sha>, fixes verified at <new-sha>; deferred: <items or none> |`
Otherwise keep the verdict, list what still fails, and stop. Re-check until `PASS`, since archival needs it; if the same Must-Fix fails twice, tell the user before trying a third fix.
```

### C. In `$AGENT_HOME/agents/skills/check-feature/SKILL.md`

1. **Invocation (`--interactive` flag):**
   - Keep existing invocation `/check-feature <feature-folder> <live-url> [--branch <ref>] [--minutes <M>]` and add optional `--interactive=true|false` (default **`true`**; `--no-interactive` shorthand), accepted anywhere without shifting positional args.
2. **Stance (agent ownership, full agency, truthfulness):**
   - Preserve existing read-only, code-blind Phase 1, and browser-availability rules, and add explicit ownership & truthfulness guidance matching `check-ui` and `check-code`:
     - **You own the review plan:** Independently derive the requirements (`R1..Rn`) and the planned UI tests (`T1..Tm`) and code/drift checks (`C1..Ck`) from `DESIGN.md`, `REQUIREMENTS.md`, `rules/standards/*.md`, brief inputs, footprint file names, and later commit subjects — never ask the user to invent tests for you.
     - **Full agency, no tunnel vision:** Your committed plan is a floor, not blinders. Investigate any unexpected anomaly seen in Phase 1 (`T<n+1> (discovered during T<k>)`) or spotted in Phase 2–3 (`C<n+1> (spotted in code)`); discovered items also feed Phase 3 Drift Hunt.
     - **Truthful reporting — no evidence, no `PASS` / `built`:** Every `PASS` or `built` status requires direct observed evidence (screenshot/meter/DOM in Phase 1, `file:line` in Phase 2). Honest `FAIL`, `BLOCKED`, `unchecked`, and `N/A` results are good review outcomes, never agent failures.
3. **Phase 0 reordered — Fast Pre-flight → Plan (List 1 & List 2) → Single Interactive Gate → Build & Automated Tests:**
   - **Pre-flight (fast, before approval):** Clean tree check (`git status --porcelain`), `--branch` checkout if given, record `HEAD` short sha, confirm browser automation is available.
   - **List 1 (Requirements `R1..Rn`) + Brief + Derived Footprint (names & commit subjects only — still code-blind for Phase 1!)** remain in Phase 0.
   - **List 2 (Planned UI tests & code/drift checks):** Compact scenario-level list covering Phase 1 UI tests (`T1..Tm`, derived strictly from spec docs + acceptance scenes, tagged with viewport/sampling inline) and Phase 2–3 code/drift checks (`C1..Ck`, derived from `R1..Rn`, footprint file names, and later commit subjects), with every line ending in `[R#]` or `[Drift / Smoke / Baseline]`.
   - **Single Confirm Gate (Phase 0 #5):** Always print List 1, List 2, brief, footprint, and later commits. If `--interactive=true` (default), stop and wait for approval; if `--interactive=false` / `--no-interactive`, proceed immediately. Explicitly state that **this is the sole interactive gate for the run** — Phase 1 inherits the approved `T1..Tm` list and does **not** pause again for `check-ui`'s interactive gate.
   - **Fresh build + repo test & smoke commands (Phase 0 #6, moved right after approval):** Run fresh build, restart local server if server code changed, and run repo test + smoke commands right after approval (recording failures or test-rig notes without stopping the review).
4. **Phase 1 & Phase 2 alignment:**
   - **Phase 1 (Blind UI walk):** Execute every approved `T#` (plus any discovered `T<n+1>`) using `check-ui`'s walk, measurement, and truthfulness rules (skipping `check-ui`'s separate interactive pause). Distinguish `N/A — not walkable (traced in Phase 2)` (not a blocker) from genuine environment `BLOCKED` or `--minutes` timeout `unchecked` items.
   - **Phase 2 (Spec trace):** Expand the Requirement Spec Trace statuses to `built / partial / missing / changed / blocked / unchecked`. Execute every approved `C#` (plus any `C<n+1> (spotted in code)`) using `check-code`'s checklist and truthfulness rules.
5. **Phase 4 Report & Verdict (unified Status Summary + explicit 4th `BLOCKED` Verdict):**
   - Start both `plans/code_reviews/<YYYYMMDD>_<slug>_feature_check/report.md` and the chat summary with one compact **Test & Check Status Summary** table covering every approved `T#` and `C#` plus discovered rows (`| ID | Test / Check | Req | Status | Evidence / Notes |`, statuses `PASS` / `FAIL` / `BLOCKED` / `N/A`), followed by the existing Brief, Footprint, Later-commit verdicts, Test/smoke results, `R1..Rn` Spec Trace table, Findings tiers, Test candidates, and Proposed spec corrections.
   - Add **`BLOCKED`** as the explicit 4th Verdict token:
     - `PASS` — zero Must-Fix **and** zero `BLOCKED` / `unchecked` core requirements or tests (expected sensor-only `BLOCKED` rows like rig-throttled rAF confirmed by comparison sample may still `PASS` if explicitly noted in the review row `[; blocked: <sensor-only items>]`; ear-only checks stay in *"Listen checks for you"*; `N/A — not walkable (traced in Phase 2)` and `N/A — not touched` do not block `PASS`).
     - `PASS AFTER FIXES` — small, clear Must-Fix items (**not** a pass until re-checked to `PASS`).
     - `FAIL` — Must-Fix items need rework or a spec change; run a full review again afterwards.
     - `BLOCKED` — zero Must-Fix, but one or more core requirements/tests are `BLOCKED` or `unchecked` (e.g. environment/tooling limit or `--minutes` time-box overrun). **Not** a pass (never emit `PASS` or `PASS (blocked: …)` for unverified core items): list each unverified item with its blocker/repro so the user can re-run with a larger budget, fix the environment, or verify/accept manually.
6. **Re-check mode alignment:**
   - Follow the same lean flow: fast pre-flight → List 1 (open Must-Fix items) + List 2 (Must-Fix UI repros `T#` + code trace/diff checks `C#` + regression smoke `[Smoke / Baseline]`) → single `--interactive` gate → fresh build & verify → compact Status Summary + explicit `BLOCKED` verdict guard (a `BLOCKED` Must-Fix repro/trace never counts as verified / `PASS`).

#### Draft Wording for the New/Updated Sections in `skills/check-feature/SKILL.md`

```markdown
**Invocation:** `/check-feature <feature-folder> <live-url> [--branch <ref>] [--minutes <M>] [--interactive=true|false]`
- `<feature-folder>`: folder holding the feature's `DESIGN.md` (active, implemented or archived).
- `<live-url>`: the running app to walk.
- `--branch`: branch holding the latest code (default: current `HEAD`).
- `--minutes`: budget ceiling (default **45**: Phase 0 ~5, Phase 1 ~15, Phase 2 ~15, Phase 3 ~7, Phase 4 ~3; scale phases proportionally).
- `--interactive`: `true` by default (`--no-interactive` is shorthand for `--interactive=false`), accepted anywhere without shifting positional arguments.
```

```markdown
## Stance
- **You own the review plan:** You have complete freedom and responsibility to derive the requirements (`R1..Rn`), planned UI tests (`T1..Tm`), and planned code/drift checks (`C1..Ck`) from `DESIGN.md`, `REQUIREMENTS.md`, `rules/standards/*.md`, brief inputs, footprint file names, and later commit subjects — never ask the user to invent tests for you.
- **Full agency, no tunnel vision:** Your approved test/check list is a floor, not blinders. Investigate any unexpected anomaly seen in Phase 1 (`T<n+1> (discovered during T<k>)`) or spotted in Phase 2–3 (`C<n+1> (spotted in code)`) — discovered items also feed Phase 3 Drift Hunt.
- **Evidence for every requirement & check — no evidence, no `PASS` / `built`:** A screenshot/meter/DOM observation (Phase 1) or `file:line` (Phase 2) backs every status; "looks fine" is not evidence, and never infer `PASS` or `built` from `DESIGN.md`.
- **Honest `FAIL`, `BLOCKED`, `unchecked`, and `N/A` are good outcomes, not agent failures:** This review is read-only; your job is accurate diagnosis, never turning rows green.
  - **`PASS`:** Directly verified with screenshot/meter/DOM or `file:line` evidence (non-blocking Should-Fix / Nice-to-have notes stay `PASS` with `(Should-Fix: …)` in Evidence).
  - **`FAIL`:** Directly observed a Must-Fix defect in UI, code, docs, or missing test coverage. Never rationalize a defect into `PASS` or downgrade it to `BLOCKED`.
  - **`N/A`:** Genuinely untouched (`N/A — not touched`) or a UI check that cannot be triggered on screen and is traced in Phase 2 (`N/A — not walkable (traced in Phase 2)`).
  - **`BLOCKED`:** Could not be executed or verified due to an environment/tooling limit or `--minutes` time-box overrun (`unchecked`). Never mark as `PASS`; state the exact blocker transparently. Ear-only subjective cues stay in *"Listen checks for you"* rather than a blocking gate.
- **Read-only:** never fix anything, never edit the feature's `DESIGN.md`. Propose corrections; the user approves them.
- **Separation by what you read:** Phase 1 is code-blind (no diff, source, tests or build files). Phase 0 uses file names and commit subjects only; code is read only from Phase 2 on.
- Uses whatever browser automation the agent has. Confirm availability in Phase 0 pre-flight; if none is available, stop and say so.
```

```markdown
## Phase 0: Brief, plan and footprint (~5 min)
1. **Pre-flight (fast, before approval):** `git status --porcelain`. If dirty, warn the user and stop until they explicitly say go ahead. Check out `--branch` if given. Record `HEAD` short sha. Confirm browser automation is available (stop early if none).
2. **Requirement list (List 1):** number every testable requirement in `DESIGN.md` as `R1`, `R2`, …: features, on-screen copy, timing tables, science or factual claims the feature may use, standards-compliance boxes, acceptance criteria, deferred items from its review rows.
3. **Brief inputs** (from the user in chat, or `BRIEF.md` in the report folder): ...
4. **Derived footprint** (names & commit subjects only — never read source contents yet; stands in for the missing diff): ...
5. **Planned tests & checks (List 2) + Single confirm gate (always printed — before building or opening the browser):**
   Build a compact, scenario-level list of the checks you plan to run:
   - **Phase 1 UI tests (`T1`, `T2`, …):** derived strictly from spec docs + acceptance scenes (code-blind), tagging viewport or heavy sampling inline (e.g. `(1280×800 + 390×844)`, `(60 Hz rAF)`, `(Audio meter)`).
   - **Phase 2–3 code & drift checks (`C1`, `C2`, …):** derived from `R1..Rn`, footprint file names, and later commit subjects.
   End every line with its Requirement ID(s) from List 1 — e.g. `[R1, R2]` or `[Drift / Smoke / Baseline]`.
   Show List 1, List 2, brief, footprint, and later commits:
   - **Interactive (`--interactive=true`, default):** **Stop and wait** for the user to confirm or edit before building or starting Phase 1. This is the **sole** interactive gate for the run (Phase 1 inherits the approved `T1..Tm` list and does **not** pause again for `check-ui`'s gate).
   - **Non-interactive (`--interactive=false` / `--no-interactive`):** Print all of the above so automation logs stay self-explanatory, then proceed immediately.
6. **Build & automated baseline (right after approval):** Fresh build; restart the local server if server code changed (as `check-ui`). Run the repo's test command and smoke command (see `AGENTS.md` / project config) and record the results. Failures go in the report; they do not stop the review. If a command cannot run because of the machine (e.g. its browser is not installed), record that as a test-rig note, not a finding.
```

```markdown
## Phase 1: Blind UI walk (~15 min, code-blind, follows `check-ui` rules)
Execute every approved `T#` (plus any discovered `T<n+1>`) using `check-ui/SKILL.md`'s walk, smoothness sample, metered audio, identity/on-screen science, truthfulness, and finding rules — **skipping `check-ui`'s separate interactive pause** since Phase 0 #5 already approved the plan. ...
```

```markdown
## Phase 2: Spec trace (~15 min, reads code, follows `check-code` rules)
Execute every approved `C#` (plus any `C<n+1> (spotted in code)`) using `check-code/SKILL.md`'s checklist and truthfulness rules. Produce one row per requirement:

| R# | Requirement (short) | Status | Evidence | Note |
| :--- | :--- | :--- | :--- | :--- |
| R4 | … | built / partial / missing / changed / blocked / unchecked | `path:line` + `shots/R4-phone.png` | |
```

```markdown
## Phase 4: Verdict and record (~3 min)
Write `plans/code_reviews/<YYYYMMDD>_<slug>_feature_check/report.md` (and include the Status Summary + Verdict in chat):
- **Test & Check Status Summary (first):** one row for every approved `T#` and `C#` (none silently omitted) plus any discovered `T<n+1>` / `C<n+1>` rows:
  `| ID | Test / Check | Req | Status | Evidence / Notes |`
  Status is strictly `PASS`, `FAIL`, `BLOCKED`, or `N/A`, with concrete observed/`file:line` evidence.
- **Verdict** (same 4 verdicts as `check-code` / `check-ui`):
  - `PASS` — zero Must-Fix and zero `BLOCKED` / `unchecked` core requirements or tests (expected sensor-only `BLOCKED` rows like rig-throttled rAF confirmed by comparison sample may still `PASS` if explicitly noted in the review row, e.g. `blocked: T5 (rig-throttled rAF)`; `N/A — not walkable (traced in Phase 2)` and `N/A — not touched` do not block `PASS`).
  - `PASS AFTER FIXES` — Must-Fix items small and clear (**not** a pass: archival/sign-off stays blocked until a re-check reads `PASS`).
  - `FAIL` — Must-Fix items need rework or a spec change; run a full review again afterwards.
  - `BLOCKED` — zero Must-Fix, but one or more core requirements/tests are `BLOCKED` or `unchecked` (environment/tooling limit or `--minutes` overrun). **Not** a pass (never emit `PASS` or `PASS (blocked: …)` for unverified core items): list each unverified item with its exact blocker or manual repro so the user can re-run with a larger budget, fix the environment, or verify/accept manually.
- Brief, footprint, later-commit verdicts, test/smoke results, the requirement table (`R1..Rn`).
...
End the chat summary with a ready-to-paste review row for the feature's `DESIGN.md`:
`| \`/check-feature <feature-folder> <live-url>\` | <verdict> | <date> | Reviewed <short-sha> on <branch>; Must-Fix: <n>; report: <path>; deferred: <items or none>[; blocked: <sensor-only items>] |`
```

```markdown
## Re-check
Only after `PASS AFTER FIXES`, when the user asks and names the reviewed commit. Not a full review: run fast pre-flight (clean tree, branch, browser availability), print List 1 (open Must-Fix items) and List 2 (Must-Fix UI repros `T#`, code trace/diff checks `C#` for `git diff <reviewed-sha>`, and regression smoke `[Smoke / Baseline]`), apply the single `--interactive` gate, then run the fresh build and verify each Must-Fix repro/trace and new-diff check using the same truthfulness rules. Report the compact **Test & Check Status Summary** first. A `BLOCKED` Must-Fix repro or trace does **not** count as verified / `PASS` (emit `Verdict: BLOCKED` and flag the blocker/repro). If all hold, give the updated row with both commits:
`| \`/check-feature <feature-folder> <live-url>\` | PASS | <date> | Reviewed <reviewed-sha>, fixes verified at <new-sha>; report: <path>; deferred: <items or none>[; blocked: <sensor-only items>] |`
If anything still fails: keep the verdict, list what still fails, and stop. After `FAIL`, run the whole review again.
```

### D. In `DeepForagers` (this repo)
1. **`plans/fixes/check-skills-update/DESIGN.md`** (this spec).
2. **`AGENTS.md`:** Add a brief parenthetical note where `/check-ui` is described under the Archival Gate noting that `/check-ui` publishes its feature & test plan and pauses for approval by default (`--interactive=true`; pass `--interactive=false` for non-interactive scripts). (`check-code` and `check-feature` need no `AGENTS.md` syntax changes.) Keep all existing invocation examples and `tests/standards-sync.test.ts` invariants intact.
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
| Verify skill files & Antigravity symlink (`check-ui`, `check-code`, `check-feature` `SKILL.md` in `$AGENT_HOME/agents/skills/`) | Pass | 2026-12-16 | Verified canonical files in `$AGENT_HOME/agents/skills/` and Antigravity symlink `~/.gemini/config/skills/` (`check-ui`: 105 lines, `check-code`: 71 lines, `check-feature`: 102 lines; all 3 orthogonal to `micro-issues` footer; `~/.claude/skills` not present in this environment) |
| Live browser check (`1280×800` & `390×844`) | N/A — nothing shipped changed | 2026-12-16 | Process/tooling & docs only |
| Local checkpoint commit (`fix(check-skills-update): implemented`) | Done | 2026-12-16 | Round 1 (`check-ui`): `3d2e5bd` → `732d4de`; Round 2 (`check-code` + `BLOCKED` verdict): `da4662c` → `460d817`; Round 3 (`check-feature`): `c192cef` |
| `/check-code 20261216 plans/fixes/check-skills-update` | PASS | 2026-12-16 | Reviewed c192cef (all 3 skills: check-ui, check-code, check-feature); Must-Fix: 0; deferred: S1 (Re-check after BLOCKED), S2 (name-only diff before UI repros in check-feature Re-check), S3 (reject BLOCKED in standards-sync.test.ts:174) |
| `/check-ui plans/fixes/check-skills-update 20261216 <url>` | N/A — nothing shipped changed | 2026-12-16 | Process/tooling & docs only |
