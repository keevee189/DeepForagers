# Fix Spec: Keep Global `AGENTS.md` Under Rule-File Truncation Cap (`agents-md-size`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` (or `plans/features/<id>/DESIGN.md`) with `Status: Exploring`. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits the spec locally (`spec(<id>): approved`), then stops. Do not modify production code until *"Start implementation"* (Phase 2a). Keep in the active folder after implementation until it is archived: a fix once its reviews pass (*"Start implementation"* covers that), a feature or tool on *"Verified, archive it"* (move to `plans/fixes/shipped/<id>/` or `plans/features/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2027-01-01 | "1", to *"Type 1 if you want to approve the agents-md-size spec"* |
| 2a — Build & Polish | Ready for review | 2027-01-01 | Tool repo commit `05a6463` + round-1 fixes `2203ac0` (`agents@2203ac0`); `AGENTS.md` is 17,146 bytes (down from 25,619); tool tests 0 failures (`616/616` Antigravity; `607/608`, 1 Playwright skip Grok — logged as `G.270101024501`) |
| 2b — Checkpoint & Review | PASS | 2027-01-01 | built by Antigravity (Gemini Helium (Medium)); `agents@05a6463`, fixes `agents@2203ac0`; Grok round-2/3 `PASS` (0 Must-Fix); `S3` split to `G.270101024501` & `N1` to `G.270101024502` |
| Archived | Implemented | 2027-01-01 | `agents` `main` fast-forwarded to `2203ac0` ("1", to *"Type 1 if you want to merge it into main of the agents repo. It goes live for every agent at once."*); archived to `plans/fixes/shipped/agents-md-size/` |

- **Track:** `Process / Tooling`
- **Source:** Vijay noticed `AGENTS.md` truncation during a 2027-01-01 Antigravity session (1,809 bytes silently dropped from the bottom of `/data/agent-home/agents/AGENTS.md`)
- **Size:** `S` · tighten one markdown file + add one byte-budget unit test

## 1. Problem & Root Cause
In Antigravity sessions, `/data/agent-home/agents/AGENTS.md` is injected into the system prompt as a `<RULE>` block with a ~24 KB cap (approx. 23,810 bytes of file content visible before wrapper overhead).

Measured on 2027-01-01:
- **`/data/agent-home/agents/AGENTS.md`:** **25,619 bytes** (`119` lines) → **`<truncated 1809 bytes>`** at the bottom.
  - Dropped rules: the tail of `§6 Daily Branch Rhythm` (`Build branches (/build)` including collecting-branch rules and tool-repo exceptions) and **all of `§7 Commit Attribution (per agent)`**.
- **`/home/agent-home/DeepForagers/AGENTS.md`:** **11,663 bytes** (`63` lines) → not truncated.

Per-section byte breakdown of `/data/agent-home/agents/AGENTS.md`:
| Bytes | Section |
| ---: | :--- |
| 13,693 | `## Core Guardrails (Always On)` (53% of the file) |
| 2,643 | `## Lifecycle Skill Router (Global Skills)` |
| 2,617 | `## 6. Daily Branch Rhythm` |
| 2,374 | `## 5. Standard Layout & Shared Skills` |
| 901 | `## Codex` |
| 775 | `## 1. Web App Architecture — Node.js + TypeScript + HTML` |
| 773 | `## 7. Commit Attribution (per agent)` |
| 681 | `## Grok` |
| 417 | `## Antigravity` |
| 267 | `## 4. API.md` |
| 218 | `## 3. README.md` |
| 171 | `## 2. REQUIREMENTS.md` |

The largest growth came from inline skill-by-skill write enumerations inside Guardrail 2 and verbose per-agent button mechanics inside Guardrail 5, plus historical rename notes in the router table. Because there is no automated size guard in `$AGENT_HOME/agents`, rules silently grew past the truncation threshold.

