# Fix Spec: Matte inked stamps on tissue paper (`coin-stamps`)

All passport stamps — blue ("Logged"), bronze, silver and gold — look like rich, non-shiny ink stamps pressed onto high-grade tissue paper.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-27 | Updated from shiny coin sheen to matte stamp ink on tissue paper. Vijay: *"bug 7 is approved. you can also fix it in this run"* |
| 2a — Build & Polish | Complete | 2026-12-27 | Matte inked tissue-paper stamps generated (`scripts/coin-stamps.mjs`, 128 PNGs, 3.58 MB total), `?v=3`, `deepforagers-stamps-v2`, fallback palettes updated |
| 2b — Checkpoint & Review | PASS | 2026-12-27 | Bug run `20261227-bugs-1`, merged there as `eb2b730` |
| Archived | Done | 2026-12-27 | Vijay: `/bug-run --merge` |

- **Track:** `Track B — Visual`
- **Governing standards:** none; the look of the stamps comes from [`passport-full-rollout`](../../../features/shipped/passport-full-rollout/DESIGN.md)
- **Source:** Vijay's phone log, 2026-12-24: bug 6 and idea 4; revised 2026-12-27 to matte stamp ink on tissue paper
- **Player impact:** looks wrong · using a feature · stays · everyone
- **Build after:** nothing; it shares no files with the other phone specs. Checked against `15fcf95`: the stamps are unchanged

![Previous sample: rows 1 and 3 today, rows 2 and 4 shiny coin draft (superseded by matte ink direction)](shots/coin-stamps-phone.webp)
*Previous sample from 2026-12-24 (superseded — shiny metallic coin draft is replaced by matte stamp ink with richer coloration on tissue paper).*

## 1. Problem & Root Cause
The stamps carry their color only in thin lines on a nearly white background, so silver looks washed out and all four tiers (especially the medals) are hard to tell apart. The 2026-12-24 draft (`sample.mjs`) fixed contrast with a shiny metallic coin sheen, which makes them look like shiny coins instead of inked passport stamps.

## 2. Proposed Fix
1. **A script** (`scripts/coin-stamps.mjs`) replaces the shiny metallic sheen with **non-shiny, matte stamp ink** pressed onto **high-grade tissue paper** — richer, more intense ink coloration for **blue (Logged)**, **bronze**, **silver** and **gold**, darkened crisp lines, and subtle flat paper-grain/absorbency texture (no angular specular highlights, bevel glints, or shiny rim reflections). Input and output are the PNGs in `icons/stamps/`, `256×256`, transparent outside the stamp. [`sample.mjs`](sample.mjs) is only a reference for reading/writing the PNGs via Playwright (no new package).
2. **Which stamps:** all 128 stamps — 32 blue (Logged), 32 bronze, 32 silver, and 32 gold (keeping the silver penguin as a tone benchmark, or matching it in matte ink if it has glare).
3. **The script always starts from the original stamps** (commit `1347826`), never from its own output, so that running it twice changes nothing.
4. **Very fine drawings**, such as the gannet, must stay clear and legible against the richer ink tint; give fine line art enough contrast/ink density so silhouettes read cleanly. The final list comes from the sheet in step 6.
5. **Browsers keep old stamps:** raise `?v=2` to `?v=3` in `ts/ui/stampArt.ts` and the stamp cache name in `ts/pwa.ts`. File size: about as today (6.5 MB for all); at most 10 % more.
6. **Vijay grades them:** generate one contact sheet with all 128 stamps (matte ink on tissue paper). What he marks is adjusted by hand, then a new sheet.
7. The drawn fallback in `ts/ui/stampArt.ts` (`TIER_PALETTES`) gets matching non-shiny, richer matte colors for blue, bronze, silver and gold.

Differences between the stamps' drawing styles are intended and stay.

## Must-run tests
- `tests/stamp-files.test.ts` *(new)*: all 128 files exist at `256×256`, and the inside of each tier (blue, bronze, silver, gold) has distinct, richer coloration clearly darker/more saturated than the page background. Fails today for washed-out stamps.
- Passport at `390×844` and `1280×800` with logged (blue), bronze, silver and gold: name and tier word readable, matte non-shiny look, and all four tiers easy to tell apart.
- An already open app with old stamps in its cache shows the new ones after the update.

## Track Checklists
### Track A — N/A, no behavior changes
### Track B — Visual
- [x] **Applicable invariants:** the medal/tier word stays on every stamp, so the tier never depends on color alone.
- [x] **Factual claims:** N/A, no text changes.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-27 | 844/844 tests green (including `tests/stamp-files.test.ts` and `tests/pwa.test.ts`); `scripts/coin-stamps.mjs` verified idempotent |
| Live browser check | PASS | 2026-12-27 | Antigravity own port `:44017` via `shots.mjs` (`desktop`, `phone`, `landscape`): all 4 tiers distinct, matte, readable, stamp flip & Escape verified |
| Sheet of all 128, graded by Vijay | Pending | 2026-12-27 | Generated at `.reports/bug-run/20261227-bugs-1/coin-stamps-fix-pictures/contact-sheet-128.png` for Vijay's review |
| Local checkpoint commit (`fix(coin-stamps): implemented`) | Done | 2026-12-27 | merged into the run as `eb2b730` |
| `/check-code 20261227 plans/fixes/coin-stamps` | PASS | 2026-12-27 | one check of the whole run by Claude (Opus 5.6), at `0190457`, report: `plans/code_reviews/20261227-bugs-1_bug_check/report.md` |
| `/check-ui plans/fixes/coin-stamps 20261227` | PASS | 2026-12-27 | one check of the whole run by Claude (Opus 5.6), at `0190457`, report: `plans/code_reviews/20261227-bugs-1_bug_check/report.md`; all 128 stamps looked at. Vijay's own grading (the row above) is still open |

## Decision Log
- 2026-12-24 · Idea 4 · The silver penguin is the model; all 128 stamps are looked at · Vijay: *"we should go through every one of these stamps and grade the correctly"*
- 2026-12-24 · Sample · Metal under the existing drawings · rejected: drawing the stamps again · Vijay: *"they look fantastic"*
- 2026-12-25 · Spec approved · Vijay: *"yes three are approved too"*
- 2026-12-27 · Design updated · Replaced shiny metallic coin sheen with non-shiny matte stamp ink, richer coloration for blue (Logged), bronze, silver and gold, and high-grade tissue paper texture · rejected: shiny coin highlights/glare · Vijay: *"for bug 7. can we make sure that the coins or stamps have nice non-shiny stamp link , but a bit more intense coloration of blue, bronze, silver or Gold. I want it to look like a stamp with good amount of ink on a high tissue paper."* / *"yes current change is making it look like shiny coins."* / *"if you update the bug spec, i am ready to run the ready command on a few bugs"*
