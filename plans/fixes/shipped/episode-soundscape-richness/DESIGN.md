# Fix Spec: Rare Ocean Episode Soundscape Richness (`episode-soundscape-richness`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/fixes/<id>/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/`).

> **Priority: HIGH.** Next item after Episode 20 (Sailfish) archival. Scope is a wide sweep across **every** Rare Ocean Episode.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring → Approved | 2026-12-03 | Issue logged at the user's request: *"store this as a separate high priority issue in our fixes … do a wide sweep and update all the episodes."* Audit §1.3–1.4 completed 2026-12-03; §2–3 and Appendix A drafted 2026-12-03; §2.6 claims verified and adversarially checked 2026-12-03. **Ready for *"Fix spec approved"*** |
| Decisions (Q2–Q5) | Agreed | 2026-12-03 | User: *"I agree with all. Your choices are quite logical and preserve truth to the experience."* **Q2:** procedural only; recorded assets Parked. **Q3:** diver dives get the depth-driven bed only (narwhal/Weddell start `under_ice`; others `surface_waves` → `abyssal`; sleep dives use a calm variant); their incidental stream stays untouched. **Q4:** gap limit by habitat: `≤ 6 s` sunlit (`surface_waves`, `coral_reef`, `temperate_reef`, `open_pelagic`), `≤ 8 s` `twilight`/`abyssal`; the scheduler's longest interval sits ~1 s under the limit. **Q5:** no incidental cues from `COMPLETE` until chime + 3 s, then half density while the summary is shown. Rejected: one global 6 s limit (abyssal episodes would be falsely busy); counting gaps only outside narration (test complexity, ducking already handles it); stopping incidental cues entirely at completion (reads as a frozen app); a fade-out timer on the summary (state for a guess) |
| Decision (Q1) | Agreed in direction | 2026-12-03 | User: *"we need to create a standards rule in our standards … We have missed it in probably about 10-12 episodes because it was not codified."* Agreed: a new binding `rules/standards/episode-soundscape-spec.md` with **test-enforced** invariants. Its text is drafted in §2 and the file is created only after "Fix spec approved" (Living Directory updates go in the same change). Audit confirms 11 episodes (Ep 9, 13–19 fully; Ep 1, 10–11 partly) lack a habitat layer |
| Fix Spec | **Approved** | 2026-12-03 | User: *"Fix spec approved"* |
| Implementation deviations | Recorded | 2026-12-03 | See §2.8. Main one: replay **Beat C (slow-mo) plays incidental cues at half gain instead of hushing**, because the approved spec contradicted itself (slow-mo windows run 11–22 s, but a hush window may last at most 12 s) |
| Implemented | **Implemented** | 2026-12-03 | Commit `acf3e4c` (`fix(episode-soundscape-richness): implemented`); review record `f396d1c` |
| Archived | **Archived** | 2026-12-03 | User: *"Verified, archive it"* (listening pass done by the user). Moved `plans/fixes/` → `plans/fixes/shipped/` |

- **Track:** `Track B — Visual / Simulation / Retrofit` (audio is part of the living scene). Track A only if new audio controls/settings are added.
- **Governing standards (Track B):** [`episode-pacing-and-continuity-spec.md`](../../../../rules/standards/episode-pacing-and-continuity-spec.md) (living motion on `state.time`, fluid with/without voice → applies to ambient audio and narration ducking), [`episode-platform-and-ux-spec.md`](../../../../rules/standards/episode-platform-and-ux-spec.md) (controls parity, completion chime), [`high-speed-replay-spec.md`](../../../../rules/standards/high-speed-replay-spec.md) (Beat A/B/C SFX separation). **No audio/soundscape standard exists yet** — see Open Question Q1.

## 1. Problem & Root Cause

### 1.1 What the user hears
The Hero Diver dives (e.g. the sperm whale) feel alive: a constant bed of small background sounds — whooshes, echolocation clicks, a squid squirting away. The later Rare Ocean Episodes have almost none of this; outside a few story-beat effects they are close to silent, which makes them feel thin. (Reported by the user, 2026-12-03.)

### 1.2 Root cause (first code read, 2026-12-03 — not yet confirmed by listening)
1. **Episodes never run the incidental-sound stream.** Diver dives emit a continuous stream of incidental cues from the creature/prey simulation (`sound_sonar_click` with `proximity`, `sound_coda_click`, `sound_narwhal_click`, encounter sounds — `ts/simEngine.ts` ~L1381, L1410, L2232, L3541). Episodes draw their own screen-space stages in `ts/render/episodes.ts` and step their own evaluators, so that stream never starts.
2. **Episodes only fire a handful of scripted one-shots.** Distinct `SimSoundId`s per episode prefix range from 1 to 7 (e.g. swordfish 7, electric ray 6, gannet 5, sailfish 4, hammerhead 3, thresher 2, several polar/deep episodes 1). They fire only at key story beats (strike, rewind, catch).
3. **Sounds are borrowed across species.** Several episodes reuse another species' effect instead of their own (e.g. sailfish → `playSwordfishSlash`, `playElectricRayRewindWhoosh`, `playThresherSlowMoBoom`, `playMantaLobeUnfurl`; hammerhead ascent → `playMantaBarrelWhoosh`) — `ts/app.ts` sound switch (~L3163–3460).
4. **One shared, generic ambient bed.** `OceanAudio._setupAmbient()` (`ts/audio.ts` ~L146) is a single looped white-noise buffer through a 140 Hz low-pass at gain `0.035` — a "polar deep-ocean rumble" used for every scene. No per-habitat variation: a sunlit Caribbean surface, a coral reef, a kelp reef, a brine pool and the abyss all sound the same (no surface waves/lapping, reef snapping-shrimp crackle, bubbles, distant whale song, seabirds, etc.).

### 1.3 Audit (completed 2026-12-03)

