# Codebase Readability Critique & Commenting Plan (`20261125_r_1_enable_code_comments`)

## Goal Description

Make the `DeepForagers` TypeScript codebase (`ts/*.ts`, 17,825 lines across 15 files) genuinely pleasant and easy for a human developer to read, navigate, and maintain by adding:
1. **Standardized File-Level Module Headers** explaining each file's role, coordinate/unit conventions, and dependencies.
2. **Logical Section Banners** inside large files (`app.ts`, `renderer.ts`, `data.ts`, `steering.ts`, `types.ts`, `server.ts`) so readers can scan files like chapters.
3. **Concise, High-Signal JSDoc Comments** on every function and method—explaining *intent*, *units* (`m`, `px`, `dt` in seconds), and *side effects* without noisy, redundant boilerplate.
4. **Zero Runtime Behavior Changes**: Strictly comments and documentation so all existing tests and features remain 100% intact.

---

## Readability Audit & Critique

An automated scan of all 15 files in `ts/` revealed why the codebase currently feels hard to read:

| File | Lines | Documented Functions | Coverage | Key Readability Gap |
| :--- | ---: | ---: | ---: | :--- |
| **[ts/app.ts](../ts/app.ts)** | 5,228 | **0 / 77** | **0%** | No file header, no section banners, 0 docstrings across the entire dive state machine, HUD, Gemini chat, and click handling. |
| **[ts/renderer.ts](../ts/renderer.ts)** | 5,100 | **16 / 50** | **32%** | 34 undocumented draw helpers; outdated 1-line header; painter's-order rendering stack and world-vs-screen coordinates aren't explained up front. |
| **[ts/server.ts](../ts/server.ts)** | 622 | **1 / 12** | **8%** | Security allowlist, SSE streaming proxy, and model fallback cooldowns lack clear function-level docs. |
| **[ts/chatClient.ts](../ts/chatClient.ts)** | 186 | **0 / 3** | **0%** | SSE frame parser and streaming fetch client have no function docstrings. |
| **[ts/sw.ts](../ts/sw.ts)** | 125 | **0 / 3** | **0%** | Offline caching strategy (network-first vs. cache-first & `/api/*` bypass) isn't documented at function level. |
| **[ts/hitHistory.ts](../ts/hitHistory.ts)** | 135 | **1 / 5** | **20%** | Ring-buffer sampling & swept-segment click forgiveness methods need concise docs. |
| **[ts/pwa.ts](../ts/pwa.ts)** | 97 | **1 / 3** | **33%** | Service worker registration & update reload flow need clear docs. |
| **[ts/narrator.ts](../ts/narrator.ts)** | 683 | **5 / 14** | **36%** | AudioBuffer playback, Web Speech fallback, and anti-queue interruption rules need method docs. |
| **[ts/chatContext.ts](../ts/chatContext.ts)** | 590 | **5 / 11** | **45%** | Speech chunking, font-size normalization, and rate-limiter helpers need concise docs. |
| **[ts/audio.ts](../ts/audio.ts)** | 434 | **12 / 24** | **50%** | Web Audio synthesis helpers and ducking gain bus need fuller method docs. |
| **[ts/steering.ts](../ts/steering.ts)** | 1,118 | **9 / 18** | **50%** | Multi-tier collision avoidance & orthogonal corridor evasion helpers need clear math/intent notes. |
| **[ts/episodes.ts](../ts/episodes.ts)** | 628 | **9 / 14** | **64%** | Episode state factories and chapter timing curves need consistent JSDoc. |
| **[ts/icons.ts](../ts/icons.ts)** | 117 | **1 / 2** | **50%** | Add JSDoc on `iconHtml()` and brief module header. |
| **[ts/data.ts](../ts/data.ts)** | 2,434 | **44 / 45** | **98%** | Strong function coverage; add a rich module header and clear section banners. |
| **[ts/types.ts](../ts/types.ts)** | 428 | — | — | Add module header + section banners grouping Dive State, Species, Episodes, and Effects interfaces. |
| **Total** | **17,825** | **104 / 281** | **37%** | |

### Summary of Core Human-Readability Issues
1. **No Bird's-Eye Architecture Map**: A new reader has no entry point explaining how the 15 files fit together (`data.ts` → `app.ts` → `renderer.ts` / `audio.ts` / `narrator.ts` / `server.ts`).
2. **Undocumented Monoliths (`app.ts` & `renderer.ts`)**: Together these two files are **10,328 lines (58% of the entire codebase)**, yet `app.ts` has 0% method documentation and no section dividers.
3. **Implicit Units & Coordinate Systems**: `depth` is in meters, `x` is in horizontal world pixels, `cx/cy` are CSS viewport pixels, and `dt` is clamped frame delta seconds—but these conventions are rarely stated in comments.
4. **Outdated File Headers**: Several files still say `"Deep Dive Antarctica"` from an early version instead of accurately describing their current multi-pole role.

