# Fix Spec: Late Adversarial Feature Review (`check-feature-skill`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/fixes/<id>/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-08 | Drafted by Claude from Vijay's ask: *"a mixture of check-ui and check-code but that potentially happens much much later as an adversarial review"*; aligned with the check-code/check-ui/check-weekly skills; signed off (*"fix spec approved"*) |
| Implemented | Implemented | 2026-12-08 | Commit (`fix(check-feature-skill): implemented`): `6b91dee` on `20261208-check-feature-skill`; skill: agents repo `2adabab` `check-feature: new late adversarial feature review skill` (local, not pushed) |
| Archived | Done | 2026-12-08 | "Verified, archive the fix - for the skill" (moved to `plans/fixes/shipped/check-feature-skill/`) |

- **Track:** `Neither A nor B — process and skill only (no shipped app code changes; both track checklists N/A)`
- **Governing standards:** none changed. The review *checks* the feature against every `rules/standards/*.md` it touches, through `check-ui`'s and `check-code`'s checklists.

### Decision Log
| Date | Decision | Rejected alternatives | Why |
| :--- | :--- | :--- | :--- |
| 2026-12-08 | A **new global skill `check-feature`**, next to `check-code`, `check-ui` and `check-weekly` | A `--late` mode on `check-code` or `check-ui` | `check-code` is built around a base-branch diff and `check-ui` is code-blind. This needs both, with no diff. |
| 2026-12-08 | **Walk first, then read code** (blind walk before spec trace) | Spec trace first (order proposed in chat) | Reading the code first biases what the reviewer sees on screen. Same reasoning as `check-weekly` Phase 1 → 2. |
| 2026-12-08 | Replace the missing diff with a **derived footprint** (§2.1 Phase 0) | Requiring the original base branch | After archive and day-branch merges the base and diff are usually gone. That is the case this skill exists for. |
| 2026-12-08 | **Write a report file** under `plans/code_reviews/`, unlike `check-code`/`check-ui` (chat only) | Chat-only report | A late review covers a whole feature and is read later; like `check-weekly`, it needs a file. It still ends with a ready-to-paste review row. |
| 2026-12-08 | The report **proposes** spec corrections; it never edits the feature's `DESIGN.md` itself | Editing archived `DESIGN.md` in place | Archived specs are the record of what was approved. Changes need the user's OK. |

## 1. Problem & Root Cause
`/check-code` and `/check-ui` run once, at the end of Stage 2, by the session that built the feature, against a fresh diff. Weeks later the feature has been merged, archived, and touched by shared-code changes, and decisions made in chat after sign-off may never have reached `DESIGN.md`. Nobody re-checks a shipped feature as a whole against its spec. `/check-weekly` samples experiences for visual rot but does not trace a feature requirement by requirement. The Dec 6 review ([claude_review.md](../../../code_reviews/20261206/claude_review.md)) found exactly this kind of gap.

## 2. Proposed Fix & Files Touched

### 2.1 New global skill `check-feature`
Lives only in `/home/antigravity_users/agents/skills/check-feature/SKILL.md` (the shared skills repo, never copied into this repo). Project-agnostic and user-neutral (*"the user"*), like `check-weekly`.

**Frontmatter:** `name: check-feature` and a one-line `description` only (same as the other three), as shipped: *"Late review. Re-checks one shipped feature against its DESIGN.md, from the outside and then the inside, when the original base branch and diff are gone. Adversarial, evidence-only, read-only. Writes a report under plans/code_reviews/."*

**Invocation:** `/check-feature <feature-folder> <live-url> [--branch <ref>] [--minutes <M>]` (positional first, like `check-ui`; optional flags, like `check-weekly`)
- `<feature-folder>`: the folder holding the feature's `DESIGN.md` (in `plans/episodes/shipped/`, `plans/fixes/shipped/`, or still active).
- `<live-url>`: the running app to walk.
- `--branch`: the latest branch holding the code (default: current `HEAD`). Clean tree required: if dirty, warn and stop until the user explicitly says go ahead (same as `check-code`/`check-ui`).
- `--minutes`: budget override. Default ceiling **45 min** (~5 + 15 + 15 + 7 + 3).

**Stance (adversarial):** the reviewer assumes the feature is broken until shown otherwise. Every requirement needs evidence (a screenshot or a `file:line`), and "looks fine" is not evidence. Read-only: it never fixes anything inline. Like the other skills, the separation comes from what each phase may read (Phase 1 is code-blind), not from naming a session or agent. The `AGENTS.md` section (§2.2) suggests running it in a fresh session, ideally by a different agent than the builder.

