# Fix Spec: Brinicle small panel drawn under passing animals (`brinicle-panel-above-animals`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | 2026-12-27 | `--qualify S`: *"option 1 please"* (fix properly: draw the `"Brine"` panel after passing animals) |
| 2a — Build & Polish | Pending | | Trigger: `bug-run --prepare` then `bug-run --ready` |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(brinicle-panel-above-animals): implemented`): |
| Archived | Pending | | |

- **Track:** `Track B — Visual / Simulation / Retrofit`
- **Governing standards (if Track B):** [`dimensional-rendering-spec.md`](../../rules/standards/dimensional-rendering-spec.md)
- **Source:** `20261226-wrap` F4
- **Bug ID:** G.261227203210
- **Player impact:** `looks wrong · on opening · clears itself · some players`
- **Size:** `S · panel draw order over passing animal in brinicle`
- **Branch:** `daily_feature`

![Penguin swimming over the Brine panel on sideways phone](shots/brinicle-panel-above-animals-landscape.webp)
*844×390 · `/?episode=brinicle&chapter=2&xray=1` · 3 s · `437ecda` · 2026-12-27*

## 1. Problem & Root Cause
A passing penguin covers part of the small `"Brine"` panel for a moment on `844×390` at ~3 s into chapter 2.

Cause: not looked into. Find it first.

## 2. Proposed Fix & Files Touched
**Decided** (2026-12-27, --qualify): Fix properly — draw the `"Brine"` panel after the passing animals so it stays readable on top (*"option 1 please"*). The approval covers only this.

- Files to confirm in `bug-run --prepare`: `ts/render/episodes/polarAbyssal/brinicle.ts`, `ts/render/sideCards.ts`.

## What this change can break
- **Stories:** `brinicle`
- **Elsewhere:** check if `sideCards.ts` draw order is shared
- **Sound and smoothness:** no

## Must-run tests
- `844×390` · `/?episode=brinicle&chapter=2&xray=1` · 2–4 s: passing animals swim behind the small `"Brine"` panel.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
N/A — canvas draw order only.

### Track B — Visual, Simulation & Standards Retrofit
- [ ] **Applicable `rules/standards/*.md` invariants:** verify panel renders above Tier B supporting actors.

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
