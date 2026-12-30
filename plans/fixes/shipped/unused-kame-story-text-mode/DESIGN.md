# Fix Spec: Delete the unused "kame" mode of the Story card text (`unused-kame-story-text-mode`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-25 | *"if 21 is a small refactor where we will just delete some code, we should take care of it"*, *"Yes, both"* (`bug-run --qualify`) |
| 2a — Build & Polish | Done | 2026-12-30 | Removed `'kame'`, `kameTalkActive`, and `kameTranscript` from `hud.ts` and `tests/liveCaptions.test.ts` |
| 2b — Checkpoint & Review | PASS | 2026-12-30 | Commit (`fix(unused-kame-story-text-mode): implemented`): `df1c560f`; built by Gemini Neon (Medium); waits for `/check-daily` |
| Archived | Implemented | 2026-12-30 | Moved to `plans/fixes/shipped/unused-kame-story-text-mode`; merged into `20261230-feature` (waits for `/check-daily`) |

- **Track:** `Track A — UI / Routing / State`
- **Branch:** `daily_feature`
- **Source:** `20261224-quick-fixes-20261224` F6
- **Bug ID:** C.261225012036
- **Player impact:** not a bug
- **Prepared:** 2026-12-25, claude, at b1fd979

## 1. Problem & Root Cause
`resolveStoryDockBodyText` (`ts/ui/controllers/hud.ts`) still has a mode that shows Kame's words in the Story card. The only caller, `_syncStoryBodyText`, always passes `kameTalkActive: false`; only a test uses the mode. Kame's answers have had their own panel since then.

## 2. Proposed Fix & Files Touched
**Decided** (2026-12-25, --qualify): delete the mode and its test case. Nothing changes on screen. Vijay: *"if 21 is a small refactor where we will just delete some code, we should take care of it"*, *"Yes, both"*. The approval covers only this.

- Remove `'kame'` from `StoryDockBodyMode`, `kameTalkActive` and `kameTranscript` from the input, the first `if`, and point 1 of the comment.
- Files: `ts/ui/controllers/hud.ts`, `tests/liveCaptions.test.ts` (one case goes, the others lose the field). `REQUIREMENTS.md` and `README.md` only if a sentence describes the old mode.

## Must-run tests
- No new test: only unused code goes. `npm run typecheck` and the other cases of `tests/liveCaptions.test.ts` pass, with their expected texts unchanged.
- `grep -rn "kameTalkActive\|kameTranscript" ts tests` finds nothing.
- `1280×800`, one story: captions on, captions off, and a talk with Kame (`?test=true&mockVoice=1`) look as before.

## What this change can break
- **Stories:** none
- **Elsewhere:** shared code, which every story uses (`ts/ui/controllers/hud.ts`)
- **Sound and smoothness:** no sound, narration or timing was changed

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** N/A — dead code removal only (no optional input semantics changed).
- [x] **Idempotency & Re-Entry:** N/A — dead code removal only.
- [x] **History & Focus Hygiene:** N/A — dead code removal only (verified `Esc` to Atlas on phone & Kame voice dismiss on desktop).
- [x] **Panel-Swap Consistency:** N/A — dead code removal only (Kame conversation overlay covers Story Dock identically).

### Track B — Visual, Simulation & Standards Retrofit
N/A — nothing drawn changes

### Track C — Process / Tooling (replaces A and B)
N/A — app code

## Also fixed
*(Leave empty. The reviews add what they fixed beyond this spec, and the next reviewer checks every row.)*
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-30 | Full unit run at `df1c560f`: 798/798 essential + 156/156 exhaustive unit tests passed; 0 of 56 browser tests; the whole essential suite runs in `/check-daily` |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | PASS | 2026-12-30 | Desktop `1280×800` (brinicle ch 1: CC on, CC off, Kame talk `?test=true&mockVoice=1` + `Esc` restore) & phone `390×844` (CC on + `Esc` to Atlas) on random port `34585`; zero app errors |
| Trial (`Process / Tooling` only; replaces the browser check and `/check-ui`) | N/A | 2026-12-30 | N/A — app code |
| Local checkpoint commit (`fix(<id>): implemented`) | PASS | 2026-12-30 | `df1c560f` |
| `/check-code 20261230-feature plans/fixes/unused-kame-story-text-mode` | PASS (2026-12-30, plans/code_reviews/20261230_fixes_check/report.md) | 2026-12-30 | Branch: `daily_feature`; checked by `/check-daily` |
| `/check-ui plans/fixes/unused-kame-story-text-mode 20261230-feature` | PASS (2026-12-30, plans/code_reviews/20261230_fixes_check/report.md) | 2026-12-30 | Branch: `daily_feature`; checked by `/check-daily` |
