# DeepForagers — Episode Pacing, Narration Headroom & Continuity Spec

> **Status:** Active Project Standard  
> **Scope:** All Rare Ocean Episodes (`ts/episodes.ts`, `ts/render/episodes.ts`, `ts/simEngine.ts`, `ts/app.ts`) and their narration clips (`audio/narration/*.wav`).  
> **Companion Specs:** [x-ray-spec.md](./x-ray-spec.md) · [canvas-callouts-spec.md](./canvas-callouts-spec.md)

---

## 1. Core Rules (Non-Negotiable Invariants)

1. **Chapter Animation Must Always Outlast Its Narration Audio (With Real Headroom):**
   - Every chapter's real animation duration MUST be **at least as long as its narration WAV clip plus headroom** (`≥ 1.5 s` hard universal floor across all legacy episodes; **`≥ 3.0 s` standard target** for all new and story-clocked episodes).
   - Never rely on `KNOWN_NARRATION_OVERRUNS` or an opt-in headroom list—every episode is guarded automatically by [tests/narration.test.ts](../../tests/narration.test.ts).
2. **No Artificial Upper Time Cap — Let Rich Stories Breathe:**
   - Do **not** rush animations or trim educational narration just to fit an arbitrary `96 s` duration. Episodes may run `105–130 s` (or longer) whenever the marine science warrants it.
   - Use `EPISODE_STORY_CLOCKS` (`elapsedKnots` → `storyKnots`) to stretch any chapter's real-time pacing cleanly while keeping the underlying storyboard kinematics deterministic.
3. **Fluid Motion With or Without Voice (Zero Frozen Frames on Boundary Holds):**
   - When `app.ts` holds `ep.elapsed` (`simDt = 0`) at a chapter boundary while waiting for a narrator clip (for example, during `2×` playback or slow network audio decode), `state.time` continues advancing.
   - **Mandatory Renderer Rule:** Every continuous living motion—ocean caustics, kelp/ice drift, plankton motes, undulating fins, tail beats, heart pulses, and shimmer waves—MUST be driven by `time` (`state.time`), **never** solely by `ep.elapsed` / `getEpisodeStoryTime(ep)`. That guarantees the ocean never freezes like a paused screenshot, with or without voice.
4. **Zero Jitters or Blips Across Chapter Boundaries ($C^0$ Continuity):**
   - Every animated actor coordinate (`cx`, `cy`, `depthM`, `pitchRad`, morph factors like `camoAmount` / `papillaeAmount` / `cloudAmp`, prey coordinates) MUST be **$C^0$ continuous** across every chapter boundary (`ch0 → ch1`, `ch1 → ch2`, `ch2 → ch3`).
   - Never switch abruptly from `0` to `Math.sin(t * freq) * amp` at a chapter seam—always multiply oscillatory overlays by a smooth envelope (`smoothstep`) or use continuous phase alignment so `|f(boundary⁺) - f(boundary⁻)| ≈ 0`.

---

## 2. Automated Enforcement Checklist

All four rules are enforced in CI via `npm test`:

- [ ] **Universal Headroom Guard** ([tests/narration.test.ts](../../tests/narration.test.ts)): Every chapter of every episode satisfies `chapterSec >= wavDurationSec + minHeadroom` (`≥ 1.5 s` universal floor; `≥ 3.0 s` for new/story-clocked episodes).
- [ ] **Story Clock Invertibility** ([tests/narration.test.ts](../../tests/narration.test.ts)): Every `EPISODE_STORY_CLOCKS` entry matches `EPISODE_CATALOG[id].chapterBoundariesSec`, is strictly increasing, and round-trips cleanly.
- [ ] **Fluidity With & Without Voice** ([tests/narration.test.ts](../../tests/narration.test.ts)): Simulating episodes with `narratorBusy = false` (voice off) and `narratorBusy = true` (simulated WAV duration + `1.0 s` startup latency) completes cleanly with zero stalls at `1×` speed.
- [ ] **$C^0$ Chapter-Boundary Continuity** ([tests/simulation.test.ts](../../tests/simulation.test.ts)): Sampling `storyT = boundary ± 0.02 s` across all chapter seams verifies zero position, depth, pitch, or morph jumps.
