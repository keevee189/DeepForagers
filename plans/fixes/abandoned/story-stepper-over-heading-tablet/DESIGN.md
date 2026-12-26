# Micro-Spec: The chapter stepper lies on the Story card's heading on upright tablets (`story-stepper-over-heading-tablet`)
- **Status:** Abandoned (superseded by `chapter-circle`) — 2026-12-25, Vijay: *"yes please"*. The old 4-step `.phase-stepper` was replaced by `#chapter-circle` at the left of the Story Panel.
- **Suitability:** needs bigger model — the layout needs a look on screen
- **Track:** B (Visual)
- **Source:** found while fixing `manta-spotlight-badge-covers-cards` in the bug run `20261223-bugs-1`, 2026-12-23; was there before, not caused by that fix
- **Player impact:** blocked · on opening · stays · some players
- **After `phone-view` (2026-12-24):** still there. The chapter circle, planned for next week, replaces these steps: leave this card until then

## Goal
On upright tablets, the Story card's heading can be read whole beside the chapter stepper.

## Background & evidence
- Seen in the manta story, chapter 3, at `768×1024` (`/?episode=manta_ricochet&chapter=3&test=true`): the stepper lies on the heading text.
- Seen again in the barreleye story, chapter 3, at `768×1024`, while fixing `barreleye-dome-label-clearance` (2026-12-23): the card is overfull there. The four chapter names stick out above it, and the caption's second line below it. The caption on phones is `story-card-caption-overflow-phone`.
- No picture yet. **To check first:** other chapters and episodes, whose headings are shorter or longer.
- The stepper is `.phase-stepper` (`styles/04-story-dock-modals.css`). The cause is not looked into.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| `/check-code <base-branch> plans/fixes/micro/story-stepper-over-heading-tablet` | | | |
| `/check-ui` | | | |
