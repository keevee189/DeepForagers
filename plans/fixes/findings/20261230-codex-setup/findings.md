# Findings: codex-setup, 2026-12-30

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| X.261230204800 | Clarify `EROFS` error when `show-ready` runs in a read-only sandbox | `agents/tools/show-ready.mjs:46` | In a read-only Codex sandbox, `show-ready` exits with a raw `EROFS ... mkdtemp` error instead of a short message explaining what to do. | Run `show-ready.mjs` inside a read-only Codex sandbox where `os.tmpdir()` is not writable. | `runGit` calls `fs.mkdtempSync` for the temp stdin file without catching `EROFS`. |

- **X.261230204800:** `codex-setup` `/check-code` round 2 N3 (nice-to-have); no picture for this CLI error message.
