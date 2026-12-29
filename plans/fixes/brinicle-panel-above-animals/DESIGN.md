# Fix Spec: Brinicle small panel drawn under passing animals (`brinicle-panel-above-animals`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | 2026-12-27 | `--qualify S`: *"option 1 please"* (fix properly: draw the `"Brine"` panel after passing animals) |
| 2a — Build & Polish | Pending | | Trigger: `bug-run --prepare` then `bug-run --ready` |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(brinicle-panel-above-animals): implemented`): |
| Archived | Pending | | |

- **Track:** `Track B — Visual / Simulation / Retrofit`
- **Governing standards (if Track B):** [`dimensional-rendering-spec.md`](../../../rules/standards/dimensional-rendering-spec.md)
- **Source:** `20261226-wrap` F4
- **Bug ID:** G.261227203210
- **Player impact:** `looks wrong · on opening · clears itself · some players`
- **Size:** `S · panel draw order over passing animal in brinicle`
- **Branch:** `daily_feature`
- **Prepared:** 2026-12-28, claude, at `3835580f`
- **Suggestion:** drop, the bug is already fixed: since `785a90b2` (`low-seabeds`, 2026-12-26) the panel is drawn after the passing animals
- **Proof:** none, because the bug can no longer be shown. Pictures at `3835580f` show the animals behind the panel

![Penguin swimming over the Brine panel on sideways phone](shots/brinicle-panel-above-animals-landscape.webp)
*844×390 · `/?episode=brinicle&chapter=2&xray=1` · 3 s · before the fix: this is the picture of the wrap of 2026-12-26 (`9c22f3b4`)*

![Today: the penguin is behind the Brine panel, and both rows can be read](shots/brinicle-panel-above-animals-gone.webp)
*844×390 · `/?episode=brinicle&chapter=2&xray=1` · 20 s · `3835580f` · 2026-12-28*

## 1. Problem & Root Cause
**It no longer happens.** On 2026-12-26 a passing penguin covered part of the small `"Brine"` panel for a moment, on `844×390`, about 3 s into chapter 2.

**Cause then:** `ts/renderer.ts` called `drawPhoneOnlySmallCard()` right after the story and before the animals (step 7, *Wildlife Creatures*), so every animal was painted over the panel.

**Already fixed:** `785a90b2` (`fix(low-seabeds): review fixes`, 2026-12-26 17:03, after the wrap that found this bug) draws the Brinicle's panel in step 11.6 of `ts/renderer.ts`, after the animals, the foreground animals and the vignette. That is exactly the fix decided below. The review of `low-seabeds` (`/check-ui` S6) says that it should also settle this bug, but had not seen a penguin pass. The card was written a day later from the old finding.

**Seen at `3835580f`,** `/?episode=brinicle&chapter=2&xray=1`, 12 moments from 1 to 20 s:
- `844×390`: an icefish passes behind the panel at 3.5 to 5 s, a penguin at 8 s and at 20 s. They shine through the dark panel faintly; both rows stay readable.
- `390×844`: no animal comes near the panel, which sits above the water there.

## 2. Proposed Fix & Files Touched
**Decided** (2026-12-27, --qualify): draw the `"Brine"` panel after the passing animals so it stays readable on top (*"option 1 please"*). This is in the app already, so there is nothing left to build: no files.

**Out of scope:** the other stories with such a panel still draw it before the animals. Seen in Whale Fall and at the Hydrothermal Vents, and listed as C.261228223757 in `plans/fixes/findings/20261229-prepare/findings.md`. The approval for the Brinicle does not cover them.

## What this change can break
Nothing: no change is proposed.

## Must-run tests
None: no change is proposed.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
N/A — canvas draw order only.

### Track B — Visual, Simulation & Standards Retrofit
N/A — already in the app, no change proposed.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Live browser check (`844×390`) | | | |
| Local checkpoint commit (`fix(brinicle-panel-above-animals): implemented`) | | | |
| `/check-code <base-branch> plans/fixes/brinicle-panel-above-animals` | | | |
| `/check-ui plans/fixes/brinicle-panel-above-animals <base-branch> <url>` | | | |
