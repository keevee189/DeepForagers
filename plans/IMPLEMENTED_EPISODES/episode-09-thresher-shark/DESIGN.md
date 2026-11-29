# Design Document — Episode 9: Pelagic Thresher Shark ("The Underwater Bullwhip")

> **Idea ID:** `episode-09-thresher-shark`  
> **Status:** `Implemented` *(Taxonomy: `Exploring` | `Approved` | `Parked` | `Implemented`)*  
> **Category:** Rare Ocean Episode (Wave 2 — Hydrodynamic Shockwave Hunting)  
> **Interactive Visual Storyboard:** [preview.html](./preview.html)  
> **Backlog Reference:** [ideas.md — Episode 9](../ideas.md)

---

## 1. Scientific & First-Principles Audit
- **Depth, Pressure & Setting (Field-Verified)**: `18–25 m` (`2.8–3.5 atm`, sunlit upper pelagic zone; canonical stage **`22 m` / `3.2 atm`**), ambient temperature `22.0°C`—matching Oliver et al.'s (2013) landmark field recordings of pelagic threshers hunting sardines off Pescador Island, Philippines.
- **Tail-Whip Kinematics (Oliver et al., 2013)**:
  - *Alopias pelagicus* possesses an elongated upper caudal lobe equal to **~50% of its total body length** (`~1.6 m` tail on a `3.2 m` shark).
  - **4-Stage Mechanical Sequence**: (1) High-speed lunge toward a compressed sardine baitball → (2) abrupt **pectoral-fin braking** & nose-down pitch → (3) rapid dorsal spine flexion catapulting the tail overhead in **`~0.35–0.50 s`** (`~0.15 s` snap phase) at **`80–100 km/h` (`22–28 m/s`)** → (4) recovery glide to harvest stunned fish.
- **Shallow-Pelagic Cavitation & Shockwave Physics**:
  - At `~22 m` (`3.2 atm`), a `22–28 m/s` tail tip ($\Delta P_{\text{dyn}} = \frac{1}{2}\rho v^2 \approx 2.5\text{–}4.0\text{ atm}$) combined with the low-pressure trailing vortex core ($C_p \approx -1.2$ to $-1.5$) genuinely drops local pressure below seawater vapor pressure (`~0.02 atm`).
  - This nucleates a **luminous white crescent of cavitation micro-bubbles** (instant vapor-cavity implosion + lingering dissolved-gas mist) and an expanding **hydrodynamic pressure shockwave** that stuns or kills `4–7` sardines simultaneously—even those never physically touched by the fin!
  - *(Why `18–25 m` matters: deeper than `~45 m` / `5.5 atm`, ambient hydrostatic pressure suppresses vapor cavitation at `22 m/s`. Anchoring the episode at `22 m` keeps the cavitation math 100% airtight while giving the gallery a bright sunlit-cathedral contrast.)*

---

## 2. Visual System & Atmosphere
| Element | Color / Shader Style | Visual Purpose |
| :--- | :--- | :--- |
| **Sunlit Pelagic Column (`22 m`)** | Bright turquoise-cobalt `#0d5c94` → `#052849` with crisp animated cathedral sunbeams | Vibrant daytime contrast against dark twilight/abyssal episodes |
| **Thresher Shark Silhouette** | Metallic slate-indigo dorsal `#334155`, silver-white belly `#e2e8f0`, articulated 8–10 segment scythe caudal lobe | Unmistakable elongated bullwhip silhouette with real traveling flexion wave |
| **Sardine Baitball & Loose Scales** | 60+ shimmering boid-flocking silver fish `#cbd5e1` + drifting specular silver scales `#f8fafc` after impact | Dynamic target that parts radially around the shockwave |
| **Cavitation Crescent** | High-contrast foaming white-cyan bubble arc `#ecfeff` + expanding refractive pressure ring | Signature "WOW" frame of the episode |
| **Slow-Mo Replay Treatment** | Subtle top-center `↺ SLOW-MO REPLAY • 0.25×` documentary pill + gentle cinematic vignette during Beat 3b | Clearly signals the instant replay without cluttering HUD or Cinema Mode |
| **X-Ray (`X`) Overlay** | Dorsal spine elastic coil, tip velocity vector (`92 km/h`), low-pressure cavitation pocket, and shockwave iso-bars | Explains *how* fish are stunned without direct contact |

---

## 3. 4-Chapter Story Arc (`~90 s`, `22 m`, `3.2 atm`)

