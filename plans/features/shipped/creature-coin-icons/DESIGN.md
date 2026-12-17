# Feature Spec: High-Contrast Unified Creature Coin Icons (`creature-coin-icons`)

> **How to use:** `Status: Implementation Ready`. Spec approved; Phase 2a active. Keep in `plans/features/creature-coin-icons/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/features/shipped/creature-coin-icons/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-16 | "spec approved" — unified across drawer header, fact card, and chat coins |
| 2a — Build & Polish | Approved | 2026-12-16 | "2a approved." — unified `data.emoji` in ocean-blue white-rimmed badges |
| 2b — Checkpoint & Review | PASS | 2026-12-17 | Checkpoint `27b1e08`; `/check-code` PASS, `/check-ui` PASS |
| Archived | Implemented | 2026-12-17 | "VERIFIED, ARCHIVE THE FIX" — moved to `plans/features/shipped/creature-coin-icons/` |

- **Track:** `Track A — UI / Routing / State` *(emoji coin & header badge rendering in chat UI; no simulation physics, 3D scene, or narration timeline changes)*
- **Governing standards (if Track B):** `N/A — Track A only`

---

## 1. Problem & Root Cause
- **Low contrast & tiny framing at coin size:** `.gemini-qa-coin` rendered `renderEntityPortrait()` (`ts/render/portrait.ts`) with horizontal `3:1` side-profiles inside a `36px` circle, making dark-toned animals (e.g., Bull Sperm Whale) and small/long species hard to read.
- **Cross-surface consistency & visual grammar:** `#fact-popup` uses `#fact-emoji` (`data.emoji`, bold Noto Color Emoji like `🐋`, `🦭`, `🐧`, `🦈` inside an ocean-blue white-rimmed circle), whereas `#gemini-portrait` and `.gemini-qa-coin` used `renderEntityPortrait()` canvases. Meanwhile, gold (`#fff6df → #f6c458`) belongs exclusively to Kame (`.gemini-kame-medallion`, `.fact-kame-btn`).

---

## 2. Proposed Fix & Files Touched
- **Unified `data.emoji` Ocean-Blue Badges Across All 3 Surfaces (`index.html`, `ts/ui/controllers.ts`, `ts/ui/chatHistoryUi.ts`, `styles.css`):**
  - Use `data.emoji` as the single icon source across **`#fact-emoji`**, **`#gemini-portrait`** (drawer header), and **`.gemini-qa-coin`** (chat Q&A coins).
  - Style `.gemini-portrait-ring` and `.gemini-qa-coin` with a deep ocean-blue gradient (`linear-gradient(145deg, #0f4c75 0%, #072642 100%)`) and crisp white rim (`2px solid rgba(255, 255, 255, 0.92)`), matching `.fact-emoji` while keeping gold exclusively for Kame.
  - Size emojis generously (`1.35rem` inside `36px` coins, `1.55rem` / `1.9rem` inside `42px` / `52px` header rings) and preserve `.gemini-qa-coin-fallback` (white monogram initial) when a legacy/unknown `subjectName` has no resolved `subjectEmoji`.
- **Tests (`tests/animalCardKameLoop.test.ts`, `tests/creatureCoinIcons.test.ts`):**
  - Verify `.gemini-qa-coin` renders `.gemini-qa-coin-emoji` when `subjectEmoji` is provided, falls back cleanly when omitted, and every diver in `DIVER_ORDER` resolves to a non-empty `emoji`.

### Files to Modify
- `index.html` — Change `#gemini-portrait` from `<canvas>` to `<span id="gemini-portrait" class="gemini-portrait" aria-hidden="true">🐋</span>`.
- `ts/app.ts` & `ts/ui/controllers.ts` — Update `geminiPortrait` type to `HTMLElement`, set `this.dom.geminiPortrait.textContent = data.emoji`, and pass `subjectEmoji: resolvedFact?.emoji` into `buildUnifiedQaCardDom()`.
- `ts/ui/chatHistoryUi.ts` — Render `.gemini-qa-coin-emoji` (or `.gemini-qa-coin-fallback`) inside `.gemini-qa-coin` without `<canvas>` allocation.
- `styles.css` — Style `.gemini-portrait-ring` and `.gemini-qa-coin` with the ocean-blue white-rimmed badge theme, center `.gemini-portrait` and `.gemini-qa-coin-emoji`, and remove unused `.gemini-qa-coin-clip` / `.gemini-qa-coin-canvas` rules.
- `tests/animalCardKameLoop.test.ts` & `tests/creatureCoinIcons.test.ts` — Unit tests for emoji coin rendering and diver emoji coverage.

---

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** Unknown or legacy `subjectName` values without a resolved `subjectEmoji` fall back cleanly to `.gemini-qa-coin-fallback` without throwing.
- [x] **Idempotency & Re-Entry:** Re-rendering or restoring chat history produces identical deterministic DOM output with no canvas allocation overhead.
- [x] **History & Focus Hygiene:** Pure visual swap inside `.gemini-qa-coin` and `#gemini-portrait`; button `aria-label`, `data-species-label`, click handler, and focus restoration remain unchanged.
- [x] **Panel-Swap Consistency:** `N/A — no panel transitions changed`

### Track B — Visual, Simulation & Standards Retrofit
- `N/A — Track A only (no canvas rendering, X-Ray, or narration timeline changes)`

---

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-16 | 524/524 passing across 80 suites |
| Live browser check (`1280×800` & `390×844`; verify Sperm Whale, Penguin, & wildlife coins) | PASS | 2026-12-17 | Verified whale (`🐋`) & elephant seal (`🦭`) across header, coin, & fact card |
| Local checkpoint commit (`feat(creature-coin-icons): implemented`) | PASS | 2026-12-17 | `ae7a4a4` → `27b1e08` (clean git tree) |
| `/check-code ac66fe8 plans/features/creature-coin-icons` | PASS | 2026-12-17 | Reviewed ae7a4a4, fixes verified at 27b1e08; deferred: none |
| `/check-ui plans/features/creature-coin-icons ac66fe8 http://localhost:8123` | PASS | 2026-12-17 | Reviewed 27b1e08 (built from 27b1e08); Must-Fix: 0; deferred: none; blocked: T5 (rig-throttled rAF) |
