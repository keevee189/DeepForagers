# Fix Spec: Coin stamps (`coin-stamps`)

Bronze, silver and gold passport stamps look like coins. The blue "Logged" stamps stay flat.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-25 | Vijay: *"yes three are approved too"* |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(coin-stamps): implemented`): |
| Archived | Pending | | |

- **Track:** `Track B — Visual`
- **Governing standards:** none; the look of the stamps comes from [`passport-full-rollout`](../../features/shipped/passport-full-rollout/DESIGN.md)
- **Source:** Vijay's phone log, 2026-12-24: bug 6 and idea 4
- **Player impact:** looks wrong · using a feature · stays · everyone
- **Build after:** nothing; it shares no files with the other phone specs. Checked against `15fcf95`: the stamps are unchanged

![Rows 1 and 3: stamps of today. Rows 2 and 4: the same stamps as coins](shots/coin-stamps-phone.webp)
*Rows 1 and 3 today, rows 2 and 4 as coins. Sample made from the real stamps, liked by Vijay on 2026-12-24*

## 1. Problem & Root Cause
The medal stamps carry their color only in thin lines. The inside is almost white, on an almost white page, so silver looks washed out and the medals are hard to tell apart. The silver penguin is the one with metal inside, and the one Vijay likes.

## 2. Proposed Fix
1. **A script** (`scripts/coin-stamps.mjs`) lays a metal sheen under the existing drawing and darkens its lines. Input and output are the PNGs in `icons/stamps/`, `256×256`, transparent outside the coin. [`sample.mjs`](sample.mjs) made the sample and is the starting point. It uses the Playwright browser that is already installed, so no new package.
2. **Which stamps:** 32 bronze, 31 silver, 32 gold. The silver penguin stays as it is.
3. **The script always starts from the stamps of today** (commit `1347826`), never from its own output, so that running it twice changes nothing.
4. **Very fine drawings**, such as the gannet, stay faint on metal. Their body gets a light fill, like the penguin's white belly. The list comes from the sheet in step 6.
5. **Browsers keep old stamps:** raise `?v=2` to `?v=3` in `ts/ui/stampArt.ts` and the stamp cache name in `ts/pwa.ts`. File size: about as today (6.5 MB for all); at most 10 % more.
6. **Vijay grades them:** one sheet with all 128. What he marks is corrected by hand, then a new sheet.
7. The drawn fallback in `ts/ui/stampArt.ts` (`TIER_PALETTES`) gets matching metal colors.

Differences between the stamps' drawing styles are intended and stay.

## Must-run tests
- `tests/stamp-files.test.ts` *(new)*: all 128 files exist at `256×256`, and the inside of each medal is clearly darker than the page. Fails today for bronze, silver and gold.
- Passport at `390×844` and `1280×800` with logged, bronze, silver and gold: name and medal word readable, the four kinds easy to tell apart.
- An already open app with old stamps in its cache shows the new ones after the update.

## Track Checklists
### Track A — N/A, no behavior changes
### Track B — Visual
- [ ] **Applicable invariants:** the medal word stays on every stamp, so the medal never depends on color alone.
- [ ] **Factual claims:** N/A, no text changes.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Live browser check | | | |
| Sheet of all 128, graded by Vijay | | | |
| Local checkpoint commit (`fix(coin-stamps): implemented`) | | | |
| `/check-code <base-branch> plans/fixes/coin-stamps` | | | |
| `/check-ui plans/fixes/coin-stamps <base-branch> <url>` | | | |

## Decision Log
- 2026-12-24 · Idea 4 · The silver penguin is the model; all 128 stamps are looked at · Vijay: *"we should go through every one of these stamps and grade the correctly"*
- 2026-12-24 · Sample · Metal under the existing drawings · rejected: drawing the stamps again · Vijay: *"they look fantastic"*
- 2026-12-25 · Spec approved · Vijay: *"yes three are approved too"*
