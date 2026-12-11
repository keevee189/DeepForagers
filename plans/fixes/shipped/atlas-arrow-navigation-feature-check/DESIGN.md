# Fix Spec: Atlas Arrow-Navigation Feature-Check Findings (`atlas-arrow-navigation-feature-check`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/fixes/<id>/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-08 | "fix spec approved" |
| Implemented | Done | 2026-12-08 | Commit (`fix(atlas-arrow-navigation-feature-check): implemented`): `6d244c8` |
| Archived | Done | 2026-12-08 | "verified , archive the fix" |

- **Track:** `Track A — UI / Routing / State`

## 1. Problem & Root Cause
The `/check-feature` review (`5b78e79`, [report.md](../../../code_reviews/20261208_atlas-arrow-navigation_feature_check/report.md)) passed with 0 Must-Fix findings, but surfaced 3 Should-Fix findings (**S1–S3**) and 3 spec corrections (**S-A–S-C**):
1. **S1 — Unbounded half-plane fallback (`ts/atlasMap.ts:1394-1405`):**
   - `findNextAtlasTarget` falls back to `halfPlane` (`along > 1`, with `perp` unbounded) whenever `cone` (`perp <= 1.15 * along`) is empty.
   - On `ArrowUp`/`ArrowDown`, this lets focus jump almost straight sideways (e.g., Bluefin Tuna → Electric Ray: `10 px` up, `264 px` left; Antarctic Peninsula → Ross Sea: `15 px` down, `326 px` right) instead of stopping at the edge.
   - On `ArrowLeft`/`ArrowRight`, an unbounded `halfPlane` also blocks horizontal globe wrapping (`wrapped` at `ts/atlasMap.ts:1406` only runs when `cone ?? halfPlane` is `null`).
2. **S2 — Documentation drift (`README.md`, `REQUIREMENTS.md`):**
   - `README.md` (Keyboard Shortcuts table) and `REQUIREMENTS.md` (Atlas section) do not document the Atlas `←`/`→`/`↑`/`↓` navigation, `Enter` activation, or `.is-focused` halo.
3. **S3 — Missing UI smoke coverage (`tests/ui/smoke.ui.ts`):**
   - `tests/atlasMap.test.ts` tests pure math only; `ExpeditionAtlasController` keyboard state paths (initial `.is-focused`, `ArrowRight` opening preview card, `Enter` zooming into a cluster, `Escape` restoring focus to that cluster orb, and list-view guard) have no UI smoke check.
4. **S-A, S-B, S-C — Spec corrections (`plans/product-features/shipped/atlas-arrow-navigation/DESIGN.md`):**
   - **S-A:** Clarify "viewport center" → "center of the Atlas map panel", and note that on `390×844` phones the initial halo is visible once the map is scrolled into view (N1).
   - **S-B:** Replace the `Wait: …` drafting note in §2.1 with the shipped cone/bounded-fallback/wrap rule.
   - **S-C:** Add a Decision Log to `plans/product-features/shipped/atlas-arrow-navigation/DESIGN.md`.

*(Out of scope: **N1** is handled by **S-A** with no code change; **N2** — remembering last launched pin across Back — is skipped to avoid unnecessary history/state complexity.)*

## 2. Proposed Fix & Files Touched
1. **Cap the half-plane fallback (`ts/atlasMap.ts`):**
   - In `findNextAtlasTarget` (`ts/atlasMap.ts:1394-1405`), cap `halfPlane` to `perp <= 2.5 * along` (approx ±68°, vs. the primary cone `perp <= 1.15 * along` at ±49°) for all 4 directions (`up`, `down`, `left`, `right`).
   - Rationale: prevents extreme sideways teleports like `10 px` up / `264 px` left (`26.4:1`) on `ArrowUp`/`ArrowDown`, unblocks horizontal globe wrapping on `ArrowLeft`/`ArrowRight` when only far-vertical markers exist ahead, and still allows reaching moderately diagonal pins inside sparse clusters.
2. **Add regression unit tests (`tests/atlasMap.test.ts`):**
   - Add a case with the Bluefin → Electric Ray geometry (`↑` from `{x: 937, y: 471}` with only `{x: 673, y: 461}` above returns `'current'` instead of jumping sideways), plus a `→` wrap case where a steep vertical outlier ahead does not block horizontal wrapping.
3. **Update docs (`README.md`, `REQUIREMENTS.md`):**
   - `README.md`: add `←` `→` `↑` `↓` / `Enter` row to the Keyboard Shortcuts table.
   - `REQUIREMENTS.md`: add one sentence in the Atlas bullet describing arrow-key navigation, `Enter` cluster/pin activation, `Esc` cluster focus restore, and the `.is-focused` halo.
4. **Add UI smoke contract (`tests/ui/smoke.ui.ts`):**
   - Add a compact `[interaction] Atlas arrow navigation, cluster Enter/Esc focus restore, and list-view guard` check: load `/`, assert 1 `.is-focused` marker, press `ArrowRight` and verify preview card opens and focus moves, `Enter` on a cluster orb (focusing a cluster via arrow/click if needed), `Escape` to step out and assert the same cluster orb retains `.is-focused`, plus an arrow press in list view leaving `.is-focused` unchanged.
5. **Apply approved spec corrections (`plans/product-features/shipped/atlas-arrow-navigation/DESIGN.md`):**
   - Apply **S-A**, **S-B**, and **S-C** cleanly.

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** No route/URL parameters or optional flags are added or altered.
- [x] **Idempotency & Re-Entry:** `Escape` cluster-exit focus restore and list-view arrow-key guard are explicitly verified by the new `smoke.ui.ts` contract.
- [x] **History & Focus Hygiene:** No new history entries are pushed; `smoke.ui.ts` verifies keyboard navigation and `Enter`/`Escape` round-trips without console/page errors.

### Track B — Visual, Simulation & Standards Retrofit
- `N/A — Track A fix (pure spatial scoring, docs, smoke test, and DESIGN.md cleanup); no canvas rendering, X-Ray, or audio code is modified.`

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-08 | 383/383 tests pass (58 suites, 0 failed) |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | PASS | 2026-12-08 | `npm run test:ui`: 42/42 checks pass (`UI_SMOKE_SUMMARY` score 0, 0 failed), including `atlas-arrow-navigation` |
| Local checkpoint commit (`fix(atlas-arrow-navigation-feature-check): implemented`) | PASS | 2026-12-08 | `6d244c8` (clean git tree before review) |
| `/check-code 20261208 plans/fixes/atlas-arrow-navigation-feature-check` | PASS | 2026-12-08 | Reviewed `6d244c8`; Must-Fix: 0; deferred: none |
| `/check-ui plans/fixes/atlas-arrow-navigation-feature-check 20261208 http://127.0.0.1:8123` | PASS | 2026-12-08 | Reviewed `6d244c8` (built from `6d244c8`); Must-Fix: 0 (`1280×800` & `390×844`, 0 console/network errors); deferred: none |
