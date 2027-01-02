# Merge Gates

Since 2026-12-26 one row per `/wrap-daily`: `PASS` (`main` moved forward), `NO` (Vijay kept it out) or `FAIL` (the build or a unit test; until 2026-12-26 also a browser test); the tests are in `plans/daily_wraps/`. Before that, one row per `/ship-build merge-gate` run (Mode B) and per `/ship-build merge-main` fast-forward (Mode C). `merge-main` refused unless the last gate row is `PASS` on the exact day-branch tip (ignoring the gate-record commit itself). Added by `process-hardening` #6 (2026-12-19); merges before that are not recorded here.

| When | Branch | Sha tested | npm test | test:ui | check-ui | Result |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 2026-12-20 00:14 EST | 20261219 | 714aec0 | 567/567 | 47/47 | PASS | PASS |
| 2026-12-20 00:16 EST | main ← 20261219 | adb5480 | | | | merged (ff) |
| 2026-12-20 22:37 EST | 20261220 | 925a37e | 576/576 | 47/47 | PASS | PASS |
| 2026-12-20 22:50 EST | main ← 20261220 | be102db | | | | merged (ff) |
| 2026-12-22 02:01 EST | 20261221 | 5ed31ac | 622/622 | 51/51 | PASS AFTER FIXES (1 Must-Fix: app does not start on a returning visitor's first load after the update) | FAIL |
| 2026-12-22 02:04 EST | 20261221 | 3a74883 | 622/622 | 51/51 (run at 5ed31ac; only plans/ changed since) | PASS (Vijay accepted: first load after the update fails once, pre-existing; carded: back-nav-stale-dom-cache; blocked: smoothness (rig-throttled rAF), real mic & phone) | PASS |
| 2026-12-22 02:04 EST | main ← 20261221 | 9891ccb | | | | merged (ff) |
| 2026-12-22 23:40 EST | 20261222 | 947b6b4 | 649/649 | 60/60 | PASS AFTER FIXES (1 Must-Fix: on upright phones, tapping an Atlas group can open one of its dives instead of its card; same on `main`; blocked: smoothness (rig-throttled rAF), real phone) | FAIL |
| 2026-12-22 23:42 EST | 20261222 | 95988fa | 649/649 | 60/60 (run at 947b6b4; only plans/ changed since) | PASS (Vijay accepted: tapping an Atlas group on an upright phone can open a dive, pre-existing; carded: atlas-group-tap-opens-dive; blocked: smoothness (rig-throttled rAF), real phone) | PASS |
| 2026-12-22 23:44 EST | main ← 20261222 | 171984d | | | | merged (ff) |
| 2026-12-24 23:42 EST | 20261223 | 4de9826 | 762/762 | 62/62 (run at b6f8ecd; only plans/ changed since) | PASS (no Must-Fix; listed: N1, N2 (plans/fixes/findings/20261224-merge); simulated input; blocked: smoothness of Atlas and Depth (no real GPU), real mic & phone long press) | PASS |
| 2026-12-24 23:42 EST | main ← 20261223 | e79c13c | | | | merged (ff) |
| 2026-12-26 13:40 EST | 20261225 | bde9534 | 802/802 | 62/63 | wrap: not started | FAIL (Top bar: the test looks while the start screen is still fading; the app is right) |
| 2026-12-26 14:03 EST | 20261225 | bde9534 | 802/802 | 62/63 (Top bar: flaw in the test, only reported) | wrap: 29 tests, 5 small bugs (20261226-wrap F1 to F5) | PASS, main moved forward |
| 2026-12-26 14:34 EST | 20261225 | c226ca0 | 802/802 | not run, no app file changed | wrap: 0 tests, nothing broken | PASS, main moved forward |
| 2026-12-27 00:54 EST | 20261226 | a4fcc5a | 838/838, passed at a4fcc5a | 64/64, passed at a4fcc5a | wrap: 9 ok, 0 not done, nothing broken | PASS, main moved forward |
| 2026-12-27 19:22 EST | 20261227 | 3b1c78d | 852/852 (skipped, passed at 3b1c78d) | 64/64 (skipped, passed at 3b1c78d) | wrap: 9 ok, 4 not done, nothing broken | PASS, main moved forward |
| 2026-12-28 19:10 EST | 20261228 | 53415a29 | 861/861 (skipped, passed at d81a38a5) | 63/64 (skipped, passed at d81a38a5; 1 unreliable passed 3/3 alone) | wrap: 4 ok, 0 not done, 9 struck, nothing broken | PASS, main moved forward |
| 2026-12-29 20:35 EST | 20261229 | 0e0bf4be | 871/871 (skipped, passed at f6203d13) | 56/56 (skipped, passed at f6203d13) | wrap: 14 ok, 0 not done, nothing broken | PASS, main moved forward |
| 2026-12-30 18:25 EST | 20261230 | ae2a0ea1 | 799/799 (skipped, passed at ae2a0ea1) | 56/56 (skipped, passed at ae2a0ea1) | wrap: 13 ok, 0 not done, nothing broken | PASS, main moved forward |
| 2027-01-01 00:28 EST | 20261231 | fad7c73c | 801/801 (skipped, passed at fad7c73c) | 61/61 (skipped, passed at fad7c73c) | wrap: 4 ok, 1 not done, 2 struck, nothing broken | PASS, main moved forward |
| 2027-01-01 22:21 EST | 20270101 | 62ec389c | 801/801 (skipped, passed at 62ec389c) | 61/61 (skipped, passed at 62ec389c) | wrap: 6 ok, 1 not done, nothing broken | PASS, main moved forward |
