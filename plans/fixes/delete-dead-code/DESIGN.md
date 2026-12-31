# Spec: Delete dead code (`delete-dead-code`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Parked | 2026-12-30 | Created via `bug-run --qualify` from **1946** (`G.261230111946`), then parked as a future code-path analysis spec: *"1946 needs no preparation. It will be a detailed code inspection to eliminate dead code. lets write it as a spec and one day, when we have free time, we can come and run some code path analysis and get rid of those dead trunks"* (`1`, to *"Type 1 if you want me to update `plans/fixes/delete-dead-code/DESIGN.md` and mark it `Parked`."*) |
| 2a — Build & Polish | Pending | | Pick up when free; split into per-area PRs/cards before building |
| 2b — Checkpoint & Review | Pending | | |
| Archived | Pending | | |

- **Track:** `Both`
- **Source:** `20261230-splash-animal-highlight` `G.261230111946` (`splash-animal-highlight` `/check-code` N1)
- **Bug ID:** `G.261230111946`
- **Player impact:** `not a bug`
- **Priority:** lowest (low — Vijay, 2026-12-30)
- **Size:** `XL` · repo-wide dead code sweep, split per area
- **Branch:** `daily_feature`

## 1. Problem & Goal
Dead, unused fields, parameters, exports, helpers, CSS rules, and unreachable branches accumulate across the codebase over time. This parked spec captures the goal of running a thorough code-path inspection when there is free time, identifying dead trunks with high confidence, and removing them safely without changing player-visible behavior.

### Known examples
- **1946 (`G.261230111946`) — Unused `AnimalNameHighlight.color` field:**
  - Declared on `AnimalNameHighlight` in `ts/types.ts:2191`.
  - Passed into `queueAnimalName` in `ts/sim/animalNames.ts:93` (called from `ts/sim/wildlife.ts:404` and `tests/animal-names.test.ts`).
  - Copied from `beat.color` in `ts/sim/episodeAnimalNames.ts:175,196`.
  - Never read anywhere in `ts/render/animalNames.ts`, `ts/render/phoneSplash.ts`, or elsewhere in `ts/` (labels use the splash gradient).

## 2. Proposed Analysis & Split Approach
When this spec is resumed:
1. **Static discovery (read-only):**
   - Run an unused-symbol / dead-export pass across `ts/`, `server/`, and `tests/` (checking unused exports, unused type fields, write-only properties, unused function parameters, and unreachable branches).
   - Check `styles/` for unreferenced selectors and classes.
   - Check `ts/types.ts` for orphaned interfaces/fields (like `AnimalNameHighlight.color`).
2. **Manual call-path verification:**
   - For every candidate, trace callers and dynamic/string references (HTML templates, DOM selectors, CSS classes, localStorage keys, API routes, episode configs, tests) to rule out false positives.
   - Classify each hit as: **Safe to remove**, **Needs careful check**, or **Keep (referenced dynamically / intentionally exported)**.
3. **Split by area before editing:**
   - Break removals into small, reviewable batches so nothing risky hides in a giant diff:
     - `ts/types.ts` + `ts/sim/` (including the `AnimalNameHighlight.color` example above)
     - `ts/render/`
     - `ts/ui/`
     - `styles/`
     - `server/`
4. **Verify each batch:**
   - Run `npm run typecheck && npm run build && npm test` after each area batch.
   - Confirm zero unintended visual/runtime changes on affected screens if any UI/render/CSS code is removed.

## What this change can break
- **Stories:** TBD per area batch (first example touches animal name highlights across wildlife & episodes)
- **Elsewhere:** Shared types, simulation helpers, renderers, UI, CSS, or server code — depending on what the audit removes
- **Sound and smoothness:** no — dead code removal only (verify no dynamic/side-effecting paths are dropped)

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
N/A — parked dead-code cleanup spec; no routing or UI behavior changes intended.

### Track B — Visual, Simulation & Standards Retrofit
N/A — parked dead-code cleanup spec; no visual, simulation, or standard changes intended.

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