```mermaid
flowchart LR
  P0["Phase 0 · Brief & footprint<br/>~5 min"] --> G{"User confirms brief"}
  G --> P1["Phase 1 · Blind UI walk<br/>~15 min · code-blind"]
  P1 --> P2["Phase 2 · Spec trace<br/>~15 min · reads code"]
  P2 --> P3["Phase 3 · Drift hunt<br/>~7 min"]
  P3 --> P4["Phase 4 · Verdict & record<br/>~3 min"]
```

**Phase 0 — Brief & footprint (~5 min)**
1. Pre-flight: `git status --porcelain` clean, record `HEAD` sha, fresh build, server restarted if server code changed (as `check-ui`). Run the repo's test command and `smoke_command` (`npm test`, `npm run test:ui` here) and record the results; failures go in the report, they do not stop the review.
2. **Requirement list:** number every testable requirement in `DESIGN.md` (R1, R2, …): features, Copy Deck lines, narration timing, Science Claims (`Use`/`Hedge` only), Standards Compliance boxes, acceptance criteria.
3. **Brief inputs** (from the user in chat, or a `BRIEF.md` in the report folder):
   - **Acceptance scenes:** which experiences, chapters and screen sizes to walk. Default: every experience the feature touches, at `1280×800` and `390×844`.
   - **Post-spec decisions:** things agreed in chat after sign-off. Each becomes a requirement tagged `(chat)`.
   - **Known gaps:** accepted shortfalls. These are listed but not reported as findings.
   - Also pulled in automatically: the `DESIGN.md` Decision Log and deferred items from its review rows.
4. **Derived footprint** (replaces the missing diff): files named in `DESIGN.md`'s "Files Touched"; files changed by commits whose message names the slug (`git log --all --grep '<slug>'`, e.g. `<slug>: stage 2 implemented`, `fix(<id>)`); and files defining identifiers the spec names (`git grep`). Then list **later commits that touched the footprint** (`git log <first-feature-commit>..HEAD -- <footprint>`). These are the prime suspects for drift.
5. **Confirm gate:** show the requirement list, brief and footprint. Wait for the user to confirm or edit.

**Phase 1 — Blind UI walk (~15 min, code-blind, follows `check-ui` rules)**
Uses `check-ui/SKILL.md` by reference (smoothness sample, metered audio, identity check, report tiers). Spec-aware but code-blind: no diff, source, tests or build files. Uses whatever browser automation the agent has; if none, stop. For each acceptance scene, on desktop and phone:
- Play it the way a user would, then try to break it: Back/`Esc` mid-chapter, re-enter, toggle X-Ray and replay, resize and rotate, fast taps.
- Screenshot each requirement it can see, saved to the report folder as `shots/R<n>-<scene>-<desktop|phone>.png`.
- Note what looks wrong **without** a requirement behind it. These feed Phase 3.

**Phase 2 — Spec trace (~15 min, reads code, follows `check-code` rules)**
Every requirement becomes one row:

| R# | Requirement (short) | Status | Evidence | Note |
| :--- | :--- | :--- | :--- | :--- |
| R4 | Ch2 replay is `1.0× → Rewind → Slow-Mo` | built / partial / missing / changed | `ts/…:123` + `shots/R4-phone.png` | |

- `changed` means it was built differently from the spec. Say whether it matches a `(chat)` decision (then it is a spec correction) or not (then it is a finding).
- Code review of the footprint uses `check-code`'s checklist (correctness, standards, tests). Each test the spec relies on must exist and actually assert the requirement.

**Phase 3 — Drift hunt (~7 min)**
- **Unrequested behavior:** anything seen in Phase 1 or found in the footprint that no requirement asks for.
- **Side effects on shared code:** for each shared file in the footprint, name the other experiences that use it. Spot-check one of them in the browser, or more if a later commit touched that file.
- **Later rot:** for each later commit from Phase 0 step 4, a one-line verdict: harmless or broke R#.

