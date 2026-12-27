# Fix Spec: The "Expedition Complete" card is cut off at the top on sideways phones (`end-card-top-cut-off-landscape`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Abandoned | 2026-12-27 | Vijay: *"yes. can we close bug 5 as duplicate"* Duplicate of complete-modal-landscape-fit, which has the same cause and supersedes it. |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(end-card-top-cut-off-landscape): implemented`): |
| Archived | Pending | | |

- **Track:** `Track A — UI / Routing / State`
- **Source:** `20261224-merge` F1
- **Player impact:** looks wrong · on opening · stays · some players
- **Prepared:** 2026-12-25, claude, at b1fd979

![The card's top edge and part of the round close button are cut off](shots/end-card-top-cut-off-landscape-landscape.jpg)
*`844×390` · `/?diver=bluefin_tuna` · when the dive has finished · `b1fd979` · 2026-12-25*

## 1. Problem & Root Cause
On sideways phones the end card starts above its own area: the top edge and part of the round close button are cut off. The button still works.
- Cause: `styles/04-story-dock-modals.css`. `.overlay.complete-overlay` starts at `top: 72px`, but the card inside may be `max-height: 92vh` (`.welcome-card`), so it is taller than the space left (359 of 318 px at `844×390`) and, being centered, sticks out at the top.

## 2. Proposed Fix & Files Touched
**Decided** (2026-12-25, --qualify): the whole top of the card and its close button are visible, and the rest scrolls inside the card. Vijay: *"Yes, drop and write"*. The approval covers only this.

- Limit the end card's height to the space inside its overlay, only for `.complete-overlay`: `.welcome-card` may be used elsewhere.
- Files: `styles/04-story-dock-modals.css`.

## Must-run tests
- `tests/ui/smoke.ui.ts` (or a contract file there), `844×390`: after a dive ends, the top of the end card and of its close button is at or below the overlay's top edge, and the last button can be scrolled to. Fails today.
- `844×390` and `568×320`: the end of the tuna dive and of one story; top edge and close button whole, the card scrolls, the close button closes it.
- `390×844` and `1280×800`: same picture as before.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
- [ ] **Omitted vs. Explicit Inputs (Tri-State):** Omitted optional flags (`null`/`undefined`) preserve existing user state (`localStorage`, active toggles) rather than resetting to `false`.
- [ ] **Idempotency & Re-Entry:** Firing a route, action, or `popstate` for the *already active* experience preserves in-flight state (chapter, elapsed progress).
- [ ] **History & Focus Hygiene:** Subsidiary/overlay transitions avoid flooding browser history and move focus out of newly hidden elements.
- [ ] **Panel-Swap Consistency:** When an action swaps one floating panel for another, align anchor offsets (`bottom`/`right`), surface tone, and width transitions.

### Track B — Visual, Simulation & Standards Retrofit
N/A — nothing drawn changes

### Track C — Process / Tooling (replaces A and B)
N/A — app code

## Also fixed
*(Leave empty. The reviews add what they fixed beyond this spec, and the next reviewer checks every row.)*
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | | | |
| Trial (`Process / Tooling` only; replaces the browser check and `/check-ui`) | | | Command, commit, expected vs. actual; repeated by the reviewer |
| Local checkpoint commit (`fix(<id>): implemented`) | | | Clean git tree before review |
| `/check-code <base-branch> plans/fixes/<id>` | | | Reviewed sha; Must-Fix resolved and re-checked to `PASS`; deferred items |
| `/check-ui plans/fixes/<id> <base-branch> <url>` (whenever shipped files changed; else `N/A — nothing shipped changed`) | | | Fresh build; Must-Fix resolved and re-checked to `PASS` |
