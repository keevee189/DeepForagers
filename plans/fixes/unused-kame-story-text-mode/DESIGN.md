# Fix Spec: Delete the unused "kame" mode of the Story card text (`unused-kame-story-text-mode`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-25 | *"if 21 is a small refactor where we will just delete some code, we should take care of it"*, *"Yes, both"* (`bug-run --qualify`) |
| 2a — Build & Polish | Done | 2026-12-30 | Removed `'kame'`, `kameTalkActive`, and `kameTranscript` from `hud.ts` and `tests/liveCaptions.test.ts` |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(unused-kame-story-text-mode): implemented`): |
| Archived | Pending | | |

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

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
- [ ] **Omitted vs. Explicit Inputs (Tri-State):** Omitted optional flags (`null`/`undefined`) preserve existing user state (`localStorage`, active toggles) rather than resetting to `false`.
- [ ] **Idempotency & Re-Entry:** Firing a route, action, or `popstate` for the *already active* experience preserves in-flight state (chapter, elapsed progress).
- [ ] **History & Focus Hygiene:** Subsidiary/overlay transitions avoid flooding browser history and move focus out of newly hidden elements.
- [ ] **Panel-Swap Consistency:** When an action swaps one floating panel for another, align anchor offsets (`bottom`/`right`), surface tone, and width transitions.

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
| `npm run typecheck && npm run build && npm test` | | | |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | | | |
| Trial (`Process / Tooling` only; replaces the browser check and `/check-ui`) | | | Command, commit, expected vs. actual; repeated by the reviewer |
| Local checkpoint commit (`fix(<id>): implemented`) | | | Clean git tree before review |
| `/check-code <base-branch> plans/fixes/<id>` | | | Reviewed sha; Must-Fix resolved and re-checked to `PASS`; deferred items |
| `/check-ui plans/fixes/<id> <base-branch> <url>` (whenever shipped files changed; else `N/A — nothing shipped changed`) | | | Fresh build; Must-Fix resolved and re-checked to `PASS` |