**Phase 4 — Verdict & record (~3 min)**
- Write `plans/code_reviews/<YYYYMMDD>_<slug>_feature_check/report.md`: verdict, brief, footprint, the requirement table, findings, drift list, and **proposed spec corrections** (text to add to the feature's `DESIGN.md`, for the user to approve).
- **Verdict and tiers, same as `check-code`/`check-ui`:** `PASS` (no Must-Fix) · `PASS AFTER FIXES` (small, clear Must-Fix; **not** a pass) · `FAIL` (rework or spec change, then a full review again). Tiers: Must-Fix · Should-Fix · Nice-to-have, an empty tier reads "none".
- **Finding format:** `file:line`, what is wrong, a failure scenario and a fix (as `check-code`), plus a repro when it shows on screen: viewport, chapter/state, steps, expected (citing the R# / doc line), actual, screenshot (as `check-ui`). Also mark which gate it **escaped** (`check-code`, `check-ui`, a test), as `check-weekly` does.
- End the chat summary with a ready-to-paste row for the feature's `DESIGN.md` review table: `| /check-feature <feature-folder> <live-url> | <verdict> | <date> | Reviewed <short-sha> on <branch>; Must-Fix: <n>; report: <path>; deferred: <items or none> |`.
- **Re-check** (only after `PASS AFTER FIXES`, naming the reviewed commit): repeat each Must-Fix repro and trace plus whatever `git diff <reviewed-sha>` changed; if all hold, a `PASS` row with *"Reviewed <sha>, fixes verified at <new-sha>"*; if not, keep the verdict, list what still fails, and stop.
- Note any finding that `npm run test:ui` or a unit test could catch from now on, and the assertion to add.
- Findings become fix specs under `plans/fixes/` as usual. The report blocks nothing.

### 2.2 Docs
- `AGENTS.md`: a short **"Late feature review (`/check-feature`)"** section next to the weekly check: when to use it (a shipped feature, weeks later, no diff), how it differs from `check-code`, `check-ui` and `check-weekly`, and where reports go.
- Commit and push the skill in the shared skills repo so both machines stay in sync. *(2026-12-08: committed locally in `/home/antigravity_users/agents`; the push waits for Vijay's OK.)*

### 2.3 Open points for the build
- First real run: pick one archived feature with known chat-era decisions (a candidate is the X-Ray pill legibility fix). Reassess the budget after 2 runs.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
`N/A — process and skill only (no shipped app code changes).`

### Track B — Visual, Simulation & Standards Retrofit
`N/A — process and skill only (no shipped app code changes).`

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| Dry run on one archived feature, timed (≤ 45 min) | PASS | 2026-12-08 | `/check-feature plans/fixes/shipped/xray-pill-legibility http://127.0.0.1:8123 --minutes 20`: ≈ 6 min wall time. Confirm gate skipped (dry run; what it would show is recorded in the report). Feature verdict `PASS`, Must-Fix 0, 2 Nice-to-have, 2 proposed spec corrections. Report: [`20261208_xray-pill-legibility_feature_check/report.md`](../../../code_reviews/20261208_xray-pill-legibility_feature_check/report.md). Unclear steps fixed in SKILL.md: finding later follow-up specs (`git grep '<slug>' -- plans/`), dropping the feature's own commits from "later commits", deep links from docs, test-rig notes (no Playwright Chromium on this machine; installed Chrome used) |
| Dry run 2 (Vijay's pick): `atlas-arrow-navigation`, timed | PASS | 2026-12-08 | `/check-feature plans/fixes/shipped/atlas-arrow-navigation http://127.0.0.1:8123 --minutes 20`: ≈ 6 min wall time, confirm gate skipped. Verdict `PASS`: Must-Fix 0, Should-Fix 3 (`↑`/`↓` half-plane fallback moves sideways; README/REQUIREMENTS omit the Atlas arrow keys; no test for the controller's state paths), Nice-to-have 2, 3 proposed spec corrections. Footprint 5/5 files, 0 later commits. Report: [`20261208_atlas-arrow-navigation_feature_check/report.md`](../../../code_reviews/20261208_atlas-arrow-navigation_feature_check/report.md). SKILL.md clarified: page probing is code-blind, "not walkable" requirements are traced in Phase 2, user-facing docs are checked, a missing Decision Log is noted |
| Footprint check: derived file list covers the feature's real commits | PASS | 2026-12-08 | DESIGN.md "Files Touched" named all 10 files the feature's commits changed (10/10). Extra: `tests/fixtures/runtime-text.catalog.txt`, which was correctly left untouched. Later commits: 3 (`xray-pill-followup`) |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-08 | 383/383 tests, 58 suites, 0 failed. In this repo, only `AGENTS.md`, this folder and the dry-run report change |
| Local checkpoint commit (`fix(check-feature-skill): implemented`) | `6b91dee` | 2026-12-08 | Branch `20261208-check-feature-skill`, cut from `20261207-global-ui-audit-and-guards-imple` at `375aa70` |
| `/check-code 20261207-global-ui-audit-and-guards-imple plans/fixes/check-feature-skill` | PASS | 2026-12-08 | Reviewed `6b91dee` (`PASS AFTER FIXES`: M1 empty Implemented/checkpoint rows), fixes verified at `5a30c9c`; Must-Fix: 0; deferred: none. Also applied: push status noted (S1), screenshot name gets `<scene>` (N1), description quoted as shipped (N2) |
| `/check-ui …` | N/A | 2026-12-08 | `N/A — nothing shipped changed` |
