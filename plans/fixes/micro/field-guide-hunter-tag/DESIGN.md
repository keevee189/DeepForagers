# Micro-Spec: Field Guide names the diver that really hunts a prey (`field-guide-hunter-tag`)
- **Status:** Implemented (pending /check-code) — built by opencode; Vijay, 2026-12-14: "pls commit" after review (no explicit "Fix spec approved" before the build)
- **Suitability:** local-ok — one pure function with table-driven tests and a one-line call-site swap.
- **Track:** A (UI) — text only, no state or routing change
- **Source:** [`plans/fixes/shipped/known-text-leaks/DESIGN.md`](../../shipped/known-text-leaks/DESIGN.md) §4 `/check-ui` row, deferred item (2).

## Goal
A prey card the active diver cannot catch says who does catch it (`Narwhal Only`), never a blanket `Whale Only`.

## Background & evidence
`renderFieldGuide` in `ts/ui/controllers.ts:2341-2361` builds `exclusiveTag`: any prey not in `getPreyCatalogForDiver(s.diver)` gets `<span class="specimen-tag">Whale Only</span>`. So, playing the Sperm Whale, Arctic cod (a narwhal prey) is tagged "Whale Only", which is false, and playing the narwhal, a Bluefin's Japanese anchovy is tagged "Whale Only" too.
Who hunts what is defined by `getPreyCatalogForDiver(diver)` in `ts/data.ts:671`. Short diver names are `DIVER_SPECS[d].shortLabel` in `ts/divers.ts` (`'Whale'`, `'Narwhal'`, `'Bluefin Tuna'`, …). `DiverSpecies` is in `ts/types.ts:7`.

## Allowed files
1. `ts/data.ts`: add next to `getPreyCatalogForDiver`:
   ```ts
   /** Field Guide tag for a prey the active diver cannot catch: '' if it can; else who can. */
   export function preyHunterTag(preyId: string, activeDiver: DiverSpecies): string
   ```
   Rules: return `''` when `activeDiver` hunts it. Otherwise collect the other divers (in `Object.keys(DIVER_SPECS)` order) whose `getPreyCatalogForDiver` contains it: 1 hunter → `` `${shortLabel} Only` ``; 2 → `` `${a} & ${b}` ``; 3 or more → `'Other Divers'`; 0 → `''`.
2. `ts/ui/controllers.ts` (`renderFieldGuide`, prey branch only): build `exclusiveTag` from `preyHunterTag(p.id, s.diver)`, emitting the `<span class="specimen-tag">…</span>` only when the tag is non-empty. Remove the now-unused `isAvailableForActive`/`activePrey` only if `noUnusedLocals` complains.
3. New test file `tests/field-guide-tag.test.ts`.

## Failing test first
`tests/field-guide-tag.test.ts` (imports from `../ts/data.js` and `../ts/content.js`):
- `preyHunterTag('arctic_cod', 'whale') === 'Narwhal Only'`
- `preyHunterTag('arctic_cod', 'narwhal') === ''`
- `preyHunterTag('japanese_anchovy', 'narwhal') === 'Bluefin Tuna Only'`
- For every diver and every `PREY_CATALOG` entry, the tag never equals `` `${DIVER_SPECS[active].shortLabel} Only` `` (a card never says only the active diver hunts what it can't hunt), and is `''` whenever the active diver's catalog contains the prey.

Fails today: `preyHunterTag` is not exported.

## Acceptance
```bash
npm run build:tests && node --test dist-test/tests/field-guide-tag.test.js
npm run typecheck && npm run build && npm test
```
If `tests/runtime-text.test.ts` reports new on-screen strings, run `npm run update:text-catalog` and include the catalog change; say so in the commit.

## Out of scope
Which diver hunts which prey (the sets in `getPreyCatalogForDiver`), the Neighbors tab, filter chips, CSS for `.specimen-tag`, prey descriptions.

## Stop-and-ask triggers
- Any prey has 0 hunters (the `''` rule hides a data gap; list them).
- The text catalog changes more than the new tag strings.
- A tag string is longer than ~18 characters and might wrap the card (report which).

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm test` | PASS | 2026-12-14 | 482/482 tests; new test 6/6; build not run (shared dist/ served on 8123) |
| `/check-code 20261214 plans/fixes/micro/field-guide-hunter-tag` | PASS | 2026-12-14 | Reviewed 5903d33 (fix 4c3bae1); Must-Fix: 0; deferred: two near-duplicate tests |
| `/check-ui plans/fixes/micro/field-guide-hunter-tag 20261214 http://localhost:8124/` | PASS | 2026-12-14 | Reviewed 5903d33 (built from 5903d33); bluefin and whale tags correct, no clipping at 390×844; Must-Fix: 0; deferred: none |
