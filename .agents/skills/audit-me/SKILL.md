---
name: audit-me
description: Adversarial review of a live feature URL and git diff against the feature folder's DESIGN.md and REQUIREMENTS.md
---
Act as an adversarial staff engineer and UX auditor. Do NOT modify any files.

Arguments: `$1` = `<feature-folder>` (e.g., `plans/FUTURE_EPISODES/<slug>`), `$2` = `<base-branch>`, `$3` = `<live-url>`.

**Pre-flight git check:** Run `git status --porcelain` first. If any uncommitted or untracked files exist, list them, warn the user, and **stop** — only proceed if the user gives an explicit thumbs-up (otherwise let the user commit/clean the repo and re-run).

Once cleared:
1. Read `$1/DESIGN.md` and repo-root `REQUIREMENTS.md` (plus `$1/REQUIREMENTS.md` if present; ensure at least one exists), along with the active standards in `rules/standards/`.
2. Compute `<merge-base>` via `git merge-base $2 HEAD` and inspect `git diff <merge-base>` (plus any untracked files from `git status` if running with user approval on a dirty tree).
3. Open the live feature URL `$3` in the browser (checking both desktop `1280×800` and mobile `390×844` viewports, chapters, and X-Ray where applicable).

Produce a blunt, structured critique across these 5 dimensions:
1. **Correctness, Claims & Edge Cases:** Does behavior strictly match `DESIGN.md` (including its Science Claims Table and Standards Compliance checklist), `REQUIREMENTS.md`, and `rules/standards/`? Check console errors, empty/error states, race conditions, and unhandled inputs.
2. **Flow & Intuitiveness:** Walk through the user journey in the browser. Flag confusing labels, HUD/callout collisions, dead ends, extra clicks, or layout friction.
3. **Performance:** Check for unnecessary re-renders, frame-rate (`60Hz` vs. `120Hz`) scaling bugs, uncached per-frame allocations, blocking network waterfalls, memory leaks, or sluggish UI interactions.
4. **Readability & Maintainability:** Flag overly complex functions, duplicated logic, unclear naming, or violations of `AGENTS.md`.
5. **Test Coverage & Integrity:** Audit the test files in the diff. Flag missing edge-case tests, weak assertions, or tests that mock away real behavior instead of testing it.

End with a prioritized **Must-Fix vs. Nice-to-Have** punch-list with exact file paths and line numbers.
