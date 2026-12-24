# Micro-Spec: Bubble-net story announces chapter 1 (`bubble-net-ch1-announce`)
- **Status:** Implemented (2026-12-24), built and reviewed in [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md)
- **Suitability:** local-ok — one value in one file, plus one table-style test
- **Track:** A (UI / Routing / State)
- **Source:** `plans/features/shipped/depth-column-explorer/DESIGN.md` `/check-ui` 2026-12-22 (seen in passing; the bug is on the day branch too). Vijay, 2026-12-22: "Looks like this should be a micro "fix"", "Write the card"
- **Player impact:** blocked · on opening · stays · everyone
- **Attached to:** `quick-fixes-20261224`

## Goal
The Humpback Bubble-Net story announces its first chapter when it starts.

## Budget
| Item | Value |
| :--- | :--- |
| Goals | 1 |
| Files | `ts/episodes/bubbleNet.ts`, `tests/sim-episode-telemetry.test.ts` |
| Read | `ts/episodes/bubbleNet.ts:36-66`; `tests/sim-episode-telemetry.test.ts:1-45` |
| Write | ~12 lines |
| New test doubles | 0 |
| Open decisions | 0 |

## Background & evidence (line numbers checked 2026-12-22 at `4d27d20`)
Open `/?episode=bubble_net` and wait 5 s: the Story card still shows the `index.html` default ("Welcome to the Deep").
- `announceEpisodeChapter()` (`ts/ui/episodeChapterStory.ts:19`) returns early when `ep.lastChapterAnnounced === chapter`. `-1` means "nothing announced yet".
- `createBubbleNetEpisodeState()` (`ts/episodes/bubbleNet.ts:64`) starts at `lastChapterAnnounced: 0`, so chapter 1's story card and narration (`bubble_net_ch0`) are skipped.
- The other 23 stories start at `-1`. Bubble-net chapters 2–4 are fine, and so is chapter 1 after a jump with key `1` (the jump resets the value to `-1`).

## Allowed files
- `ts/episodes/bubbleNet.ts`
- `tests/sim-episode-telemetry.test.ts`

## Failing test first
Add one `it(...)` at the top of the `Episode Telemetry & Models (Episodes 7-9)` block in `tests/sim-episode-telemetry.test.ts`: `starts every story with no chapter announced`. `EPISODE_CATALOG` and `createEpisodeTripState` are already imported there.
- For each `Object.values(EPISODE_CATALOG)` entry, call `createEpisodeTripState(entry.id, 'weddell', { rng: () => 0.25 })`.
- Collect the ids whose `episode?.lastChapterAnnounced` is not `-1`, and assert that list equals `[]`.

Today it fails with exactly `['bubble_net']`.

## Change
In `createBubbleNetEpisodeState()`, change `lastChapterAnnounced: 0` to `lastChapterAnnounced: -1`.

## Acceptance
- `npm run test:one -- dist-test/tests/sim-episode-telemetry.test.js`
- `npm run typecheck && npm test` (`npm run build` is denied to the local agent; `/check-fixes` runs it on the batch tip)
- `/check-ui`: 5 s after opening `/?episode=bubble_net`, the Story card reads `SPIRAL DIVE`, and the chapter 1 narration plays once.

## Out of scope
- `ts/ui/episodeChapterStory.ts`, the default text in `index.html`, and any story wording.

## Stop-and-ask triggers
- The new test names any story other than `bubble_net`.
- The same test fails with the same error on 3 runs: stop, write `## Builder notes`, hand back.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-24 | 680 of 680, as part of [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md) |
| `/check-code 20261223` | PASS | 2026-12-24 | As part of [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md): reviewed 46c1fd8, fixes verified at 54fe401 |
| `/check-ui plans/fixes/quick-fixes-20261224 20261223 http://localhost:8124` | PASS | 2026-12-24 | As part of [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md): reviewed 46c1fd8, fixes verified at 0cd5a8c |
