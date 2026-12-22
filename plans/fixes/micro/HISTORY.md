# Micro-card history

Past batches, moved out of [`README.md`](./README.md) so the card rules stay short. **History only:** statuses here are as of each date. A card's own `Status:` line is the current state.

## Batch `20261221-micro-night-1` (cards re-checked 2026-12-21 at `2325ea7`)
**Result: 5 of 5 PASS, archived 2026-12-21** ([batch record](./batches/20261221-micro-night-1.md)).
All five pass `micro-size`, and each card's test was proven in a scratch copy (fails first or caught by its mutation check, then 582/582 green). Approved by Vijay, 2026-12-21: "Spec approved".

| # | Card | Shape | Visible |
| :-: | :--- | :--- | :--- |
| 1 | [`expressive-routes-6flag-comments`](../shipped/expressive-routes-6flag-comments/DESIGN.md) | 3 comments + scan test | no |
| 2 | [`real-speed-badge-test-scan-helper`](../shipped/real-speed-badge-test-scan-helper/DESIGN.md) | test-only rewrite | no |
| 3 | [`quick-tour-q-over-passport`](../shipped/quick-tour-q-over-passport/DESIGN.md) | one guard line + test | yes |
| 4 | [`quick-tour-stage-keyboard`](../shipped/quick-tour-stage-keyboard/DESIGN.md) | 3 attributes + key listener + test | yes |
| 5 | [`voice-mock-budget-unit-test-2`](../shipped/voice-mock-budget-unit-test-2/DESIGN.md) | test-only, attempt 2 | no |

Not in the batch: [`autoplay-unlock-skip-mute-click`](./autoplay-unlock-skip-mute-click/DESIGN.md) (needs decision: cannot be reproduced as written), [`quick-tour-overlay-guards`](./quick-tour-overlay-guards/DESIGN.md) and [`quick-tour-a11y-focus-trap`](./quick-tour-a11y-focus-trap/DESIGN.md) (bigger model: no shared DOM helper).

## Status (2026-12-19, re-checked at `8374bfb`)
Every open card was re-read against today's code after this week's file splits; paths and line numbers are current as of `8374bfb`. The dated tables below are the history.

**Ready for the local-agent benchmark (Approved, `local-ok`, refreshed):**

| Card | Shape | Comparable Dec 14 baseline |
| :--- | :--- | :--- |
| [`passport-live-resize-reflow`](../shipped/passport-live-resize-reflow/DESIGN.md) | pure helper + one listener + test | `replay-badge-below-pill` (553 s) |
| [`story-title-gap`](../shipped/story-title-gap/DESIGN.md) | one CSS line + source-assertion test | `canvas-type-scale-guard` (699 s, cold cache) |
| [`ask-out-loud-hint-tests`](../shipped/ask-out-loud-hint-tests/DESIGN.md) | 2-line fix + several harness tests | none (largest card) |

**Need Vijay's *"Spec approved"* (Exploring, `local-ok`):**

| Card | Shape | Comparable baseline |
| :--- | :--- | :--- |
| [`real-speed-badge-clear-telemetry`](../shipped/real-speed-badge-clear-telemetry/DESIGN.md) | shared helper + 4 call sites + test (redrafted as local-ok) | `replay-pill-top-clamp` (673 s) |
| [`narwhal-tusk-tap-prey`](../shipped/narwhal-tusk-tap-prey/DESIGN.md) | predicate + gate + 3 copy branches + catalog refresh (new) | none |
| [`cuttlefish-pill-vs-tier4-card`](../shipped/cuttlefish-pill-vs-tier4-card/DESIGN.md) | pure helper + one call + test; **also needs the option pick** (1 = shorter phone label, default) | `replay-badge-below-pill` |
| [`voice-mock-budget-unit-test-2`](../shipped/voice-mock-budget-unit-test-2/DESIGN.md) | one unit test (carded from `quiz-shuffle-voice-hygiene` review) | none |

