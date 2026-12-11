# Fix Spec: Name Tags Clear Every Marker Inside Phone Regions (`atlas-narrow-zoom-label-clearance`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/fixes/<id>/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/`).

> **Follows up** [`atlas-mobile-world-view`](../../../features/shipped/atlas-mobile-world-view/DESIGN.md), which fixed the phone World View. This fix covers the zoomed-in regions on phones, which still let name tags touch or cover markers.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | 2026-12-04 | Claude's review of `atlas-mobile-world-view` measured name tags touching or covering markers in the phone region views (§1). User: *"Yes, spec the fix"* |
| Fix spec approved | Approved | 2026-12-04 | User: *"Fix spec approved"* |
| Implemented | Done | 2026-12-04 | Commit (`fix(atlas-narrow-zoom-label-clearance): implemented`): see §4 |
| Archived | Done | 2026-12-04 | User: *"Verified, archive the fix"* |

- **Track:** `Both`. Track B is the main work: how markers are laid out. Track A is only a check that zooming, Back and `Esc` behave as they do now.
- **Governing standards (if Track B):** [`episode-platform-and-ux-spec.md`](../../../../rules/standards/episode-platform-and-ux-spec.md) (every episode keeps a real-world Atlas geo-pin).

## 1. Problem & Root Cause

**What happens:** on a phone, the 5-orb World View is clean. But after you tap into a region, some name tags sit on top of other markers or touch them.

**Measured** on the `20261204` build (`77ec0cc`) in the live app, from the real DOM boxes of each disc, orb, count badge and name tag. Only pairs from *different* markers count. A gap under 4 px is flagged.

| Viewport (map size) | View | Finding |
| :--- | :--- | :--- |
| `375×812` (`330×300`) | Indo-Pacific | **Mantis Shrimp tag covers the Giant Cuttlefish disc by 8 px** |
| `375×812` (`330×300`) | Americas & HI | Narwhal tag covers the Leatherback disc by 2 px; Marine Iguana disc 0.6 px from the Gulf & FL tag; Leatherback tag 1.8 px from the Gulf & FL badge |
| `375×812` (`330×300`) | World View | Indo-Pacific tag 1.1 px from the Ross Sea badge (touching, not overlapping) |
| `320×568` (`278×300`) | Americas & HI | **Marine Iguana disc under the Gulf & FL tag by 5 px; Pacific Coast tag over the Gulf & FL orb by 4 px**; Leatherback tag 3.1 px from the Pacific Coast badge; Hammerhead disc 3.8 px from the Pacific Coast tag |
| `320×568` (`278×300`) | Indo-Pacific | **Mantis Shrimp tag covers the Giant Cuttlefish disc by 8 px**; Thresher tag touching the Mantis Shrimp disc |
| `320×568` (`278×300`) | World View | Euro-Africa tag 1.7 px from the Scotia Sea badge; Indo-Pacific tag 2.3 px from the Ross Sea badge |
| both | Euro-Africa, Scotia Sea, Ross Sea, Pacific Coast, Gulf & Florida | Clean |

**The real phone map is narrower than the tests assume:** a `320 px` phone gives a **`278 × 300`** map, but the tests use `296 × 300`.

**Measured marker sizes** (narrow map):
- **Pin:** 36 px disc; its name tag starts 6.7 px below the disc and is 17 px tall. So the whole pin reaches from 18 px above its centre to about 42 px below it.
- **Orb:** 44 px; its name tag starts 5 px below the orb. So the whole orb reaches from 22 px above its centre to 44 px below it.
- **Name tags** at `9.92 px` (`0.62rem`) measure 51–78 px wide. "Hammerhead" (10 characters) is the widest per character at 75 px.

**Root cause:**
1. **The zoomed-in spreading checks distance as an oval, not as boxes** (`ts/atlasMap.ts:590–650`, `sepX 78 × sepY 58` when `isCompactMacro`). A pin's name tag hangs *below* its disc. So when two pins sit diagonally, the upper pin's tag lands on the lower pin's disc even though their centres are "far enough apart" on the oval. That is the Mantis Shrimp / Giant Cuttlefish case.
2. **The Pacific Coast and Gulf & FL orbs inside Americas & HI never move** (`ts/atlasMap.ts:501–534`). They are pinned to their map spots, so they are never pushed apart from each other. Pins are pushed off them with the same oval, which ignores the orbs' name tags (`ts/atlasMap.ts:628–647`).
3. **The World View nudge only asks for 4 px between name-tag boxes** (`ts/atlasMap.ts:447–483`). It also uses a fixed 44 px drop below the orb and ignores the count badge, which sticks out 4 px past the orb's top-right. So tags end up 1–3 px from neighbouring badges: not overlapping, but touching.
4. **The tests don't check name tags or the real phone width.** `tests/simulation.test.ts:5670` checks zoomed-in regions at `296 × 300` and measures only disc-to-disc distance, so all the findings above pass.

