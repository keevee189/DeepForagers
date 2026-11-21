# 🐋 Deep Dive Antarctica — A Sperm Whale's Foraging Adventure

**Deep Dive Antarctica** is a colorful, interactive educational animation designed for kids where you can choose to follow a giant **Bull Sperm Whale**, a **Bull Southern Elephant Seal**, or an under-ice **Weddell Seal** on a real foraging dive or dedicated sleep dive in the freezing Antarctic Ocean. Watch your chosen diver launch (an 18m Sperm Whale breach + 45° blowhole spout, a sleek Elephant Seal surface porpoise, or a Weddell Seal slipping through a glowing turquoise fast-ice breathing hole!) and plunge through sunlit waters into the Twilight and Midnight Zones—with a live transparent X-ray view showing collapsing lungs, slow-motion heartbeats (down to 6–14 bpm!), heart-rate-coupled oxygen burn, a live **Simulated Dive Clock**, waxy spermaceti cooling, core-only blood flow, and the Weddell Seal's contracting **Spleen Oxygen Turbo**! Every foraging dive launches a **multi-prey hunting bout (`2–4` catches of different species at varied depths)** across benthic seafloor shelves, under-ice crevices (including Weddell Seal **bubble-flushing** and sci-fi underwater trills!), or deep pelagic waters (down to **1,050–2,388 m!**)—OR a dedicated **Sleep Dive** (the Elephant Seal's ~30-minute upside-down **Sleep Spiral** at ~300 m, the Sperm Whale's motionless vertical **Drift Sleep** pod at `14–20 m`, or the Weddell Seal's peaceful **Breathing-Hole Float Nap** at `4–10 m`), alongside 17 authentic Antarctic neighbors and a **Diver Superpowers** Field Guide!

---

## 1. Prerequisites & Build / Test Commands

Requires **Node.js** (v20+ / v22+), **npm**, and **Python 3** (for the static local server).

```bash
git clone https://github.com/keevee189/DeepForagers.git
cd DeepForagers
```

### Install Dependencies
```bash
npm install
```

### Type-Check & Build TypeScript (`ts/` → `dist/`)
```bash
npm run typecheck
npm run build
```

### Run TypeScript Automated Tests (`tests/*.test.ts`)
```bash
npm test
```

---

## 2. How to Start the Server

### Option A: Build & Run in the Foreground (recommended)
```bash
npm start
```
*(Runs `npm run build && python3 -m http.server 8123`.)*

### Option B: Run the Server in the Background
```bash
npm run build && python3 -m http.server 8123 &
```

> **Using another port?** Replace `8123` with any free port (e.g., `8124` or `8000`).

---

## 3. How to Stop the Server

- **If running in the foreground (Option A):**
  Press **`Ctrl + C`** in the terminal window.

- **If running in the background (Option B):**
  ```bash
  npm run stop
  ```
  *(Or `pkill -f "http.server 8123"`, or `pkill -f "http.server"` to stop any Python `http.server` instance.)*

- **Alternatively, stop by port number:**
  ```bash
  fuser -k 8123/tcp
  ```

---

## 4. How and Where to Access the App

Once the server is running, open your web browser and go to:

- **Default URL:** `http://localhost:8123/`
- *(If you chose another port, e.g., `8124`, open `http://localhost:8124/`.)*

Choose your diver (**Bull Sperm Whale** or **Bull Elephant Seal**) and dive style (**Random Adventure**, **Typical**, **Deep/Record**, or **Sleep Dive**), then click **🚀 Start the Foraging Dive!**.

---

## 5. Keyboard Shortcuts & Controls

### Keyboard Shortcuts
| Key | Action |
| :--- | :--- |
| **`Space`** | Play / Pause the dive animation |
| **`S`** | Cycle animation speed (`1×` → `1.5×` → `2×`) |
| **`X`** | Toggle **X-Ray Physiology View** (`X-Ray` / `Exterior`) |
| **`M`** | Toggle ocean & sonar sound effects (`Audio` / `Muted`) |
| **`H`** | Toggle **Cinema Mode** (hide/show all HUD panels for an unobstructed ocean view) |
| **`G`** | Open / Close the **Antarctic Field Guide** |
| **`R`** | Start a **New Random Dive** immediately |
| **`D`** | **Cycle Diver** between **Sperm Whale**, **Elephant Seal**, and **Weddell Seal** |
| **`?`** | Open / Close the **Keyboard Shortcuts** popover |
| **`Esc`** | Close any open modal/popover/fact card, or exit Cinema Mode |

### Mouse / Touch Interactions
- **Click the hero diver, prey, or any sea creature** swimming on screen (highlighted on hover with a glowing aqua halo!) to open a **Fun Fact Card** (pausing automatically while you read, then resuming when closed) and log wildlife/prey in your Field Guide!
- **Top Bar Buttons**: Play/Pause, Speed, X-Ray On/Off, Sound On/Off, and Field Guide.
- **Bottom Story Dock**: Click **🎲 New Random Dive** anytime to jump into a fresh randomized trip.

---

## 6. Project Structure

```text
DeepForagers/
├── index.html            # App layout, HUD telemetry, story dock, and modals
├── styles.css            # Ocean theme, glassmorphic UI, responsive layout
├── package.json          # Build, typecheck, test, start, and stop scripts
├── tsconfig.json         # Strict TypeScript config (ts/ -> dist/)
├── tsconfig.test.json    # TypeScript config for unit tests (tests/ -> dist-test/)
├── REQUIREMENTS.md       # Full scientific, ocean-depth, and animation specification
├── README.md             # Setup, build, test, server commands, and shortcuts
├── ts/                   # TypeScript source files
│   ├── types.ts          # Shared interfaces, phase unions, and telemetry types
│   ├── icons.ts          # Crisp inline SVG icon & diver silhouette library
│   ├── data.ts           # Prey/wildlife catalogs, depth physics, and trip planner
│   ├── audio.ts          # Web Audio API synthesizer (spouts, splashes, sonar, chimes)
│   ├── renderer.ts       # HTML5 Canvas ocean, icebergs, X-ray whale & wildlife renderer
│   └── app.ts            # Dive state machine, physics, interactions, and shortcuts
├── dist/                 # Compiled ES module output served to the browser
└── tests/                # TypeScript test suite (node:test)
    └── simulation.test.ts
```
