# Episode 20 Sailfish — Nice-to-Have Fixes (Deferred)

> **Status:** Deferred (logged 2026-12-03). None of these block archival: both post-implementation reviews (`/grill-this 20261203` and `/audit-me … http://localhost:8123`, re-run on a clean tree at `5f9c016`) found **no open Must-Fix items**. Pick these up after the higher-priority work (first: [`plans/features/shipped/episode-soundscape-richness`](../../../features/shipped/episode-soundscape-richness/DESIGN.md) (done, archived 2026-12-03)).
>
> **How to work these:** Sailfish-only items (S1–S8) are small polish changes to an implemented episode, so take them through the fixes workflow (`plans/fixes/<id>/DESIGN.md` from `FIX_TEMPLATE.md`, Track B unless noted) in one batch. Platform-wide items (P1–P4) affect other episodes too and each deserve their own fix spec. Source of each finding: [`DESIGN.md` §13](./DESIGN.md#13-post-implementation-findings).
>
> Line numbers are as of `5f9c016` and will drift.

## Sailfish-only

| # | Requirement | Where | Current behavior | Acceptance criteria | Source |
| :--- | :--- | :--- | :--- | :--- | :--- |
| S1 | **Myth spotlight must not cover the myth badge** | `ts/episodes.ts:10020` (`case 'sailfish_myth_badge'`), `ts/simEngine.ts:1710` | The `110 km/h Myth • ~30 km/h` spotlight ring is centered on the `110 km/h? MYTH` Tier 3 badge and tints it | Ring anchors beside the badge (or on the Hunt Card's `MYTH: 110` pill); badge text fully legible at `1280×800` and `390×844` | audit re-run |
| S2 | **No internal claim IDs or stray spacing in on-screen text** | `ts/simEngine.ts:1704`, `ts/render/episodes.ts:15768` | Spotlight badge reads `Dark Flank Flash (C4)`; replay pill reads `↺  SLOW-MO REPLAY` (double space) | Badge reads e.g. `Dark Flank Flash • Before Attack`; pill matches DESIGN §9 exactly (`↺ SLOW-MO REPLAY`) | grill |
| S3 | **Clicking the hero opens a hero card; Ch 4 pack click area sits on the hunters** | `ts/renderer.ts:805–808` (`hitTestScene`) | Hero body click returns `sailfish_pack`; in Ch 4 the pack hit circle (`ballX + 2.8·ballR`) is on empty water | Hero click opens a hero/bill card (or `sailfish_bill`); Ch 4 pack hit area covers the drawn hunters; hover rings match hit areas; add a hit-test unit test | grill + audit |
| S4 | **Hero LEFTY badge clears the X-Ray pills** | `ts/render/episodes.ts:15677` | In Ch 4 the hero's `LEFTY` badge can sit on `Sail • may steady the bill` | Tier 3 badges are placed through the same exclusion list as pills (`getEpisodeCanvasExclusions` + label rects), or the badge rect is fed to `layoutXrayOrganPills` as an exclusion; no overlap at `1280×800` / `390×844` | audit |
| S5 | **Tier 3 badges use the live-HUD band, not fixed clamps** | `ts/render/episodes.ts:10652` (`drawCuttlefishKineticBadge`, reused by sailfish) | Clamps to fixed `x ≤ w − 176`, `y ∈ [96, h − 138]`; ignores the Hunt Card / inset | Sailfish badges go through a sailfish (or shared, neutrally named) badge helper that respects the live-HUD band and canvas exclusions (`canvas-callouts-spec.md` §2) | grill + audit |
| S6 | **Hero catch visible without X-Ray** | `ts/render/episodes.ts` (Ch 4 hero draw) | The hero darkens as the 4th attacker, but the catch itself shows only as the X-Ray stomach filling | A short natural-view lunge toward the straggler at ~112–118 s and the straggler disappearing at 118.5 s; C⁰-continuous (add a continuity assertion) | audit |
| S7 | **Short-window framing keeps the hero clear of the mission card** | `computeSailfishActorScreenCoords` (`ts/episodes.ts`) | At e.g. `960×540` the left DOM mission card covers part of the zoomed Ch 2–3 hero | On short windows (height ≲ 640) Ch 2–3 framing shifts/zooms so the hero's body is not under the mission card; inset placement test still green | grill re-run (live) |
| S8 | **Copy polish** | `ts/episodes.ts:718`, `ts/episodes.ts:1127`, `ts/app.ts:3787` | Bill card titled "Serrated Bill" (overstates micro-teeth, C12); summary modal shows prey ("Round sardinella (sardines)") under the **Key Phenomenon** heading | "Bill & Micro-Teeth (Tap vs. Slash • ~13 g)"; Key Phenomenon reads e.g. "Stealth bill + turn-taking"; wording checked against the Science Claims Table | grill + audit |

**Maintainability (fold into S5 or do separately):**
- `drawSailfishInvisibleSwordEpisode` (`ts/render/episodes.ts:15471`) is ~360 lines; split into stage / actors / callouts / HUD helpers.
- Replace the cuttlefish-named badge helper for sailfish with a neutrally named shared helper.
- Extend the pill-clearance test to pass the Tier 2 label rects as exclusions, so a crowded band that drops pills is caught.

## Platform-wide (affect other episodes — separate fix specs)

| # | Requirement | Where | Current behavior | Acceptance criteria | Source |
| :--- | :--- | :--- | :--- | :--- | :--- |
| P1 | **Spotlight badges avoid the DOM side cards** | `ts/renderer.ts` (`_drawPhenomenonSpotlight`) | Badge placement knows only fixed safe margins and episode canvas rects; the Ch 1 `Yucatán Pack • 6 Hunters` badge sits partly under the Expedition card (likely in other episodes too) | Spotlight badge placement uses the live HUD layout (side cards, FAB) the same way `layoutXrayOrganPills` does; audit all episodes | audit + grill |
| P2 | **Top bar / brand line match the episode, not the recommended diver** | `ts/divers.ts:198`, `ts/divers.ts:480`, `ts/episodes.ts:693` (`recommendedDiver: 'seal'`) | During the Caribbean episode the top bar shows "Polar Surface · Polar Sunlight" and the brand line "Bull Sperm Whale • Southern Ocean" | Episodes supply their own zone/light labels and region; sweep all 19 episodes | audit |
| P3 | **Completion chime change reviewed for all episodes** | `ts/audio.ts:258` (`playCompleteTripleChime`) | Stage 2 raised chime gain ~70% and added lazy `AudioContext` init + ducking reset for **every** episode, outside the sailfish design | Confirm loudness against narration in a few episodes; decide whether lazy init (which also starts the ambient bed) is wanted at completion; add a unit test. Consider folding into the soundscape fix | grill |
| P4 | **Service-worker console error** | `ts/app.ts:626` (`register('/sw.js', { type: 'module' })`) | Each page load logs "An unknown error occurred when fetching the script" in the in-app browser pane; `/sw.js` returns 200 with the right headers; not changed by this branch | Check in regular Chrome; if it reproduces, fix registration (e.g. module SW support / scope); otherwise document as a pane-only limitation | audit |
