# Micro-Spec: 2.5D parity and seek determinism for all 4 chapters (`depth25d-all-chapters-test`)
- **Status:** Implemented (2026-12-24), built and reviewed in [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md)
- **Suitability:** needs bigger model — the widened test fails today on one real bug (`orca_wave_wash` chapter 4, below) whose cause is not traced. Once that is fixed, the test half alone would be local-ok. *(Redrafted 2026-12-19 from the uncommitted 2026-12-15 draft, which assumed test-only.)*
- **Track:** Test + B (continuity) — `dimensional-rendering-spec.md` §3.5 (synced `projectCreatureScreenX` / `computeCreatureDepth` hit-testing), `episode-pacing-and-continuity-spec.md` (C⁰ continuity across chapter boundaries).
- **Source:** 2026-12-15 micro-card shortlist #4.
- **Player impact:** no visible effect · unusual steps · stays · everyone
- **Attached to:** `quick-fixes-20261224`

## Goal
`tests/depth25d.test.ts` checks every episode's spotlight features in **all 4 chapters**, not only chapter 2: finite world positions, at least one visible feature per chapter, and the same positions after seeking away and back. And the one episode that fails this today is fixed.

## Background & evidence (checked at `8374bfb`, 2026-12-19)
- Today's test `tests/depth25d.test.ts:321-350` ("All episodes 2.5D parity & seek determinism") only seeks to chapter index 1 and checks `keys.slice(3, 6)`, then seeks to index 3 and back.
- Each episode declares 12 keys in `EPISODE_SPOTLIGHT_KEYS_BY_EPISODE`, 3 per chapter (`keys.slice(c * 3, c * 3 + 3)`).
- **Probe run (scratch script against `dist-test`, all 24 episodes, each chapter, seek to `(c + 2) % 4` and back):** every chapter has finite positions and at least one visible feature. One failure:
  - `orca_wave_wash` chapter 4: after `seekEpisodeToChapter(s, 3)` → `seekEpisodeToChapter(s, 2)` → `seekEpisodeToChapter(s, 3)`, `orcawash_bubble_burst` moves x 887.8 → 900.8 and `orcawash_seal_escape` x 939.8 → 952.8 (depths unchanged). Seeking away to chapter 1 or 2 and back is stable. Both resolve from `ep.sealX` / `ep.bubbleRings[0]` / `ep.floeX` in `ts/episodes/featureWorldPos.ts:302-310`, so some seal or floe state survives the chapter 3 → 4 seek. Cause not traced; start in `ts/episodes/orcaWaveWash.ts` and the orca branch of `seekEpisodeToChapter`.

## Allowed files
1. `tests/depth25d.test.ts`: widen the loop at `:321-350` to all 4 chapters (seek to `c`, check that chapter's 3 keys; seek to `(c + 2) % 4` and back; assert deep-equal). Keep the episode-count and 12-key assertions.
2. The orca fix: `ts/episodes/orcaWaveWash.ts` and/or the orca seek path, smallest change that makes chapter 4 entry independent of the chapter you came from. Any change to shared seek code used by other episodes is a stop-and-ask.

## Failing test first
Widen the test first and confirm it fails only on `orca_wave_wash` chapter 4 with the drift above. Record that run.

## Acceptance
```bash
npm run build:tests 2>&1 | tail -30 && node --test dist-test/tests/depth25d.test.js 2>&1 | tail -30
npm run typecheck 2>&1 | tail -30 && npm run build 2>&1 | tail -30 && npm test 2>&1 | tail -30
```
Plus `/check-ui`: `?episode=orca_wave_wash&chapter=4` reached by seeking from chapter 3 and from chapter 1 at 1280×800 shows the seal and bubble burst in the same place.

## Out of scope
Spotlight copy, other episodes' layouts, the humboldt / thermal-plume checks at the end of the same test.

## Stop-and-ask triggers
- The widened test fails for any episode or chapter other than `orca_wave_wash` chapter 4.
- The orca fix changes positions on a fresh (unseeked) chapter 4 entry.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-24 | 680 of 680, as part of [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md) |
| `/check-code 20261223` | PASS | 2026-12-24 | As part of [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md): reviewed 46c1fd8, fixes verified at 54fe401 |
| `/check-ui plans/fixes/quick-fixes-20261224 20261223 http://localhost:8124` | PASS | 2026-12-24 | As part of [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md): reviewed 46c1fd8, fixes verified at 0cd5a8c |
