# Fix Spec: Turning the phone while zoomed in loses the animal (`zoom-loses-animal-when-turning`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | 2026-12-24 | Vijay: *"lets take this offline , i think this should be treated as a big "fix" that needs to be addressed."* The question in section 2 was answered on 2026-12-27; built with `story-camera` |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(zoom-loses-animal-when-turning): implemented`): |
| Archived | Pending | | |

- **Track:** `Track A — UI / Routing / State`
- **Source:** `phone-view` /check-code 2026-12-24 (Should-Fix S5), talked through in its /check-ui consultation (stop 4)
- **Bug ID:** C.261224204849
- **Player impact:** looks wrong · unusual steps · clears itself · some players
- **Attached to:** `story-camera`

![After the turn the manta is gone, and only its labels are left at the edge](shots/zoom-loses-animal-when-turning-landscape.webp)
*`390×844` turned to `844×390` · `/?episode=manta_ricochet&chapter=2&xray=1`, pause, inspect the manta until it is at 2×, then turn the phone · until the zoom ends · seen on a copy of `4c6f318` with the layouts agreed for `phone-view` · 2026-12-24*

## 1. Problem & Root Cause
- With X-Ray on, inspecting an animal enlarges it to 2×. Turn the phone then, and the animal is out of view; its labels collect at the edge.
- **Cause:** `state.heroInspectPivot` is a point on the screen, locked when the zoom starts (`ts/app.ts`, frame loop). The `resize` listener (`ts/app/bindings.ts`) moves the story with `refitEpisodeToWidth()`, but leaves that point where it was, so the zoom enlarges an empty spot.
- **Seen in** all nine stories tried, turning both ways: `cuttlefish_hypnosis`, `manta_ricochet`, `octopus_long_watch`, `gannet_plunge_dive`, `swordfish_bullet_time`, `iguana_cold_dive`, `barreleye_thief`, `orca_wave_wash`, `dolphin_mud_ring`. The copy had the new `phone-view` layouts for Cuttlefish, Octopus and Dolphin; with the old Cuttlefish layout the animal stayed in view.
- Not tried: the other stories with a zoom (`EPISODE_INSPECT_HEROES`, `ts/data.ts`), the Hero Divers, resizing a desktop window, a real phone.

## 2. Proposed Fix & Files Touched
**Answered on 2026-12-27:** 1, *"Keep the zoom"*. Built with `story-camera`, §2.7. The question was: what should happen after the turn?
1. **Keep the zoom** (suggested): find the animal again and zoom in on its new place. If it cannot be shown well, zoom out.
2. **Zoom back out:** turning ends the zoom. Simpler, but the close-up is lost.

**Tried on a scratch copy (1):** after `refitEpisodeToWidth()`, switch the zoom off for a moment, run the hit test over a grid of 8 px, take the middle of the points that hit the same feature, make it the new pivot, and switch the zoom on again. Eight of nine stories were right both ways. The Gannet, close to the top edge, stayed mostly out of view; cause not looked into.

Files: `ts/app/bindings.ts`, `ts/app.ts` (at its line budget), perhaps a small new file in `ts/app/`; `ts/pwa.ts` for the cache.

Build it after `phone-view` is merged: that branch changes the same layouts and the turning code.

## Must-run tests
*(Draft, to be agreed with the spec.)*
- Browser test: at `390×844`, zoom in on the manta, turn to `844×390`: the zoom point lies on the manta (or, with answer 2, the zoom is off).
- `390×844` ↔ `844×390`, every story in `EPISODE_INSPECT_HEROES`: the inspected animal is in view after the turn.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
- [ ] **Omitted vs. Explicit Inputs (Tri-State):** Omitted optional flags (`null`/`undefined`) preserve existing user state (`localStorage`, active toggles) rather than resetting to `false`.
- [ ] **Idempotency & Re-Entry:** Firing a route, action, or `popstate` for the *already active* experience preserves in-flight state (chapter, elapsed progress).
- [ ] **History & Focus Hygiene:** Subsidiary/overlay transitions avoid flooding browser history and move focus out of newly hidden elements.
- [ ] **Panel-Swap Consistency:** When an action swaps one floating panel for another, align anchor offsets (`bottom`/`right`), surface tone, and width transitions.

### Track B — Visual, Simulation & Standards Retrofit
N/A — no drawing changes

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
| Local checkpoint commit (`fix(zoom-loses-animal-when-turning): implemented`) | | | Clean git tree before review |
| `/check-code <base-branch> plans/fixes/zoom-loses-animal-when-turning` | | | Reviewed sha; Must-Fix resolved and re-checked to `PASS`; deferred items |
| `/check-ui plans/fixes/zoom-loses-animal-when-turning <base-branch> <url>` (whenever shipped files changed; else `N/A — nothing shipped changed`) | | | Fresh build; Must-Fix resolved and re-checked to `PASS` |