**Method.** The audit measures the code; nobody listened (the in-app browser pane cannot play audio to the agent). Three sources:
1. **Headless event timeline:** [`audit/sound-audit.mjs`](./audit/sound-audit.mjs) runs every episode, plus 3 seeded sperm-whale `deep` dives, through the real `stepSimulation` at `dt = 1/30 s` with a fixed seed. It records every `sound` / `sound_sonar_click` / `sound_coda_click` / `sound_narwhal_click` event. Raw output: [`audit/sound-audit-results-2026-12-03.json`](./audit/sound-audit-results-2026-12-03.json). Re-run with `npm run build:tests && node plans/fixes/shipped/episode-soundscape-richness/audit/sound-audit.mjs "$PWD"`.
2. **App-side cues outside the sim stream:** the opening sound in `_startEpisodeTrip` (`ts/app.ts` ~L1586–1621) and the chapter stingers in `_announceEpisodeChapter` (`ts/app.ts` ~L1766–2400). For episodes 1–8 the script adds these as best case: one opening sound plus one stinger on every chapter change.
3. **Dispatch map:** the `SimSoundId` → `OceanAudio.play*()` switch (`ts/app.ts` ~L3163–3400).

**Limits.** No wildlife is spawned (`creatures: []`), so creature-triggered cues such as DVM's `biolum_pulse` jelly alarms and diver encounter sounds are undercounted. The headless run has no narration boundary holds, so live runtimes are a little longer and live gaps a little wider. "Gap" means time between SFX **onsets**, with narration ignored. A 0.9 s rumble every 9.5 s therefore still leaves ~8.6 s of plain background bed.

**Shared by all 19 episodes and the diver dives:**
- One ambient bed: looped white noise → 140 Hz low-pass → gain `0.035` (`ts/audio.ts` `_setupAmbient()` ~L146). It starts on the first `init()` and is identical for every habitat.
- Narration ducks the whole `sfxBus` (ambient bed and SFX) to `0.38` (≈ −8 dB) with τ 0.14 s down / 0.25 s up (`setDucking`).

| # | Episode (`RareEpisodeId`) | Habitat / depth | Scripted cues (sim stream) | Borrowed cues | Incidental / periodic layer | Silent gaps (longest @ start; % of runtime in > 5 s gaps) | SFX / min | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| ref | Sperm whale `deep` dive (Hero Diver) | Southern Ocean surface → ~1,000 m+ | `spout` ×5, `splash` ×2, `glide_engage`, `victory` ×4 | — | **Echolocation stream:** `sonar_click` ~90 + `sonar_buzz` ~105 per dive (pitch scales with `proximity`) | 8.6–17.4 s (surfacing); **13–18 %** | **92–108** | ~95 % of the "richness" is clicks and buzzes. The app's spawned wildlife adds more. No squid-ink sound exists in code; the "squirt" you remember is probably the ink-cloud visual timed with the terminal buzz. |
| 1 | `brinicle` | McMurdo Sound under sea ice, ~0–50 m | **none** | — | none (app: opening `splash` + `ice_crack`/`frost_shimmer` chapter stingers) | 26 s @ 18 s; **100 %** | 2.9 | Only 4 sounds in 82 s, all from the app side |
| 2 | `hydrothermal` | East Scotia Ridge black smokers, ~2,400 m | — | — | `vent_rumble` every 9.5 s (0.9 s long) | 9.5 s; 95 % | 9.0 | Pattern **origin**: first `episodeAudioTimer` user |
| 3 | `whalefall` | Kemp Caldera abyssal seafloor | — | `vent_rumble` stinger (hydrothermal), `mineral_shimmer` (vent chemosynthesis cue) | `mineral_shimmer` every 11 s (Ch 2+) | 24 s @ 0 s; 94 % | 6.9 | Ch 1 has no periodic layer |
| 4 | `dvm` | Antarctic Polar Front water column, 0–600 m | `sonar_click` ×5 (Ch 3 phantom seafloor) | `mineral_shimmer` opening, `frost_shimmer` stinger (brinicle), `sonar_click` (whale) | none measured (`biolum_pulse` only if spawned jellies alarm) | 28 s @ 22 s; 94 % | 5.4 | Borrowed sonar is justified by the story (echosounder / whale ping) |
| 5 | `bubble_net` | Wilhelmina Bay fjord surface, 0–~20 m | `humpback_trumpet` ×3, `splash` | — | `bubble_net_chorus` every 9.5 s (Ch 2–3) | 22 s @ 0 s; 81 % | 8.9 | Ch 1 and Ch 4 have no periodic layer |
| 6 | `orca_wave_wash` | Gerlache Strait pack-ice surface | `orca_call` ×3, `wave_wash` ×3, `ice_crack` ×3, `splash` ×2, `bubble_flush` ×3 | `bubble_flush` (Weddell seal cue, fits a seal escape) | beat-driven only | 19.7 s @ 60 s; 78 % | 9.4 | Most varied of the early episodes |
| 7 | `brine_pool` | Gulf of Mexico seafloor brine lake | `brine_bounce` ×3, `brine_recoil` ×5 | — | `brine_seep` every 5.2–7.4 s | **6.9 s**; **39 %** | **16.9** | **Best episode**; closest to the "no silent stretch" bar |
| 8 | `barreleye_thief` | Monterey Canyon twilight, ~600–800 m | `barreleye_snatch`, `nematocyst_deflect` | — | `twilight_shimmer` every 9–12 s | 11.7 s; 83 % | 10.1 | Last episode with opening sound + chapter stingers |
| 9 | `thresher_whip` | Pescador Island sunlit reef drop-off, 18–25 m | `thresher_whip_crack`, `thresher_slowmo_boom` | — | **none** | **43.9 s @ 0 s; 100 %** | **1.3** | **The cliff.** 2 sounds in 90 s. Opening and chapter-stinger branches are empty from here on |
| 10 | `blue_whale_gulp` | Santa Barbara Channel krill patch, surface–~200 m | `lunge_whoosh`, `gulp`, `spout` | — | `bluewhale_heartbeat` ×9 (story beat, not ambient) | 21.9 s @ 71 s; 91 % | 7.1 | |
| 11 | `iguana_cold_dive` | Fernandina rocky shore → cold shallow reef | `iguana_splash`, `turn_back`, `sneeze`, `splash` | — | `iguana_surge` every 8 s while submerged | 25.7 s @ 0 s; 87 % | 6.5 | Shore/sunbathing chapters are silent |
| 12 | `swordfish_bullet_time` | Straits of Florida, 0–600 m at night | `dive`, `slowmo`, `lock`, `slash`, `gulp` | — | `heater_hum` every 6 s (Ch 2), `cold_tick` every 0.5 s (cold-eye view) | 26.2 s @ 4 s; 76 % | 16.1 | **Last episode with any periodic layer**; `swordfish_slowmo`/`gulp` later reused by 4 episodes |
| 13 | `gannet_plunge_dive` | Wild Coast sardine run, sky → surface → ~10 m | `plunge_rush`, `real_splash`, `rewind`, `slowmo_boom`, `underwater_flight`, `splash` | `swordfish_slowmo` (replay onset), `swordfish_gulp` | none | 28.2 s @ 0 s; 96 % | 4.5 | `gannet_splash_impact` is mapped but **never emitted** (dead) |
| 14 | `cuttlefish_hypnosis` | Upper Spencer Gulf rocky reef, shallow | `passing_cloud`, `real_snap`, `rewind`, `slowmo_pulse`, `siphon_jet` | `swordfish_slowmo` | none | 34.4 s @ 0 s; 96 % | 3.1 | `cuttlefish_harpoon_snap` is mapped but **never emitted** (dead) |
| 15 | `mantis_shrimp_strike` | GBR rubble reef, ~8 m | `saddle_creak`, `real_speed_snap`, `rewind`, `hit1_thwack`, `hit2_cavitation`, `meral_flare` | `swordfish_slowmo` | none | 38 s @ 0 s; 97 % | 3.3 | A coral reef with no snapping-shrimp crackle |
| 16 | `manta_ricochet` | Hanifaru Bay plankton lagoon, ~8 m | `lobe_unfurl`, `barrel_whoosh`, `ricochet_shimmer`, `cyclone_swell` | — | none | 32.6 s @ 96 s; **100 %** | 1.9 | 4 sounds in 129 s |
| 17 | `electric_ray_battery` | Sicily basalt / sand shallows | `lorenzini_ping`, `charge_hum`, `real_shock`, `rewind`, `slowmo_volley`, `sand_settle` | `swordfish_slowmo` | none | 36.8 s @ 78 s; 97 % | 3.2 | |
| 18 | `hammerhead_breath_hold` | Oahu seamount, 0 → ~800 m | `gill_seal`, `electro_lock`, `ascent_chill` | **all 3**: `playMantaLobeUnfurl`, `playElectricRayLorenziniPing`, `playMantaBarrelWhoosh` | none | 35.2 s @ 34 s; **100 %** | 1.6 | **First episode with no synth of its own** in `ts/audio.ts` |
| 19 | `sailfish_invisible_sword` | Yucatán Channel open-blue surface, 0–~20 m | `real_slash`, `rewind`, `slowmo_slash`, `hero_catch` | **all 4**: `playSwordfishSlash`, `playElectricRayRewindWhoosh`, `playThresherSlowMoBoom`, `playMantaLobeUnfurl` | none | **60.8 s @ 0 s**; 98 % | 1.8 | Longest silence in the app: the first minute of a 134 s episode |

