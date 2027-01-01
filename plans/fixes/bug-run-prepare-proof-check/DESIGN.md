# Fix Spec: Align `--prepare` and `--fix` proof checks with specific failure reasons (`bug-run-prepare-proof-check`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2027-01-01 | *"(Recommended) Approve the spec (Spec approved)"* |
| 2a — Build & Polish | Complete | 2027-01-01 | Worktree `agents@f8f8cff`; 65/65 unit tests passed; trial matched |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(bug-run-prepare-proof-check): implemented`): |
| Archived | Pending | | |

- **Track:** `Process / Tooling`
- **Source:** Observed on `DeepForagers` bug `4630` (`atlas-focus-ring-pad-scale`, 2027-01-01) when `- **Proof:**` had surrounding backticks: `--fix 4630` reported `no proof yet: bug-run --prepare 4630`, while `--prepare 4630` reported `ready already`.
- **Size:** `S · 2 files in $AGENT_HOME/agents (bug-run.mjs + test)`

## 1. Problem & Root Cause
In `$AGENT_HOME/agents/tools/bug-run.mjs`:
1. **`judge()` (`tools/bug-run.mjs:291`) only runs `!hasProof(card)` when `mode === 'ready'`:**
   ```js
   if (mode === 'ready' && ['ready', 'waits'].includes(result.kind) && !hasProof(card))
     return { kind: 'no proof', say: `no proof yet: bug-run --prepare ${row.n}` };
   ```
   Yet `WORK.prepare` (`tools/bug-run.mjs:300`) already includes `'no proof'`, specifically so `--prepare` can catch and fix cards lacking valid proof. As a result, when a card is marked Ready but fails `hasProof(card)`, `--fix` skips it and points the user to `--prepare`, while `--prepare` skips the check and reports `ready already`.
2. **`hasProof(card)` (`tools/bug-run.mjs:64-69`) collapses four distinct failure modes into a single generic `no proof yet` message:**
   - Missing `- **Proof:**` line
   - `- **Proof:**` value does not start with `unit`, `browser`, or `picture` (e.g., wrapped in markdown backticks `` `unit, ...` ``)
   - Missing or empty `proof.txt` beside the card
   - First line of `proof.txt` is not under `tests/exhaustive/`
3. **Strictness decision:** Keep `proofKind()` strict (do **not** silently strip leading backticks). Reporting the exact failure reason fixes the confusion without hiding formatting drift between cards and `FIX_TEMPLATE.md`.

## 2. Proposed Fix & Files Touched
In `$AGENT_HOME/agents`:
- **`tools/bug-run.mjs`:**
  1. Replace `hasProof(card)` with `proofProblem(card)` returning `null` when valid, or a short reason string:
     - `!card?.proof`: `'missing Proof line'`
     - `!proofKind(card)`: `'Proof line must start with unit, browser, or picture (no backticks)'`
     - `kind === 'picture'`: `null`
     - `!card?.proofFile`: `'missing or empty proof.txt'`
     - `!card?.proofTarget || !card.proofTarget.startsWith('tests/exhaustive/')`: `'proof.txt target must start with tests/exhaustive/'`
     (Keep `hasProof = (card) => proofProblem(card) === null` if referenced elsewhere, or inline `const problem = proofProblem(card)`.)
  2. In `judge()` (line 291), remove `mode === 'ready' &&` so both `ready` (`--fix`) and `prepare` (`--prepare`) report `kind: 'no proof'`.
  3. Format the `say` message by mode:
     - `mode === 'ready'`: `no proof (${problem}): bug-run --prepare ${row.n}`
     - `mode === 'prepare'`: `no proof (${problem})` (no recursive `bug-run --prepare` hint).
- **`tools/bug-run.test.mjs`:**
  Add unit tests covering:
  - Card with backtick-wrapped `` - **Proof:** `unit, ...` `` fails `proofProblem()` with the specific reason in **both** `--fix` and `--prepare` (never reports `ready already` in `--prepare`).
  - Card with valid `- **Proof:** unit, ...` and missing `proof.txt` reports `missing or empty proof.txt` in both modes.
  - Card with `proof.txt` targeting outside `tests/exhaustive/` reports `proof.txt target must start with tests/exhaustive/` in both modes.

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
N/A — Process / Tooling spec.

### Track B — Visual, Simulation & Standards Retrofit
N/A — Process / Tooling spec.

### Track C — Process / Tooling (replaces A and B)
- [x] **Where it lives:** Home repo `DeepForagers` (`plans/fixes/bug-run-prepare-proof-check/DESIGN.md`); tool repo `$AGENT_HOME/agents` (`tools/bug-run.mjs`, `tools/bug-run.test.mjs`, built in a worktree from `main` and merged into `main` on a separate OK).
- [x] **Who runs it:** All agents (`claude`, `antigravity`, `codex`, `grok`) and Vijay when invoking `/bug-run --prepare` or `/bug-run --fix` (`node $AGENT_HOME/agents/tools/bug-run.mjs`).
- [x] **What it can change:** Read-only classification output of `bug-run.mjs` (`judge()` and `proofProblem()`). Deletes or overwrites nothing; changes no files in target repos.
- [x] **Trial:** `node --test tools/bug-run.test.mjs` in the `$AGENT_HOME/agents` worktree (new tests for `--prepare` vs `--fix` parity and each failure reason), plus running `node tools/bug-run.mjs --prepare` and `--fix` against a throwaway git repo fixture containing a Ready card with `` - **Proof:** `unit, ...` `` (expected: both modes report `no proof (Proof line must start with unit, browser, or picture (no backticks))`, and `--fix` appends `: bug-run --prepare <n>` while `--prepare` does not).
- [x] **Undo:** `git revert` of the fix commit in `$AGENT_HOME/agents` (and spec commit in `DeepForagers` if desired).

## Decision Log
- **2027-01-01 (ideation):** Keep `proofKind()` strict and report the specific failure reason in `proofProblem()` instead of silently stripping leading backticks (user chose: *"Write the spec — strict Proof: check with specific error message"*).

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `node --test tools/bug-run.test.mjs` in `$AGENT_HOME/agents` worktree | `PASS` (65/65) | 2027-01-01 | Commit `f8f8cff` (`16` suites, `0` failed), incl. 3 new proof-parity tests |
| Trial (`Process / Tooling` only; throwaway repo fixture) | `Builder: matched` | 2027-01-01 | Commit `f8f8cff` (identical tree to WIP `f1b5ec9`); ran `node tools/bug-run.mjs --repo <tmp> --prepare 4630` and `--fix 4630` on a Ready card with backtick-wrapped `- **Proof:** \`unit, fails at init: fails\``. Expected: both report `no proof (Proof line must start with unit, browser, or picture (no backticks))`, `--fix` appends `: bug-run --prepare 4630`, `--prepare` does not. Actual: `--prepare` → `🟢 no proof (Proof line must start with unit, browser, or picture (no backticks))`; `--fix` → `Skipped: 🟢 **4630 · Backtick proof trial**: no proof (Proof line must start with unit, browser, or picture (no backticks)): bug-run --prepare 4630.` |
| Local checkpoint commit (`fix(bug-run-prepare-proof-check): implemented`) | | | Clean git tree before review |
| `/check-code main plans/fixes/bug-run-prepare-proof-check` | | | Reviewed sha; Must-Fix resolved and re-checked to `PASS` |
| `/check-ui` | N/A — nothing shipped changed | | Tool script only |
