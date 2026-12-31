# Fix Spec: Delete dead code (`delete-dead-code`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | 2026-12-30 | Created via `bug-run --qualify` from **1946** (`G.261230111946`): *"create a more generic bug : Delete dead code and then make this an example there. Lets keep it as a remainder to do a thorough review of the code to remove all dead and non used code"* |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(delete-dead-code): implemented`): |
| Archived | Pending | | |

- **Track:** `Both`
- **Source:** `20261230-splash-animal-highlight` `G.261230111946` (`splash-animal-highlight` `/check-code` N1)
- **Bug ID:** `G.261230111946`
- **Player impact:** `not a bug`
- **Size:** `XL` · repo-wide dead code sweep, split per area
- **Branch:** `daily_feature`

## 1. Problem & Root Cause
Dead, unused fields, parameters, exports, and leftover code accumulate across the codebase over time. This card is a reminder to do a thorough review of the code and remove all dead and unused code (likely split into smaller scoped changes or its own spec).

### Known examples
- **1946 (`G.261230111946`) — Unused `AnimalNameHighlight.color` field:**
  - Declared on `AnimalNameHighlight` in `ts/types.ts:2191`.
  - Passed into `queueAnimalName` in `ts/sim/animalNames.ts:93` (called from `ts/sim/wildlife.ts:404` and `tests/animal-names.test.ts`).
  - Copied from `beat.color` in `ts/sim/episodeAnimalNames.ts:175,196`.
  - Never read anywhere in `ts/render/animalNames.ts`, `ts/render/phoneSplash.ts`, or elsewhere in `ts/` (labels use the splash gradient).

## 2. Proposed Fix & Files Touched
**Decided** (2026-12-30, `--qualify`): *"create a more generic bug : Delete dead code and then make this an example there. Lets keep it as a remainder to do a thorough review of the code to remove all dead and non used code"*. The approval covers only this.

Cause: not looked into beyond the `AnimalNameHighlight.color` example above. Audit the codebase in `--prepare` / `/ideate` to list dead and unused code and split into manageable removals if needed.

Files (for the first known example only; full list pending audit):
- `ts/types.ts`
- `ts/sim/animalNames.ts`
- `ts/sim/episodeAnimalNames.ts`
- `ts/sim/wildlife.ts`
- `tests/animal-names.test.ts`

## What this change can break
- **Stories:** TBD after full dead-code audit (first example touches animal name highlights across wildlife & episodes)
- **Elsewhere:** Shared types and simulation helpers (no visible change intended)
- **Sound and smoothness:** no — dead code removal only

## Must-run tests
- Proof kind likely needed: `unit` (`npm run typecheck` + `npm test` after removing dead code; exact tests to be finalized in `--prepare`)
- `tests/animal-names.test.ts`: passes with `color` removed from `queueAnimalName` / `AnimalNameHighlight`

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
N/A — code-only dead code cleanup; no routing or UI behavior changes intended.

### Track B — Visual, Simulation & Standards Retrofit
N/A — no visual, simulation, or standard changes intended; confirm zero behavior changes during audit.

### Track C — Process / Tooling
N/A — not a tooling change.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Live browser check | | | |
| Local checkpoint commit (`fix(delete-dead-code): implemented`) | | | |
| `/check-code <base-branch> plans/fixes/delete-dead-code` | | | |
| `/check-ui plans/fixes/delete-dead-code <base-branch> <url>` | | | |
