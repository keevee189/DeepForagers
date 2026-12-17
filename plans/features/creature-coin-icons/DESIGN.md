# Feature Spec: Standalone High-Contrast Creature Coin Icons (`creature-coin-icons`)

> **How to use:** `Status: Implementation Ready`. Spec approved; do not modify production code until *"Start implementation"*. Keep in `plans/features/creature-coin-icons/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/features/shipped/creature-coin-icons/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-16 | "spec approved" — 77 tight-fit icons & preview.html signed off |
| 2a — Build & Polish | Pending | | |
| 2b — Checkpoint & Review | Pending | | Commit (`feat(creature-coin-icons): implemented`): |
| Archived | Pending | | |

- **Track:** `Track A — UI / Routing / State` *(SVG icon registry & coin rendering in chat UI; no simulation physics, 3D scene, or narration timeline changes)*
- **Governing standards (if Track B):** `N/A — Track A only`

---

## 1. Problem & Root Cause
- **Low contrast at coin size (`30px` inner circle):** `.gemini-qa-coin` currently renders `renderEntityPortrait()` (`ts/render/portrait.ts`), which draws each animal inside a `96×64` dark-ocean backdrop (`#0f446e → #041225`).
- Dark-toned animals like the Bull Sperm Whale blend into the dark ocean background when scaled down to a `30px` coin, making them hard to identify at a glance compared to Kame's crisp vector icon on the warm gold medallion (`.gemini-kame-medallion`).

---

## 2. Proposed Fix & Files Touched
- **Dedicated SVG Creature Icon Registry (`ts/creatureIcons.ts`):**
  - Create **77 unique**, clean, standalone, high-contrast vector SVG icons (animal silhouette/mark only — **no ocean scenery or dark backdrop**), using **1 icon per species** across all `PortraitTarget` entries (deduplicating the 6 species that appear in two catalogs: `whale`/`bull_sperm_whale_neighbor`, `seal`/`southern_elephant_seal`, `weddell`/wildlife `seal`, `penguin`/wildlife `penguin`, `antarctic_krill`/wildlife `krill`, `antarctic_lanternfish`/wildlife `lanternfish`):
    - **8 Divers** (`DIVER_ORDER` in `ts/divers.ts`)
    - **22 Prey** (`PREY_CATALOG` in `ts/data.ts`)
    - **23 net-new Wildlife** (`WILDLIFE_CATALOG` in `ts/data.ts` — 29 total minus 6 shared species)
    - **24 Episode Features** (`EPISODE_CATALOG` / `EpisodeFeatureId` in `ts/episodes.ts`)
  - Design each icon with a **tight-fit `viewBox`** (normalized around its bounding box + ~10% margin) and clear directional facing, so every silhouette fills the warm gold coin face (`#fff6df → #f6c458`, matching Kame's medallion style) at maximum readability without wasted yellow space. See [preview.html](./preview.html) for the approved 8-per-row icon map.
- **Coin Rendering (`ts/ui/chatHistoryUi.ts`, `styles.css`):**
  - Replace the `<canvas>` + `renderEntityPortrait()` inside `.gemini-qa-coin` with the standalone SVG icon (`creatureCoinSvg(target)`), keeping the `renderEntityPortrait()` scene thumbnail for the larger `48×48` drawer header (`#gemini-portrait`).
  - Keep `.gemini-qa-coin` (`36px` outer, `2px` `#c68419` border, warm gold gradient) and hover tooltip (`data-species-label`) unchanged.
- **Completeness Guard Test (`tests/creatureCoinIcons.test.ts`):**
  - Automated test asserting **100% coverage**: every diver in `DIVER_ORDER`, every prey in `PREY_CATALOG`, every creature in `WILDLIFE_CATALOG`, and every `EpisodeFeatureId` resolves to a valid, non-empty SVG icon (so future episodes/creatures cannot ship without a coin icon).

### Files to Modify
- `ts/creatureIcons.ts` *(new)* — 77 deduplicated standalone SVG icon definitions and `creatureCoinSvg(target: PortraitTarget): string`.
- `ts/ui/chatHistoryUi.ts` — Render `creatureCoinSvg(opts.subjectTarget)` inside `.gemini-qa-coin` instead of `<canvas>`.
- `styles.css` — Style `.gemini-qa-coin .creature-coin-svg` (`width: 30px; height: 30px;` centered inside the `36px` coin) and remove unused `.gemini-qa-coin-clip` / `.gemini-qa-coin-canvas` rules.
- `tests/creatureCoinIcons.test.ts` — Catalog completeness & valid-SVG assertions across all divers, prey, wildlife, and episode features.

---

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [ ] **Omitted vs. Explicit Inputs (Tri-State):** Unknown or legacy `subjectName` values without a resolved `PortraitTarget` continue to fall back cleanly to the monogram badge (`.gemini-qa-coin-fallback`) without throwing.
- [ ] **Idempotency & Re-Entry:** Re-rendering or restoring chat history produces identical deterministic SVG output with no canvas allocation overhead.
- [ ] **History & Focus Hygiene:** Pure visual swap inside `.gemini-qa-coin`; button `aria-label`, `data-species-label`, click handler, and focus restoration remain unchanged.
- [ ] **Panel-Swap Consistency:** `N/A — no panel transitions changed`

### Track B — Visual, Simulation & Standards Retrofit
- `N/A — Track A only (no canvas rendering, X-Ray, or narration timeline changes)`

---

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Live browser check (`1280×800` & `390×844`; verify Sperm Whale, Penguin, & wildlife coins) | | | |
| Local checkpoint commit (`feat(creature-coin-icons): implemented`) | | | Clean git tree before review |
| `/check-code <base-branch> plans/features/creature-coin-icons` | | | Reviewed sha; Must-Fix resolved and re-checked to `PASS`; deferred items |
| `/check-ui plans/features/creature-coin-icons <base-branch> <url>` | | | Fresh build; Must-Fix resolved and re-checked to `PASS` |