## 2. Proposed Fix & Files Touched

**Goal:** on any map narrower than `700 px`, in World View and in every region, no two different markers' discs/orbs, badges or name tags come within **4 px** of each other. This must hold at `278 × 300`, `296 × 300`, `330 × 300` and `639 × 412`. Desktop (`≥ 700 px`) stays exactly as it is.

1. **One shared marker-size helper** (`ts/atlasMap.ts`): `atlasMarkerFootprint(kind: 'pin' | 'orb', label: string, narrow: boolean)`. It returns the marker's whole box around its centre: disc or orb, count badge (orbs), and name tag.
   - **Name-tag width** is estimated as `label.length × 6.6 + 14` px. That is a safe upper bound on every measured tag: Hammerhead → 80 px against 75 px measured.
   - **Vertical sizes** use the measured numbers from §1 for narrow maps, plus the existing desktop numbers for wide ones.
   - **Single source of truth:** the World View nudge, the zoomed-in spreading and the tests all use this helper, so there is one set of numbers.
2. **Box-based spreading in narrow zoomed-in views:** when `view.width < NARROW_ATLAS_WIDTH_PX`, replace the oval spreading with pairwise box separation, the same approach the World View nudge already uses.
   - **Who moves:** each pair is pushed apart along whichever direction needs less movement, then clamped to the map's padding. Sub-region orbs take part and can move, so Pacific Coast and Gulf & FL can separate. Each orb still moves less than a pin, so it stays near its real spot.
   - **When it stops:** up to 60 passes, stopping early when nothing moves. It is deterministic: the same input always gives the same layout.
   - **Desktop is untouched:** wide views keep today's oval spreading, byte-for-byte.
