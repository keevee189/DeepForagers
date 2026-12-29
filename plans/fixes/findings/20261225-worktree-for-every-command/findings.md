# Findings: worktree-for-every-command, 2026-12-25

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| C.261225173921 | Raw git error during a rebase | `tools/worktree.mjs`, `add` and `remove` | While a branch is being rebased, git's own message appears instead of a clear one. Nothing is lost | Start a rebase that stops in a worktree, then `add` or `remove` that branch | A rebase leaves the worktree on no branch, so the script does not find it |
| C.261225173922 | `remove` leaves a folder without saying so | `tools/worktree.mjs`, `remove` | If the worktree is on no branch, only the branch is removed. The folder and its commits stay, and `list` still shows them | `add X`, `git switch --detach` there, commit, `remove X` | It looks for the worktree by its branch |
| C.261225173923 | Unclear error when a file is in the way | `tools/worktree.mjs`, `add` | "ENOTDIR: not a directory" instead of a clear reason. Nothing changes | Make a file at `.claude/worktrees/X`, then `add X` | The check for leftovers expects a folder |

- **C.261225173921:** `worktree-for-every-command` trial N4, caused by this change. No picture: a script message
- **C.261225173922:** `worktree-for-every-command` trial N5, caused by this change. No picture: a script message
- **C.261225173923:** `worktree-for-every-command` trial N6, caused by this change. No picture: a script message
