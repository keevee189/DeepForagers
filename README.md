# 🐋 DeepForagers — Polar Ocean Explorer

**DeepForagers** is an interactive polar ocean exhibit spanning Earth's frozen extremes—from sea-ice shelves down to abyssal volcanic vents across Antarctic and Arctic oceans—through two experiences: follow four polar deep-diving champions (**Bull Sperm Whale**, **Bull Southern Elephant Seal**, **Weddell Seal**, and **Arctic Narwhal**) on multi-prey foraging or sleep dives with live X-Ray physiology, or watch **Rare Ocean Episodes**, including the underwater **Antarctic Brinicle** (*"Icicle of Death"* at `0–85 m`) and **2,400 m Hydrothermal Black Smokers & Fluffy Yeti Crabs** (`380°C` non-boiling water at `241 atm`!), alongside **35 discoverable species** in your **Polar Field Guide** and a live **Ask Gemini Marine Guide** sidekick that answers curiosity questions grounded in what is happening on screen! *(Planned future episodes are archived in [FUTURE_EPISODES.md](file:///home/vijay/work/Antigravity/DeepForagers/FUTURE_EPISODES.md), and backend endpoints are documented in [API.md](file:///home/vijay/work/Antigravity/DeepForagers/API.md).)*

---

## 1. Prerequisites, Optional Gemini Key & Build / Test Commands

Requires **Node.js** (v20.6+ / v22+ recommended for `--env-file-if-exists`) and **npm** (no Python server needed — the unified Node.js server handles static assets and the Gemini API proxy on one port).

```bash
git clone https://github.com/keevee189/DeepForagers.git
cd DeepForagers
```

### Install Dependencies
```bash
npm install
```

### Enable Ask Gemini Sidekick (Optional)
DeepForagers works offline automatically if no API key is configured (hiding the **Ask Gemini** prompt bar cleanly). To enable live streaming answers powered by `gemini-4-hydrogen`:

```bash
cp .env.example .env
# Edit .env and set GEMINI_API_KEY=your_gemini_api_key_here
```

