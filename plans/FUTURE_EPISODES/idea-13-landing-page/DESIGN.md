# Design Document — Idea 13: Full-Viewport Tabbed Landing Page

> **Idea ID:** `idea-13-landing-page`  
> **Status:** `Approved` *(Taxonomy: `Exploring` | `Approved` | `Parked` | `Implemented`)*  
> **Category:** Platform UX & Navigation Architecture  
> **Interactive Prototype:** [preview.html](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES/idea-13-landing-page/preview.html)  
> **Backlog Reference:** [FUTURE_EPISODES.md — Idea 13](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES.md#L252-L270)

---

## 1. Vision & Before/After Problem Statement

DeepForagers began as a single-whale simulator with a compact bottom-docked modal (`#welcome-overlay`). Today it hosts **11 distinct experiences** (4 Polar Deep Divers + 7 Rare Ocean Episodes) with **6+ new foraging stories** already queued.

| Aspect | Before (Cramped Modal) | After (Full-Viewport Landing Page) |
| :--- | :--- | :--- |
| **Container** | Bottom-docked `.welcome-dock` card competing with the top bar | Full-viewport (`inset: 0`) translucent dark-glass landing shell over the live ambient polar ocean |
| **Storytelling** | 2-line utility blurb squeezed above buttons | Crisp **5-sentence editorial hero** introducing the hidden underwater frontier (`max-width: 66ch`) |
| **Launch Friction** | 2-step: click card → scroll/move to click bottom *"Begin"* CTA | **1-click direct launch** on every card (with a compact `Typical \| Deep \| Sleep` strip above Foraging Heroes) |
| **Home Navigation** | `#btn-brand` toggles a modal over a paused/active dive | Clicking top-left **DeepForagers** (`#btn-brand`) cleanly stops narration, resets to the calm ambient ocean, and opens Home |
| **Expedition Complete** | `#complete-overlay` duplicates all 11 experience cards | Streamlined Summary + 3 Stats + **Replay Expedition** + **Explore All (Home)** |

---

## 2. Visual System & Exact Design Tokens

Reuses DeepForagers's authentic **Antarctic Documentary / Museum Exhibit** tokens from [styles.css](file:///home/antigravity_users/work/DeepForagers/styles.css#L17-L39) so the Landing Page feels like a seamless continuation of the live ocean simulation.

### Color & Glass Surface Hierarchy
| Role | Token / Value | Usage |
| :--- | :--- | :--- |
| **Abyssal Backdrop Veil** | `radial-gradient(ellipse at 50% 18%, rgba(8, 28, 54, 0.52), rgba(2, 9, 20, 0.86) 72%)` + `backdrop-filter: blur(12px)` | Full-viewport translucent veil letting the live ambient ocean drift visibly behind Home |
| **Tab Container Surface** | `--glass-bg` (`rgba(5, 14, 28, 0.70)`) | Subtle glass stage framing the active tab panel |
| **Experience Card Surface** | `--glass-bg-elevated` (`rgba(7, 18, 36, 0.86)`) | Default card background with `--glass-highlight` top-edge sheen |
| **Card Border / Hover** | `--glass-border` (`rgba(176, 224, 255, 0.16)`) → `--glass-border-hover` (`rgba(176, 224, 255, 0.36)`) | Crisp hairline framing with soft cyan/emerald/amber accent lift on hover |
| **Primary Accent (Heroes)** | `--cyan` (`#38e8ff`) / `--aqua` (`#4ce6c2`) | Active Foraging Heroes tab, silhouette glow, `Launch →` cue |
| **Secondary Accent (Miracles)** | `--amber` (`#f5b942`) | Active Miracles from the Deep tab, episode depth/duration pills |
| **Primary / Secondary Ink** | `--text` (`#f0f7ff`) / `--text-secondary` (`#c9def2`) / `--muted` (`#8eaec9`) | Display headlines, hero prose, metadata captions |

### Typography Scale
- **Display Font (`--font-display`)**: `'Outfit', system-ui, sans-serif`
  - Hero `<h1>`: `clamp(2rem, 3.6vw, 2.85rem)`, weight `700`, letter-spacing `-0.02em`
  - Tab Labels: `0.98rem`, weight `700`
  - Card Titles: `1.04rem`, weight `700`
- **Body Font (`--font-body`)**: `'Plus Jakarta Sans', system-ui, sans-serif`
  - Eyebrow: `0.72rem`, uppercase, tracking `0.16em`, color `--cyan`
  - Hero Paragraph: `clamp(0.95rem, 1.15vw, 1.04rem)`, line-height `1.62`, `max-width: 66ch`
  - Card Description: `0.84rem`, line-height `1.48`, color `--text-secondary`

### Responsive Breakpoints (`~70%` Desktop Rule)
| Viewport | Shell Width | Card Grid Columns | Above-the-Fold Goal |
| :--- | :--- | :--- | :--- |
| **Desktop (`1440–1920 px`)** | `min(92vw, 1120px)` *(~70–78% of laptop width)* | **3 columns** (Miracles) / **2×2 or 4-across** (Heroes) | Hero + Tabs + full first row of cards visible without scrolling |
| **Tablet (`769–1024 px`)** | `92vw` | **2 columns** | Hero + Tabs + top of cards visible |
| **Mobile (`<= 640 px`)** | `94vw` | **1 column** | Compact hero + full-width stacked cards |

---

## 3. Spatial Layout Blueprint

```text
+---------------------------------------------------------------------------------+
|  [ LIVE AMBIENT POLAR OCEAN CANVAS DRIFTING SOFTLY BEHIND TRANSLUCENT GLASS ]   |
|                                                                                 |
|        EXPLORE THE HIDDEN UNDERWORLD                                            |
|        DeepForagers                                       [ 🐋 | 🦭 Silhouettes ]|
|                                                                                 |
|        Beneath miles of polar ice and pitch-black abyss lies Earth's most       |
|        extraordinary hidden frontier... (5 crisp sentences, max-width: 66ch)    |
|                                                                                 |
|   +-------------------------------------------------------------------------+   |
|   | [ 🐋 Foraging Heroes  4 ]   [ 🌋 Miracles from the Deep  7 ]             |   |
|   +-------------------------------------------------------------------------+   |
|   |  (If Foraging Heroes active):                                           |   |
|   |  Dive Profile:  ( Typical Dive )  ( Deep / Colossal )  ( Sleep Dive )   |   |
|   |                                                                         |   |
|   |  +-------------------+  +-------------------+  +-------------------+    |   |
|   |  | [Icon]  [Depth]   |  | [Icon]  [Depth]   |  | [Icon]  [Depth]   |    |   |
|   |  | Experience Title  |  | Experience Title  |  | Experience Title  |    |   |
|   |  | Concise 2-line    |  | Concise 2-line    |  | Concise 2-line    |    |   |
|   |  | science hook...   |  | science hook...   |  | science hook...   |    |   |
|   |  |         Launch →  |  |         Launch →  |  |         Launch →  |    |   |
|   |  +-------------------+  +-------------------+  +-------------------+    |   |
|   |                        (Scrollable responsive grid)                     |   |
|   +-------------------------------------------------------------------------+   |
+---------------------------------------------------------------------------------+
```

*Note: While `.app-root.is-onboarding` is active on Home, the in-dive top bar, left physiology HUD, depth ruler, and Story Dock stay hidden so the Landing Page reads as a clean, serene front door.*

---

## 4. Editorial Hero Copy & Nomenclature

### Official Section Names
- **App Title**: `DeepForagers`
- **Eyebrow**: `EXPLORE THE HIDDEN UNDERWORLD`
- **Tab 1**: `Foraging Heroes` *(Badge: `4`)* — breath-holding ocean hunters with interactive dive profiles & live X-Ray physiology.
- **Tab 2**: `Miracles from the Deep` *(Badge: `7`)* — self-contained 4-chapter natural ocean phenomena grounded in real physics & biology.

### Approved 5-Sentence Hero Paragraph (69 words)
> Beneath miles of polar ice and pitch-black abyss lies Earth’s most extraordinary hidden frontier—a crushing underworld where sunlight vanishes, yet life thrives against every law of the surface. Here, air-breathing giants collapse their lungs to hunt two kilometers down, while underwater lakes of hypersaline brine and 380°C volcanic chimneys power alien ecosystems without a single ray of sun. DeepForagers brings these rarely seen miracles to life through authentic marine physics, real animal kinematics, and interactive X-Ray physiology. Step into the currents to follow nature’s ultimate deep-sea hunters or witness breathtaking phenomena unfolding on the ocean floor. Choose a **Foraging Hero** or a **Miracle from the Deep** below to begin your expedition.

---

## 5. Component Anatomy

### A. Tab Bar (`.landing-tabs`)
- Pill-segmented glass track (`role="tablist"`) immediately below the hero paragraph.
- Each tab displays an icon, clear title (`Foraging Heroes` / `Miracles from the Deep`), and numeric experience count badge (`4` / `7`).
- Switching tabs smoothly fades in the active panel and resets panel scroll to top.

### B. Dive Profile Strip (`.landing-profile-bar` — inside *Foraging Heroes* tab only)
- Compact horizontal pill group directly above the 4 diver cards:
  - `Typical Dive` *(default, cyan accent)*
  - `Deep / Colossal` *(deep indigo-cyan accent)*
  - `Sleep Dive` *(soft twilight-violet accent)*
- Changing the profile updates each diver card's subtle action caption (e.g., `Launch Typical Dive →` / `Launch Sleep Dive →`) so the 1-click outcome is 100% transparent before clicking.

### C. Experience Card (`.landing-card`)
- **Top row**: Diver SVG silhouette (or Episode emoji/emblem) on the left + frosted depth/physics pill on the right (e.g., `2,150 m • 230 dB` or `1,800 m • 165 PSU`).
- **Body**: Crisp bold title (`--font-display`) + 2–3 line science hook (`--text-secondary`).
- **Footer row**: Signature trait tag on the left (e.g., `X-Ray Physiology` or `4 Chapters • ~96 s`) + subtle `Launch →` cue on the right that brightens and nudges `+3px` right on hover.
- **Interaction**: Entire card is a single `<button>` that launches the experience in **1 click**.

### D. Top-Left Home Button (`#btn-brand`)
- Visible during every active dive and Rare Ocean Episode.
- Tooltip: `"Return to DeepForagers Home"`.
- Clicking `#btn-brand` immediately calls `_returnToLandingHome()`:
  1. Stops active voiceover (`narrator.stop()`) and clears pending completion chimes.
  2. Resets simulation state to calm surface ambient ocean (`phase = 'IDLE'`, `episode = null`, `cameraDepth = 0`, `xrayMode = false`, `paused = false`).
  3. Adds `.is-onboarding` to `#app` and reveals `#welcome-overlay` scrolled to top.

### E. Simplified Expedition Complete Modal (`#complete-overlay`)
- Retains celebration header, narrative summary, and 3-stat strip (`Max Depth`, `Prey Caught`, `Creatures Met`).
- Removes the duplicated 11-card picker.
- Displays two balanced action buttons:
  1. **Replay Expedition** (`#btn-dive-again`, primary cyan/amber CTA)
  2. **Explore All Experiences** (`#btn-complete-home`, secondary glass button → calls `_returnToLandingHome()`)

---

## 6. User-Flow & State Transitions

```mermaid
stateDiagram-v2
    [*] --> LandingHome: App Loads (Calm Ambient Ocean)
    LandingHome --> ForagingDive: 1-Click Hero Card\n(with active Typical/Deep/Sleep profile)
    LandingHome --> RareEpisode: 1-Click Miracle Card\n(any of 7 Episodes)

    ForagingDive --> LandingHome: Click Top-Left DeepForagers\n(Clean Reset, Stop Narration)
    RareEpisode --> LandingHome: Click Top-Left DeepForagers\n(Clean Reset, Stop Narration)

    ForagingDive --> ExpeditionComplete: Dive Completes
    RareEpisode --> ExpeditionComplete: Ch 4 Completes

    ExpeditionComplete --> ForagingDive: Click Replay Expedition
    ExpeditionComplete --> RareEpisode: Click Replay Expedition
    ExpeditionComplete --> LandingHome: Click Explore All (Home)
```

---

## 7. Accessibility, Keyboard & Motion Contract
- **Semantic ARIA**: `role="tablist"` / `role="tab"` / `aria-selected` on tabs; `role="tabpanel"` on panels; native `<button>` elements for every experience card and dive-profile pill.
- **Keyboard Navigation**: `Tab` / `Shift+Tab` moves cleanly through tabs, profile pills, and cards; `Enter` / `Space` launches the focused card; `Left` / `Right` arrows switch tabs when focus is on the tablist.
- **Reduced Motion**: `@media (prefers-reduced-motion: reduce)` disables card hover translate and panel fade transforms.

---

## 8. Implementation Mapping (Future Build Reference)
When approved for implementation, changes map cleanly to:
- `index.html`: Replace `#welcome-overlay` modal with `.landing-shell`, streamline `#complete-overlay`, update `#btn-brand` tooltip.
- `styles.css`: Full-viewport translucent glass landing layout, `min(92vw, 1120px)` container, responsive 3→2→1 card grid, dive-profile strip, and `.is-onboarding` HUD hiding.
- `ts/app.ts`: Add `_returnToLandingHome()`, bind 1-click launch on `.landing-card`, remove `#btn-start-adventure` and duplicated complete-modal listeners.
- `ts/pwa.ts`, `REQUIREMENTS.md`, `README.md`: Bump `SHELL_CACHE` and sync docs.
