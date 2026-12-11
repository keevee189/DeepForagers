# Design Document — Episode 13: Swordfish ("Bullet-Time at Midnight")

> **Idea ID:** `episode-13-swordfish` · **Code ID:** `swordfish_bullet_time`
> **Status:** `Implemented` *(Taxonomy: `Exploring` | `Approved` | `Parked` | `Implemented`)*
> **Category:** Rare Ocean Episode (Wave 2, promoted from the "Global Hero Forager Expansion" backlog)
> **Interactive Visual Storyboard:** [preview.html](./preview.html)
> **Backlog Reference:** [ideas.md — Episode 13](../ideas.md)

---

## 0. Story in One Breath

**At sunrise, the swordfish dives into midnight.** As the sky brightens, it follows its food down to `~500 m`, where it is dark even at noon and the water is only `~9°C`. Cold slows everything down, including eyes: a cold eye sees the world as a few jerky snapshots per second. But the swordfish carries a **heater behind its eyes**, a special patch of muscle that makes heat instead of movement. It keeps its eyes and brain `~10–15°C` warmer than the water, so its eyes can catch fast motion **up to ~10× better** than they could if cold. To the swordfish, a darting squid seems to move in slow motion. **Bullet-time.** Then the flat sword swings sideways, and lunch is served.

**Why it works as a story:** the episode can **show** the science as well as tell it. The same squid chase plays twice: first through a cold eye (jerky, stuttering snapshots), then through the swordfish's warm eye (smooth, slowed-down "bullet-time"). Kids feel the difference before anyone explains it.

---

## 1. Location — Straits of Florida (Gulf Stream)

| Field | Value |
| :--- | :--- |
| **Pin** | `25.4°N, 79.6°W` — Straits of Florida, between the Florida Keys and the Bahamas |
| **Region** | Western North Atlantic, Gulf Stream (Florida Current) |
| **Season** | Year-round; summer gives the biggest surface-to-depth temperature drop (`~28°C` → `~9°C`) |
| **Why here** | Satellite-tagged swordfish here show a textbook day/night cycle: **deep (`~300–600 m`) by day, near the surface at night**, following the deep scattering layer of squid and lanternfish. The warm Gulf Stream over cold deep water gives the episode its sharp temperature contrast. |
| **Atlas impact** | **Standalone pin, no new cluster needed.** The nearest existing pin is the Brine Pool (`27.7°N, 91.3°W`), about 12° of longitude away. |

*Rejected alternative:* **Coral Sea off eastern Australia**. The warm-eye vision research was done on swordfish caught there, and it would add the atlas's first South-West Pacific pin. It is a good fallback, but its day-depth tracking data is less widely cited than Florida's.

---

## 2. Scientific & First-Principles Audit

- **The animal**: *Xiphias gladius*, a single species found worldwide in tropical and temperate oceans. Adults have **no scales and no teeth**, no pelvic fins, a tall stiff dorsal fin, a crescent tail and a long **flat** bill (a true sword, wider than it is thick, unlike the round spear of marlin and sailfish). Hero is staged at `~2.5 m`.
- **Daily migration**: by day, swordfish hunt deep, commonly `300–600 m`, sometimes deeper. At night they rise to the upper `~100 m`. They follow the deep scattering layer (squid, lanternfish), which makes the same daily trip.
- **"Midnight" (word choice note)**: the ocean's official *midnight zone* starts at `1,000 m`; the swordfish hunts in the *twilight zone* below it. The title uses "midnight" as story language, since at `500 m` it is **as dark as midnight in the middle of the day**. The narration says "dark as midnight", never "the midnight zone".
- **The eye heater** (Carey 1982; Block 1986):
  - A **modified eye muscle** (the superior rectus) has turned into a brown, mitochondria-packed heater organ. It has lost its ability to contract and makes heat by cycling calcium instead.
  - It sits beneath the brain, against the back of the eye, wrapped in **fat insulation**, with a **countercurrent heat exchanger** (*rete mirabile*) that warms incoming cold blood with outgoing warm blood.
  - Result: the eyes and brain stay **`~10–15°C` above the surrounding water**. The rest of the body stays close to water temperature. *(Swordfish are not warm-bodied like tuna; that contrast is part of the lesson.)*
