# Merge Gates

One row per `/ship-build merge-gate` run (Mode B) and per `/ship-build merge-main` fast-forward (Mode C). `merge-main` refuses unless the last gate row is `PASS` on the exact day-branch tip (ignoring the gate-record commit itself). Added by `process-hardening` #6 (2026-12-19); merges before that are not recorded here.

| When | Branch | Sha tested | npm test | test:ui | check-ui | Result |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
