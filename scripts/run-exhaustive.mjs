#!/usr/bin/env node
// Runs the exhaustive test suite (essential tests + tests/exhaustive/), or a single exhaustive test file when named.
// Exhaustive tests are compiled with tsconfig.exhaustive.json into dist-exhaustive/ so an outdated test never breaks
// `npm run build` or `npm test`.
//
// If one exhaustive test fails to compile, the other exhaustive tests still compile and run:
// - single named test: exits red only if the named test fails to compile or fails to run
// - full run: runs every compilable test, lists every file that failed to compile, and exits red
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = process.cwd();
const rawArgs = process.argv.slice(2).filter((a) => a !== '--');
const unitOnly = rawArgs.includes('--unit-only');
const arg = rawArgs.find((a) => a !== '--unit-only') ?? '';
const exhaustiveDir = path.join(root, 'tests/exhaustive');
const outDir = path.join(root, 'dist-exhaustive');
const baseConfig = JSON.parse(fs.readFileSync(path.join(root, 'tsconfig.exhaustive.json'), 'utf8'));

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

function relFromRoot(file) {
  return path.relative(root, file).replace(/\\/g, '/');
}

function normalizeArg(raw) {
  const stripped = raw
    .replace(/^dist-exhaustive\//, '')
    .replace(/\.js$/, '.ts');
  if (stripped.startsWith('tests/exhaustive/')) return path.join(root, stripped);
  return path.join(exhaustiveDir, stripped);
}

function toBuiltPath(srcAbs) {
  const rel = path.relative(root, srcAbs).replace(/\.ts$/, '.js');
  return path.join(outDir, rel);
}

// Compile one exhaustive test file in isolation using a temporary tsconfig in os.tmpdir().
function compileOne(srcAbs) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'exh-tsc-'));
  const tmpCfg = path.join(tmpDir, 'tsconfig.json');
  try {
    const cfg = {
      compilerOptions: {
        ...baseConfig.compilerOptions,
        rootDir: root,
        outDir,
        typeRoots: [path.join(root, 'node_modules/@types')],
      },
      files: [srcAbs],
    };
    fs.writeFileSync(tmpCfg, JSON.stringify(cfg, null, 2));
    const r = spawnSync('npx', ['tsc', '-p', tmpCfg], { cwd: root, encoding: 'utf8' });
    return { ok: r.status === 0, output: `${r.stdout ?? ''}${r.stderr ?? ''}`.trim() };
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

let failed = false;

if (arg) {
  const srcAbs = normalizeArg(arg);
  if (!fs.existsSync(srcAbs)) {
    console.error(`Exhaustive test not found: ${relFromRoot(srcAbs)}`);
    process.exit(1);
  }
  fs.rmSync(outDir, { recursive: true, force: true });
  const c = compileOne(srcAbs);
  if (!c.ok) {
    console.error(`Exhaustive compile failed for ${relFromRoot(srcAbs)}:\n${c.output}`);
    process.exit(1);
  }
  const built = toBuiltPath(srcAbs);
  process.exit(run('node', ['--test', built]));
}

// Full run: essential tests first (unless --unit-only), then each exhaustive test file independently.
if (!unitOnly && run('npm', ['test']) !== 0) failed = true;

const unitSrc = findTests(exhaustiveDir, '.test.ts');
const uiSrc = unitOnly ? [] : findTests(path.join(exhaustiveDir, 'ui'), '.ui.ts');
const allSrc = [...unitSrc, ...uiSrc];
if (!allSrc.length) {
  console.log('\nExhaustive: no additional tests in tests/exhaustive/ yet.');
  process.exit(failed ? 1 : 0);
}

console.log(`\nExhaustive: compiling ${unitSrc.length} unit and ${uiSrc.length} UI test file(s)...`);
fs.rmSync(outDir, { recursive: true, force: true });

const broken = [];
const builtUnit = [];
const builtUi = [];

for (const src of unitSrc) {
  const c = compileOne(src);
  if (!c.ok) {
    broken.push({ file: relFromRoot(src), output: c.output });
  } else {
    builtUnit.push(toBuiltPath(src));
  }
}
for (const src of uiSrc) {
  const c = compileOne(src);
  if (!c.ok) {
    broken.push({ file: relFromRoot(src), output: c.output });
  } else {
    builtUi.push(toBuiltPath(src));
  }
}

if (builtUnit.length && run('node', ['--test', ...builtUnit]) !== 0) failed = true;
if (builtUi.length && run('node', ['--test', '--test-concurrency=2', ...builtUi]) !== 0) failed = true;

if (broken.length) {
  failed = true;
  console.error(`\nExhaustive: ${broken.length} file(s) failed to compile:`);
  for (const b of broken) {
    console.error(`- ${b.file}\n${b.output}`);
  }
}

process.exit(failed ? 1 : 0);
