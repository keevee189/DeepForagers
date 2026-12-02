# DeepForagers — Code Review Feedback #1

**Focus:** Modularity and ease of understanding of the core implementation (`ts/`). Build config, tests and assets are out of scope.
**Date:** 2026-11-25
**Branch reviewed:** `20261125` (created from `main` @ `9d58a69`)

---

## 1. Summary

The **architecture is good** and the **two biggest files are poor**. The way modules connect is clean: one hub, no circular dependencies, and the helper modules mostly depend only on shared types. But about half of all code sits in two very large classes (`app.ts` and `renderer.ts`) that are hard to read, test and extend. The biggest structural gap is that **there's no single place that describes a diver**. Species behaviour is spread across ~280 conditional branches.

---

## 2. What the numbers show

| Measure | Result |
| :--- | :--- |
| How modules depend on each other | Clean. `app.ts` is the only hub, nothing depends on anything in a circle, and the other modules only use `types` / `data`. |
| Size of the two big files | `app.ts` is 5,113 lines (76 methods, ~54 private fields). `renderer.ts` is 5,040 lines. Together they're ~47% of the ~21.5k lines in `ts/` + `index.html` + `styles.css`. |
| Diver-specific branches (`isSeal`, `isWeddell`, `isNarwhal`, `diver === …`) | 234 in `app.ts`, 38 in `data.ts`, 13 in `renderer.ts`, 10 in `narrator.ts`, 9 in `episodes.ts`, 5 in `steering.ts` |
| Longest methods (verified) | `renderer._drawCreature` (~916 lines, one if/else branch per species across 29 species), `app._updateHunting` (~435), `steering.applyMarineCollisionAvoidance` (~433), `renderer._drawWhaleFallEpisode` (~369), `app._bindEvents` (~348) |
| Unnamed numbers | `app._updateHunting` alone contains ~69 decimal literals with no names |

### Module dependency graph

```text
app.ts ──► audio, chatClient, chatContext, data, episodes, hitHistory,
           icons, narrator, pwa, renderer, steering, types
renderer.ts ──► data, types
steering.ts ──► data, types
chatClient.ts ──► chatContext
server.ts ──► chatContext
sw.ts ──► pwa
data.ts / episodes.ts / narrator.ts / icons.ts / chatContext.ts ──► types
```

---

## 3. Module ranking (scores out of 10)

