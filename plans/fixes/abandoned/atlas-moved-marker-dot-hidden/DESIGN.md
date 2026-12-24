# Micro-Spec: A moved Atlas marker's real-place dot is hidden (`atlas-moved-marker-dot-hidden`)
- **Status:** Abandoned — 2026-12-24, Vijay: *"let it go"*. The dotted line still shows the direction, and moving markers again risks new overlaps.
- **Suitability:** needs bigger model — how to show a covered dot is a visual choice
- **Track:** A (UI / Routing / State)
- **Source:** `atlas-marker-badge-overlap /check-ui 2026-12-22 (Should-Fix S1)`; caused by that fix
- **Player impact:** looks wrong · on opening · stays · everyone

![The dotted line from Leatherback runs into its own name tag, with no dot at the end](shots/atlas-moved-marker-dot-hidden-desktop.webp)
*`1280×800` · `/?test=true` · all the time · `93413b1` · 2026-12-22*

![The dotted line from Marine Iguana runs under the Gulf & Florida name tag, with no dot at the end](shots/atlas-moved-marker-dot-hidden-landscape.webp)
*`844×390` · `/?test=true`, scroll to the map · all the time · `93413b1` · 2026-12-22*

## Goal
On the wide World View, a player can see where each dotted line ends.

## Background & evidence
- `computeAtlasClusterLayout` (`ts/atlasMap.ts`, *"Wide maps: the same whole-box spacing"*) keeps markers clear of each other, but not of the dots at the real places (`anchorX`, `anchorY`) of moved pins.
- The lines and dots are painted on the map's canvas (*"Spiderfy leader stems"*, same file). Markers and tags lie on top of it, so they cover any dot beneath them.
- Worked out from the layout, dots inside some marker's box (some still show at its edge or beside its tag): 6 of 7 lines at `1280×800`, 5 of 5 at `1920×1080`, 6 of 9 at `1024×768`, 8 of 11 at `844×390`, 5 of 8 at `768×1024`. Before that fix: 2 of 2, 2 of 2, 1 of 2, 2 of 4 and 2 of 3.
- No marker or name is covered; only the end of the line is.

## Options
To decide with the user:
- **Leave out the line** when its dot would be hidden and the marker is still close to its real place.
- **Treat the dots as obstacles** when spacing the markers. Markers then move further, and small maps may run out of room.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| `/check-code <base-branch> plans/fixes/micro/atlas-moved-marker-dot-hidden` | | | |
| `/check-ui` | | | |
