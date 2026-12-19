import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { repoRoot } from './helpers/repo.js';

/**
 * process-hardening #5: agents test on their own port (AGENTS.md → Local Servers).
 * A filled review/verification row (non-empty Result cell) in an active DESIGN.md
 * must not cite Vijay's `:8123` server unless it says `per Vijay`.
 */
export function findPort8123ReviewRows(markdown: string): string[] {
  const offenders: string[] = [];
  let inReviewSection = false;
  for (const line of markdown.split('\n')) {
    const heading = /^#{2,6}\s+(.*)$/.exec(line);
    if (heading) {
      inReviewSection = /review|verification/i.test(heading[1] ?? '');
      continue;
    }
    if (!inReviewSection || !line.trimStart().startsWith('|')) continue;
    const cells = line.split('|').slice(1, -1).map((c) => c.trim());
    if (cells.length < 2) continue;
    const result = cells[1] ?? '';
    if (result === '' || /^:?-{3,}:?$/.test(result) || /^result$/i.test(result)) continue;
    if (/:8123\b/.test(line) && !/per Vijay/i.test(line)) offenders.push(line.trim());
  }
  return offenders;
}

function activeDesignFiles(): string[] {
  const root = path.join(repoRoot(), 'plans');
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (entry.name === 'shipped' || entry.name === 'abandoned') continue;
        walk(path.join(dir, entry.name));
      } else if (entry.name === 'DESIGN.md') {
        out.push(path.join(dir, entry.name));
      }
    }
  };
  walk(root);
  return out;
}

describe('review rows use agent ports (process-hardening #5)', () => {
  const header = '## 4. Verification & Review Record\n| Check | Result | Date | Notes |\n| :--- | :--- | :--- | :--- |\n';

  it('flags a filled review row that cites :8123', () => {
    const md = `${header}| \`/check-ui x 20261218 http://localhost:8123\` | PASS | 2026-12-18 | ok |\n`;
    assert.equal(findPort8123ReviewRows(md).length, 1);
  });

  it('allows the same row when it says per Vijay', () => {
    const md = `${header}| \`/check-ui x 20261218 http://localhost:8123\` | PASS | 2026-12-18 | ran on :8123 per Vijay |\n`;
    assert.deepEqual(findPort8123ReviewRows(md), []);
  });

  it('ignores planned rows with an empty Result and rows outside review sections', () => {
    const md =
      `${header}| Live check on :8123 history | | | planned |\n` +
      '## Decision Log\n| 2026-12-18 | Ports | rows ran on `:8123` | why |\n';
    assert.deepEqual(findPort8123ReviewRows(md), []);
  });

  it('no active plans/**/DESIGN.md review row cites :8123 without "per Vijay"', () => {
    const files = activeDesignFiles();
    assert.ok(files.length > 0, 'expected active DESIGN.md files under plans/');
    const offenders = files.flatMap((f) =>
      findPort8123ReviewRows(fs.readFileSync(f, 'utf8')).map((row) => `${path.relative(repoRoot(), f)}: ${row}`)
    );
    assert.deepEqual(offenders, []);
  });
});