- **Why warm eyes matter** (Fritsches, Brill & Warrant 2005, *Current Biology*): warming the retina greatly improves **temporal resolution**, its ability to follow fast motion, by **up to ~10×**. A cold eye blurs or misses quick movements; a warm eye sees them crisply.
  - *First-principles note on "bullet-time"*: the swordfish does not slow down time. Its eye takes **more snapshots per second**, so each movement is split into more, smaller steps, and **that makes fast prey look slow and easy to track**. The preview shows this as stutter (few snapshots) vs smooth slow motion (many snapshots).
- **Huge eyes**: about `~9–10 cm` across (around softball size), among the biggest of any fish, to collect the tiny amount of light at depth.
- **Prey & the slash**: squid and mid-water fish. Swordfish have been filmed **swinging the bill sideways** through prey to injure or stun it before turning to swallow. Prey is often found with slash marks.
  - *On screen (first-principles note)*: the camera looks at the side of the fish, so a sideways head swing moves the bill **toward and away from the viewer**. It is drawn as the bill **shortening and lengthening** while its tip traces a flattened ellipse (as if the camera were slightly above), **not** an up-and-down chop. The tail is handled the same way: its side-to-side sweep shows as the crescent fin narrowing and darkening, not an up-down wave.
- **Squid lights**: many deep-sea squid and lanternfish carry **photophores** (light organs). In the dark, their glowing dots give the swordfish something to track, so the preview uses cyan dots as the squid's "tell".

### Numbers to double-check before shipping
| Claim | Value used | Confidence |
| :--- | :--- | :--- |
| Daytime hunting depth (Florida Straits) | staged at `~500 m` (range `300–600 m`) | High |
| Surface vs depth water temperature | `28°C` → `9°C` | Medium; varies with season |
| Eye/brain warming above water | `+10–15°C` (on screen `+12°C`, `9 → 21°C`) | High; Carey 1982 |
| Motion-vision improvement when warm | "up to ~10×" | Medium-high; check the exact wording in Fritsches et al. 2005 |
| "Snapshots per second" values | cold `~4/s`, warm `~40/s` | **Low; illustrative only.** HUD should read "~10× sharper" if the absolute values can't be sourced |
| Eye diameter | `~9–10 cm` | Medium-high |
| Bill used to slash prey | qualitative | High; filmed in the wild |
| Top speed | **not stated** | The popular "97 km/h" figure is poorly supported; do not use |

---

## 3. Visual System & Atmosphere

| Element | Color / Style | Purpose |
| :--- | :--- | :--- |
| **Dawn-to-dark descent** | Vertical tracking camera. Sunrise surface `#fdba74 → #38bdf8`, sunlit blue `#0369a1`, twilight indigo `#1e1b4b`, near-black `#05040f` at `500 m`. A depth ruler on the left edge. | **The signature opening.** The screen gets darker as the sky above gets brighter |
| **Swordfish** | Bronze-purple back `#4c1d95 → #7c2d12`, silver-violet flank, pale belly; long flat sword; tall sickle dorsal fin; crescent tail; **oversized blue eye**. Drawn at ~2× scale | Sleek hero, very different from the round-snouted Thresher |
| **Deep scattering layer** | Faint sparkly band of lanternfish and krill that sinks with the swordfish at dawn | Shows *why* it dives |
| **Firefly squid school** | Small translucent squid `rgba(244,114,182,.5)` with **cyan photophore dots** `#22d3ee` | The prey, and the only light down there |
| **Thermal X-Ray (`X`)** | Body recoloured by temperature (blue-cold body), **glowing crimson heater organ** `#ef4444 → #fde047` behind the eye, warm halo over the eye and brain, countercurrent exchanger drawn as paired red/blue vessels | Makes the hidden heater the star |
| **Eye-temperature HUD** | Two-bar gauge: **Water** vs **Eye**, with a "+12°C" bracket between them | The episode's key number |
| **Vision modes** | **Cold-eye view**: low snapshot rate, ghost frames, desaturated, slight blur. **Warm-eye view (bullet-time)**: slowed time, crisp motion trails, golden tracking reticle on the target squid, letterbox bars | **The payoff.** Shows the science instead of only telling it |
| **The slash** | Bright white arc along the bill's sweep, plus a burst of cyan sparks from the stunned squid's photophores | Satisfying finale |

