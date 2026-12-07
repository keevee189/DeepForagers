/**
 * `npm run text-review -- <episode-id | diver-id> <design-folder> [<out-file>]`
 *
 * Writes `<design-folder>/text-review.md` (or `<out-file>`): every line the experience shows, from the running
 * code, checked against the copy planned in `<design-folder>/DESIGN.md` (`plans/fixed/text-review-gates`).
 * Run in Stage 2 after typecheck, build and tests pass, before the checkpoint commit.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { DIVER_ORDER } from '../../ts/divers.js';
import { EPISODE_CATALOG } from '../../ts/episodes.js';
import type { DiverSpecies, RareEpisodeId } from '../../ts/types.js';
import { collectAll } from '../fixtures/runtime-text-collect.js';
import { KNOWN_LEAKS, experienceId } from '../fixtures/text-guard.js';
import { buildTextReview, parsePlannedCopy } from '../fixtures/text-review.js';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const [id, folderArg, outArg] = process.argv.slice(2);

function fail(msg: string): never {
  console.error(`text-review: ${msg}\nUsage: npm run text-review -- <episode-id | diver-id> <design-folder> [<out-file>]`);
  process.exit(1);
}

if (!id || !folderArg) fail('missing arguments');
const exp = id in EPISODE_CATALOG
  ? experienceId('episode', id as RareEpisodeId)
  : (DIVER_ORDER as readonly string[]).includes(id)
    ? experienceId('diver', id as DiverSpecies)
    : fail(`unknown episode or diver id "${id}"`);
const folder = path.resolve(REPO_ROOT, folderArg);
const designFile = path.join(folder, 'DESIGN.md');
if (!fs.existsSync(designFile)) fail(`no DESIGN.md in ${folder}`);
const outFile = outArg ? path.resolve(REPO_ROOT, outArg) : path.join(folder, 'text-review.md');

const review = buildTextReview(
  exp,
  collectAll(),
  parsePlannedCopy(fs.readFileSync(designFile, 'utf8')),
  KNOWN_LEAKS.filter((l) => l.startsWith(`${exp} |`)),
  path.relative(path.dirname(outFile), designFile).split(path.sep).join('/')
);
fs.writeFileSync(outFile, review.markdown);
console.log(
  `text-review: wrote ${path.relative(REPO_ROOT, outFile)} (✓ ${review.matched}, NEW ${review.fresh}, MISSING ${review.missing})`
);
