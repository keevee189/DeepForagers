# Fix Spec: Rare Ocean Episode Soundscape Richness (`episode-soundscape-richness`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/fixes/<id>/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixed/<id>/`).

> **Priority: HIGH.** Next item after Episode 20 (Sailfish) archival. Scope is a wide sweep across **every** Rare Ocean Episode.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | 2026-12-03 | Issue logged at the user's request: *"store this as a separate high priority issue in our fixes … do a wide sweep and update all the episodes."* Spec sections 2–3 to be completed after the audit (§1.3) |
| Implemented | Pending | | Commit (`fix(episode-soundscape-richness): implemented`): |
| Archived | Pending | | |

- **Track:** `Track B — Visual / Simulation / Retrofit` (audio is part of the living scene). Track A only if new audio controls/settings are added.
- **Governing standards (Track B):** [`episode-pacing-and-continuity-spec.md`](../../../rules/standards/episode-pacing-and-continuity-spec.md) (living motion on `state.time`, fluid with/without voice → applies to ambient audio and narration ducking), [`episode-platform-and-ux-spec.md`](../../../rules/standards/episode-platform-and-ux-spec.md) (controls parity, completion chime), [`high-speed-replay-spec.md`](../../../rules/standards/high-speed-replay-spec.md) (Beat A/B/C SFX separation). **No audio/soundscape standard exists yet** — see Open Question Q1.

## 1. Problem & Root Cause

### 1.1 What the user hears
The Hero Diver dives (e.g. the sperm whale) feel alive: a constant bed of small background sounds — whooshes, echolocation clicks, a squid squirting away. The later Rare Ocean Episodes have almost none of this; outside a few story-beat effects they are close to silent, which makes them feel thin. (Reported by the user, 2026-12-03.)

### 1.2 Root cause (first code read, 2026-12-03 — not yet confirmed by listening)
1. **Episodes never run the incidental-sound stream.** Diver dives emit a continuous stream of incidental cues from the creature/prey simulation (`sound_sonar_click` with `proximity`, `sound_coda_click`, `sound_narwhal_click`, encounter sounds — `ts/simEngine.ts` ~L1381, L1410, L2232, L3541). Episodes draw their own screen-space stages in `ts/render/episodes.ts` and step their own evaluators, so that stream never starts.
2. **Episodes only fire a handful of scripted one-shots.** Distinct `SimSoundId`s per episode prefix range from 1 to 7 (e.g. swordfish 7, electric ray 6, gannet 5, sailfish 4, hammerhead 3, thresher 2, several polar/deep episodes 1). They fire only at key story beats (strike, rewind, catch).
3. **Sounds are borrowed across species.** Several episodes reuse another species' effect instead of their own (e.g. sailfish → `playSwordfishSlash`, `playElectricRayRewindWhoosh`, `playThresherSlowMoBoom`, `playMantaLobeUnfurl`; hammerhead ascent → `playMantaBarrelWhoosh`) — `ts/app.ts` sound switch (~L3163–3460).
4. **One shared, generic ambient bed.** `OceanAudio._setupAmbient()` (`ts/audio.ts` ~L146) is a single looped white-noise buffer through a 140 Hz low-pass at gain `0.035` — a "polar deep-ocean rumble" used for every scene. No per-habitat variation: a sunlit Caribbean surface, a coral reef, a kelp reef, a brine pool and the abyss all sound the same (no surface waves/lapping, reef snapping-shrimp crackle, bubbles, distant whale song, seabirds, etc.).

### 1.3 Audit to do first (Exploring)
Before proposing the fix, listen to and inventory every episode (and one diver dive as the reference), recording per episode: ambient bed heard, incidental sounds, scripted one-shots, borrowed sounds, silent stretches (> ~5 s with no sound but narration), ducking behavior with/without narration.

