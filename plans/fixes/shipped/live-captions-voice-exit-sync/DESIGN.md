# Micro-Spec: Sync `#story-text` during Kame voice mode (`live-captions-voice-exit-sync`)
- **Status:** Implemented (2026-12-24), built and reviewed in [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md)
- **Suitability:** local-ok — 1 source file + 1 test file, ~20 lines
- **Track:** A (UI / Routing / State)
- **Source:** `plans/features/shipped/live-captions/DESIGN.md` `/check-code 2026-12-22` (Should-Fix #2)
- **Player impact:** blocked · unusual steps · clears itself · everyone

## Goal
Keep `#story-text` and caption classes synchronized while `#story-card.is-voice-active` hides `#story-body`, so toggling `CC` or clearing captions during Kame voice mode never leaves stale text visible when voice mode exits.

## Budget (required for local-ok)
| Item | Value |
| :--- | :--- |
| Goals | 1 |
| Files | `ts/ui/controllers/hud.ts`, `tests/liveCaptions.test.ts` |
| Read | `ts/ui/controllers/hud.ts:300-365`; `tests/liveCaptions.test.ts:150-220` |
| Write | ~25 lines |
| New test doubles | 0 |
| Open decisions | 0 |

## Background & evidence
In `ts/ui/controllers/hud.ts` (`_syncStoryBodyText()`), when `resolved.mode === 'kame'` (`storyCard.classList.contains('is-voice-active')`), the method returns early without updating `storyTextEl.textContent` or caption classes. When voice mode ends (`ts/voiceDock.ts` unhides `#story-body`), stale caption text can briefly appear if `CC` was toggled off or cleared during the voice turn.

## Allowed files
- `ts/ui/controllers/hud.ts`
- `tests/liveCaptions.test.ts`

## Failing test first
In `tests/liveCaptions.test.ts`, add a `HudController` test that sets `storyCard.classList.add('is-voice-active')`, calls `setLiveCaptionsEnabled(false)`, removes `is-voice-active`, and asserts `dom.storyText.textContent` already holds the static chapter summary instead of stale caption text.

## Acceptance
- `npm run typecheck && npm test` passes.

## Out of scope
- Do not change `ts/voiceDock.ts` layout or voice state machine.

## Stop-and-ask triggers
- If removing the early return affects `story-text` animation or scroll behavior while visible.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| `/check-fixes <batch>` (or `/check-code <base-branch> plans/fixes/micro/live-captions-voice-exit-sync` if built by a big model) | | | Reviewed sha; verdict; deferred |
| `/check-ui` | | | Batch run if visible, else `N/A — nothing shipped changed` |
