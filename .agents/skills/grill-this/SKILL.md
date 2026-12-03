---
name: grill-this
description: Adversarial staff-engineer review of the current git diff against REQUIREMENTS.md and DESIGN.md
---
Arguments: `$1` = `<base-branch>` (optional `$2` = `<feature-folder>`; otherwise identify the active `DESIGN.md` from the branch diff).

**Pre-flight git check:** Run `git status --porcelain` first. If any uncommitted or untracked files exist, list them, warn the user, and **stop** — only proceed if the user gives an explicit thumbs-up (otherwise let the user commit/clean the repo and re-run).

Once cleared, compute `<merge-base>` via `git merge-base $1 HEAD` and inspect `git diff <merge-base>` (plus any untracked files from `git status` if approved). Audit every change strictly against repo-root `REQUIREMENTS.md`, the feature's `DESIGN.md`, and `rules/standards/`. Challenge edge cases, race conditions, error handling, and weak or mocked tests. Do not edit files—report concrete findings first.