| Chapter | Window | Title | Visual & Behavioral Beats |
| :--- | :--- | :--- | :--- |
| **Ch 1** | `0–20 s` | **Herding the Baitball** | Thresher shark sweeps wide tightening arcs around a swirling 60+ silver sardine school in sunlit pelagic water, packing them into a dense shimmering sphere. |
| **Ch 2** | `20–42 s` | **The Pectoral Brake** | Shark accelerates straight into the baitball flank, flares broad pectoral fins (with subtle trailing brake vortices) to halt abruptly, and pitches nose-down—coiling elastic energy along its dorsal spine. |
| **Ch 3** | `42–68 s` | **Sonic Whip & Slow-Mo Replay** | **3-Beat Documentary Climax:**<br>• **Beat 3a — Full-Speed Strike (`42–50 s`, `1.0×`)**: Blinding `~0.4 s` overhead whip-crack! Sharp underwater *CRACK!* SFX, instant white cavitation crescent, explosive baitball scatter, `5–6` sardines stunned.<br>• **Beat 3b — Instant Replay (`50–62 s`, `0.25×`)**: Brief rewind glint + `↺ SLOW-MO REPLAY • 0.25×` pill replays that exact `3 s` brake-to-whip window at quarter speed (`12 s` screen time) with a deep slow-mo sub-bass boom so kids can trace the traveling whip wave, cavitation ribbon, and shockwave knocking out untouched fish.<br>• **Beat 3c — Back to Live (`62–68 s`, `1.0×`)**: Cuts cleanly back to live action right after Strike 1—scattered school fleeing while stunned sardines tumble amid glittering loose scales. |
| **Ch 4** | `68–90 s` | **Calm Harvest** | The baitball disperses into the sunlit blue; the thresher loops gracefully back through the drifting silver cloud, plucking stunned sardines effortlessly. |

---

## 4. State Flow, Determinism & Interactivity

```mermaid
stateDiagram-v2
    [*] --> Ch1_HerdOrbit: 0s (Compress Baitball at 22 m)
    Ch1_HerdOrbit --> Ch2_PectoralBrake: 20s (Lunge + Pectoral Flare + Pitch-Down)
    Ch2_PectoralBrake --> Ch3a_FullSpeedWhip: 42s (1.0x • 0.4s Overhead Whip-Crack)
    Ch3a_FullSpeedWhip --> Ch3b_SlowMoReplay: 50s (0.25x Parametric Instant Replay)
    Ch3b_SlowMoReplay --> Ch3c_BackToLive: 62s (1.0x • Stunned Fish & Glittering Scales)
    Ch3c_BackToLive --> Ch4_CalmHarvest: 68s (Collect Stunned Sardines)
    Ch4_CalmHarvest --> [*]: 90s (Complete)
```

- **Zero-Buffer Deterministic Replay**: Both Beat 3a (`1.0×`) and Beat 3b (`0.25×`) evaluate the **exact same pure parametric strike function** `evaluateThresherStrike(strikeU)` with `strikeU ∈ [0, 1]` advancing 4× slower in Beat 3b. No frame-recording buffer is needed—keeping pause/resume, user speed (`1× / 1.5× / 2×`), and future Chapter Jumper seeking 100% deterministic.
- **4 Clickable Targets**: `thresher_tail` (Scythe Caudal Whip), `thresher_cavitation` (Cavitation Bubble Crescent), `thresher_pectorals` (Hydrodynamic Braking Fins), `thresher_baitball` (Sardine Baitball).
- **12 Chapter-Synced Spotlights**: 3 per chapter, including X-Ray hints (`92 km/h Tip Speed • Press X`, `Cavitation Shockwave • Press X`).

---

## 5. Planned Architecture Hook
- `ts/types.ts`: Add `'thresher_whip'` to `RareEpisodeId`, `ThresherWhipState` (with `replayActive`, `strikeU`, `tipSpeedMps`), `SardineAgent`, `LooseScaleParticle`, and 12 `thresher_*` spotlight keys.
- `ts/episodes.ts`: Pure `computeCavitationPressureDropAtm(tipSpeedMps, depthM)`, parametric `evaluateThresherStrike(strikeU)` for `1.0×` / `0.25×` replay parity, multi-segment spine/tail whip kinematics, and sardine shockwave-stun physics.
- `ts/render/episodes.ts`: Sunlit pelagic `22 m` caustics, articulated 8–10 segment scythe-tail shark renderer, 60-fish boid baitball + loose silver scales, expanding cavitation bubble crescent, `↺ SLOW-MO REPLAY • 0.25×` badge, and X-Ray dorsal-coil + shockwave iso-bars.
- `ts/audio.ts`: Low-frequency water-whoosh buildup, crisp full-speed underwater cavitation crack/pop SFX (Beat 3a), and time-stretched slow-mo sub-bass resonant boom (Beat 3b).