| Rank | Module | Modularity | Ease of understanding | Verdict |
| :--: | :--- | :--: | :--: | :--- |
| 1 | [chatContext.ts](ts/chatContext.ts) | 9 | 9 | The best module. It has no browser or Node dependencies, so the browser, server and tests share one copy. Each function does one job. |
| 2 | [hitHistory.ts](ts/hitHistory.ts) | 9 | 9 | Small, reusable class with a clear name and one purpose. |
| 3 | [pwa.ts](ts/pwa.ts) + [sw.ts](ts/sw.ts) | 9 | 8 | Good split: the caching rules are plain testable logic, kept apart from the service worker's side effects. |
| 4 | [chatClient.ts](ts/chatClient.ts) | 8 | 8 | Thin, focused streaming client. |
| 5 | [episodes.ts](ts/episodes.ts) | 8 | 8 | Clean `create…State` / `step…Episode` state machines, with one typed state per episode. The catch: adding an episode still means editing `app.ts` and `renderer.ts` too. |
| 6 | [audio.ts](ts/audio.ts) | 7 | 8 | One method per sound is easy to follow. The same oscillator/gain/envelope setup is repeated in each one and could be a shared helper. |
| 7 | [server.ts](ts/server.ts) | 7 | 7 | `createAppServer(options)` takes its dependencies as options, which makes it testable. But that one ~227-line function handles routing, streaming and model fallback together. |
| 8 | [narrator.ts](ts/narrator.ts) | 7 | 7 | The playback engine (pacing, deduplication, 2× skip) is solid. It's mixed with ~270 lines of script text that belong in a content file. |
| 9 | [types.ts](ts/types.ts) | 6 | 6 | Central and well typed. But [`WhaleState`](ts/types.ts#L135-L156) is one struct for every diver: it holds `spermacetiCool`, `whiskerGlow`, `spleenContraction` and `tuskPulse` all together, and it's named "whale" even when the diver is a seal. |
| 10 | [steering.ts](ts/steering.ts) | 7 | 5 | Self-contained and well tested. But [`applyMarineCollisionAvoidance`](ts/steering.ts#L684) is ~430 lines of dense math full of unnamed tuning numbers. |
| 11 | [data.ts](ts/data.ts) | 4 | 6 | Each function is small and readable, but the file is a catch-all: species catalogs, physics, trip planning, seafloor shape, bio-physics, and even UI zoom easing (`computeHeroInspectTargetZoom`). Naming is inconsistent too: `computeTargetBpm` is really the sperm whale's heart rate, next to `computeSealTargetBpm`, `computeWeddellTargetBpm` and `computeNarwhalTargetBpm`. |
| 12 | [renderer.ts](ts/renderer.ts) | 3 | 5 | One 5,000-line class. [`_drawCreature`](ts/renderer.ts#L2846) is a ~900-line `if (k === 'penguin') … else if …` chain across 29 species. The four diver draw methods (180–250 lines each) repeat the same tail-stroke and X-Ray patterns. Hard-coded coordinates are normal for procedural art, but the structure makes things hard to find. |
| 13 | [app.ts](ts/app.ts) | **2** | **4** | A class that does everything (see Section 4.1). |

---

## 4. Main problems

### 4.1 `app.ts` mixes about six jobs in one class

[`SpermWhaleApp`](ts/app.ts#L278) holds:

- the dive simulation (all the phase updates: breaching, fluking, descending, hunting, repositioning, sleeping, ascending, surfacing),
- HUD updates (`_updateHUD`, phase stepper, progress rail),
- the Gemini chat drawer and read-aloud,
- the Field Guide (built as HTML strings),
- the install/offline (PWA) lifecycle and build-version reload,
- input handling and story text.

**Consequence:** because the dive logic lives inside a class that needs the page and window, **the core simulation can't be unit-tested**. The existing 74 tests only cover the helper functions around it.

### 4.2 There's no single place that describes a diver

Each species' behaviour is written as repeated nested conditionals, for example in [`_updateDescending`](ts/app.ts#L3566-L3626):

```ts
const descentRate = ... : (s.isSleepDive ? 36 : (isNarwhal ? (isDeep ? 54 : 38) : isWeddell ? 30 : isSeal ? (isDeep ? 54 : 38) : (isDeep ? 58 : 42)));
w.swimFreq = isNarwhal ? 3.2 : isWeddell ? 2.8 : isSeal ? 2.4 : 3.0;
const targetBpm = isNarwhal ? computeNarwhalTargetBpm(...) : isWeddell ? computeWeddellTargetBpm(...) : isSeal ? computeSealTargetBpm(...) : computeTargetBpm(...);
```

The same pattern appears for heart rate, stroke rate, climb rate, sonar labels and story text in every phase method. **Adding a fifth diver** (e.g. the humpback whale in the Episode 3 backlog idea) would mean editing ~250 places across `app.ts`, `data.ts`, `renderer.ts` and `narrator.ts`.

### 4.3 Content is mixed into logic

- Story titles and paragraphs (`_setStory(...)`) are written inline inside the physics update methods.
- Narration scripts (`NARRATION_CUES`) sit in the same file as the narration engine.
- Species catalogs and descent milestones share a file with the physics functions.

This makes the logic harder to scan and the content harder to edit.

### 4.4 Unnamed numbers

Tuning values like `dt * 2.2`, `0.72`, `-0.58`, `1.02`, `55`, `16 / 39` appear throughout the phase updates and steering math with no names. `_updateHunting` alone has ~69 decimal literals. The reason behind each value is lost, and changing one safely means reverse-engineering it first.

### 4.5 Misleading names

- `state.whale` is the field for the current diver whatever species it is.
- `SpermWhaleApp` runs all four divers.
- `computeTargetBpm` / `computeTargetLungVolume` are implicitly the sperm whale's, while the other species have prefixed names.
- File header comments still say "Deep Dive Antarctica" (the earlier project name).

### 4.6 Duplication in rendering and audio

- `_drawSpermWhale`, `_drawElephantSeal`, `_drawWeddellSeal` and `_drawNarwhal` each repeat the same setup (translate/rotate/flip/scale, stroke amplitude, depth glow, X-Ray outlines, organ label pills) with small differences.
- Each sound method in `audio.ts` repeats the same oscillator → gain → envelope → output setup.

---

## 5. What's done well

- **The dependency graph has no cycles**, and the helper modules mostly depend only on `types`.
- **A consistent habit of pulling physics into plain, testable functions** in `data.ts` and `episodes.ts` (pressure, temperature, lung collapse, heart rate, boiling suppression, brine density, progress).
- **`chatContext.ts` shows good discipline:** one copy of the prompt and validation rules, shared by browser and server.
- **`pwa.ts` keeps its rules pure** and away from service-worker side effects.
- **Strict TypeScript throughout**, with typed unions for `EpisodeState` and `DivePhase`.
- **`server.ts` takes its dependencies as options**, so the HTTP and streaming paths are integration-testable without a real Gemini key.

---

## 6. Suggested refactors, in priority order

### 6.1 Create one profile per diver (highest impact)

Add a module per diver (e.g. `ts/divers/{whale,seal,weddell,narwhal}.ts`) behind a shared `DiverProfile` interface:

```ts
interface DiverProfile {
  id: DiverSpecies;
  label: string;
  rates: { descent(isDeep: boolean): number; ascent(isDeep: boolean): number; reposition: number };
  swimFreq: Record<'descending' | 'hunting' | 'ascending' | 'repositioning', number>;
  physiology: {
    targetBpm(depth: number, ctx: { sleeping: boolean; chasing: boolean }): number;
    lungVolume(depth: number, exhaled: boolean): number;
    baselineBpm: number;
    negativeBuoyancyDepthM: number; // directly useful for Option A (Stroke-and-Glide)
  };
  sense: 'echolocation' | 'whiskers' | 'trill' | 'laser';
  milestones: readonly DescentMilestone[];
  draw(ctx: CanvasRenderingContext2D, hero: HeroState, opts: DrawOpts): void;
}
```

This replaces most of the 234 branches in `app.ts` with lookups like `profile.rates.descent(isDeep)`, and makes adding a fifth diver a matter of adding one file.

### 6.2 Move the simulation out of `app.ts`

Turn phase updates into plain functions in `ts/sim/`:

```ts
step(state: SimulationState, dt: number, env: SimEnv): SimEvent[]
// SimEvent = { kind: 'narrate', cue } | { kind: 'popup', ... } | { kind: 'sound', ... } | { kind: 'story', ... }
```

`app.ts` would then turn those events into narration, popups, sound and story text. That makes dive logic unit-testable.

### 6.3 Split `app.ts` by UI area

- `ts/ui/hud.ts` (vitals, depth ruler, phase stepper, progress rail)
- `ts/ui/geminiDrawer.ts` (drawer, streaming, read-aloud, font size)
- `ts/ui/factPopup.ts`
- `ts/ui/fieldGuide.ts`
- `ts/pwaLifecycle.ts` (install prompt, service worker registration, build-version reload)
- `ts/input.ts` (keyboard shortcuts, pointer hover/click)

### 6.4 Split `renderer.ts`

- Replace the `_drawCreature` chain with a lookup table: `const CREATURE_DRAWERS: Record<WildlifeKind, CreatureDrawFn>` in `ts/render/creatures/*.ts`.
- Move divers to `ts/render/divers/*.ts` (or into each `DiverProfile`) with a shared `drawDiverBase()` for transform, stroke and glow.
- Move episodes to `ts/render/episodes/*.ts`.
- Pull shared X-Ray helpers (organ pills, outline strokes) into `ts/render/xray.ts`.

### 6.5 Split `data.ts`

- **Content:** `ts/content/prey.ts`, `ts/content/wildlife.ts`, `ts/content/milestones.ts`, `ts/content/heroBios.ts`
- **Physics:** `ts/physics/ocean.ts` (zones, pressure, temperature), `ts/physics/physiology.ts` (lungs, bpm, O₂, vasoconstriction, spleen), `ts/physics/bathymetry.ts`
- **Planning:** `ts/sim/tripPlanner.ts`
- Move UI helpers (`computeHeroInspectTargetZoom`, `stepHeroInspectZoom`) out of `data.ts`.

### 6.6 Move content out of logic

Move inline `_setStory(...)` text into per-diver story tables keyed by event, and move `NARRATION_CUES` into a content file separate from `DocumentaryNarrator`.

### 6.7 Name the tuning numbers and fix misleading names

- Add named constants (`SEAFLOOR_FLARE_BAND_M = 55`, `BPM_EASE_RATE = 2.2`, etc.), ideally on each diver profile.
- Rename `state.whale` → `state.hero` and `WhaleState` → `HeroState`.
- Rename `SpermWhaleApp` → `DeepForagersApp`.
- Rename `computeTargetBpm` → `computeWhaleTargetBpm` (and the same for lung volume).
- Update stale "Deep Dive Antarctica" header comments.

### 6.8 Smaller cleanups

- Add an audio helper such as `playEnvelope({ type, freqFrom, freqTo, gain, duration, filter })` to remove repeated setup in `audio.ts`.
- Split `server.createAppServer` into route handlers (`handleHealth`, `handleChat`, `serveStatic`).
- Break `steering.applyMarineCollisionAvoidance` into named stages (envelope separation → lane evasion → boundary clamping → pitch smoothing).

---

## 7. How this relates to the Option A (Stroke-and-Glide) plan

As planned, the glide feature would add another `seal / weddell / narwhal / whale` threshold table plus more branching in four phase updates and four diver draw methods. Doing **a lightweight version of refactor 6.1 first** (a `DiverProfile` holding at least the thresholds, rates and stroke settings) would:

- make the glide work cleaner (`profile.physiology.negativeBuoyancyDepthM` instead of a new switch),
- reduce the number of branch sites touched,
- set up the Episode 3 humpback (a possible fifth diver) and Episode 4 work well.

The 74 existing tests are a reasonable safety net for doing this step by step: refactor one phase method at a time, running `npm test` after each.

---

## 8. Caveats

- Method lengths were measured from one method header to the next. The numbers quoted in this document were spot-checked, but a few other very large counts from the raw scan (e.g. `pickRandomTrip`, `isWildlifeInDiverRegion`) included the data catalogs that follow them and were left out.
- Scores reflect modularity and readability only, not runtime correctness or performance. The app builds cleanly and all 74 tests pass.
