# Bug Sizes & Fix Times

Baseline fix times measured before `bug-sizes` (old way: each bug had its own two checks). Shown by `bug-run --sweep summary` for a size that has fewer than three new bug-run fixes, always labeled `old way` and never mixed with new runs.

| Size | Fixes | Median | From - to |
| :-- | --: | --: | :--- |
| **S** | 3 | **12 min** | 11 - 16 |
| **M** | 9 | **25 min** | 13 - 84 |
| **L** | 2 | about 49 min | 46 - 51 |

## Sample (old way, 14 finished app fixes)
- **S:** `update-recovery-any-startup-error` 11, `parental-gate-popover-overlap` 12, `atlas-marker-badge-overlap` 16.
- **M:** `manta-lens-mobile-telemetry-overlap` 13, `gannet-landscape-telemetry-overlap` 18, `barreleye-lens-compact` 20, `manta-telemetry-covers-head-phone` 20, `barreleye-dome-label-clearance` 25, `manta-spotlight-badge-covers-cards` 25, `back-nav-stale-dom-cache` 27, `coral-reef-low-on-phones` 31, `map-card-button-cut-off-phone` 84.
- **L:** `quick-fixes-20261224` 46, `phone-fixes` 51.

## Re-evaluating limits
After ten new bug-run fixes with a recorded size, `bug-run --sweep summary` prompts to re-evaluate the size limits (2 code files / 3 tests for S, 6 code files for L). Add the line below once that review is done:

- **Limits looked at:** *(not yet)*