### 1.4 Findings: what happened and where it stopped
**Timeline (from `git log -S`):**
- **2026-11-26 → 11-28 (episodes 2–8):** each episode got three sound layers, spread over two files. Nothing required them, so they continued by habit:
  1. an opening sound in `_startEpisodeTrip`;
  2. chapter stingers in `_announceEpisodeChapter`;
  3. a periodic habitat cue on `runtime.episodeAudioTimer` (vent rumble → mineral shimmer → chorus → brine seep → twilight shimmer).
- **2026-11-29, `b484237` (Ep 9 Thresher): the cliff.** This commit also introduced the 0.25× slow-mo replay that became `high-speed-replay-spec.md`. Thresher got exactly what that spec mentions (crisp real-speed SFX and a slow-mo boom) and nothing else: empty opening branch, empty chapter-stinger branch, no `episodeAudioTimer`. Since then every new episode has been appended to those empty branches as an explicit no-op.
- **Ep 10–12 (blue whale, iguana, swordfish):** the periodic layer came back here and there (heartbeat, surge, heater hum and cold tick), but the opening sound and chapter stingers never did. **Swordfish (Ep 12) is the last episode with any periodic layer.**
- **Ep 13–17 (gannet → electric ray):** beat cues only, built around the replay spec's Beat A/B/C. Each still had its own synth methods, and the slow-mo onset was borrowed from swordfish.
- **2026-12-02, `64193ce` (Ep 18 Hammerhead):** the same commit that moved the standards into `rules/standards/`. Hammerhead is the first episode with **no synth of its own**: all 3 cues are routed to manta and electric-ray functions.
- **2026-12-03, `d7ea924` (Ep 20 Sailfish):** the same again, 4 of 4 cues borrowed.

**Why it happened:**
- What the standards and `DESIGN_TEMPLATE.md` require gets built; what they leave out doesn't.
- The only audio requirements anywhere are in the replay spec (Beat A "crisp SFX", rewind "reverse-sweep cue", Beat C "separated SFX") and the platform spec (completion chime). The template mentions audio only in those two replay checkboxes.
- So from Ep 9 onward, every episode met the written rules exactly: beat SFX and nothing else. The habitat sound layer was never written down, so nothing carried it forward.