3. **World View nudge uses the shared helper** (`ts/atlasMap.ts:447–483`): this includes the count badge's 4 px overhang. Require a 4 px gap between the boxes themselves, so tags no longer touch badges.
4. **Fall back to a tighter zoom if needed:** if a region still has an overlap once spreading stops, try once more at `targetZoom × 0.85` before giving up. More pins can then fit inside the 278 px map. For each region this is decided once per map width, never per animation frame, so the camera never flickers. A test fails if any region still needs this fallback at `278 × 300`, so it stays a safety net and is never relied on silently.
5. **Tests** (`tests/simulation.test.ts`):
   - Replace the `296 × 300` zoomed-in test with a footprint-overlap test.
   - **Sizes and views:** `278 × 300`, `296 × 300`, `330 × 300` and `639 × 412`, covering World View, all 5 regions and both Americas sub-regions.
   - **What it asserts:** no two footprint boxes from different markers within 4 px; every marker inside the map; no pin lost (each region's count still matches).
   - **Checks on the helper itself:** a quick test that it is an upper bound on the sizes measured in §1.
   - **Desktop unchanged:** a snapshot test pins the wide (`1162 × 480`) layouts.

### Changes from the plan during implementation (2026-12-04)
- **Narrow-only helper:** `atlasNarrowMarkerFootprint(kind, label)` has no `narrow` flag. Desktop keeps its existing oval spreading byte-for-byte, so it needs no footprint.
- **Label width by character class, not `6.6 × length + 14`:** the linear estimate overshot long names by up to 38 px, so Scotia Sea could not fit at `278 px`. `atlasNarrowLabelWidth` now adds 7.4 px for wide glyphs (`m w M W H &`), 3.1 for narrow ones (`i l j t f r` space `. , ' - | ! I`), 4.9 for other capitals and 5.8 for other lowercase, plus 19 px. Checked against all 34 live tags: always 1–9 px wider than the real tag.
- **Basin names (map text such as `PACIFIC OCEAN`):** the box spreading first pushed a Pacific Coast pin onto `PACIFIC OCEAN` at `646 px`. Two changes:
  - basin names are now fixed obstacles the spreading steers pins around (`atlasBasinLabels`, shared with the renderer);
  - inside a region on a narrow map, a name a marker would still cover is not drawn (`atlasDrawnBasinLabels`). World View keeps all its ocean names as before. Every region keeps at least one name (tested), and the Pacific Coast keeps all three (tested).
  - At `330 px`, Scotia Sea drops `DRAKE PASSAGE` and `ANTARCTIC PENINSULA` and keeps `SCOTIA SEA`.
- **Solver:** if the map edge or another basin name blocks the cheaper push, the pair separates along the other axis instead.
- **The zoom-out safety net** (`atlasRegionZoom`, `0.85×`) exists and is wired into the controller. The tests prove it is never needed at `278`, `296`, `330` or `639 px`.

### Out of Scope (noted in the review, separate if wanted)
- Stepping out of a region adds a browser-history entry, so the browser Back button replays zoom-ins. This is the same pattern as the existing `← World View` button.
- Opening a region with the keyboard leaves focus on the page body.

### Files Touched
- `ts/atlasMap.ts`: footprint helper, box-based spreading for narrow zoomed-in views, movable sub-region orbs, World View nudge using the helper, one-time zoom fallback, shared basin-name list and narrow name hiding.
- `ts/ui/controllers.ts`: passes pin name tags into the layout and uses `atlasRegionZoom` / `atlasMinClearancePx`.
- `tests/simulation.test.ts`: footprint-overlap tests at real phone widths, plus the desktop snapshot test.
- `REQUIREMENTS.md` §Atlas: one line saying that name tags also clear every marker inside regions on phones.

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** no routing or stored state changes. `?atlas=<id>` opens the same region at every width as today.
- [x] **Idempotency & Re-Entry:** layout stays a pure function of `(pins, view, activeClusterId)`. Re-entering a region or resizing gives the same layout, and the zoom fallback is fixed per map width, so it can't flicker.
- [x] **History & Focus Hygiene:** no history or focus changes (out of scope, §2).

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Applicable `rules/standards/*.md` invariants:** every episode keeps its real geo-pin coordinates. Only where markers are *drawn* moves, and every pin stays inside its region.
- [x] **Factual claims & telemetry:** N/A, no copy or numbers change.

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | Pass (315/315) | 2026-12-04 | Clean rebuild (build folders deleted first); new: footprint clearance at 4 sizes × World View + 7 regions, measured-width bounds, desktop snapshot |
| Live browser check (`1280×800`, `375×812`, `320×568`, `700×800`; Back/`Esc` into and out of every region) | Pass | 2026-12-04 | DOM box measurement from §1, after clearing the service worker: zero pairs under 4 px in World View + all 7 regions at `278`, `330` and `639 px` maps (smallest gaps 4.5 / 4.1 / 6 px); nothing outside the map; desktop unchanged (14 markers); no new console errors |
| Local checkpoint commit (`fix(atlas-narrow-zoom-label-clearance): implemented`) | `b1f4ae1` | 2026-12-04 | Clean git tree before review (an unrelated `review-skills-rename` edit was taken back out of this commit) |
| `/grill-this <base-branch>` (plus `/audit-me` if UX/visuals changed significantly) | PASS | 2026-12-04 | Run as `/check-code 20261204` (the renamed `grill-this`). Reviewed `b1f4ae1`: 1 Must-Fix (the `0.85×` zoom-out fallback had no test), fixed and verified at `5ca6a60` (317/317). Deferred: basin names can pop in and out during the zoom animation; two near-identical marker-body builders in `ts/atlasMap.ts`. `/check-ui` not run separately: live DOM measurement recorded above |

## 5. Decision Log
- **2026-12-04 (Scope):** narrow maps only (`< 700 px`). Desktop layouts stay byte-identical and are guarded by a snapshot test.
- **2026-12-04 (Clearance):** 4 px between real boxes (disc/orb, badge, name tag), measured against the real `278 px` map width of a 320 px phone. Rejected: hiding name tags until tap, which is less readable for kids.
- **2026-12-04 (Sub-region orbs move):** Pacific Coast and Gulf & FL may move a little to clear each other and pins. Rejected: keeping them fixed, which is what lets their tags land on each other today.
