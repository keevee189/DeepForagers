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
const STYLES_ROOT = path.join(REPO_ROOT, 'styles');
const BUDGET_PATH = path.join(REPO_ROOT, 'tests', 'fixtures', 'file-size-budget.json');

function collectFiles(dir: string, ext: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectFiles(full, ext, out);
    } else if (entry.isFile() && entry.name.endsWith(ext)) {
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

describe('File size budget (ts/**/*.ts, tests/**/*.ts, styles/**/*.css)', () => {
  it('keeps every TypeScript source file within its line-count cap', () => {
    const config = JSON.parse(fs.readFileSync(BUDGET_PATH, 'utf8')) as FileSizeBudgetConfig;
    const files = collectFiles(TS_ROOT, '.ts').sort();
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
    assert.equal(config.testCap, 1600, 'Expected testCap to be 1600 lines');
    const files = collectFiles(TESTS_ROOT, '.ts').sort();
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

  it('keeps every CSS stylesheet under styles/ within the default line-count cap', () => {
    const config = JSON.parse(fs.readFileSync(BUDGET_PATH, 'utf8')) as FileSizeBudgetConfig;
    const files = collectFiles(STYLES_ROOT, '.css').sort();
    assert.ok(files.length > 0, 'Expected CSS files under styles/');

    const violations: string[] = [];
    for (const absPath of files) {
      const relPath = path.relative(REPO_ROOT, absPath).split(path.sep).join('/');
      const cap = config.overrides[relPath] ?? config.defaultCap;
      const lines = countLines(absPath);
      if (lines > cap) {
        violations.push(`${relPath}: ${lines} lines > cap ${cap}`);
      }
    }

    assert.deepEqual(violations, [], `CSS file size budget exceeded:\n${violations.join('\n')}`);
  });

  it('has no stale override entries for missing files', () => {
    const config = JSON.parse(fs.readFileSync(BUDGET_PATH, 'utf8')) as FileSizeBudgetConfig;
    const missing = Object.keys(config.overrides).filter(
      (relPath) => !fs.existsSync(path.join(REPO_ROOT, relPath))
    );
    assert.deepEqual(missing, [], `Stale overrides in file-size-budget.json: ${missing.join(', ')}`);
  });
});
