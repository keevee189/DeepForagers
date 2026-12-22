# Fix Spec: `/project-summary` morning report (`project-summary-skill`)

> **Status:** `Approved` (2026-12-16). Track: `Process / Tooling`. Draft by Claude, 2026-12-16. Builder: Antigravity. Expect 2-3 iterations after first runs.

## Status & Sign-Off Log
| Gate | Status | Date | Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-16 | Vijay (12:38 PM ET): "fix spec approved. just commit it in the main repo. i will let anti gravity take it over from there" |
| 2a Build | Pending | | |
| 2b Review | Pending | | |
| Archived | Pending | | |

### Decision Log
- **2026-12-21 (plan change, §3):** micro-card status and the `local-ok` flag come from the card folders only. The guide's old index had wrong statuses and moved to `plans/fixes/micro/HISTORY.md`. Vijay: "Yes, do it".
- **2026-12-21 (plan change, §3):** stuck re-check detection matches per-item `(2/2)` counts from the updated review row format (plus legacy `re-check 2/2`). Vijay: "yes please".

## 1. Goal
One command each morning that tells Vijay, on one screen: what needs him, what's urgent, what's ready for agents, and what's untidy. It must be cheap enough to run daily on a local model (Qwen) or Antigravity, without Claude quota.

**Design rule:** a script collects every number; the model only writes the 3-line "Suggested focus" and phrasing. The model never counts.

## 2. Where it lives
- Shared skill (generic, any project using the scaffold plans layout): `$AGENT_HOME/agents/skills/project-summary/`
  - `SKILL.md`: how to run, how to read the JSON, report template, rules.
  - `summary.mjs`: Node script, no dependencies. `node summary.mjs <repo-path> [--json] [--day-branch <name>]`.
- Output: printed to the chat, and saved to `<repo>/.reports/project-summary/<YYYYMMDD>.md` (gitignored; keep the last 14, prune older).
- If `AGENT_HOME` is unset, stop and ask (standing rule).

## 3. Data sources and how the script reads them
| Source | What it reads | Notes |
| :--- | :--- | :--- |
| `plans/fixes/*/DESIGN.md`, `plans/features/*/DESIGN.md`, `plans/episodes/*/DESIGN.md` (not `shipped/`, not `abandoned/`) | Status (table `Status` field or `> **Status:**` line), sign-off log rows, `Priority:`, `Blocked by:` | Open items |
| `plans/*/shipped/*` | Folder mtime from `git log -1 --format=%cs` | "Shipped in last 7 days" count |
| `plans/fixes/micro/*/DESIGN.md` | Card status, `local-ok` flag | Micro cards |
| `plans/fixes/ui-issues/*/report.md` | Rows not marked fixed/accepted | Open UI issues |
| git | Local branches, ahead/behind upstream, merged into day branch, last commit date, `git worktree list`, dirty tree | Bookkeeping |
| `.reports/` (optional) | Last Qwen batch / check-fixes report, last check-weekly result if present | Health |

### Gate derivation (per open spec)
| Signal | Bucket |
| :--- | :--- |
| Status `Exploring` | Waiting on Vijay: spec approval |
| Status `Approved`, 2a empty | Ready to build |
| 2a filled, 2b/review rows empty | Building / needs review |
| Review row starts with `PASS`, not archived | Waiting on Vijay: "Verified, archive the fix" |
| Any row with `BLOCKED`, a per-item `(2/2)` re-check count, or legacy `re-check 2/2` | Waiting on Vijay: blocked / stuck |
| Row `PASS AFTER FIXES` / `FAIL` with open Must-Fix | Urgent |
| No status line or no sign-off log | Needs tidying |

**Age** = days since the last dated sign-off row (fallback: last git commit touching the file).

## 4. Report template (one screen)
```
# Morning summary — <date>, branch <current> (day branch <name>)

## Waiting on you (<n>)
- [approve spec] <id> — <age>d — <one-line title>
- [archive] <id> — review PASS <date>
- [blocked] <id> — <blocked item>
- [decision] <id> — open question in §Questions

## Urgent (<n>)
- <id> — open Must-Fix / stuck at 2/2 / P1

## Counts
| | Exploring | Approved | Building | In review | Shipped (7d) |
| Fixes | | | | | |
| Features | | | | | |
| Episodes | | | | | |
| Micro cards | | | | | |
Open UI issues: <n> (oldest <age>d)

## Ready for agents
- Antigravity/Neon: approved, unbuilt specs (oldest first)
- Qwen tonight: approved micro cards marked local-ok (proposed batch of up to 3)

## Branches & tree
- Unpushed: <branch> (+<n>)
- Not merged into day branch: <branch>
- Stale (>7d, merged): <branch>  → safe to delete?
- Worktrees: <list>   Dirty tree: yes/no

## Needs tidying
- <file> — no status line / no sign-off log / priority missing

## Suggested focus (model-written, max 3 lines)
```

## 5. Template change (small)
Add two optional lines to `plans/fixes/FIX_TEMPLATE.md` (and the scaffold template), under Track:
- `**Priority:** P1 (blocks users or other work) / P2 (this week) / P3 (someday)`
- `**Blocked by:** <spec id, decision, or none>`
Missing priority defaults to P2 and appears under "Needs tidying" only on the weekly run, so old specs don't flood the report.
Keep any strings `tests/standards-sync.test.ts` checks.

## 6. Out of scope for v1
- Running `npm test` (slow). v2 option: `--with-tests` flag, or read a cached result.
- Render deploy status (no API access set up). v2: compare `origin/main` to the deployed commit if Render exposes it.
- File-size budget warnings (v2: read `tests/file-size-budget` output).
- Scheduling. Vijay runs it by hand for the first week; automate once the format settles.

## 7. Iteration plan
1. v1: script + skill, run on DeepForagers, Vijay reads it 3 mornings.
2. Each morning Vijay notes: what he acted on, what he ignored, what was wrong. Log in §9.
3. v2: drop ignored sections, fix wrong counts, add the most-wanted v2 item.

## 8. Verification
| Check | Result | Notes |
| :--- | :--- | :--- |
| `node summary.mjs <repo> --json` runs < 5 s, no deps | | |
| Hand count of 5 random specs matches the script's buckets | | Proves no miscounting |
| `check-skills-followup` shows as "archive" (review PASS, not archived) | | Known answer on 20261216 |
| `split-hotties` shows as "Ready to build" | | Known answer |
| Report fits one screen (~60 lines) | | |
| `/check-code` names `agents@<sha>` | | |
| `npm test` green (template edit) | | |

## 9. Morning feedback log
| Date | Acted on | Ignored | Wrong / missing |
| :--- | :--- | :--- | :--- |