**Needs a decision or a bigger model (not for the benchmark):**
- [`barreleye-lens-compact`](./barreleye-lens-compact/DESIGN.md): **Needs decision.** Still reproduces at 390×844, but `r = 56` would clip the inset's own labels and probably not clear the dome label. Options in the card (recommended: move the inset above the Story Dock on phones).
- [`barreleye-dome-label-clearance`](./barreleye-dome-label-clearance/DESIGN.md): needs bigger model; paths refreshed; waits on the lens decision.
- [`depth25d-all-chapters-test`](./depth25d-all-chapters-test/DESIGN.md) (new): widening the 2.5D test to all 4 chapters exposes a real `orca_wave_wash` chapter 4 seek drift (+13 px); cause not traced.

**Archived 2026-12-20** to `plans/fixes/shipped/`: passport-live-resize-reflow, story-title-gap, ask-out-loud-hint-tests, real-speed-badge-clear-telemetry, cuttlefish-pill-vs-tier4-card, narwhal-tusk-tap-prey. New card from the archive Should-Fix: [`real-speed-badge-test-scan-helper`](../shipped/real-speed-badge-test-scan-helper/DESIGN.md) (Exploring, local-ok).

**Built but never closed out:**
- Dec 14 afternoon batch, built by opencode, **never reviewed** with `/check-fixes`: `test-helpers` (`8891f2b`), `font-floor-iguana-thermometer` (`96c2b01`, `1054b1d`), `font-floor-mantis-phase-badge` (`416d4fd`, `6edd5a4`), `font-floor-manta-lens-caption` (`f88251e`), `font-floor-manta-card-labels` (`bc7dd82`), `font-floor-ray-card-labels` (`b4bd332`, code already fixed), `font-floor-dolphin-card-labels` (`1d0cb5c`). The new font sizes are in today's code (no 8.6 / 8.8 / 9.6 px left in `ts/render/`).
- Built and reviewed `PASS`, not archived: `replay-pill-top-clamp`, `replay-badge-below-pill`, `canvas-type-scale-guard`, `field-guide-hunter-tag`, `bluefin-waterline-pill-clearance`.

## Index (2026-12-14, cut from `20261214` @ `77013ac`)

| # | Id | Goal | Status | Suitability |
| :-: | :--- | :--- | :--- | :--- |
| 2 | [`replay-pill-top-clamp`](../shipped/replay-pill-top-clamp/DESIGN.md) | Replay pills clear the mobile telemetry bar | Implemented (`0ff33e6`, `19cb474`, `4130008`); review PASS | local-ok |
| 4 | [`field-guide-hunter-tag`](../shipped/field-guide-hunter-tag/DESIGN.md) | Field Guide names the diver that really hunts a prey | Implemented (`4c3bae1`) | local-ok |
| 5 | [`bluefin-waterline-pill-clearance`](../shipped/bluefin-waterline-pill-clearance/DESIGN.md) | Bluefin X-ray pills stay off the wave crest | Implemented (`859a682`) | needs bigger model |
| 8 | [`canvas-type-scale-guard`](../shipped/canvas-type-scale-guard/DESIGN.md) | Test that flags canvas font sizes off the scale | Implemented (`5903d33`) | local-ok |
| 9 | [`replay-badge-below-pill`](../shipped/replay-badge-below-pill/DESIGN.md) | Replay-time badges stack below the replay pill on phones (review Must-Fix) | Implemented (`4130008`); review PASS | local-ok |
| 10 | [`cuttlefish-pill-vs-tier4-card`](../shipped/cuttlefish-pill-vs-tier4-card/DESIGN.md) | Cuttlefish replay pill clears its Tier 4 card on phones | Exploring | needs bigger model |
| 11 | [`real-speed-badge-clear-telemetry`](../shipped/real-speed-badge-clear-telemetry/DESIGN.md) | 1.0× REAL SPEED badges clear the phone telemetry bar | Exploring | needs bigger model |

### Afternoon batch (2026-12-14, cut from `20261214-micro-specs` @ `19cb474`)
The 6 `font-floor-*` cards are deliberately the same shape (one font string + one baseline entry), so they double as a fair test of local-agent KV caching. They depend on `canvas-type-scale-guard` landing first.

