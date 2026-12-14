import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

const ALLOWED_SIZES = new Set(['9.5', '10', '10.5', '11', '11.5', '12', '12.5', '13', '30']);
const FONT_REGEX = /\.font\s*=\s*(['"])([^'"\n]*?)\1/g;

function walkTs(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkTs(full));
    } else if (entry.name.endsWith('.ts')) {
      results.push(full);
    }
  }
  return results;
}

describe('Canvas font sizes stay on the type scale', () => {
  it('flags new off-scale sizes not in baseline', () => {
    const baselinePath = path.join(REPO_ROOT, 'tests', 'fixtures', 'canvas-font-baseline.json');
    const baseline: Record<string, Record<string, number>> = fs.existsSync(baselinePath)
      ? JSON.parse(fs.readFileSync(baselinePath, 'utf8'))
      : {};

    const tsFiles = walkTs(path.join(REPO_ROOT, 'ts'));
    const fileSizes = new Map<string, Map<string, number>>();
    let totalSites = 0;

    for (const file of tsFiles) {
      const rel = path.relative(REPO_ROOT, file);
      const content = fs.readFileSync(file, 'utf8');
      const matches = [...content.matchAll(FONT_REGEX)];
      totalSites += matches.length;

      for (const m of matches) {
        const sizeMatch = m[2].match(/(\d+(?:\.\d+)?)px/);
        if (!sizeMatch) continue;
        const sizeStr = sizeMatch[1] + 'px';
        if (!fileSizes.has(rel)) fileSizes.set(rel, new Map());
        const map = fileSizes.get(rel)!;
        map.set(sizeStr, (map.get(sizeStr) ?? 0) + 1);
      }
    }

    assert.ok(
      totalSites >= 50,
      `expected at least 50 literal canvas font sites, found ${totalSites}`,
    );

    const violations: string[] = [];
    for (const [file, map] of fileSizes) {
      for (const [size, count] of map) {
        const num = parseFloat(size);
        const sizeNum = size.replace('px', '');
        if (ALLOWED_SIZES.has(sizeNum) || (num === 30)) continue;
        const allowed = baseline[file]?.[size] ?? 0;
        if (count <= allowed) continue;
        violations.push(`${file}: ${size} ×${count} (baseline allows ${allowed})`);
      }
    }

    assert.equal(
      violations.length,
      0,
      `off-scale canvas font sizes found:\n${violations.join('\n')}`,
    );
  });

  it('shrinks baseline: every baseline entry still has count >= 1', () => {
    const baselinePath = path.join(REPO_ROOT, 'tests', 'fixtures', 'canvas-font-baseline.json');
    assert.ok(fs.existsSync(baselinePath), 'canvas-font-baseline.json must exist');
    const baseline: Record<string, Record<string, number>> = JSON.parse(
      fs.readFileSync(baselinePath, 'utf8'),
    );

    const tsFiles = walkTs(path.join(REPO_ROOT, 'ts'));
    const fileSizes = new Map<string, Map<string, number>>();

    for (const file of tsFiles) {
      const rel = path.relative(REPO_ROOT, file);
      const content = fs.readFileSync(file, 'utf8');
      for (const m of content.matchAll(FONT_REGEX)) {
        const sizeMatch = m[2].match(/(\d+(?:\.\d+)?)px/);
        if (!sizeMatch) continue;
        const sizeStr = sizeMatch[1] + 'px';
        if (!fileSizes.has(rel)) fileSizes.set(rel, new Map());
        const map = fileSizes.get(rel)!;
        map.set(sizeStr, (map.get(sizeStr) ?? 0) + 1);
      }
    }

    const stale: string[] = [];
    for (const [file, sizes] of Object.entries(baseline)) {
      for (const [size, expectedCount] of Object.entries(sizes)) {
        const actual = fileSizes.get(file)?.get(size) ?? 0;
        if (actual < 1) {
          stale.push(`${file}: ${size} (expected ${expectedCount}, found ${actual})`);
        }
      }
    }

    assert.equal(
      stale.length,
      0,
      `baseline entries with no remaining instances (fix must be removed):\n${stale.join('\n')}`,
    );
  });
});