| # | Episode (`RareEpisodeId`) | Habitat / depth | Scripted cues | Borrowed cues | Incidental bed | Silent gaps | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| ref | Sperm whale dive (Hero Diver) | Polar / deep | | | | | Reference for "rich" |
| 1 | `brinicle` | | | | | | |
| 2 | `hydrothermal` | | | | | | |
| 3 | `whalefall` | | | | | | |
| 4 | `dvm` | | | | | | |
| 5 | `bubble_net` | | | | | | |
| 6 | `orca_wave_wash` | | | | | | |
| 7 | `brine_pool` | | | | | | |
| 8 | `barreleye_thief` | | | | | | |
| 9 | `thresher_whip` | | | | | | |
| 10 | `blue_whale_gulp` | | | | | | |
| 11 | `iguana_cold_dive` | | | | | | |
| 12 | `swordfish_bullet_time` | | | | | | |
| 13 | `gannet_plunge_dive` | | | | | | |
| 14 | `cuttlefish_hypnosis` | | | | | | |
| 15 | `mantis_shrimp_strike` | | | | | | |
| 16 | `manta_ricochet` | | | | | | |
| 17 | `electric_ray_battery` | | | | | | |
| 18 | `hammerhead_breath_hold` | | | | | | |
| 19 | `sailfish_invisible_sword` | | | | | | |

## 2. Proposed Fix & Files Touched
_Pending the audit (§1.3)._ Direction to evaluate:
- **Per-habitat ambient beds** (procedural Web Audio, no new asset dependencies unless approved): e.g. sunlit surface (wave lapping, surface slaps, distant seabirds), reef (snapping-shrimp crackle, bubbles), kelp, open pelagic, twilight, abyssal/vent (rumble, hiss), polar ice (creaks). Selected per episode, cross-faded on chapter/depth changes, ducked under narration.
- **Incidental creature sounds driven by `state.time`**: small, randomized-but-deterministic cues tied to on-screen actors (fish darts, bubble trails, clicks, squirts, flicks), so no stretch is silent and nothing depends only on `ep.elapsed`.
- **Species-correct signature sounds**: replace borrowed cues with each species' own effect where the borrowed one is wrong for the action.
- **Mix & performance budget**: shared bus, voice limit, no per-frame node churn, sounds stop cleanly on episode exit/seek, respect the global audio toggle.
- **Likely files:** `ts/audio.ts`, `ts/simEngine.ts` (`SimSoundId`, episode event emission), `ts/episodes.ts` (per-episode habitat/sound metadata), `ts/app.ts` (sound dispatch), `tests/` (event-emission and mapping tests), possibly a new `rules/standards/` soundscape standard (Q1).

### Open Questions
- **Q1:** Create a binding `rules/standards/episode-soundscape-spec.md` (ambient bed + incidental density + species-correct cues + narration ducking) so every future episode must meet it? Per the Living Directory Rule this also updates `AGENTS.md`, `DESIGN_TEMPLATE.md`, active `DESIGN.md`s and `tests/standards-sync.test.ts`.
- **Q2:** Procedural synthesis only (current approach), or allow licensed/recorded audio assets?
- **Q3:** Do the Hero Diver dives also need habitat beds, or are they the reference as-is?

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
N/A — unless new audio controls/settings are added (then: audio toggle state preserved, seek/re-entry does not double-start loops, overlays do not leave sounds playing).

### Track B — Visual, Simulation & Standards Retrofit
- [ ] **Applicable `rules/standards/*.md` invariants:** ambient/incidental audio driven by `state.time` (continues through boundary holds; never frozen), fluid with and without narration (ducking), replay SFX separation per `high-speed-replay-spec.md`, no impact on narration headroom tests.
- [ ] **Factual claims & telemetry:** any species sounds presented as real behavior (e.g. a call, click or song) match the episode's Science Claims Table or are clearly ambient atmosphere.

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Live browser check (`1280×800` & `390×844`; listen through every episode, seek with `1–4`, toggle audio, exit mid-episode) | | | |
| Local checkpoint commit (`fix(episode-soundscape-richness): implemented`) | | | Clean git tree before review |
| `/grill-this <base-branch>` (plus `/audit-me` if UX/visuals changed significantly) | | | Must-fix items resolved? |
