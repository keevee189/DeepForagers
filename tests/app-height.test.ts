import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { repoRoot } from './helpers/repo.js';

describe('App height uses actual visible viewport instead of 100vh', () => {
  it('leaves no 100vh declarations in styles/', () => {
    const stylesDir = join(repoRoot(), 'styles');
    const files = readdirSync(stylesDir).filter((f) => f.endsWith('.css'));
    const hits: string[] = [];
    for (const file of files) {
      const lines = readFileSync(join(stylesDir, file), 'utf8').split('\n');
      lines.forEach((line, idx) => {
        if (/100vh\b/.test(line)) {
          hits.push(`${file}:${idx + 1}: ${line.trim()}`);
        }
      });
    }
    assert.deepEqual(hits, [], `Found 100vh in styles/:\n${hits.join('\n')}`);
  });

  it('#app uses position: fixed; inset: 0 with no vh or dvh height', () => {
    const css = readFileSync(join(repoRoot(), 'styles/01-base-shell.css'), 'utf8');
    const match = css.match(/#app\s*\{([^}]*)\}/);
    assert.ok(match, '#app rule not found in styles/01-base-shell.css');
    const body = match[1]!;
    assert.match(body, /position\s*:\s*fixed\b/);
    assert.match(body, /inset\s*:\s*0\b/);
    assert.doesNotMatch(body, /height\s*:[^;]*d?vh\b/);
  });
});
