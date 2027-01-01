# 🌊 Living Ocean Atlas — Interactive Marine Science Exhibit

**Living Ocean Atlas** is an interactive ocean science exhibit spanning Earth's marine extremes—from sunlit polar ice shelves down to abyssal volcanic vents and brine lakes—through two experiences: follow five deep-diving foraging heroes (**Bull Sperm Whale**, **Bull Southern Elephant Seal**, **Weddell Seal**, **Arctic Narwhal**, and **Emperor Penguin**) on multi-prey foraging or sleep dives with live X-Ray physiology, or watch **Deep-Sea Stories (Rare Ocean Episodes)**, including the underwater **Antarctic Brinicle** (*"Icicle of Death"* at `0–85 m`), **2,400 m Hydrothermal Black Smokers & Fluffy Yeti Crabs** (`380°C` non-boiling water at `241 atm`), **Glass-Domed Barreleye Fish**, **94 km/h Pelagic Thresher Shark Tail-Whips**, the **Blue Whale's Biggest Gulp on Earth**, the **Galápagos Marine Iguana** racing its own body-heat thermometer (and sneezing out salt!), and the **Swordfish** whose heated eyes give it "bullet-time" vision 500 m down, **Peacock Mantis Shrimp** cavitation punches on the Great Barrier Reef, and **Hanifaru Bay Reef Manta Rays** performing barrel-roll somersaults and zero-clog ricochet filtration, alongside discoverable species in your **Polar Field Guide** and a live **Ask Gemini Marine Guide** sidekick that answers curiosity questions grounded in what is happening on screen! *(See [ARCHITECTURE.md](ARCHITECTURE.md) for a module map, [plans/episodes/ideas.md](plans/episodes/ideas.md) for planned episodes, and [plans/API.md](plans/API.md) for backend endpoints.)*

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

### Enable Ask Kame Sidekick (Optional)
Living Ocean Atlas works offline automatically if no API key is configured (hiding the **Ask Kame** prompt bar cleanly). To enable live streaming answers powered by `gemini-4-hydrogen`:

```bash
cp .env.example .env
# Edit .env and set GEMINI_API_KEY=your_gemini_api_key_here
```

*(Optionally set `GEMINI_MODEL`, `GEMINI_FALLBACK_MODEL`, or `PORT` in `.env`; see [.env.example](.env.example). By default, Living Ocean Atlas targets `gemini-4-hydrogen` and automatically falls back cleanly to `gemini-3.5-flash-lite` if the primary model hits Free Tier `429`/`503` capacity limits. Never commit `.env`.)*

### Type-Check & Build TypeScript (`ts/` → `dist/` & `dist-server/`)
```bash
npm run typecheck
npm run build
```

### Run TypeScript Automated Tests (`tests/*.test.ts`)
```bash
# Essential suite (runs every build, bug run and /check-daily)
npm test

# Exhaustive suite (essential + single-bug tests in tests/exhaustive/, run weekly)
npm run test:exhaustive
# Or run one exhaustive test file:
npm run test:exhaustive -- tests/exhaustive/<file>.test.ts
```

### Run Automated UI Smoke Guard (`tests/ui/smoke.ui.ts`)
```bash
# One-time Chromium download per machine
npx playwright install chromium

# Essential headless Chromium smoke suite (tests/ui/smoke.ui.ts + tests/ui/update.ui.ts).
# Always run it whole: parts picked by name leave tests out.
# Exhaustive browser tests live in tests/exhaustive/ui/ and run with `npm run test:exhaustive`.
npm run test:ui
```

### Review On-Screen Text
```bash
# Accept a change to what any experience shows on screen (then read the diff of tests/fixtures/runtime-text.catalog.txt)
npm run update:text-catalog

# Write a text review for one episode or diver, checked against its DESIGN.md copy (Stage 2, before the checkpoint commit)
npm run text-review -- <episode-id> plans/episodes/<slug>
```

### Generate Documentary Narration Audio (Optional Gemini TTS)
Living Ocean Atlas uses the project-scoped custom Australian naturalist voice **`voice_n2e77lfd8ruo`** (`en-AU`) by default in [scripts/generate-narration.mjs](scripts/generate-narration.mjs), loads `.env` automatically (via `--env-file-if-exists=.env`), and spaces TTS requests (`--delay=5500`) to stay under free-tier RPM limits. Custom `voice_<id>` handles are **scoped to the `GEMINI_API_KEY` project that created them** and persist for **1 year of inactivity** (optionally override via `GEMINI_TTS_VOICE` / `GEMINI_TTS_LANGUAGE` in `.env`).

