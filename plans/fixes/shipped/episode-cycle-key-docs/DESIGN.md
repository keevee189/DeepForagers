# Micro-Spec: Drop the removed `E` key from the episode standard (`episode-cycle-key-docs`)
- **Status:** Implemented (2026-12-24), built and reviewed in [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md)
- **Suitability:** local-ok — three one-line doc edits plus one text test
- **Track:** A (UI / Routing / State)
- **Source:** `plans/features/shipped/story-panel-toggle/DESIGN.md` review, 2026-12-21. Vijay: "lets add it as a spec. seems like a good micro spec for me"
- **Player impact:** not a bug
- **Attached to:** `quick-fixes-20261224`

## Goal
Remove the retired `E` key from the required episode controls in the docs.

## Budget
| Item | Value |
| :--- | :--- |
| Goals | 1 |
| Files | `rules/standards/episode-platform-and-ux-spec.md`, `plans/episodes/DESIGN_TEMPLATE.md`, `tests/standards-sync.test.ts` |
| Read | `rules/standards/episode-platform-and-ux-spec.md:30-62`; `plans/episodes/DESIGN_TEMPLATE.md:174-182`; `tests/standards-sync.test.ts:1-36` |
| Write | ~15 lines |
| New test doubles | 0 |
| Open decisions | 0 |

## Background & evidence (line numbers checked 2026-12-21 at `112a403`)
`E` used to cycle experiences; commit `6e56756` removed it. `ts/app/keyboard.ts:368-388` now cycles episodes (or Hero Divers) with `ArrowLeft` / `ArrowRight`. Vijay asked for the arrows for testing, so they are not a required control (2026-12-21: "i asked for <- and -> options for testing.").
- `rules/standards/episode-platform-and-ux-spec.md:33` (§1.6): `` (Chapter Jumper), `1× / 1.5× / 2×` playback speed, and `E` (Episode cycling), plus live `` → `` (Chapter Jumper), and `1× / 1.5× / 2×` playback speed, plus live ``. At the end of the same bullet add: `` `←` / `→` switch episodes or divers as a testing shortcut, not a required control. ``
- `rules/standards/episode-platform-and-ux-spec.md:60` (Controls parity checkbox): delete `` `E`, ``.
- `plans/episodes/DESIGN_TEMPLATE.md:178` (Controls parity checkbox): delete `` `E`, ``.

## Allowed files
- `rules/standards/episode-platform-and-ux-spec.md`
- `plans/episodes/DESIGN_TEMPLATE.md`
- `tests/standards-sync.test.ts`

## Failing test first
Add one `it(...)` to the `Process & technical standards stay in sync` block in `tests/standards-sync.test.ts`, reusing its `standardsDir` and `templateMd`. Read the episode standard with `fs.readFileSync`, then assert:
- neither the standard nor `templateMd` includes the text `` `E` `` (today: 2 lines and 1 line);
- the standard includes `testing shortcut, not a required control` (today: missing).

## Acceptance
- `npm run test:one -- dist-test/tests/standards-sync.test.js`
- `npm run typecheck && npm test` (`npm run build` is denied to the local agent; `/check-fixes` runs it on the batch tip)

## Out of scope
- Any change under `ts/`, including limiting the arrow keys to `?test=true`.
- Archived specs under `plans/**/shipped/` that still mention `E`: they are history.

## Stop-and-ask triggers
- `` `E` `` appears on any other line of the two docs.
- The same test fails with the same error on 3 runs: stop, write `## Builder notes`, hand back.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-24 | 680 of 680, as part of [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md) |
| `/check-code 20261223` | PASS | 2026-12-24 | As part of [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md): reviewed 46c1fd8, fixes verified at 54fe401 |
| `/check-ui plans/fixes/quick-fixes-20261224 20261223 http://localhost:8124` | PASS | 2026-12-24 | As part of [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md): reviewed 46c1fd8, fixes verified at 0cd5a8c |
