# DeepForagers — Future Rare Ocean Episodes Backlog

This document stores curated future episode ideas designed to plug directly into the **Rare Ocean Episodes** framework (`ts/episodes.ts` / `RareEpisodeId`), maintaining DeepForagers's four core pillars:
1. Captures a real, extraordinary aspect of ocean life.
2. Grounded in authentic marine physics, hydrodynamics, and realistic creature anatomy/animation.
3. Rare and curiosity-sparking ("wow factor") while staying genuinely educational.
4. Teachable as a memorable ~1.5–2 minute episode for kids.

---

*All planned episodes from the initial backlog (**Antarctic Brinicle**, **Hydrothermal Black Smokers**, **Abyssal Whale Fall**, **The Great Vertical Migration**, and **Humpback Whale Bubble-Net Feeding**) are now implemented! See [plans/ALREADY-IMPLEMENTED_EPISODES.md](file:///home/antigravity_users/work/DeepForagers/plans/ALREADY-IMPLEMENTED_EPISODES.md).*

---

## Future Platform & UX Experience Ideas

### Idea 7: Synchronized Phenomenon Spotlight Balloons (Visual Focus Halo + Story Dock Countdown)

#### Problem & Educational Goal
DeepForagers simulates 20+ authentic biological, physical, and chemical ocean phenomena, yet most currently appear only as brief `~2.3 s` floating pills or get overwritten rapidly in the bottom Story Dock—giving learners too little time to spot *where* on screen a phenomenon is happening and read *why* it matters.

#### Concept & Visual Design
- **Translucent Radial Focus Balloon (`Canvas 2D`)**: Renders a soft translucent radial lens halo (`rgba` accent fill + outer bloom via cached glow sprite), a slowly rotating dashed focus ring (`[8, 6]` with gentle breathing pulse), a thin inner accent ring, and an auto-flipped `45°` leader line leading to a frosted-glass corner badge (`badgeText`) clamped safely inside viewport margins (avoiding the left vitals HUD and bottom Story Dock).
- **Live Motion Tracking (`SpotlightAnchor`)**: Tracks moving targets smoothly every frame:
  - `'hero_part'` (`'body' | 'chest' | 'head' | 'tail' | 'dorsal'`) projected through rotated/flipped diver local coordinates (`projectDiverPoint`, `getDiverPartLocalOffset`),
  - `'creature'` tracking a live `CreatureInstance` by `creatureId` (with world fallback coordinates if it scrolls off-frame),
  - `'world'` anchored at `(x, depth)` for spatial water-column boundaries (e.g., Polar Thermocline).
- **Inspection Priority**: Automatically hidden while paused in `2×` X-Ray organ inspection zoom (`zoomT > 0.35`) so organ inspection stays unobstructed.

#### Timing, Synchronization & Anti-Clutter Rules
1. **3.5 s Wall-Clock Duration (`rawDt`)**: Countdown advances using real wall-clock seconds rather than speed-multiplied simulation time (`1.5×` / `2×`), guaranteeing viewers always get a full `3.5 s` to observe and read. Pausing (`Space`) freezes both the balloon and timer cleanly.
2. **Simultaneous Fade & Story Restoration**: `computeSpotlightEnvelope(elapsedSec, durationSec)` (`0.28 s` ease-out pop-in, steady plateau, `0.38 s` fade-out, `remainingFrac ∈ [1..0]`) drives both the canvas balloon opacity/scale and a slim `3 px` top-edge countdown bar inside `.story-card.is-spotlight` (paired with matching accent border glow). When the timer hits `0`, `stepSpotlight()` emits `{ kind: 'spotlight_expired' }` so the balloon, `.is-spotlight` highlight, and temporary banner exit on the **exact same frame** and restore `lastMainStory`.
3. **One Spotlight at a Time + `1.5 s` Cooldown + 1-Slot Pending Queue**: Prevents overlapping visual clutter; if another phenomenon triggers mid-spotlight, at most one queues in `SimRuntime.pendingSpotlight` and plays after a `1.5 s` breathing pause (while major phase transitions during an active spotlight still update `lastMainStory` seamlessly on exit).
4. **Immediate Exit on Dive End**: Clears immediately upon entering `IDLE`, `SURFACING`, or `COMPLETE`, and replaces duplicate tiny floating pills on promoted phenomena (keeping lightweight pills for micro-events like `CLICK... 230 dB` or `Penguins zip past!`).

#### Curated 10-Phenomenon Trigger Suite (`durationSec = 3.5`)
| # | Phenomenon ID | Trigger Condition | Anchor | Accent | Radius |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `alveoli_sealed` | `!isSleepDive && lungVolume <= 0.22` | `hero_part: 'chest'` | `#7dd3fc` | `68 px` |
| 2 | `glide_mode_engaged` | `glideFactor >= 0.72` | `hero_part: 'body'` | `#4cffdc` | `86 px` |
| 3 | `biolum_wake` | Active tail wake below `180 m` (`FORAGING` / `ASCENDING`) | `hero_part: 'tail'` | `#38e8ff` | `72 px` |
| 4 | `thermocline_cross` | Descending across `215–255 m` density boundary | `world: (w.x, 230)` | `#60a5fa` | `88 px` |
| 5 | `boyle_bubbles` | Weddell `Bubble Flush!` or deep buoyant bubble release (`depth >= 15 m`) | `hero_part: 'head'` | `#7dd3fc` | `64 px` |
| 6 | `myoglobin_store` | `xrayMode && oxygen <= 76%` (once per dive) | `hero_part: 'dorsal'` | `#fb7185` | `74 px` |
| 7 | `burglar_alarm` | Startling Crown Jellyfish or Comb Jelly | `creature: c.data.id` | `#c084fc` | `74 px` |
| 8 | `icefish_clear_blood` | Encountering Antarctic Icefish | `creature: c.data.id` | `#bae6fd` | `68 px` |
| 9 | `whale_coda` | Meeting a neighboring Sperm Whale clan coda exchange | `creature: c.data.id` | `#fbbf24` | `88 px` |
| 10 | `species_skill` | Diver-specific superpower (`narwhal` Tusk-Tap / `5°` Laser, `weddell` Spleen Turbo `>= 0.65`, `seal` Vasoconstriction `>= 0.75`, `whale` Spermaceti Cooling `>= 0.75`) | `hero_part` (`head` / `body`) | Species accent | `74–82 px` |

#### Planned Architecture Hook
- **Domain & Envelope (`ts/types.ts`, `ts/data.ts`)**: `SpotlightHeroPart`, `SpotlightAnchor`, `PhenomenonSpotlight`, `SimulationState.activeSpotlight`, and `computeSpotlightEnvelope()`.
- **Pure Trigger & Stepper (`ts/simEngine.ts`)**: `triggerPhenomenonSpotlight()`, `stepSpotlight(state, realDt, runtime)`, `SimRuntime.spotlightCooldownSec` & `pendingSpotlight`, `'story'` (`temporaryDurationSec`, `spotlightAccent`), and `'spotlight_expired'` events.
- **Canvas Balloon Renderer (`ts/render/divers.ts`, `ts/renderer.ts`)**: Export `projectDiverPoint` + `getDiverPartLocalOffset()`, add `_resolveSpotlightScreenPos()` and `_drawPhenomenonSpotlight()`, and keep RAF active while unpaused during an active spotlight.
- **Synchronized HUD & Loop (`index.html`, `styles.css`, `ts/ui/controllers.ts`, `ts/app.ts`, `ts/pwa.ts`)**: Add `.story-card.is-spotlight` + top `3 px` `#story-spotlight-bar` / `#story-spotlight-fill`, dirty-checked `HudController.syncSpotlightUI()`, wall-clock `stepSpotlight(rawDt)` in `app.ts:_loop()`, cache/asset version bump, and unit tests in `tests/simulation.test.ts`.
