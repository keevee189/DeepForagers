# UI issues — 2026-12-09

Open UI issues found on 2026-12-09, kept here so they can be fixed later through the normal fix workflow (`plans/fixes/<id>/`).

**Source:** `/check-weekly http://127.0.0.1:8124 --dry-run --skip-smoke --picks 2 --minutes 6`, run on DeepForagers `8bddc51` (branch `20261209`). The walk is recorded in [`plans/fixes/shipped/weekly-picks-script/DESIGN.md`](../../shipped/weekly-picks-script/DESIGN.md) §4. Because it was a dry run, there is no weekly report or ledger row for it.

**Repro setup:** `npm run build`, then `PORT=8124 node --env-file-if-exists=.env dist-server/server.js` (use your own agent port). Stop it with `fuser -k 8124/tcp`.

| # | Experience | Viewport | Tier | Status | Escape gate |
| :-: | :--- | :--- | :--- | :--- | :--- |
| 1 | `bluefin_tuna` | desktop 1280×800 and mobile 390×844, chapter 1 | Should-Fix | Open | `check-ui` (missed) |
| 2 | `humboldt_squid_double_life` | mobile 390×844, chapter 3 | Should-Fix | Fixed (`c3bd3be`) | `check-ui` (missed) |

## 1. `bluefin_tuna`: the wave crest strikes through X-ray labels

- **Repro:** open `http://127.0.0.1:8124/?diver=bluefin_tuna` at 1280×800 (or `&chapter=1` at 390×844). Wait about 2 s on the Surface chapter at around 18 m.
- **Expected:** the X-ray label pills `Rete (+10–20°C)` and `Ram Gills (24/7 swim)` are fully legible.
- **Actual:** the animated sea-surface wave line runs through both pills, striking through their text.
- **Root cause (traced):** draw order. The hero and its organ labels are drawn first (`ts/render/divers.ts:3949-3976`, `drawBluefinTunaOrganLabels` → `renderLabelPills`). Then the surface wave crest is drawn on top of them (`ts/renderer.ts:2536-2541`, step 10 `_drawSurfaceWaves`). Near the surface, the label slots (fish `y − 58…68` px) land on the waterline.
- **Fix direction:** draw X-ray label pills after the surface waves, or keep the label slots clear of the waterline band.
- **Smoke guard idea:** a render-order assertion that X-ray label pills are drawn after `_drawSurfaceWaves` whenever the surface is in frame.
- **Evidence:** [desktop](./bluefin-tuna-labels-under-wave.png), [mobile](./bluefin-tuna-labels-under-wave-mobile.png).

## 2. `humboldt_squid_double_life`: the O₂-trend card covers the X-ray halo on mobile

- **Repro:** open `http://127.0.0.1:8124/?episode=humboldt_squid_double_life&chapter=3` at 390×844 (touch). Wait about 2 s, while the squid is near the surface (about 20 m).
- **Expected:** the HUD card stays clear of the hero's X-ray halo and its callouts.
- **Actual:** the translucent OXYGEN (TREND) / DEPTH BAND / LANTERNFISH card overlaps the upper right of the dashed X-ray halo, next to the `Light organs • glowing skin` callout.
- **Root cause (traced):** `humboldtCardRect` (`ts/episodes.ts:10410-10421`) puts the card at a fixed spot on mobile (`x = w − 108`, `y = 116`, `96 × 114`). It has no exclusion against the hero halo, which rises into that area in chapter 3.
- **Fix direction:** move the card (for example, below the top HUD and clear of the halo's bounds), or add the halo rect to the card's placement exclusions.
- **Smoke guard idea:** a layout test that `humboldtCardRect(390, 844)` does not intersect the chapter 3 hero halo bounds.
- **Evidence:** [mobile ch 3](./humboldt-o2-card-over-halo-mobile.png).