**Corrections to §1.2:**
- **#1 is reframed.** The diver "incidental stream" is almost entirely echolocation (`emitSonar`), about 100 SFX/min. The early episodes kept themselves alive with a different tool: app-side stingers plus a periodic habitat cue. Episodes shouldn't copy sonar; they should bring that habitat layer back.
- **#2 is confirmed and measured:** 1.3–3.3 SFX/min for Ep 9 and 13–19.
- **#3 is confirmed and is worst for hammerhead and sailfish:** 7 of 7 cues borrowed. `swordfish_slowmo` is reused as the replay onset by 4 episodes; it is effectively a shared generic cue, so it should be renamed rather than duplicated.
- **#4 is confirmed.**

**Two dead cues:** `gannet_splash_impact` and `cuttlefish_harpoon_snap` have synths and dispatch cases but are never emitted.

## 2. Proposed Fix & Files Touched

### 2.1 Design principles (from the audit)
1. **The habitat bed does most of the work; incidental cues stay sparse.**
   - The whale's ~100 SFX/min are tiny, quiet clicks. Copying that density with fuller sounds would get tiring.
   - Target: a continuous habitat bed, plus **~12–25 quiet incidental cues/min** in sunlit habitats (fewer and quieter in `twilight`/`abyssal`, where real biological sound is sparse), plus the existing story-beat cues on top.
2. **Habitat sound follows depth smoothly** (the audio equivalent of C⁰ continuity).
   - Every episode already writes the hero's depth to `w.depth`.
   - The bed is one fixed mixer whose layer gains glide with `w.depth` and the episode's habitat preset. No hard switches at chapter boundaries, so nothing pops.
   - First-principles check (adversarial verdict: *Weakened*, corrected): wind and wave noise is a major ambient source across roughly 0.5–25 kHz (Wenz 1962). It still reaches depth, but its high frequencies are absorbed on the way down, so the received sound is softer and lower-pitched. The design follows that:
     - the near-surface slosh/splash layer (L2) fades with depth;
     - the pelagic hiss (L3) stays on, but its low-pass cutoff and gain fall with depth;
     - the low rumble (L1) grows.
3. **Incidental cues run on `state.time`, not on the episode clock.**
   - During narration boundary holds, the app passes a reduced `simDt` (possibly 0) to the sim and advances `state.time` separately (`ts/app.ts:3104–3108`).
   - So today's `runtime.episodeAudioTimer` cues **freeze during holds**: a pacing-standard violation the audit uncovered.
   - The new scheduler measures elapsed time as the change in `state.time` since its last call.
4. **No made-up animal calls.**
   - Fish, sharks and rays here (sailfish, thresher, hammerhead, manta, electric ray, swordfish, barreleye) get **movement and water sounds** only: swishes, bubbles, sand shifts.
   - Real vocalizations are used only where they are well documented, and each gets a row in §2.6.
5. **All of an episode's sound is declared in one place**, so tests can check it.
   - Today it is spread across 3 places: sim timers, the opening-sound `switch` in `_startEpisodeTrip`, and the stingers in `_announceEpisodeChapter`. The audit had to approximate the last two.
   - The fix moves all of it into one typed registry.
6. **Procedural Web Audio only (Q2).** Same approach as the rest of the app:
   - no new assets, licensing or PWA download size;
   - works offline;
   - snapping-shrimp crackle synthesizes convincingly from a pre-rendered impulse buffer.
   - Recorded assets are **Parked**.

### 2.2 Architecture
**New `ts/soundscape.ts`.** Pure, with no DOM or Web Audio, so it can be unit-tested. It holds:
- **`HabitatPreset`** (7 presets): `surface_waves` · `under_ice` · `coral_reef` · `temperate_reef` · `open_pelagic` · `twilight` · `abyssal`.
  - Each preset sets the gains for the 4 bed layers (below) and how the surface-slosh layer fades with depth.
- **`EPISODE_SOUNDSCAPE: Record<RareEpisodeId, EpisodeSoundscape>`.** Being exhaustive, the compiler refuses an episode that has no entry. Each entry has:
  - `habitat` (one per chapter, so an episode can cross zones);
  - `openingCue` (required);
  - `chapterCues?` (optional; moved here from `_announceEpisodeChapter`);
  - `incidental: { cues: [{ id, weight, chapters? }], intervalSec: [min, max] }`;
  - `incidentalMode?(ep)`: maps the episode's existing replay state to `hush` (Beat A + B), `soft` (Beat C, half gain) or `normal` (superseded `isHush`; see §2.8 #1).
- **`SOUND_CUES: Record<SimSoundId, { owner: RareEpisodeId | DiverSpecies | 'shared'; audioMethod: keyof OceanAudio }>`.**
  - Replaces the ~240-line `switch` in `ts/app.ts` (~L3163–3400) and is exhaustive.
  - Using a method *name* rather than a closure lets a test check that two different owners never share a method. That is exactly how hammerhead ended up routed to manta's functions.
- **`stepEpisodeIncidentalSounds(state, runtime, events, rng)`.**
  - Deterministic given `rng`, and timed by `state.time` deltas.
  - Interval range comes from the active habitat: `[2.5, 5.0] s` for sunlit presets, `[4.0, 7.0] s` for `twilight`/`abyssal`. The longest interval stays ~1 s under the habitat's gap limit, so the limit holds by design.
  - Emits nothing while `isHush`. After `COMPLETE` it emits nothing until 3 s after the completion chime has played (the app reports this via a `runtime.chimePlayedAt` time), then resumes at **half density** while the summary is shown.
  - Replaces the 7 hand-written `episodeAudioTimer` blocks in `ts/simEngine.ts`.

**`ts/audio.ts`: a fixed 4-layer bed mixer** replaces `_setupAmbient()`. It is built once in `init()`; switching habitat only ramps gains, so no nodes are created or destroyed:
- **L1 low rumble:** today's 140 Hz low-passed noise, kept.
- **L2 surface slosh:** band-pass noise of ~300–1,200 Hz with a slow 0.08–0.15 Hz amplitude swell from an LFO.
- **L3 pelagic hiss:** soft broadband noise. Its low-pass cutoff falls with depth (about 6 kHz at the surface to about 1.5 kHz in the abyss), and its gain falls with it.
- **L4 crackle:** a pre-rendered 4 s looped impulse buffer, high-passed at ~2 kHz.
  - Coral reef: dense (~30–60 impulses/s). Temperate reef: sparse (~8–15/s). Twilight: very sparse ticks.
  - Density changes by cross-fading between 2 buffer sources at most.

