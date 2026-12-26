# DeepForagers — High-Speed Forensic Replay Specification ("Real-Speed First, Then Slow-Mo")

> **Status:** Active Project Standard  
> **Scope:** All Rare Ocean Episodes (`ts/episodes.ts`, `ts/render/episodes.ts`, `ts/simEngine.ts`, `ts/audio.ts`, `ts/content.ts`) featuring ballistic, impulsive, or sub-half-second biomechanical speed skills (`< ~0.5 s`).  
> **Reference Implementations:** Episode 9 — Pelagic Thresher Shark (`evaluateThresherStrike`) & Episode 16 — Peacock Mantis Shrimp (`evaluateMantisStrike`).  
> **Companion Specs:** [x-ray-spec.md](./x-ray-spec.md) · [canvas-callouts-spec.md](./canvas-callouts-spec.md) · [episode-pacing-and-continuity-spec.md](./episode-pacing-and-continuity-spec.md)

---

## 1. Core Principle: Show the Speed Shock *Before* Explaining the Physics

When an animation slows down *before* a fast strike happens, viewers never experience how impossibly fast the animal actually moves—it just looks like a normal slow motion clip. Whenever a creature's signature skill happens faster than comfortable human visual tracking, DeepForagers uses a **two-pass forensic documentary structure**:

1. **First pass (`1.0×` Real Speed):** Let kids witness the unfiltered blink-fast reality (*"Wait… what just happened?!"*).
2. **Second pass (`↺ Rewind → ↺ Slow-Mo Replay`):** Rewind the moment and stretch the exact same physics into forensic slow motion so **Radiographic X-Ray (`X`)**, **Tier 4 Telemetry**, and **Narration** explain *how* the feat worked.

---

## 2. Trigger Criteria (When Mandatory vs. Exempt)

| Category | Rule | Examples |
| :--- | :--- | :--- |
| **Mandatory (`< ~0.5 s` Ballistic / Impulsive Act)** | MUST show `1.0×` Real Speed first, followed by `↺ Rewind` and `↺ Slow-Mo Replay`. | Thresher Shark `94 km/h` tail-whip (`~0.4 s`), Mantis Shrimp `2.7 ms` cavitation punch, Cuttlefish `25 ms` ballistic tentacles, Cape Gannet `98 km/h` plunge impact, Sailfish bill-slash into a sardine bait ball (the popular `110 km/h` sailfish speed is an unsupported myth: never cite it as fact). |
| **Exempt (Perceptual / Slow-Scale Acts)** | Do **not** force a rewind; use direct contrast or natural-pace close-ups. | Swordfish (`Cold-Eye Blur` vs. `Warm-Eye Bullet-Time` teaches perception speed, not a hidden strike), Blue Whale lunge-gulp (multi-second macro hydrodynamics). |

---

## 3. The 4-Beat Forensic Replay Structure

```mermaid
flowchart LR
    A["Beat A: 1.0× Real-Speed Snap\n(~0.15–0.45 s action + ~2.0–2.6 s aftermath)\nMotion-blur streak + sharp SFX"]
    B["Beat B: ↺ Rewind Scrub\n(~0.8–1.0 s)\nCyan rewind glint + u: 1 -> 0 reset"]
    C["Beat C: ↺ Slow-Mo Replay\n(~12–16 s stretched)\nUnified replay pill + vignette + X-Ray details"]
    D["Beat D: Back to Live (1.0×)\n(~3–5 s)\nClean C0 settle into next chapter"]

    A --> B --> C --> D
```

1. **Beat A — `1.0×` Real Speed:**
   - Start briefly (`~0.5–1.0 s`) in the loaded/cocked posture, fire the complete action over its authentic blink-fast window (`~0.15–0.45 s`) with layered motion-blur arcs and crisp real-speed SFX, then hold the aftermath (`~2.0–2.6 s`) with a concise Tier 3 badge (`1.0× REAL SPEED • …`) so viewers register the result.
