# DeepForagers — Episode Soundscape Spec ("A Living Ocean You Can Hear")

> **Status:** Active Project Standard (adopted 2026-12-03 by feature [`episode-soundscape-richness`](../../plans/features/shipped/episode-soundscape-richness/DESIGN.md))
> **Scope:** The sound of every Rare Ocean Episode: `ts/soundscape.ts` (registry, cue table, scheduler, bed depth law), `ts/audio.ts` (bed mixer and synths), `ts/simEngine.ts` (sound events), and `ts/app.ts` (dispatch). Hero Diver dives follow rule 2 (habitat bed) only; their echolocation, coda, trill, and click streams are the reference for "rich".
> **Enforced by:** `tests/soundscape.test.ts`.
> **Companion Specs:** [episode-pacing-and-continuity-spec.md](./episode-pacing-and-continuity-spec.md) · [high-speed-replay-spec.md](./high-speed-replay-spec.md) · [episode-platform-and-ux-spec.md](./episode-platform-and-ux-spec.md)

---

## 1. Core Principle: The Ocean Is Never Silent, and Never Lies

Episodes 9–19 shipped with almost nothing between their story beats: 1.3–3.3 sound effects per minute and up to 61 s with no sound effects at all, while a Hero Diver dive plays around 100 per minute. That happened because no standard asked for more. This standard asks for three things:
- a **habitat bed** that sounds like the real place;
- quiet **incidental cues** so no stretch goes dead;
- **species-correct** story-beat cues.

It also requires every sound to stay truthful: no animal "calls" that the animal doesn't make.

## 2. Rules

1. **Declared soundscape.** Every `RareEpisodeId` has an `EPISODE_SOUNDSCAPE` entry (`ts/soundscape.ts`) with:
   - a habitat preset per chapter;
   - an opening cue;
   - optional chapter cues;
   - an incidental pool;
   - an optional `incidentalMode` (replay behavior).

   All of an episode's sound is declared there or emitted by its sim stepper as a `SimSoundId`. No ad-hoc `audio.play*()` calls in `app.ts` episode code.
2. **Habitat bed.** The bed matches the habitat: no generic polar rumble under a tropical reef. It glides with the hero's depth through the shared 4-layer mixer (`computeBedMix`):
   - **L1** low rumble grows with depth;
   - **L2** surface slosh fades within a few metres;
   - **L3** pelagic hiss persists at depth but gets quieter and lower-pitched;
   - **L4** reef crackle (dense for coral reef, sparse for temperate reef, ticks for ice and deep water).

   Presets only deepen with depth (`deepenHabitat`: twilight below 200 m, abyssal below 1,000 m). Gains glide with `setTargetAtTime`, so there are no level jumps at chapter seams.
3. **No long silences.** The gap between SFX onsets is limited by habitat, outside hush windows:
   - `≤ 6.0 s` in sunlit habitats (`surface_waves`, `under_ice`, `coral_reef`, `temperate_reef`, `open_pelagic`);
   - `≤ 8.0 s` in `twilight` and `abyssal`, where real biological sound is sparse.

   Each hush window lasts `≤ 12 s`, and together they cover `≤ 20 %` of runtime. Silence is a declared tool, never a default. The opening cue fires at `t = 0`.
4. **Living timing.** Incidental cues are timed by `state.time` deltas, so they keep playing through narration boundary holds (when `simDt = 0`). From `COMPLETE` until 3 s after the completion chime they pause, so the chime lands on the bed alone. After that they continue at half density while the summary is shown.
5. **Species-correct cues.**
   - Every emitted `SimSoundId` is owned by its episode (or diver), or is `shared`.
   - Each `SOUND_CUES` entry maps to its **own** synth method; no two ids share a method.
   - Never route a cue to another species' synth. A new shared generic gets a neutral name (`replay_rewind`, `fish_swallow`, `school_swish`, …).
6. **No made-up vocalizations.**
   - A sound that implies a real animal call needs a Science Claims Table row (`Use` / `Hedge`).
   - Species with no known calls get movement and water sounds only.
   - "No known calls" is a researched finding, not an assumption: some fish and rays do make sounds (for example, disturbed *Torpedo* rays may click).
7. **Mix budget.**
   - Incidental cue peak `≤ 0.06`, after the registry's per-cue `gain` scale.
   - Summed bed layers `≤ 0.07`.
   - At most 4 incidental voices at once; extras are dropped, not queued.
   - No new audio nodes created every frame; the bed is built once.
   - Everything routes through the `sfxBus`, so narration ducking and the audio toggle apply.
8. **Replay separation** ([high-speed-replay-spec.md](./high-speed-replay-spec.md)): incidental cues **pause** during Beat A (real speed) and Beat B (rewind), so the crisp real-speed SFX stays clean. During Beat C (slow-mo) they continue at **half gain** (`soft`), so the long replay does not go dead while the replay's own SFX stay in front.

## 3. Checklist

- [ ] `EPISODE_SOUNDSCAPE` entry with per-chapter habitat, opening cue and incidental pool
- [ ] Gap test green (`≤ 6.0 s` sunlit / `≤ 8.0 s` twilight & abyssal; hush windows `≤ 12 s` each, `≤ 20 %` total)
- [ ] Cues keep running through boundary holds; quiet from `COMPLETE` to chime + 3 s, then half density
- [ ] Ownership test green (every cue owned or shared; one synth per cue; no borrowed species sounds)
- [ ] Animal-call sounds backed by Science Claims Table rows; movement or water sounds for species with no known calls
- [ ] Mix budget respected (incidental peak `≤ 0.06`, bed `≤ 0.07`, 4-voice cap); replay Beat A + B free of incidental cues, Beat C soft