- **Generate / regenerate narration clips (`audio/narration/*.wav`) using the default voice (`voice_n2e77lfd8ruo`, `en-AU`):**
  ```bash
  # Uses voice_n2e77lfd8ruo + en-AU automatically
  npm run generate:narration

  # Equivalent explicit command
  npm run generate:narration -- --voice=voice_n2e77lfd8ruo --language=en-AU

  # Or skip clips that already exist (resume / add newly added cues only)
  npm run generate:narration -- --skip-existing

  # Preview cue text and output paths offline without calling Gemini TTS
  npm run generate:narration -- --dry-run
  ```
- **List your project's saved custom voices anytime:**
  ```bash
  set -a && source .env && set +a && gemini-api voices list --type='["prompted"]'
  ```
- **Create a replacement custom naturalist voice under your `.env` key (only needed if switching voices later):**
  ```bash
  set -a && source .env && set +a && \
  gemini-api voices create --store=true --output-format json --jq .id \
    --voice '{"type":"prompted","display_name":"DeepForagers Australian Naturalist","gender":"female","language_code":"en-AU","accent":"Australian","model":"gemini-3.8-flash-tts","prompted":{"input":"A warm, soothing female Australian marine biologist and wildlife documentary narrator with a relaxed, gentle, hushed timbre, quiet awe, and unhurried cadence."}}'
  ```

*(Note: make sure no global `GEMINI_API_KEY` / `GOOGLE_API_KEY` is exported in your shell that would shadow `.env`.)*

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

> **Using another port?** Run `PORT=9000 npm start` (or set `PORT=9000` in `.env`).
>
> **Agents:** run `PORT=<your port> node --env-file-if-exists=.env dist-server/server.js` on a free random port (opencode: `8125`; see `AGENTS.md` → Local Servers). `8123` is Vijay's. Review rows say whose server was used, and `tests/review-rows.test.ts` fails an active spec's filled review row that cites `:8123` without `per Vijay`.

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
- **Health Endpoint:** `http://localhost:8123/api/health` (see [plans/API.md](plans/API.md) for full endpoint documentation)
- *(If you chose another port, e.g., `9000`, open `http://localhost:9000/`.)*
- **Every finished feature, before it is in the daily branch:** `http://localhost:8124/` (kept up to date by Claude) or `http://localhost:8129/` (by Antigravity) or `http://localhost:8130/` (by Codex) or `http://localhost:8131/` (by Grok). They run all the time. `npm run stop` stops them too; the next run of an agent starts them again.

Pick an expedition on the landing page's **World Ocean Atlas** (or switch to **Depth**, an ocean cross-section that places every expedition by how deep it goes, or **Index**, the full list): click a marker or habitat cluster to open its preview card, then click **Launch Dive →** for a **Foraging Hero** or **Watch Story →** for a **Deep-Sea Story**!

---

## 5. Keyboard Shortcuts & Controls

### Keyboard Shortcuts
| Key | Action |
| :--- | :--- |
| **`Space`** | Play / Pause the dive animation |
| **`S`** | Cycle animation speed (`0.5×` → `1×` → `1.5×` → `2×`) |
| **`X`** | Toggle **X-Ray Physiology View** (`X-Ray` / `Exterior`) |
| **`M`** | Toggle ocean & sonar sound effects (`Audio` / `Muted`) |
| **`N`** | Toggle **Documentary Voiceover Narrator** (`Voice` / `Off`) |
| **`H`** | Toggle **Cinema Mode** (hide/show all HUD panels for an unobstructed ocean view) |
| **`B`** | Show / Hide the **Story Panel** (off by default on all screens; leaves the chapter circle bottom-left and Kame bottom-right) |
| **`F`** | Open the **Polar Field Guide** (from the far-right Explorer menu) |
| **`P`** | Open **Kame’s Ocean Field Passport** |
| **`K`** | **Ask Kame** · tap to chat, hold to start talking (when voice is unlocked in Settings) |
| **`Shift+K`** | Start / Stop **talking to Kame** right away, no holding (shows a short reminder if voice is not turned on in Settings) |
| **`Tab`** | Focus the **Gemini** prompt and cycle **`input` ↔ `Send`** (when open) |
| **`R`** | Replay active episode or launch a fresh dive |
| **`1`**–**`4`** | Jump directly to **Chapter 1–4** (Rare Episodes) or **Surface / Descent / Hunt\|Sleep / Ascent** (Hero Divers) |
| **`[`** / **`]`** | Step backward / forward one chapter or dive phase |
| **`,`** | Open **Settings & Controls** |
| **`?`** | Open the **Keyboard Shortcuts** popover |
| **`←`** **`→`** **`↑`** **`↓`** / **`Enter`** | Move the focus halo between **Expedition Atlas** markers (wrapping horizontally) or **Depth** icons (`←` `→` along a row, `↑` `↓` shallower or deeper) / open the focused cluster or launch the focused expedition |
| **`A`** / **`D`** / **`I`** | Switch to the **Atlas**, **Depth** or **Index** view (landing page) |
| **`V`** | Start **Episode Highlights** (Atlas landing page) |
| **`Q`** | Open **Quick Tour** (Atlas & live expeditions). Inside it, `Tab` to the video, then `Space` or `Enter` pauses and resumes |
| **`Esc`** | Close a small panel (**Settings**, **Shortcuts**, fact card, **Ask Kame** chat), shrink an open side card or close-up on a phone, stop an active voice Q&A answer, exit Cinema Mode, return from a live dive/episode to the **Global Expedition Atlas**, or unwind Atlas preview / cluster / search. While any modal is open, all app shortcuts do nothing; full-screen modals (**Passport**, **Field Guide**, **Episode Complete**, quiz, **Quick Tour**) also ignore `Esc` |