2. **Beat B — `↺ Rewind` (`~0.8–1.0 s`):**
   - Scrub `strikeU` smoothly from `1 → 0` (re-cocking the spring/posture and restoring the target) while rendering a translucent cyan rewind wash (`rewindFlash`) and a soft reverse-sweep audio cue.
3. **Beat C — `↺ Slow-Mo Replay`:**
   - Replay `strikeU: 0 → 1` across `~12–16 s`, displaying:
     - Bottom-center documentary replay pill (`↺  SLOW-MO REPLAY • …`, adding a live millisecond clock such as `2.70 ms` for sub-`50 ms` strikes) at `~100 px` above the bottom (lifting `8 px` above any open Story Panel; where an animal on a low seabed fills that place, the pill goes above the animal instead), clamped safely inside the live HUD safe band ([canvas-callouts-spec.md §2](./canvas-callouts-spec.md#2-viewport-safe-zone--collision-contract)).
     - Subtle slow-mo edge vignette and time-stretched sub-bass / multi-hit SFX.
     - Clear separation of internal mechanics (elastic latch release, cavitation bubble growth/collapse, Bouligand spiral armor, shockwaves).
4. **Beat D — Back to Live (`1.0×`):**
   - Clear replay overlays cleanly and transition with **exact $C^0$ continuity** (`|f(boundary⁺) - f(boundary⁻)| ≈ 0`) into the final chapter.

---

## 4. Zero-Buffer Parametric Contract (`evaluate<Action>(strikeU)`)

- **Never record frame buffers:** Both Beat A (`1.0×` real speed) and Beat C (`↺ Slow-Mo Replay`) MUST evaluate the **exact same pure parametric function** `evaluate<Action>(strikeU)` where `strikeU ∈ [0, 1]`.
- **Why:** Guarantees 100% deterministic Pause/Resume, `1× / 1.5× / 2×` playback speed, backward/forward Chapter Jumper seeking (`seekEpisodeToChapter`), and $C^0$ boundary assertions in `tests/sim-*.test.ts`.
- **HUD Non-Overlap:** When Beat C displays the bottom-center `↺ SLOW-MO REPLAY` pill (`~100 px` above bottom, lifting `8 px` above any open Story Panel), any concurrent splash or Tier 3 badge stays clear (`bottom splash` at `130 px`, `replayBadgeY` stacked above the pill) and clear of Tier 1 X-Ray pills and Tier 4 side cards (`canvas-callouts-spec.md`).
- **Narration & Headroom Alignment:** Chapter voiceover scripts MUST call out the *"blink and you missed it → rewind"* beat, and `EPISODE_STORY_CLOCKS` MUST preserve `≥ 3.0 s` headroom (`episode-pacing-and-continuity-spec.md`).

---

## 5. Pre-Ship High-Speed Replay Checklist

- [ ] **Single pure evaluator:** Beat A (`1.0×`) and Beat C (`Slow-Mo`) share one pure `evaluate<Action>(strikeU)` function (`strikeU ∈ [0, 1]`).
- [ ] **Unfiltered Real-Speed Beat:** Beat A runs at `1.0×` with motion-blur streak, crisp real-speed SFX, and `≥ 2.0 s` aftermath hold.
- [ ] **Clean Rewind Scrub:** Beat B smoothly scrubs `u: 1 → 0` with translucent cyan `rewindFlash` and rewind pill.
- [ ] **Forensic Slow-Mo Clarity:** Beat C displays the bottom-center `↺ SLOW-MO REPLAY` pill (HUD-safe, `~100 px` above bottom, non-overlapping with splashes/badges), vignette, and separated SFX/telemetry.
- [ ] **$C^0$ Continuity & Headroom Green:** `npm run typecheck && npm run build && npm test` pass with zero chapter-seam blips and `≥ 3.0 s` narration headroom.
