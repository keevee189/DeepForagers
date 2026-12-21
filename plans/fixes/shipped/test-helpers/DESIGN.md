# Micro-Spec: Shared test helpers `repoRoot()` + `scanSources()` (`test-helpers`)
- **Status:** Implemented (archived 2026-12-21; Vijay: "verified archive it"; was Approved — Vijay, 2026-12-14: "fix spec approved for specs-2")
- **Suitability:** local-ok — one new test-only file, two one-line migrations, one table-driven self-test.
- **Track:** N/A (test tooling only; no shipped file changes)
- **Why:** 8 test files each copy `path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')`. On 2026-12-14 the local agent wrote `'..'` once instead of twice, so its source scan read `dist-test/` (no `.ts` files) and passed while checking nothing (fixed in `19cb474`). A shared helper removes both the guessing and that whole class of bug.

## Goal
Add `tests/helpers/repo.ts`, exporting:
```ts
/** Absolute repo root, correct when compiled to dist-test/tests/helpers/repo.js. */
export function repoRoot(): string;
/** Every file under `relDir` (repo-relative, recursive) whose name ends with `ext`; throws if none are found. */
export function listSources(relDir: string, ext?: string): string[];  // ext defaults to '.ts'
/** `file:line` for every line containing `needle` in listSources(relDir, ext); throws if no files were scanned. */
export function scanSources(relDir: string, needle: string | RegExp, ext?: string): string[];
```
`repoRoot()` resolves from the helper's own location: the compiled file is `dist-test/tests/helpers/repo.js`, so it goes **three** levels up. Check this by asserting that `package.json` exists at the result.

## Background & evidence
- The copies are in `tests/{narration,canvas-type-scale,hero-inspect-zoom,pwa,runtime-text,replay-pill-top,standards-sync,chat}.test.ts`, always line 7–41: `const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');`
- `tsconfig.test.json` includes `tests/**/*.ts`, so `tests/helpers/repo.ts` compiles. `npm test` runs only `dist-test/tests/*.test.js`, so the helper is never run as a test itself.

## Allowed files
1. New `tests/helpers/repo.ts`.
2. New `tests/test-helpers.test.ts`.
3. `tests/replay-pill-top.test.ts`: replace its `REPO_ROOT` constant and hand-written scan with `scanSources('ts/render/episodes', 'const pillY = 94;')`.
4. `tests/standards-sync.test.ts`: replace only its `REPO_ROOT` constant with `const REPO_ROOT = repoRoot();`, and drop the imports that are no longer used.
5. `plans/fixes/micro/README.md`: add the test skeleton below under a "Test skeleton" heading.

Leave the other 6 copies alone; later cards migrate them when they touch those files.

## Failing test first
`tests/test-helpers.test.ts`:
- `fs.existsSync(path.join(repoRoot(), 'package.json'))` and `fs.existsSync(path.join(repoRoot(), 'ts'))` are both true;
- `listSources('ts/render/episodes').length >= 5`;
- `scanSources('ts/render', 'export function replayPillTopY')` returns exactly one hit, which ends in `hudLayout.ts:<n>`;
- `assert.throws(() => listSources('no/such/dir'))` and `assert.throws(() => listSources('ts', '.nope'))`.

It fails today because the module doesn't exist. Record the failing run in your summary.

## Acceptance
```bash
npm run build:tests && node --test dist-test/tests/test-helpers.test.js dist-test/tests/replay-pill-top.test.js dist-test/tests/standards-sync.test.js
npm run typecheck && npm test
```
Test count = before + new tests (the replay-pill-top count stays at 5).

## Test skeleton (for the README)
```ts
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { repoRoot, scanSources } from './helpers/repo.js';
import { someExport } from '../ts/path/to/module.js';

describe('<card id>', () => {
  it('<behaviour>', () => {
    assert.equal(someExport(/* input */), /* expected */);
  });
  it('no copies left', () => {
    assert.deepEqual(scanSources('ts/render/episodes', '<needle>'), []);
  });
});
```

## Out of scope
Migrating the other 6 `REPO_ROOT` copies; any change under `ts/`.

## Stop-and-ask triggers
- `repoRoot()` needs anything other than three levels up from the compiled helper.
- `standards-sync.test.ts` uses `REPO_ROOT` in a way that `repoRoot()` can't replace one-for-one.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm test` | PASS (500 pass, 0 fail) | 2026-12-14 | |
| `/check-code 20261221 plans/fixes/micro/test-helpers` | PASS | 2026-12-21 | Reviewed `8891f2b` against `b1eb623` (`tests/helpers/repo.ts`, `test-helpers.test.ts`, migrated in `replay-pill-top.test.ts` & `standards-sync.test.ts`, skeleton in `README.md:232`); 20/20 targeted tests pass; Must-Fix: 0; deferred: none |
| `/check-ui` | N/A — test tooling only | | |
