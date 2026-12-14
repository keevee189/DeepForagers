import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** Absolute repo root, correct when compiled to `dist-test/tests/helpers/repo.js`. */
export function repoRoot(): string {
  return path.resolve(__dirname, '..', '..', '..');
}

/** Every file under `relDir` (repo-relative, recursive) whose name ends with `ext`; throws if none are found. */
export function listSources(relDir: string, ext = '.ts'): string[] {
  const absDir = path.join(repoRoot(), relDir);
  if (!fs.existsSync(absDir)) {
    throw new Error(`listSources: directory not found: ${absDir}`);
  }
  const results: string[] = [];
  function walk(dir: string) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.name.endsWith(ext)) {
        results.push(full);
      }
    }
  }
  walk(absDir);
  if (results.length === 0) {
    throw new Error(`listSources: no ${ext} files found in ${relDir}`);
  }
  return results;
}

/** `file:line` for every line containing `needle` in listSources(relDir, ext); throws if no files were scanned. */
export function scanSources(
  relDir: string,
  needle: string | RegExp,
  ext = '.ts',
): string[] {
  const files = listSources(relDir, ext);
  const hits: string[] = [];
  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    const lines = content.split('\n');
    lines.forEach((line, idx) => {
      if (needle instanceof RegExp) {
        if (needle.test(line)) hits.push(`${file}:${idx + 1}`);
      } else if (line.includes(needle)) {
        hits.push(`${file}:${idx + 1}`);
      }
    });
  }
  return hits;
}