`setSoundscape({ habitat, depthM })` is called from the app's frame loop, throttled to ≤ 10 Hz. It uses `setTargetAtTime` (τ ≈ 1.2 s) so changes glide.

Everything still goes through `sfxBus`, so narration ducking (`0.38`) and `setEnabled()` keep working. `setEnabled` ramps all 4 layers instead of the single `ambientGain`.

**Mix and performance budget:**
- Incidental cue peak gain `≤ 0.06`; beat cues stay at 0.08–0.24, so story beats remain in front.
- Bed layers summed `≤ 0.07` peak; today's bed is `0.035`.
- At most 4 incidental voices at once; extras are dropped, not queued.
- No new audio nodes created every frame.

### 2.3 Per-episode plan
**New shared generic cues** (owner `shared`):
- `school_swish`: water movement of a turning school;
- `bubble_stream`;
- `ice_creak`;
- `deep_tick`: sparse unattributed deep-water ticks, as atmosphere;
- `distant_plunge`;
- `deep_rumble`;
- `dive_entry`: a bubble-burst opening cue;
- `replay_rewind`.

**Renamed to shared** (they already act as generics):
- `swordfish_slowmo` → `replay_slowmo_onset` (used by 5 episodes);
- `swordfish_gulp` → `fish_swallow` (swordfish and gannet).

**Removed (dead):** `gannet_splash_impact`, `cuttlefish_harpoon_snap`.