*(Optionally set `GEMINI_MODEL`, `GEMINI_FALLBACK_MODEL`, or `PORT` in `.env`; see [.env.example](file:///home/vijay/work/Antigravity/DeepForagers/.env.example). By default, DeepForagers targets `gemini-4-hydrogen` and automatically falls back cleanly to `gemini-3.5-flash-lite` if the primary model hits Free Tier `429`/`503` capacity limits. Never commit `.env`.)*

### Type-Check & Build TypeScript (`ts/` → `dist/` & `dist-server/`)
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
*(Runs `npm run build && node --env-file-if-exists=.env dist-server/server.js` on port `8123`.)*

### Option B: Run the Server in the Background
```bash
npm run build && node --env-file-if-exists=.env dist-server/server.js &
```

> **Using another port?** Run `PORT=8124 npm start` (or set `PORT=8124` in `.env`).

---

## 3. How to Stop the Server

- **If running in the foreground (Option A):**
  Press **`Ctrl + C`** in the terminal window.

- **If running in the background (Option B):**
  ```bash
  npm run stop
  ```
  *(Or `pkill -f 'dist-server/server.js'`.)*

- **Alternatively, stop by port number:**
  ```bash
  fuser -k 8123/tcp
  ```

---

## 4. How and Where to Access the App

Once the server is running, open your web browser and go to:

- **Default URL:** `http://localhost:8123/`
- **Health Endpoint:** `http://localhost:8123/api/health` (see [API.md](file:///home/vijay/work/Antigravity/DeepForagers/API.md) for full endpoint documentation)
- *(If you chose another port, e.g., `8124`, open `http://localhost:8124/`.)*

Choose your experience on the landing dock (**Polar Deep Divers** with diver + dive profile, or **Rare Ocean Episodes** like **Antarctic Brinicle** and **Black Smokers & Yeti Crabs**), then click **Begin Ocean Adventure**!

---

## 5. Keyboard Shortcuts & Controls

### Keyboard Shortcuts
| Key | Action |
| :--- | :--- |
| **`Space`** | Play / Pause the dive animation |
| **`S`** | Cycle animation speed (`1×` → `1.5×` → `2×`) |
| **`X`** | Toggle **X-Ray Physiology View** (`X-Ray` / `Exterior`) |
| **`M`** | Toggle ocean & sonar sound effects (`Audio` / `Muted`) |
| **`N`** | Toggle **Documentary Voiceover Narrator** (`Voice` / `Off`) |
| **`H`** | Toggle **Cinema Mode** (hide/show all HUD panels for an unobstructed ocean view) |
| **`G`** | Open / Close the **Polar Field Guide** |
| **`R`** | Start a **New Random Dive** immediately |
| **`E`** | Launch / Cycle **Rare Ocean Episodes** (**Antarctic Brinicle** / **Black Smokers & Yeti Crabs**) |
| **`D`** | **Cycle Diver** between **Sperm Whale**, **Elephant Seal**, **Weddell Seal**, and **Arctic Narwhal** |
| **`?`** | Open / Close the **Keyboard Shortcuts** popover |
| **`Esc`** | Close any open modal/popover/fact card, or exit Cinema Mode |

### Mouse / Touch Interactions
- **Click the hero diver, prey, or any sea creature** swimming on screen (highlighted on hover with a glowing aqua halo!) to open a **Fun Fact Card** (pausing automatically while you read, then resuming when closed) and log wildlife/prey in your Field Guide!
- **Ask Gemini Marine Guide (Bottom-Right Sidekick)**: When enabled, type a question right inside the **Fun Fact Card** or click **`3 quick ideas ->`** to open the docked **Gemini Marine Guide** drawer with a live procedural portrait, 3 curiosity-sparking starter chips, streaming answers grounded in current depth/pressure/temp telemetry, and stateful multi-turn follow-ups (`Esc` or `×` closes and resumes the dive).
- **Top Bar Buttons**: Play/Pause, Speed, X-Ray On/Off, Sound On/Off, Documentary Voice On/Off (`N`), and Field Guide.
- **Documentary Voiceover (Works Offline + Optional Gemini TTS Studio Upgrade)**: Narration plays immediately using your browser's warmest English voice with automatic ~8 dB SFX ducking and anti-queue pacing (auto-skips at `2×` speed). To upgrade to pre-generated studio Gemini TTS clips (`audio/narration/*.wav`), run `GEMINI_API_KEY="your-key" npm run generate:narration` (preview offline with `npm run generate:narration -- --dry-run`).
- **Bottom Story Dock**: Click **🎲 New Random Dive** anytime to jump into a fresh randomized trip.

---

## 6. Project Structure

```text
DeepForagers/
├── index.html            # App layout, HUD telemetry, fact popup & Gemini drawer
├── styles.css            # Ocean theme, glassmorphic UI, responsive layout
├── package.json          # Build, typecheck, test, start, and stop scripts
├── .env.example          # Optional GEMINI_API_KEY / GEMINI_MODEL / PORT template
├── tsconfig.json         # Strict browser TypeScript config (ts/ -> dist/)
├── tsconfig.server.json  # Strict Node.js server TypeScript config (ts/ -> dist-server/)
├── tsconfig.test.json    # TypeScript config for unit & server tests (tests/ -> dist-test/)
├── REQUIREMENTS.md       # Full scientific, ocean-depth, and animation specification
├── API.md                # Backend /api/health and SSE /api/chat API documentation
├── README.md             # Setup, build, test, server commands, and shortcuts
├── audio/                # Pre-generated Gemini TTS documentary narration (.wav)
├── ts/                   # TypeScript source files
│   ├── types.ts          # Shared interfaces, phase unions, and telemetry types
│   ├── icons.ts          # Crisp inline SVG icon & diver silhouette library
│   ├── data.ts           # Prey/wildlife catalogs, depth physics, and trip planner
│   ├── audio.ts          # Web Audio API synthesizer + master SFX ducking bus
│   ├── narrator.ts       # Documentary voiceover narrator & cue scheduler
│   ├── steering.ts       # Marine collision avoidance, orthogonal escape & hazard evasion
│   ├── episodes.ts       # Physics & 4-chapter state machines for Rare Ocean Episodes
│   ├── chatContext.ts    # Pure Gemini system prompt, starter chips, validation & rate limiter
│   ├── chatClient.ts     # Frontend SSE streaming client (/api/health & /api/chat)
│   ├── renderer.ts       # HTML5 Canvas ocean, creatures, episodes & entity portraits
│   ├── app.ts            # App controller, dive/episode orchestration, HUD & Gemini drawer
│   └── server.ts         # Unified Node.js static file & Gemini Interactions API proxy server
├── dist/                 # Compiled browser ES modules
├── dist-server/          # Compiled Node.js server output (gitignored)
└── tests/                # TypeScript test suite (node:test)
    ├── simulation.test.ts
    └── chat.test.ts
```