---

## 4. 4-Chapter Story Arc (`~108 s`, `0–500 m`, vertical tracking camera)

> **Timing note (implementation):** the beats below are storyboarded on a 96 s *story clock* (4 × 24 s). The
> narration for Ch 1 (~26.7 s) and Ch 2 (~25.5 s) is longer than 24 s, so each chapter's story time is stretched
> to fill a real-time window at least as long as its voiceover: **Ch 1 30 s, Ch 2 28 s, Ch 3 24 s, Ch 4 26 s**
> (`computeSwordfishStoryTime` in `ts/episodes.ts`). Bullet-time in Ch 3 keeps its 1:1 pacing; Ch 4 gains a
> 2 s longer final cruise. Window columns below are story-clock times.

| Chapter | Window | Title | Visual & Behavioral Beats |
| :--- | :--- | :--- | :--- |
| **Ch 1** | `0–24 s` | **Sunrise: Diving into Midnight** | Sunrise at the surface. The swordfish noses down and follows the sinking scattering layer. The depth ruler scrolls `0 → 500 m`; light fades from gold to blue to black; the water thermometer drops `28 → 9°C`. Callout: *"Noon up top… midnight down here."* |
| **Ch 2** | `24–48 s` | **The Heater Behind the Eyes** | Black water; only cyan squid lights in the distance. The body turns cold (X-Ray: blue), but a **crimson heater** glows behind the eye and the eye gauge holds at `~21°C` (**+12°C**). The countercurrent exchanger is shown as paired vessels. Callout: *"A muscle that makes heat instead of movement."* |
| **Ch 3** | `48–72 s` | **Bullet-Time** | The squid school appears and starts darting. **Part A (`48–58 s`) — cold-eye view:** the chase plays as jerky snapshots (`~4/s`), with ghosted frames and a label "If its eyes were cold…". **Part B (`58–72 s`) — warm-eye view:** letterbox bars slide in, time slows to `~0.3×`, motion becomes smooth, and a golden reticle locks on one squid. Label: "Warm eyes: ~10× sharper motion vision". |
| **Ch 4** | `72–98 s` | **The Sword Strike** | Normal speed again. The swordfish bursts forward and **swings the flat bill sideways** through the school: white slash arc, cyan spark burst, stunned squid tumbling. It turns and swallows (no teeth needed). Closing card: *"It hunts in the dark all day, then rises to the surface at dusk."* |

---

## 5. State Flow & Interactivity

```mermaid
stateDiagram-v2
    [*] --> Ch1_Descent: 0s (Sunrise, dive 0 → 500 m, 28 → 9°C)
    Ch1_Descent --> Ch2_Heater: 24s (Dark, cold body, heater holds eye at 21°C)
    Ch2_Heater --> Ch3A_ColdEye: 48s (Squid chase as jerky snapshots)
    Ch3A_ColdEye --> Ch3B_BulletTime: 58s (Warm-eye view, 0.3× slow-mo, reticle lock)
    Ch3B_BulletTime --> Ch4_Strike: 72s (Sideways bill slash, swallow)
    Ch4_Strike --> [*]: 98s story / 108s real (Complete)
```