---

## Commenting Standard Applied Across All 15 Files

```ts
/**
 * @fileoverview Short 2–3 sentence summary of what this module owns,
 * its coordinate/unit conventions, and how it fits into DeepForagers.
 */

// ==================== SECTION NAME ====================

/**
 * Concise description of what the function accomplishes and why.
 * Notes key units (e.g. depth in meters, dt in seconds) or state mutations.
 */
```

---

## Proposed Implementation Phases

### Tier 1 — Highest-Impact Monoliths (`ts/app.ts`, `ts/renderer.ts`)
- **`ts/app.ts`**:
  - Add a comprehensive `@fileoverview` header including the Dive State Machine flow (`IDLE → BREACHING → BREATHING → FLUKING → DESCENDING → HUNTING/REPOSITIONING/SLEEPING → ASCENDING → SURFACING → COMPLETE`).
  - Add logical section banners (`DOM Caching & Initialization`, `Event Listeners & Keyboard Shortcuts`, `Trip & Rare Episode Lifecycle`, `Interactive Hit-Testing, Fact Cards & Field Guide`, `Gemini Sidekick Drawer & Read Aloud`, `Main Loop & Phase State Machine`, `Wildlife, Effects & HUD Synchronization`).
  - Add concise JSDoc comments to all 77 methods and top-level helpers.
- **`ts/renderer.ts`**:
  - Upgrade the file header with the painter's-order render pipeline (Sky → Ice/Aurora → Water Column → Seafloor → Rare Episodes → Wildlife → Prey → Hero Diver + X-Ray → Particles → Vignette).
  - Add section banners (`Backdrop & Atmosphere`, `Hero Divers & X-Ray Physiology`, `Prey & Wildlife Sprites`, `Rare Ocean Episodes`, `Entity Portraits`).
  - Add concise JSDoc comments to all 34 currently undocumented methods.

### Tier 2 — Server, Streaming, PWA & Hit-History (`ts/server.ts`, `ts/chatClient.ts`, `ts/sw.ts`, `ts/pwa.ts`, `ts/hitHistory.ts`)
- **`ts/server.ts`**: Document all 11 undocumented helpers (JSON/SSE writers, IP extraction, error redaction, body-size guard, Gemini Interactions stream wrapper, Range-aware static file handler, CLI bootstrap).
- **`ts/chatClient.ts`**: Add module header and JSDoc for `fetchChatHealth`, `dispatchSseFrame`, and `streamChatQuestion`.
- **`ts/sw.ts` & `ts/pwa.ts`**: Document caching strategies (why `/api/*` is never cached, why `index.html` is network-first, and how background updates reload safely).
- **`ts/hitHistory.ts`**: Document all methods on `ClickTrailBuffer` and why screen-space trails handle both fast fish and camera scrolling.

### Tier 3 — Simulation, Audio, Narration, Steering, Data & Types (`ts/narrator.ts`, `ts/chatContext.ts`, `ts/audio.ts`, `ts/steering.ts`, `ts/episodes.ts`, `ts/icons.ts`, `ts/data.ts`, `ts/types.ts`)
- Upgrade all file headers to the consistent `@fileoverview` format.
- Add concise JSDoc comments to all remaining undocumented functions/methods across these 8 files so codebase function documentation rises from **37% → 100%**.
- Add logical section banners to `types.ts`, `data.ts`, and `steering.ts`.

### Optional Tier 4 — Repository Architecture Guide (`ARCHITECTURE.md`)
- Create a concise 1-page visual map (Mermaid diagram + module table + state machine overview) so any human contributor understands the entire project in under 2 minutes.

### Future Optional Refactor (Separate Branch)
- Splitting the two 5,000-line monoliths (`app.ts` and `renderer.ts`) into smaller feature modules (e.g., `renderer/creatures.ts`, `renderer/episodes.ts`, `app/geminiDrawer.ts`) can be done cleanly on a dedicated refactor branch once this pure-commenting pass is merged.

---

## Verification Plan

1. Re-run the comment-coverage audit script to confirm **100% file header coverage** and **100% function/method JSDoc coverage** across all 15 files in `ts/`.
2. Confirm via `git diff` that **zero executable code lines** were altered (comments & JSDoc only).
3. Run locally after pulling:
   ```bash
   npm run typecheck && npm test && npm run build
   ```