### Mouse / Touch Interactions
- **Click the hero diver, prey, or any sea creature** swimming on screen (highlighted on hover with a glowing aqua halo!) to open a **Fun Fact Card** (pausing automatically while you read, then resuming when closed) and log wildlife/prey in your Field Guide!
- **Kame Challenges**: Starting with your second expedition in a session, look for Kame’s coin near the top. Tap it to accept three quick exploration challenges. Open the coin again to see your progress, or visit **Kame’s Ocean Field Passport → Challenges** to resume one or see your micro-stamps. You can turn invitations off in **Settings → Kame Challenges**.
- **Ask Kame Marine Guide (Bottom-Right Story Dock)**: When enabled, tap **Kame** (or press `K`) to open **Ask Kame** (`#gemini-drawer`) with a live procedural portrait, 3 curiosity-sparking starter chips, streaming answers grounded in current depth/pressure/temp telemetry, **Read aloud** playback (prioritizing a warm UK English female voice), and stateful multi-turn follow-ups (`Esc` or `×` closes and resumes the dive). Kame remembers your last **50 questions** per experience locally on your device in IndexedDB (you can delete any Q&A pair, click **Start over**, or use **Settings › Clear all chats**; on Safari/iOS, WebKit may clear site storage after 7 days without a visit unless added to the Home Screen). When Voice Questions are unlocked in Settings (18+), **hold Kame** (or `K`) for `600 ms`—or tap the shared chat/card mic button—to enter **hands-free audio mode** for multi-turn spoken conversations with automatic end-of-speech detection and `5 s` silence auto-exit (up to 4 voice conversations per episode, capped at 5 turns / 3 min each; tap Kame, mic, `K`, or `Esc` to stop). Kame also grows through 4 green sea-turtle life stages (`hatchling` → `juvenile` → `adult` → `elder`) as you progress through chapters!
- **Top Left**: `←` goes back to the map. The icon of the story or dive opens its card from the map and pauses meanwhile (`Esc` closes it). Dives also have Typical, Deep, Sleep and Replay; on phones these are in one menu.
- **Top Bar Buttons**: Play/Pause, X-Ray On/Off (`X`), Story Panel On/Off (`B`, hidden on sideways phones), and Explorer menu (Field Guide, Passport, Share, Settings).
- **Install as a Desktop App (PWA & Offline Mode)**: Click **Install** in the top bar (or your browser's address-bar install icon in Chrome/Edge) to open Living Ocean Atlas in its own standalone desktop window (`display: "standalone"`). Local fonts (`fonts/`) and the ocean exhibit shell work offline cleanly, narration clips cache lazily on first playback, and **Ask Kame** re-enables automatically whenever you're online.
- **Documentary Voiceover (Works Offline + Optional Gemini TTS Studio Upgrade)**: Narration plays immediately using your browser's warmest English voice with automatic ~8 dB SFX ducking and anti-queue pacing (auto-skips at `2×` speed). See **Generate Documentary Narration Audio** in Section 1 above to create a custom voice or regenerate `audio/narration/*.wav` clips.
- **Live Captions (`CC`, on by default)**: Lives in **Settings → Audio & Voice** beside Documentary Voiceover. Strict either/or for the Story Dock body slot: when `CC` is ON it shows **only** the voiceover captions (two lines at a time, following the voice; the last lines stay until the next cue; Kame's numeric message counter hidden); when `CC` is OFF it shows the default static chapter summaries. Gemini's Dive Story Log always keeps the full static summaries for Q&A context. Runs silent timed captions when Commentary is off (freezing on pause, skipping at `2×`), and is disabled with **`Needs Story Panel`** while the Story Panel is off without losing your saved choice.
- **Expedition Mini-Globe ("Where on Earth?") & Shrinking HUD Panels**: Consistently docked on the **right side** across all experiences (top-right during Rare Ocean Episodes and directly beneath the Mission Card during Hero Diver dives) to show where on Earth each diver or episode takes place on an offline 3D orthographic globe—single-click the globe (or zoom pill) to toggle between **Zoomed Region** and **Full Earth (`1.00×`)**, and double-click or click **`↺`** to replay the fly-to animation from North America. On desktop and tablet (`≥ 769 × 601 px`), the HUD panels open big on launch and shrink together after 5 s of unpaused playback; click anywhere on a panel (outside inner controls) or use `Tab` + `Enter`/`Space` to toggle it open or shrunk without toggling Play/Pause.
- **Bottom Story Dock & Chapter Circle**: Displays the active chapter or dive phase, narrative beat, and turn-by-turn **Story Archive** button. On both **Hero Diver** expeditions and **Rare Ocean Episodes**, use the **Chapter Circle** (`#chapter-circle`: segmented ring with `N/4` plus large Previous/Next arrows, at the left of the Story Panel when on or bottom-left mirroring Kame when off) or press `1`–`4` / `[` `]` to step between phases or chapters.
- **Story Panel switch** (top-bar button right beside X-Ray, or `B`; off by default on all screens): turn it on to show the story text and live captions. When off, `#chapter-circle` sits bottom-left and Kame bottom-right; chapter titles appear to the right of the circle for a few seconds on chapter change, and hovering the circle or tapping/clicking its center ring shows the current title there. Phones and larger screens remember their own choices.
- **Cinema Mode (`H`)**: Hides all HUD panels for an unobstructed ocean view, leaving only a compact icon-only eye button in the top-right corner (`Show HUD · H` on hover) to restore the HUD.
- **Share Episode & Expressive URL Flags**: Open the **Explorer Menu** (`#btn-explorer-menu`) and click **Share Episode** to copy (or natively share on mobile) an exact snapshot link containing `chapter=1..4`, `xray=0|1`, `hud=0|1`, `commentary=0|1`, `audio=0|1`, and `speed=0.5|1|1.5|2`. Live toggles and chapter changes automatically mirror to the address bar via `history.replaceState`. Explicit `xray`, `commentary`, `audio`, and `speed` flags persist as last-viewed preferences; `hud=0` stays session-only (`Esc` restores the HUD). When a shared link explicitly requests `audio=1` or `commentary=1` (below `2×` speed) while browser audio is locked, a small bottom pill prompts a single tap to unlock playback.
- **Quick Tour (`Q` / Atlas Explorer Menu / Settings)**: A 6-slide onboarding carousel highlights the Atlas, X-Ray & Chapters, clickable sea life, Quizzes & Passport Stamps, Ask Kame voice Q&A, and Settings/Shortcuts. Auto-opens once on the first Atlas visit (suppressed under `?test=true`); replay anytime with **`Q`**, from the Atlas Explorer menu, or from **Settings → Quick Tour**.
- **Test Mode Clock (`?test=true` & `&t=<sec>`)**: Under `?test=true`, a single bottom-center pill shows the live chapter or step time to one decimal place alongside the system bar height (e.g. `ch 2 · 17.3 s · bar 0px`). Tap or click the pill to copy a `?test=true` link to that exact moment (for dives, the link opens the start of the step because prey and depth vary). Opening an episode link with `&chapter=2&t=17.3&test=true` pre-plays the last ~5 s silently and pauses right at that moment; without `?test=true`, `t` is ignored and normal URL updates never carry `t`.
- **Episode Highlights (`V` / `✦ Highlights`)**: On the Atlas landing page, press `V` or click **`✦ Highlights`** for an endless full-screen highlight reel of every episode and Hero Forager (no auto-idle start). A top-left editorial title identifies each clip (`HERO FORAGER` / `DEEP-SEA STORY`) and fades with transitions; a top-right **×** button, `Esc`, or Back returns you to the Atlas exactly as you left it. **On phones and tablets**, tap anywhere to pause the reel and choose **▶ Dive in**, **Keep watching** or **Exit reel** (it resumes by itself after 10 s).

---

## 6. Project Structure

```text
DeepForagers/
├── index.html            # App layout, PWA manifest/icons, HUD telemetry, fact popup & Gemini drawer
├── styles/               # Nine ordered sheets: local fonts, ocean theme, glassmorphic UI, responsive layout
├── manifest.webmanifest  # Standalone Desktop PWA manifest
├── package.json          # Build, typecheck, test, start, and stop scripts
├── .env.example          # Optional GEMINI_API_KEY / GEMINI_MODEL / PORT template
├── tsconfig.json         # Strict browser TypeScript config (ts/ -> dist/)
├── tsconfig.server.json  # Strict Node.js server TypeScript config (ts/ -> dist-server/)
├── tsconfig.sw.json      # Strict Service Worker TypeScript config (ts/sw.ts -> dist/sw.js)
├── tsconfig.test.json    # TypeScript config for unit & server tests (tests/ -> dist-test/)
├── REQUIREMENTS.md       # Full scientific, ocean-depth, PWA, and animation specification
├── README.md             # Setup, build, test, server commands, and shortcuts
├── ARCHITECTURE.md       # 1-page module map, state machine, and coordinate conventions
├── plans/                # API reference, episode roadmaps, and architecture review docs
│   ├── API.md            # Backend /api/health and SSE /api/chat API documentation
│   ├── episodes/
│   │   ├── ideas.md
│   │   ├── <slug>/ (DESIGN.md + preview.html)
│   │   └── shipped/
│   │       └── ideas.md
│   ├── Claude_code_review_feedback_1.md
│   └── Carbon_meta_critique_of_claude_code_feedback.md
├── icons/                # SVG, PNG, maskable, and Apple touch app icons
├── fonts/                # Locally bundled Outfit, Plus Jakarta Sans & Nunito .woff2 fonts
├── audio/                # Pre-generated Gemini TTS documentary narration (.wav)
├── ts/                   # TypeScript source files
│   ├── types.ts          # Shared interfaces, phase unions, and telemetry types
│   ├── content.ts        # Pure ocean zones, prey/wildlife catalogs, adaptations & narration scripts
│   ├── divers.ts         # Exhaustive DIVER_SPECS registry for all 5 hero divers
│   ├── icons.ts          # Crisp inline SVG icon & diver silhouette library
│   ├── data.ts           # Pure depth physics, bathymetry slope builder, and randomized trip planner
│   ├── audio.ts          # Web Audio API synthesizer + master SFX ducking bus
│   ├── narrator.ts       # Documentary voiceover narrator & cue scheduler
│   ├── steering.ts       # Marine collision avoidance, orthogonal escape & hazard evasion
│   ├── hitHistory.ts     # Smart click-trail forgiveness buffer for fast-moving sea life
│   ├── episodes.ts       # Physics & 4-chapter state machines for Rare Ocean Episodes
│   ├── atlasDepth.ts     # Depth view zones, depth-to-height scale, rows & grouping (pure)
│   ├── atlasMap.ts       # Equal-Earth landing-page Expedition Atlas projection, clustering & painter
│   ├── geoMap.ts         # 3D orthographic mini-globe math, offline continents & fly-to renderer
│   ├── simEngine.ts      # Pure headless stepSimulation dive & episode simulation engine
│   ├── chatContext.ts    # Pure Gemini system prompt, starter chips, validation & rate limiter
│   ├── chatClient.ts     # Frontend SSE streaming client (/api/health & /api/chat)
│   ├── pwa.ts            # Pure PWA cache naming & Service Worker route classifier
│   ├── sw.ts             # Service Worker entry (/sw.js -> dist/sw.js)
│   ├── renderer.ts       # HTML5 Canvas ocean backdrop, seafloor & entity hit-testing
│   ├── render/           # Modular canvas renderers (divers, table-driven creatures, episodes)
│   ├── ui/               # Extracted HUD telemetry & overlay/Gemini drawer controllers
│   ├── app.ts            # App controller, PWA lifecycle, canvas loop & event orchestration
│   └── server.ts         # Unified Node.js static asset & Gemini Interactions API proxy server
├── dist/                 # Compiled browser & Service Worker ES modules
├── dist-server/          # Compiled Node.js server output (gitignored)
└── tests/                # TypeScript test suite (node:test)
    ├── sim-*.test.ts
    ├── trajectory.test.ts
    ├── chat.test.ts
    └── pwa.test.ts
```
