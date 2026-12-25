# Micro-Spec: The Story card's caption runs out of the card on phones (`story-card-caption-overflow-phone`)
- **Status:** Implemented (2026-12-24, solved by `phone-view`; Vijay: "Yes, archive it")
- **Suitability:** needs bigger model — text size, card height or a shorter caption is a visual choice
- **Track:** B (Visual)
- **Source:** found while fixing `manta-spotlight-badge-covers-cards` in the bug run `20261223-bugs-1`, 2026-12-23; was there before, not caused by that fix
- **Player impact:** looks wrong · on opening · stays · some players
- **Attached to:** `phone-view`

## Goal
On upright phones, the Story card's caption stays inside the card.

## Background & evidence
- Seen in the manta story, chapter 3 (`/?episode=manta_ricochet&chapter=3&test=true`): at `320×568` and `360×640` the caption runs past the card's bottom edge, and at `390×844` it reaches it.
- No picture yet. **To check first:** whether any words are cut off or can't be read (then the impact is `blocked`), and whether other chapters and episodes with long captions do the same.
- The caption is `.story-text` (`styles/04-story-dock-modals.css`, `styles/06-field-guide-responsive.css`). The cause is not looked into.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-24 | 762 of 762, browser suite 62 of 62, with `phone-view` |
| `/check-code 20261223 plans/features/phone-view` | PASS | 2026-12-24 | Reviewed 94de14a, fixes verified at 8f4b8de; solved by phone-view |
| `/check-ui plans/features/phone-view 20261223 http://localhost:8124` | PASS | 2026-12-24 | Reviewed 09f166a, fixes verified at 8f4b8de; solved by phone-view; compared with the old picture in the finished app |