## 2. Proposed Fix & Files Touched
Bring `/data/agent-home/agents/AGENTS.md` down to **≤ 20,000 bytes** (leaving ~3.8–4 KB of headroom below Antigravity's ~23.8–24 KB limit) **without weakening or losing any binding rule**, and enforce that cap with an automated test.

Exact changes in `$AGENT_HOME/agents` (tool repo):
1. **`/data/agent-home/agents/AGENTS.md`**
   - Tighten prose in `## Core Guardrails (Always On)` (especially Guardrail 2 and Guardrail 5) while keeping every guardrail, approval gate, and exception unambiguous.
   - Move lengthy reference details (only if still needed as prose) into an existing or new concise reference file such as `docs/guardrails-detail.md` (linked from `AGENTS.md`), e.g.:
     - Per-skill authorized write enumeration behind Guardrail 2 (keep the core rule + skill names inline, move verbose flag-by-flag breakdowns to reference).
     - Historical rename callouts (`ship` → `ship-build`, `build-batch` → `build-micro-batch`, etc.) into a compact one-liner or reference note.
     - Per-agent button UI mechanics (`wrap_up`, `AskQuestion`, `ask_question`) kept crisp in each agent's own section (`## Antigravity`, `## Codex`, `## Grok`) and referenced once in Guardrail 5 instead of duplicated.
   - Verify **every** section (`§1`–`§7`, `## Antigravity`, `## Codex`, `## Grok`) remains completely intact and well below the cap.
2. **`/data/agent-home/agents/tools/agents-md-size.test.mjs`** (new `node:test` file)
   - Reads `AGENTS.md` as UTF-8 bytes and asserts `Buffer.byteLength(content, 'utf8') <= 20000`.
   - Prints the exact current byte count and remaining headroom on failure so future edits know how much to trim.
3. **Optional — DeepForagers note:** No changes needed in `DeepForagers/AGENTS.md` (11,663 bytes today); optionally add a similar ceiling check later if desired (out of scope unless requested).

## 3. Track Checklists

### Track C — Process / Tooling (replaces A and B)
- [x] **Where it lives:**
  - Home repo (this spec): `DeepForagers`, `plans/fixes/agents-md-size/DESIGN.md`, merges into `20270101` on *"Spec approved"*.
  - Tool repo (implementation): `$AGENT_HOME/agents`, files `AGENTS.md`, `tools/agents-md-size.test.mjs`, and (if created) `docs/guardrails-detail.md`. Merges into `$AGENT_HOME/agents` `main` via `/ship-build` **Tool Repos** on explicit OK naming the repo.
- [x] **Who runs it:** All agents (Antigravity, Claude Code, Codex, Grok) automatically load `AGENTS.md` at session start; `tools/agents-md-size.test.mjs` runs via `node --test` in `$AGENT_HOME/agents`.
- [x] **What it can change:** Only markdown rules and one unit test file in `$AGENT_HOME/agents`. Does not delete branches, touch app code, or alter tool runtime behavior.
- [x] **Trial:**
  1. Run `node --test /data/agent-home/agents/tools/agents-md-size.test.mjs` — expected: PASS with `AGENTS.md` byte length `<= 20000`.
  2. Run `wc -c /data/agent-home/agents/AGENTS.md` — expected: `<= 20000`.
  3. Open a fresh Antigravity session (or inspect `<RULE[/data/agent-home/agents/AGENTS.md]>`) — expected: **no `<truncated ... bytes>` marker**; full `§6 Daily Branch Rhythm` and `§7 Commit Attribution` visible.
  4. Verify diff preserves every binding guardrail (Guardrails 1–11, `## Antigravity`, `## Codex`, `## Grok`, `§6`, `§7`) with zero accidental rule drops.
- [x] **Undo:** `git -C /data/agent-home/agents revert <commit>` restores the previous `AGENTS.md` and removes the size test.

## Also fixed
*(Leave empty. The reviews add what they fixed beyond this spec, and the next reviewer checks every row.)*
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `node --test tools/*.test.mjs` (in `$AGENT_HOME/agents`) | PASS (0 fail; `S3` logged) | 2027-01-01 | At `2203ac0`: Antigravity (`v26.13.1`, cwd `/home/agent-home/DeepForagers`) → `616/616 pass, 0 fail, 0 skipped` (3/3 runs). Grok (rounds 1–3) → `608 tests, 607 pass, 1 skipped (no project with Playwright), 0 fail`. Root cause: `shots.test.mjs:126-129,157` + `old-build.test.mjs:149-151` `hasBrowser` check. Logged separately as `G.270101024501`. |
| Trial (`Process / Tooling` only; replaces the browser check and `/check-ui`) | PASS | 2027-01-01 | By Grok. Throwaway clone of `agents@2203ac0`: size test PASS (1/1); `wc -c AGENTS.md` 17146 (2,854 bytes headroom under 20,000); mode `100755`; M1–M3 and S1–S2 restored. Fresh Antigravity `<truncated>` check not run (deferred to live/post-merge). |
| Local checkpoint commit (`fix(agents-md-size): implemented`) | | | Clean git tree before review |
| `/check-code 20270101 plans/fixes/agents-md-size` | PASS | 2027-01-01 | By Grok (second review). Reviewed `8fc3238f`, `agents@05a6463`, fixes verified at `f33c16b9`, `agents@2203ac0`; standards read: 0 of 7, not x-ray-spec, canvas-callouts-spec, episode-pacing-and-continuity-spec, episode-platform-and-ux-spec, high-speed-replay-spec, dimensional-rendering-spec, episode-soundscape-spec; Must-Fix: 0; S3 answered in `DESIGN.md`; listed: N1 (size test prints `0 bytes headroom` instead of negative delta when over budget) |
| `/check-ui plans/fixes/agents-md-size <base-branch> <url>` | `N/A — nothing shipped changed` | | Tool repo markdown + test only |
