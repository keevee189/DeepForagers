# Fix Spec: Clickable pictures in the bug-sweep list (`bug-sweep-picture-links`)

> **How to use:** *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits the spec locally (`spec(bug-sweep-picture-links): approved`), then stops. Do not modify the tool until *"Start implementation"* (Phase 2a). Keep in the active folder until verified and explicitly archived (*"Verified, archive the fix"* → `plans/fixes/shipped/bug-sweep-picture-links/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-22 | Vijay: "Spec approved" |
| 2a — Build & Polish | Done | 2026-12-23 | Vijay: "Start implementation". Agents repo: branch `20261223-bug-sweep-picture-links`. Asked "Do the picture links open, and is this ready for review?", Vijay: "Ready for review" |
| 2b — Checkpoint & Review | PASS | 2026-12-23 | `8bc68be`, `agents@ba8fa51` |
| Archived | Done | 2026-12-23 | Vijay: "Verified, archive it"; agents repo: "Yes, merge it" (`agents@ba8fa51` in `main`, 71/71 from the live copy) |

- **Track:** `Process / Tooling`
- **Source:** Vijay, during `/bug-sweep 5`, 2026-12-22: "right now there is an image of a camera, but it is not clickable"

## Decision Log
| Date | Decision | Rejected, and why |
| :--- | :--- | :--- |
| 2026-12-22 | Link to the picture's full path, as the walk already does | Path relative to the repo: depends on the folder the session is in. Vijay confirmed that a full-path link opens in the Claude desktop app |
| 2026-12-22 | Link text is `📷 picture` | The bare icon: too small to click, above all on a phone |
| 2026-12-22 | Pictures stay out of the list | Showing them inline: several large screenshots would bury the ranking |

## 1. Problem & Root Cause
The `/bug-sweep` list marks a bug that has a picture with a plain 📷. It looks clickable but is not. To see the picture, the user has to jump to that bug.

`renderList` in `$AGENT_HOME/agents/tools/bug-sweep.mjs` (its `line` function) adds the text ` 📷` when any card of the stop has a picture. Each picture's full path (`file`), and whether it exists in this folder (`here`), are already known there. No test covers the icon.

## 2. Proposed Fix & Files Touched
The end of the line depends on the pictures of all the stop's cards, in card order:

| Pictures | Printed |
| :--- | :--- |
| None | nothing, as today |
| One in this folder | `[📷 picture](<full path>)` |
| Several in this folder | `[📷 1](<full path>) [📷 2](<full path>)`, and so on |
| Some in this folder, some not | links only for those in this folder, counted as above |
| Only some that are not in this folder | plain `📷`, as today: a link would be dead |

The notes after it (`· you said Fix soon`, `· ready`) stay where they are. The walk, the numbers, the order, the list saved for `/fix-bugs` and `SWEEP.md` do not change. `skills/bug-sweep/SKILL.md` needs no edit: it already says to copy the list as it is.

**Known limit:** a plain terminal may show the whole path. How Antigravity shows it has not been checked.

**Files, both in `$AGENT_HOME/agents`:**
- `tools/bug-sweep.mjs`: `renderList` only
- `tools/bug-sweep.test.mjs`: one case for each row of the table above, and one with a note after the link

## 3. Track Checklists
Tracks A and B: `N/A — tool only, no app code`.

### Track C — Process / Tooling
- [x] **Where it lives:** this spec in DeepForagers, merged into the day branch. The code in `$AGENT_HOME/agents`, on a branch from its `main`, merged there only on Vijay's separate OK.
- [x] **Who runs it:** Claude (`vijay`) and Antigravity (`vijay_oci`), through `/bug-sweep`.
- [x] **What it can change:** nothing new. Only the printed text differs. The script still writes only the `--list` file, and `SWEEP.md` with `--save`.
- [x] **Trial:** see below.
- [x] **Undo:** `git revert` of the fix commit in `$AGENT_HOME/agents`.

### Trial
From the DeepForagers folder on the day branch, on its real open cards. `<tool>` is `tools/bug-sweep.mjs` in the agents worktree, and `<tmp>` is a new scratch folder, so that the real saved list is not touched:
```bash
node <tool> --json > <tmp>/cards.json
node <tool> --judged <tmp>/judged.json --cards <tmp>/cards.json --list <tmp>/list.json --all
```
Write `<tmp>/judged.json` first, as `/bug-sweep` step 2 says. Expected:
1. Each bug with one picture ends in one `📷 picture` link. `atlas-moved-marker-dot-hidden` (two pictures) has `📷 1` and `📷 2`. If it has been fixed by then, use another card with two pictures; if there is none, the test covers it.
2. Every linked file exists.
3. The same run with the tool from `main` differs only in the 📷 part of those lines.
4. Vijay clicks one link in the desktop app and the picture opens.

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `node --test tools/bug-sweep.test.mjs tools/fix-bugs.test.mjs` (agents repo) | PASS | 2026-12-23 | 71/71 at `ba8fa51`; the new test failed before the change |
| `npm run typecheck && npm run build && npm test` (DeepForagers) | PASS | 2026-12-23 | 649/649 |
| Trial | PASS | 2026-12-23 | The two commands under Trial, at `ba8fa51`, on 16 stops. (1) 7 stops with one picture end in `📷 picture`, and `atlas-moved-marker-dot-hidden` in `📷 1` `📷 2`. (2) All 9 linked files exist. (3) Against `main` (`a94e7fd`), the output, walk included, is identical once the links are turned back into 📷, and the saved lists differ only in their time. (4) Vijay clicked the links. Repeated in the review at `agents@ba8fa51` with `--repo`: same result. Builder and reviewer were the same Claude session |
| Local checkpoint commit (`fix(bug-sweep-picture-links): implemented`) | Done | 2026-12-23 | `8bc68be`, `agents@ba8fa51` |
| `/check-code 20261223` (agents repo: `main`) | PASS | 2026-12-23 | Reviewed `8e3e7dc`, `agents@ba8fa51`; Must-Fix: 0; deferred: none. Six deliberate breaks of the new code were all caught by the new test |
| `/check-ui` | N/A — nothing shipped changed | | Replaced by the trial |