| # | Episode | Habitat preset(s) by chapter | Opening cue | Incidental pool (interval set by habitat: 2.5–5 s sunlit, 4–7 s twilight/abyssal) | Signature-cue fixes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `brinicle` | `under_ice` | `splash` (kept) | `ice_creak`, `brinicle_brine_trickle` (new), `weddell_trill` (distant, low gain) | — |
| 2 | `hydrothermal` | `abyssal` | `vent_rumble` | `vent_rumble`, `vent_bubble_tick` (new), `mineral_shimmer` | — |
| 3 | `whalefall` | `abyssal` | `splash` | `mineral_shimmer` (Ch 2+), `deep_tick`, `deep_rumble` | chapter stinger `vent_rumble` → `deep_rumble` |
| 4 | `dvm` | `open_pelagic` → `twilight` (driven by depth) | `dive_entry` | `school_swish`, `deep_tick`, `biolum_pulse` | opening `mineral_shimmer` → `dive_entry`; stinger `frost_shimmer` → `deep_tick` |
| 5 | `bubble_net` | `surface_waves` | `bubble_net_chorus` | `bubble_net_chorus` (Ch 2–3), `bubble_stream`, `school_swish` | — |
| 6 | `orca_wave_wash` | `surface_waves` + `under_ice` crackle off | `orca_call` | `ice_creak`, `wave_wash` (soft variant), `orca_call` (distant) | — |
| 7 | `brine_pool` | `abyssal` | `brine_seep` | `brine_seep`, `deep_tick` (abyssal 4–7 s interval; today's 6.9 s max gap already passes the 8 s deep limit) | — |
| 8 | `barreleye_thief` | `twilight` | `twilight_shimmer` | `twilight_shimmer`, `deep_tick` | — |
| 9 | `thresher_whip` | `coral_reef` | `dive_entry` | `school_swish`, `bubble_stream`, `thresher_tail_sweep` (new) | hush: replay |
| 10 | `blue_whale_gulp` | `surface_waves` → `open_pelagic` | `dive_entry` | `school_swish`, `bluewhale_call` (new, low moan; see §2.6) | — |
| 11 | `iguana_cold_dive` | `surface_waves` (shore) → `temperate_reef` | `iguana_surf_break` (new) | `iguana_surge`, `iguana_surf_break`, `bubble_stream` | — |
| 12 | `swordfish_bullet_time` | `open_pelagic` → `twilight` | `dive_entry` | `school_swish`, `deep_tick` + existing hum and ticks | hush: replay |
| 13 | `gannet_plunge_dive` | `surface_waves` | `distant_plunge` | `distant_plunge`, `school_swish`, `bubble_stream` | hush: replay |
| 14 | `cuttlefish_hypnosis` | `temperate_reef` | `dive_entry` | `school_swish`, `bubble_stream`, `cuttlefish_fin_ripple` (new) | hush: replay |
| 15 | `mantis_shrimp_strike` | `coral_reef` | `dive_entry` | `bubble_stream`, `school_swish`, `rubble_tick` (new) | hush: replay |
| 16 | `manta_ricochet` | `coral_reef` (plankton lagoon) | `dive_entry` | `manta_wing_swoosh` (new), `school_swish`, `bubble_stream` | — |
| 17 | `electric_ray_battery` | `temperate_reef` | `dive_entry` | `ray_sand_shift` (new), `school_swish`, `bubble_stream` | hush: replay |
| 18 | `hammerhead_breath_hold` | `coral_reef` → `open_pelagic` → `twilight` (driven by depth, 0 → 800 m) | `dive_entry` | `school_swish`, `hammerhead_tail_sweep` (new) | **3 new own synths:** `playHammerheadGillSeal`, `playHammerheadElectroLock`, `playHammerheadAscentChill` |
| 19 | `sailfish_invisible_sword` | `surface_waves` → `open_pelagic` | `dive_entry` | `school_swish` (sardine ball), `bubble_stream` | **New:** `playSailfishRealSlash` (light, high bill swish, unlike swordfish's heavy slash), `playSailfishSlowMoSlash` (time-stretched), `playSailfishCatch`; rewind → `replay_rewind`; hush: replay |

**Count:** ~8 shared + ~15 species synths, each 10–25 lines using the existing `_playFilteredNoise` / `_playNotes` helpers.

Chapter stingers for Ep 9–19 stay **optional**. The incidental layer and opening cue cover their gaps.

### 2.4 Diver dives (Q3) and completion chime (P3)
**Q3, decided 2026-12-03:**
- Diver dives get the **bed mixer only**, driven by `w.depth`, so you hear the surface slosh fade and the deep rumble grow as the diver goes down.
  - Whale, elephant seal and penguin: `surface_waves` → `open_pelagic` → `twilight` → `abyssal`.
  - Narwhal and Weddell seal (pack ice): start on `under_ice`.
  - Sleep dives: a calm variant of the same preset (lower slosh and hiss), not a separate preset.
- Their incidental stream (sonar, codas, trills, narwhal clicks) is the reference and stays untouched. That stream already passes the gap rule (13–18 % of runtime in gaps longer than 5 s, all during surfacing).

**P3, folded in.** `playCompleteTripleChime` (`ts/audio.ts:258`):
- **Keep** the raised gain (peaks 0.17–0.19). The chime plays only after `stepCompleteChimeWait` sees 2.0 s of quiet and narration has finished, and the scheduler emits nothing from `COMPLETE` until chime + 3 s (Q5). So it lands on the bed alone.
- **Keep** lazy `init()`. Deep-link visitors who never clicked would otherwise get no chime. The new bed fades in over ~2 s instead of starting abruptly.
- **Keep** the ducking reset.
- **Add** unit tests for all three behaviors with a minimal fake `AudioContext`.

### 2.5 Exact files
| File | Change |
| :--- | :--- |
| `ts/soundscape.ts` (new) | Habitat presets, `EPISODE_SOUNDSCAPE`, `SOUND_CUES`, `stepEpisodeIncidentalSounds` |
| `ts/simEngine.ts` | New, renamed and removed `SimSoundId`s; remove 7 `episodeAudioTimer` blocks (+ `runtime.episodeAudioTimer`); call the scheduler once per step for episodes; new runtime fields (`incidentalNextAt`, `incidentalLastTime`, `chimePlayedAt`) reset in `resetSimRuntime` |
| `ts/audio.ts` | 4-layer bed mixer replaces `_setupAmbient`; `setSoundscape()`; `setEnabled()` covers all layers; ~23 new synths; remove the 2 dead synths |
| `ts/app.ts` | Dispatch `switch` → `SOUND_CUES` table; opening-cue `switch` and chapter-stinger calls → registry; throttled `setSoundscape` in the frame loop (episodes and dives); sets `runtime.chimePlayedAt` when the completion chime plays |
| `tests/soundscape.test.ts` (new) | Invariants in §2.7 |
| `tests/simulation.test.ts` | Update any assertions tied to the removed timers |
| `rules/standards/episode-soundscape-spec.md` (new) | Appendix A text |
| `AGENTS.md`, `plans/episodes/DESIGN_TEMPLATE.md` (§11.7) | Living Directory Rule. No active template-era `FUTURE_EPISODES/*/DESIGN.md` exists today, so nothing else to update |
| `REQUIREMENTS.md` | Audio section: habitat beds, incidental layer, standard link |

### 2.6 Sound-as-claim table
Sounds that imply real animal behavior or ocean physics. Plain movement and water cues are atmosphere and not claims.
- **Verified:** 2026-12-03, by web research.
- **Adversarial pass:** an independent reviewer subagent tried to refute each row. For rows 2, 4 and 7 it worked from its own knowledge plus the cited papers rather than fresh searches, and that is noted in those rows. None of these claims reaches the screen as text; they only decide which sounds may play.

| # | Claim implied by the sound | Where | Source | Confidence | Adversarial verdict | Decision |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | Coral reef ambient sound is dominated by snapping-shrimp crackle: broadband impulses with most energy in the low-kHz range (peak about 2–5 kHz, reaching beyond 200 kHz) | `coral_reef` bed L4 (Ep 9, 15, 16, 18) | Everest, Young & Johnson 1948 (*JASA*); Au & Banks 1998 (*JASA* 103(1):41–47); Line Islands reef soundscape, *JASA* 2014 (PubMed 25234977); NOAA Hawaii soundscape report | High | Holds. Peak range was loosely worded before; now corrected | **Use** |
| 2 | Wind and wave noise persists at depth as a softer, lower-pitched hiss; near-surface slosh is near-field only | Bed depth law (L2/L3) | Wenz 1962 (*JASA* 34:1936–1956) | Medium | **Weakened**: high frequencies are absorbed with depth (reviewer's own knowledge; depth behavior not confirmed by search) | **Use as corrected**: L3 gets darker and quieter with depth |
| 3 | Weddell seals produce varied audible trills and whistles beneath the McMurdo sea ice | Ep 1 incidental (`weddell_trill`, the existing descending trill, played as one variant) | Thomas & Kuechle 1982 (*JASA* 72:1730–1738), cited by a later review as 34 audible call types; Cziko et al. 2020 (ultrasonic calls, McMurdo Oceanographic Observatory) | High | **Weakened**: trills go up *and* down, so "descending" is just one variant | **Use** with that framing. Optionally add an ascending variant in implementation |
| 4 | NE Pacific blue whale calls are mostly very low (A/B calls about 15–20 Hz; D calls sweep through about 25–100 Hz), at or below the edge of human hearing | Ep 10 `bluewhale_call` | McDonald, Hildebrand & Mesnick 2006 (*J. Cetacean Res. Manage.* 8(1):55–65) | High | Holds, with "mostly" (reviewer's own knowledge; the 10–40 Hz figure was confirmed only from a secondary source) | **Hedge**: pitched up into the audible range, quiet, atmosphere only |
| 5 | During the sardine run, hundreds of Cape gannets plunge around a feeding bird, and collisions happen (~1 % of flock dives) | Ep 13 `distant_plunge` | University of Cape Town seabird research (flock size; collision rate; diving with others more than doubles catch success) | Medium | **Weakened**: nothing documents what a diving gannet *hears*; the flock and plunges are documented | **Use** as the sound of the flock around it; no on-screen claim about hearing |
| 6 | Sailfish, thresher, scalloped hammerhead, reef manta, swordfish and barreleye have no known communication calls | Incidental pools for Ep 9, 12, 16, 18, 19, 8 | Absence of evidence (reviewer search); 2025 shark-sound review | Medium | **Refuted as stated** for the marbled electric ray: *Torpedo marmorata* reportedly gives broadband clicks when disturbed by divers (probably defensive; review not read in full) | **Use as reworded**: "no known calls; the electric ray may click defensively". Ep 17 keeps movement sounds only and adds **no** click (the evidence is too thin to put on air). Standard rule 6 wording updated |
| 7 | Peacock mantis shrimp strikes give an audible cavitation pop | Ep 15 (already shipped `mantis_hit2_cavitation`) | Patek, Korff & Caldwell 2004 (*Nature* 428:819–820) | High | Holds (reviewer's own knowledge, matches the Ep 15 Science Claims Table) | Unchanged |
| 8 | Orca calls at the pack ice | Ep 6 (already shipped) | Ep 6 Science Claims Table | — | — | Unchanged |

### 2.7 Test-enforced invariants (`tests/soundscape.test.ts`)
1. **Registry is complete:** the exhaustive `Record` types catch a missing episode at compile time. At runtime, every preset and cue id resolves.
2. **No long silences:** each episode is run headlessly with seeds 42 and 7.
   - The gap between SFX onsets must be **≤ 6.0 s** while the active habitat is sunlit and **≤ 8.0 s** while it is `twilight`/`abyssal`, outside hush windows.
   - Each hush window must last **≤ 12 s**, and hush windows together must cover **≤ 20 %** of runtime.
   - The opening cue must fire at `t ≈ 0`.
3. **Boundary-hold continuity:** stepping with `simDt = 0` while advancing `state.time` (the app's hold pattern) still emits incidental cues.
4. **Ownership:** every `SimSoundId` an episode emits is owned by that episode or by `shared`. No two different non-shared owners map to the same `audioMethod`.
5. **Quiet completion:** no incidental cue fires between `experience_complete` and chime + 3 s. After that, the cue rate is about half the in-episode rate.
6. **Determinism:** the same seed gives the same event timeline.
7. **P3:** the chime resets ducking, does nothing when `enabled = false`, and lazily creates the context. Uses a fake `AudioContext`.
8. Existing `tests/narration.test.ts` headroom and voice-fluidity checks stay green. Audio cues do not change pacing.

### 2.8 Implementation deviations (recorded 2026-12-03, after "Fix spec approved")
1. **Replay Beat C is `soft`, not hushed.** §2.2 hushed incidental cues for all of Beat A → C, but replay slow-mo windows last 11–22 s, which breaks the approved `≤ 12 s` hush-window limit (rule 3). Resolved as: hush for Beat A (real speed) and Beat B (rewind); half gain (`soft`) during Beat C. The replay's own SFX stay in front, and the long slow-mo no longer goes dead. Rule 8 of the standard and its checklist use this wording.
2. **Cue names:** `mantis_rubble_tick` and `electric_ray_sand_shift` (movement and water sounds only, per row 6); `frost_shimmer` for the brinicle ice cue. Renames: `sailfish_rewind` → shared `replay_rewind`, `swordfish_slowmo` → shared `replay_slowmo_onset`, `swordfish_gulp` → shared `fish_swallow`. Removed (folded into owned or shared cues): `gannet_splash_impact`, `cuttlefish_harpoon_snap`.
3. **`SOUND_CUES.owner`** is `'shared'` or an array of episode/diver ids, so one owned cue can serve the same species in a dive and an episode.
4. **DVM chapter cues** are now `[[], ['deep_tick'], [], ['deep_tick']]`. The old stingers borrowed polar or whale synths.
5. **Swordfish cold-eye tick** keeps its own story timer (`swordfishColdTickTimer`), because it is a story beat, not an incidental cue.
6. **PWA:** `/dist/soundscape.js` was added to the shell precache, and `SHELL_CACHE` was bumped to `deepforagers-shell-v98` (the parity test requires both).
7. **`tests/simulation.test.ts`:** the old noise-buffer test was updated for the new bed graph (4 buffers, 6 looped bed sources; SFX reuse the shared noise buffer).

### Open Questions (status)
All decided 2026-12-03 (see Sign-Off Log):
- **Q1, standard:** a new binding standard; draft in Appendix A, file created after approval.
- **Q2:** procedural only.
- **Q3:** diver dives get the bed only.
- **Q4:** gap limits by habitat (6 s sunlit, 8 s twilight/abyssal).
- **Q5:** quiet until chime + 3 s, then half density.

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
N/A. No new audio controls or settings; the existing audio toggle is reused. The re-entry and seek items below are covered under Track B, because the bed is a fixed graph and the scheduler state lives in `SimRuntime`:
- `1–4` seek and replay reset the scheduler via `resetSimRuntime` or the chapter jump;
- re-entering the same episode starts no second loop;
- exiting mid-episode retargets the bed to the dive preset.

### Track B — Visual, Simulation & Standards Retrofit
- [x] **`episode-pacing-and-continuity-spec.md`:** incidental cues are driven by `state.time` deltas and keep running through boundary holds (invariant 3). After completion they return at half density (Q5), so the ocean never goes cold behind the summary. The bed glides on `w.depth`, so there are no level jumps at chapter seams. Narration headroom tests are unaffected (invariant 8). Fluid with and without voice: ducking is unchanged, and the voice-off path is covered by the same gap test.
- [x] **`high-speed-replay-spec.md`:** incidental cues pause during Beat A and Beat B, and play at half gain in Beat C (deviation §2.8 #1). Beat A's crisp real-speed SFX stays clean, and Beat C's own SFX stay in front. The bed continues, ducked by narration as today. Shared rewind and slow-mo onset cues are explicitly `shared`.
- [x] **`episode-platform-and-ux-spec.md`:** completion chime behavior is kept (§2.4), the chime lands on the bed alone (invariant 5), and the audio toggle covers all bed layers.
- [x] **`x-ray-spec.md`, `canvas-callouts-spec.md`, `dimensional-rendering-spec.md`:** N/A. No visual changes.
- [x] **New `episode-soundscape-spec.md`:** created from Appendix A. `AGENTS.md`, `DESIGN_TEMPLATE.md` §11.7 and `tests/standards-sync.test.ts` stay green in the same change.
- [x] **Factual claims:** every §2.6 row is verified and adversarially checked (2026-12-03), and all are `Use` / `Hedge`. Implemented sounds must match the row wording. No made-up vocalizations for fish, sharks or rays, and no electric-ray click (row 6).

## Appendix A — Draft `rules/standards/episode-soundscape-spec.md`

> **Scope:** All Rare Ocean Episodes (`ts/soundscape.ts`, `ts/audio.ts`, `ts/simEngine.ts`, `ts/app.ts`). Hero Diver dives: the bed rule (2) only; their incidental streams are the reference.

1. **Declared soundscape:** every `RareEpisodeId` has an `EPISODE_SOUNDSCAPE` entry with a habitat preset per chapter, an opening cue, an incidental pool and an optional `isHush` predicate. All of an episode's sound is declared there. No ad-hoc `audio.play*()` calls in `app.ts` episode code.
2. **Habitat bed:** the bed matches the habitat (no generic polar rumble under a tropical reef) and glides with depth through the shared 4-layer mixer. No hard switches at chapter seams.
3. **No long silences:** the gap between SFX onsets is `≤ 6.0 s` in sunlit habitats and `≤ 8.0 s` in `twilight`/`abyssal`, outside hush windows. Each hush window lasts `≤ 12 s`; together they cover `≤ 20 %` of runtime. Silence is a tool that must be declared, never a default.
4. **Living timing:** incidental cues are timed by `state.time` and continue through narration boundary holds. From `COMPLETE` until chime + 3 s they pause; after that they continue at half density.
5. **Species-correct cues:** every emitted `SimSoundId` is owned by its episode or is `shared`. Never route a cue to another species' synth method. New shared generics must be named neutrally.
6. **No made-up vocalizations:** a sound that implies a real animal call needs a Science Claims Table row (`Use` / `Hedge`). Species with no known calls get movement or water sounds only. "No known calls" is a researched finding, not an assumption: some fish and rays do make sounds (for example, disturbed *Torpedo* rays may click).
7. **Mix budget:** incidental peak `≤ 0.06`, bed sum `≤ 0.07`, at most 4 incidental voices at once, no new nodes created every frame. Everything routes through `sfxBus` (narration ducking and the audio toggle).
8. **Replay separation:** incidental cues pause during high-speed replay Beat A + B and play soft in Beat C (`high-speed-replay-spec.md`; see §2.8 #1).

**Checklist** (mirrored in `DESIGN_TEMPLATE.md` §11.7):
- [ ] `EPISODE_SOUNDSCAPE` entry with per-chapter habitat, opening cue and incidental pool
- [ ] Gap test green (`≤ 6.0 s` sunlit / `≤ 8.0 s` twilight & abyssal; hush windows within limits)
- [ ] Cues keep running through boundary holds; quiet from `COMPLETE` to chime + 3 s, then half density
- [ ] Ownership test green (no borrowed species cues)
- [ ] Animal-call sounds backed by Science Claims Table rows
- [ ] Mix budget respected; replay Beat A + B free of incidental cues, Beat C soft

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | Pass | 2026-12-03 | Typecheck 0, build 0, 260/260 tests (50 new in `tests/soundscape.test.ts`). Mutation checks: a stretched interval and a borrowed synth both make the suite fail. Headless re-audit: every episode at 13.7–25.6 SFX/min, max gap 4.6–7.0 s, within its habitat limit or inside a hush window |
| Live browser check (`1280×800` & `390×844`; listen through every episode, seek with `1–4`, toggle audio, exit mid-episode) | Partial | 2026-12-03 | Agent check in the built-in browser (`localhost:8124`, Sailfish replay; AudioContext instrumented): the bed glides (hundreds of `setTargetAtTime` updates, no per-frame node creation); during the episode, incidental onsets came every ~4 s, matching headless; the completion chime and summary appeared; zero console errors. The post-completion half density could not be measured live, because the pane stopped painting (`requestAnimationFrame` at 0 fps), so headless covers it (Sailfish: 8 cues/min after chime + 3 s). **Still needed: a human listening pass** through every episode and `390×844` (audio is viewport-independent) |
| Local checkpoint commit (`fix(episode-soundscape-richness): implemented`) | Done | 2026-12-03 | `acf3e4c`, clean tree before review |
| `/grill-this <base-branch>` (plus `/audit-me` if UX/visuals changed significantly) | Pass, no Must-Fix | 2026-12-03 | `/grill-this main` on `acf3e4c` (fix range `cc8d476..HEAD`). Checked: seek/replay reset the scheduler (`seekEpisodeToChapter` → `resetSimRuntime`; fast-forward events discarded); the bed is wired at `init()`, outside any `playCue` override; the gain-scaled cues (≤ 1.45 s) finish well before the 6 s scale-node disconnect; there are no stray `audio.play*` calls in episode code. Nice-to-haves (deferred): (1) skip `setSoundscape` automation when targets are unchanged (it now schedules ~70 `setTargetAtTime` events/s); (2) the boundary-hold test advances `state.time` itself rather than through app code; (3) incidental density scales with the 2×/4× speed control (bounded by the 4-voice cap). `/audit-me` not run: there is no visual or UX change |