| Id | Goal | Status | Suitability |
| :--- | :--- | :--- | :--- |
| [`test-helpers`](../shipped/test-helpers/DESIGN.md) | Shared `repoRoot()` / `scanSources()` for tests; run this first | Approved | local-ok |
| [`font-floor-iguana-thermometer`](../shipped/font-floor-iguana-thermometer/DESIGN.md) | `TURN BACK` 9 → 9.5 px | Approved | local-ok |
| [`font-floor-mantis-phase-badge`](../shipped/font-floor-mantis-phase-badge/DESIGN.md) | Mantis phase badge 9.2 → 9.5 px | Approved | local-ok |
| [`font-floor-manta-lens-caption`](../shipped/font-floor-manta-lens-caption/DESIGN.md) | Manta lens caption 9.6 → 9.5 px | Approved | local-ok |
| [`font-floor-manta-card-labels`](../shipped/font-floor-manta-card-labels/DESIGN.md) | Manta card labels 8.8 → 9.5 px | Approved | local-ok |
| [`font-floor-ray-card-labels`](../shipped/font-floor-ray-card-labels/DESIGN.md) | Electric ray card labels 8.6 → 9.5 px | Approved | local-ok |
| [`font-floor-dolphin-card-labels`](../shipped/font-floor-dolphin-card-labels/DESIGN.md) | Dolphin card keys (+ hidden mobile value) 9 → 9.5 px | Approved | local-ok |
| [`barreleye-lens-compact`](./barreleye-lens-compact/DESIGN.md) | Emerald Lens inset r 74 → 56 on phones | Approved | local-ok |
| [`barreleye-dome-label-clearance`](./barreleye-dome-label-clearance/DESIGN.md) | Gimbal badge clears `FLUID SHIELD DOME` | Approved | needs bigger model |

### 2026-12-16 (cut from `20261216` @ `2774d02`)

| Id | Goal | Status | Suitability |
| :--- | :--- | :--- | :--- |
| [`ask-out-loud-hint-tests`](../shipped/ask-out-loud-hint-tests/DESIGN.md) | Per-episode Kame hold-hint tests, remove dead `holdHintShown` key, clear active bubble in `resetTrip()` | Approved | local-ok |
| [`story-title-gap`](../shipped/story-title-gap/DESIGN.md) | Consistent `6px` gap between `.story-title` and `.story-text` | Approved | local-ok |

### 2026-12-18 (cut from `20261218`)

| Id | Goal | Status | Suitability |
| :--- | :--- | :--- | :--- |
| [`quiz-title-phone-clip`](../abandoned/quiz-title-phone-clip/DESIGN.md) | Quiz modal title never slides under the `1 / 10` · Score pills | Abandoned: duplicate of [`quiz-shuffle-voice-hygiene`](../shipped/quiz-shuffle-voice-hygiene/DESIGN.md) F5 | — |
| [`passport-live-resize-reflow`](../shipped/passport-live-resize-reflow/DESIGN.md) | Re-render Passport modal when `window.innerWidth` crosses `640px` while open | Approved | local-ok |

Recommended order: `test-helpers` → the 6 `font-floor-*` (`canvas-type-scale-guard` landed in `5903d33`) → `barreleye-lens-compact`. Then [`dedupe-render-chrome`](../dedupe-render-chrome/DESIGN.md), a full fix spec for Claude or Gemini Neon, not a micro card; it lands before `split-giant-files`.

## Checked on 2026-12-14
Candidates checked and found already fixed on `20261214` (no card):
- **1. Atlas legend counts:** `#atlas-legend-divers` / `#atlas-legend-episodes` are now set from the live entries in `_syncTotalCountLabels()` (`ts/ui/controllers.ts:2891`), added in `b28ce8f`.
- **3. Atlas ↑/↓ sideways jump:** `findNextAtlasTarget` (`ts/atlasMap.ts:1376`) caps the fallback at `perp <= 2.5 * along`, with the Bluefin → Electric Ray regression test in `tests/atlasMap.test.ts`; shipped in `6d244c8`.
- **6. Humboldt ch3 card over halo:** `humboldtCardRect` (`ts/episodes.ts:10550`) now docks the phone card top-left; test `P.ui2` in `tests/simulation.test.ts` checks it clears the halo in all 4 chapters (`c3bd3be`).
- **7. 2.5D test only checks brinicle:** `All episodes 2.5D parity & seek determinism` (`tests/depth25d.test.ts:321`) now walks every `EPISODE_CATALOG` entry with its own spotlight keys (`00f9e81`). It still only checks Ch 2 keys; extending it to all 4 chapters is an optional follow-up.
