#!/usr/bin/env node
// Runs the exhaustive test suite (essential tests + tests/exhaustive/), or a single exhaustive test file when named.
// Exhaustive tests are compiled with tsconfig.exhaustive.json into dist-exhaustive/ so an outdated test never breaks
// `npm run build` or `npm test`.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const arg = process.argv.slice(2).find((a) => a !== '--') ?? '';
const exhaustiveDir = path.join(root, 'tests/exhaustive');
const outDir = path.join(root, 'dist-exhaustive');

function findTests(dir, suffix) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...findTests(full, suffix));
    else if (entry.name.endsWith(suffix)) out.push(full);
  }
  return out.sort();
}

function run(cmd, args) {
  const r = spawnSync(cmd, args, { cwd: root, stdio: 'inherit' });
  return r.status ?? 1;
}

function toBuiltPath(file) {
  const rel = file
    .replace(/^dist-exhaustive\//, '')
    .replace(/^tests\/exhaustive\//, '')
    .replace(/\.ts$/, '.js');
  return path.join(outDir, 'tests/exhaustive', rel);
}

let failed = false;

if (arg) {
  const srcFiles = [...findTests(exhaustiveDir, '.test.ts'), ...findTests(exhaustiveDir, '.ui.ts')];
  if (!srcFiles.length) {
    console.error('No tests found in tests/exhaustive/.');
    process.exit(1);
  }
  fs.rmSync(outDir, { recursive: true, force: true });
  const buildStatus = run('npx', ['tsc', '-p', 'tsconfig.exhaustive.json']);
  if (buildStatus !== 0) process.exit(buildStatus);
  const built = toBuiltPath(arg);
  if (!fs.existsSync(built)) {
    console.error(`Exhaustive test not found: ${built}`);
    process.exit(1);
  }
  process.exit(run('node', ['--test', built]));
}

// No argument: run essential tests first, then exhaustive unit + ui tests.
if (run('npm', ['test']) !== 0) failed = true;

const unitSrc = findTests(exhaustiveDir, '.test.ts');
const uiSrc = findTests(path.join(exhaustiveDir, 'ui'), '.ui.ts');
if (!unitSrc.length && !uiSrc.length) {
  console.log('\nExhaustive: no additional tests in tests/exhaustive/ yet.');
  process.exit(failed ? 1 : 0);
}

console.log(`\nExhaustive: compiling ${unitSrc.length} unit and ${uiSrc.length} UI test file(s)...`);
fs.rmSync(outDir, { recursive: true, force: true });
const buildStatus = run('npx', ['tsc', '-p', 'tsconfig.exhaustive.json']);
if (buildStatus !== 0) {
  console.error('Exhaustive compile failed (see errors above). Essential tests are unaffected.');
  process.exit(1);
}

const builtUnit = findTests(path.join(outDir, 'tests/exhaustive'), '.test.js');
const builtUi = findTests(path.join(outDir, 'tests/exhaustive/ui'), '.ui.js');
if (builtUnit.length && run('node', ['--test', ...builtUnit]) !== 0) failed = true;
if (builtUi.length && run('node', ['--test', '--test-concurrency=2', ...builtUi]) !== 0) failed = true;

process.exit(failed ? 1 : 0);
