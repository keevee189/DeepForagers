import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

interface FileSizeBudgetConfig {
  defaultCap: number;
  testCap: number;
  overrides: Record<string, number>;
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..', '..');
const TS_ROOT = path.join(REPO_ROOT, 'ts');
const TESTS_ROOT = path.join(REPO_ROOT, 'tests');
const BUDGET_PATH = path.join(REPO_ROOT, 'tests', 'fixtures', 'file-size-budget.json');

function collectTsFiles(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectTsFiles(full, out);
    } else if (entry.isFile() && entry.name.endsWith('.ts')) {
      out.push(full);
    }
  }
  return out;
}

function countLines(filePath: string): number {
  const text = fs.readFileSync(filePath, 'utf8');
  if (text.length === 0) return 0;
  const parts = text.split('\n');
  return text.endsWith('\n') ? parts.length - 1 : parts.length;
}

describe('File size budget (ts/**/*.ts, tests/**/*.ts)', () => {
  it('keeps every TypeScript source file within its line-count cap', () => {
    const config = JSON.parse(fs.readFileSync(BUDGET_PATH, 'utf8')) as FileSizeBudgetConfig;
    const files = collectTsFiles(TS_ROOT).sort();
    assert.ok(files.length > 0, 'Expected TypeScript files under ts/');

    const violations: string[] = [];
    for (const absPath of files) {
      const relPath = path.relative(REPO_ROOT, absPath).split(path.sep).join('/');
      const cap = config.overrides[relPath] ?? config.defaultCap;
      const lines = countLines(absPath);
      if (lines > cap) {
        violations.push(`${relPath}: ${lines} lines > cap ${cap}`);
      }
    }

    assert.deepEqual(violations, [], `File size budget exceeded:\n${violations.join('\n')}`);
  });

  it('keeps every TypeScript test file within its line-count cap', () => {
    const config = JSON.parse(fs.readFileSync(BUDGET_PATH, 'utf8')) as FileSizeBudgetConfig;
    assert.equal(config.testCap, 2000, 'Expected testCap to be 2000 lines');
    const files = collectTsFiles(TESTS_ROOT).sort();
    assert.ok(files.length > 0, 'Expected TypeScript files under tests/');

    const violations: string[] = [];
    for (const absPath of files) {
      const relPath = path.relative(REPO_ROOT, absPath).split(path.sep).join('/');
      const cap = config.overrides[relPath] ?? config.testCap;
      const lines = countLines(absPath);
      if (lines > cap) {
        violations.push(`${relPath}: ${lines} lines > cap ${cap}`);
      }
    }

    assert.deepEqual(violations, [], `Test file size budget exceeded:\n${violations.join('\n')}`);
  });

  it('has no stale override entries for missing files', () => {
    const config = JSON.parse(fs.readFileSync(BUDGET_PATH, 'utf8')) as FileSizeBudgetConfig;
    const missing = Object.keys(config.overrides).filter(
      (relPath) => !fs.existsSync(path.join(REPO_ROOT, relPath))
    );
    assert.deepEqual(missing, [], `Stale overrides in file-size-budget.json: ${missing.join(', ')}`);
  });
});