- **Deterministic**: every visual is a pure function of `elapsed`, as in the Thresher, Blue Whale and Iguana episodes, so pause, 2× speed and the chapter jumper stay exact.
- **Time warp as a pure function**: the slow-motion is a fixed mapping from `elapsed` to scene time, not a changed clock:
  - `sceneTime(t) = t` for `t < 58`; `58 + 0.3·(t − 58)` for `58 ≤ t < 72`; `62.2 + (t − 72)` after.
  - Cold-eye stutter is `floor(sceneTime · 4) / 4` for moving objects during `48–58 s` (the HUD and the swordfish's own glow keep updating smoothly so the effect reads as *vision*, not lag).
- **Thermal model** (closed form):
  - Water: `T_w(d) = 9 + 19·e^(−d/120)` °C (`28°C` at the surface, `~9°C` at `500 m`).
  - Eye/brain: `T_eye = T_w(d) + ΔT(d)`, where `ΔT` rises from `+2°C` near the surface to `+12°C` at depth (`ΔT = 2 + 10·(1 − e^(−d/150))`), because the heater works harder as the water gets colder.
  - Body: follows water temperature with a lag (`τ ≈ 6 s` on screen), illustrating that only the eye and brain are heated.
- **4 Clickable Targets**: `swordfish_heater` (Eye Heater Organ), `swordfish_eye` (Softball-Sized Eye), `swordfish_bill` (Flat Slashing Sword), `swordfish_squid` (Glowing Squid School).
- **12 Chapter-Synced Spotlights** (3 per chapter):
  - Ch 1: `swordfish_dawn_dive` (Diving at Sunrise), `swordfish_scattering_layer` (Following the Food Elevator), `swordfish_cold_water` (28°C → 9°C)
  - Ch 2: `swordfish_heater_organ` (A Muscle That Makes Heat • Press X), `swordfish_heat_exchanger` (Heat-Saving Blood Swap • Press X), `swordfish_cold_body` (Warm Eyes, Cold Body • Press X)
  - Ch 3: `swordfish_cold_eye_view` (What a Cold Eye Sees), `swordfish_bullet_time` (Bullet-Time Vision), `swordfish_giant_eye` (Softball-Sized Eyes)
  - Ch 4: `swordfish_flat_sword` (Flat Sword, Not a Spear), `swordfish_side_slash` (The Sideways Slash), `swordfish_no_teeth` (No Teeth, No Scales)

---

## 6. Planned Architecture Hook

- `ts/types.ts`: add `'swordfish_bullet_time'` to `RareEpisodeId`; `SwordfishBulletTimeState`; 4 `swordfish_*` feature IDs; 12 spotlight keys; 4 narration cue IDs.
- `ts/episodes.ts`: `EPISODE_CATALOG.swordfish_bullet_time` (pin `25.4, -79.6`), sub-feature facts, pure `computeSwordfishSceneTime(elapsed)`, `computeWaterTempC(depth)`, `computeEyeTempC(depth)`, `computeVisionMode(elapsed)` (`normal | cold_eye | bullet_time`), parametric `evaluateSwordfishPath(elapsed)` (descent → cruise → stalk → burst → slash → swallow), squid-school boids seeded deterministically, `createSwordfishBulletTimeState` / `stepSwordfishBulletTimeEpisode`, spotlight world positions, telemetry.
- `ts/simEngine.ts`: trip setup, step dispatch, sound events (`swordfish_dive`, `swordfish_heater_hum`, `swordfish_slowmo_whoosh`, `swordfish_slash`), vertical tracking camera, 12 spotlight rows.
- `ts/render/episodes.ts`: `drawSwordfishBulletTimeEpisode`: depth-graded light, sunrise surface, scattering-layer sparkle, swordfish (flat bill, sickle dorsal, crescent tail, big eye, body flex), firefly squid with photophores, thermal X-Ray (cold body, crimson heater, countercurrent vessels, warm eye halo), **vision post-processing** (stutter quantization + ghost frames for cold-eye view; letterbox, motion trails and reticle for bullet-time), slash arc + spark burst.
- `ts/renderer.ts`: dispatch, hit-testing, portrait thumbnail.
- `ts/app.ts`, `ts/ui/controllers.ts`, `ts/chatContext.ts`, `ts/content.ts`, `ts/audio.ts`: story cards, mission HUD (Water vs Eye temperature gauge with the "+12°C" bracket; depth; "vision" badge), completion summary, Gemini grounding + starter chips, narration cues, synth SFX (deep descent drone, low heater hum, slowed "bullet-time" whoosh with pitch drop, sharp slash).
- `index.html`: increase the atlas counts by one ("Deep-Sea Stories" and "All").
- Narration `.wav` clips can come later with `npm run generate:narration -- --skip-existing`; Web Speech fallback until then.
