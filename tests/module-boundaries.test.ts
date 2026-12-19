import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..', '..');
const TS_ROOT = path.join(REPO_ROOT, 'ts');
const TESTS_ROOT = path.join(REPO_ROOT, 'tests');

interface ParsedImport {
  specifier: string;
  resolved: string | null;
  isDynamic: boolean;
}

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

function toRepoPosix(absPath: string): string {
  return path.relative(REPO_ROOT, absPath).split(path.sep).join('/');
}

function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
}

function resolveRelativeTs(fromAbsFile: string, specifier: string): string | null {
  if (!specifier.startsWith('.')) return null;
  const baseDir = path.dirname(fromAbsFile);
  const rawTarget = path.resolve(baseDir, specifier);
  const tsTarget = rawTarget.endsWith('.js')
    ? `${rawTarget.slice(0, -3)}.ts`
    : rawTarget.endsWith('.ts')
      ? rawTarget
      : `${rawTarget}.ts`;
  return toRepoPosix(tsTarget);
}

function parseImports(absFile: string): ParsedImport[] {
  const clean = stripComments(fs.readFileSync(absFile, 'utf8'));
  const imports: ParsedImport[] = [];

  const staticRe = /^\s*(?:import|export)\s+(?:type\s+)?(?:\*(?:\s+as\s+\w+)?\s+from\s+|\{[^}]*\}\s+from\s+|\w+(?:\s*,\s*\{[^}]*\})?\s+from\s+)?['"]([^'"]+)['"]/gm;
  let match: RegExpExecArray | null;
  while ((match = staticRe.exec(clean)) !== null) {
    const specifier = match[1];
    imports.push({
      specifier,
      resolved: resolveRelativeTs(absFile, specifier),
      isDynamic: false,
    });
  }

  const dynamicRe = /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
  while ((match = dynamicRe.exec(clean)) !== null) {
    const specifier = match[1];
    imports.push({
      specifier,
      resolved: resolveRelativeTs(absFile, specifier),
      isDynamic: true,
    });
  }

  return imports;
}

function evaluateTsEdge(from: string, target: string, isDynamic: boolean): string[] {
  const violations: string[] = [];

  // Production source never imports from tests/.
  if (target.startsWith('tests/')) {
    violations.push(`H0: ${from} must not import test file ${target}`);
  }

  // R1: Only ts/render/episodes.ts imports render/episodes/**, and only via dynamic import().
  if (target.startsWith('ts/render/episodes/')) {
    const fromInsideRenderEpisodes = from.startsWith('ts/render/episodes/');
    if (from === 'ts/render/episodes.ts') {
      if (!isDynamic) {
        violations.push(`R1: ${from} must use dynamic import() for ${target}`);
      }
    } else if (!fromInsideRenderEpisodes) {
      violations.push(`R1: ${from} must not import ${target}`);
    }
  }

  // R2: Files inside a split folder never import their own barrel.
  if (from.startsWith('ts/episodes/') && target === 'ts/episodes.ts') {
    violations.push(`R2: ${from} must not import its own barrel ${target}`);
  }
  if (from.startsWith('ts/sim/') && target === 'ts/simEngine.ts') {
    violations.push(`R2: ${from} must not import its own barrel ${target}`);
  }
  if (from.startsWith('ts/ui/controllers/') && target === 'ts/ui/controllers.ts') {
    violations.push(`R2: ${from} must not import its own barrel ${target}`);
  }
  const fromFamilySubdir = /^ts\/render\/episodes\/([^/]+)\//.exec(from);
  if (fromFamilySubdir) {
    const family = fromFamilySubdir[1];
    if (target === `ts/render/episodes/${family}.ts`) {
      violations.push(`R2: ${from} must not import its own barrel ${target}`);
    }
  }

  // R3: Render family folders and barrels never import another render family (file or barrel).
  const fromFamily = /^ts\/render\/episodes\/([^/]+?)(?:\.ts|\/)/.exec(from)?.[1];
  const targetFamily = /^ts\/render\/episodes\/([^/]+?)(?:\.ts|\/)/.exec(target)?.[1];
  if (fromFamily && targetFamily && targetFamily !== fromFamily) {
    violations.push(`R3: ${from} must not cross-import render family ${target}`);
  }

  // R4: Nothing imports ts/app.ts.
  if (target === 'ts/app.ts') {
    violations.push(`R4: ${from} must not import ${target}`);
  }

  // H2: Controllers under ts/ui/controllers/ never cross-import each other; only domRefs.ts is shared.
  if (from.startsWith('ts/ui/controllers/') && target.startsWith('ts/ui/controllers/')) {
    if (from === 'ts/ui/controllers/domRefs.ts') {
      violations.push(`H2: ${from} must not import sibling controller module ${target}`);
    } else if (target !== 'ts/ui/controllers/domRefs.ts') {
      violations.push(`H2: ${from} must not cross-import controller sibling ${target} (only domRefs.ts allowed)`);
    }
  }

  // H3: Only ts/app.ts and ts/app/* may import app-wiring modules under ts/app/*.
  if (target.startsWith('ts/app/') && from !== 'ts/app.ts' && !from.startsWith('ts/app/')) {
    violations.push(`H3: ${from} must not import app-internal module ${target}`);
  }

  // Phase 2: episodeData.ts imports only types.ts; episodeFeatureFacts.ts imports only episodeData.ts or types.ts.
  if (from === 'ts/episodeData.ts' && target !== 'ts/types.ts') {
    violations.push(`P2: ${from} must import only ts/types.ts (found ${target})`);
  }
  if (from === 'ts/episodeFeatureFacts.ts' && target !== 'ts/episodeData.ts' && target !== 'ts/types.ts') {
    violations.push(`P2: ${from} must import only ts/episodeData.ts or ts/types.ts (found ${target})`);
  }

  // Phase 4 & 7: ts/episodes/* files never import another per-episode file; per-episode files only import
  // shared/storyClock/episodeData/divers/render/hudLayout/types. Only core helpers and Phase 7 dispatchers
  // may import per-episode modules (dispatchers only).
  if (from.startsWith('ts/episodes/')) {
    const coreEpisodeModules = new Set([
      'ts/episodes/shared.ts',
      'ts/episodes/storyClock.ts',
      'ts/episodes/progress.ts',
    ]);
    const dispatcherEpisodeModules = new Set([
      'ts/episodes/canvasExclusions.ts',
      'ts/episodes/featureWorldPos.ts',
      'ts/episodes/telemetry.ts',
    ]);
    const allowedEpisodeDeps = new Set([
      'ts/episodes/shared.ts',
      'ts/episodes/storyClock.ts',
      'ts/episodeData.ts',
      'ts/divers.ts',
      'ts/render/hudLayout.ts',
      'ts/types.ts',
    ]);
    if (coreEpisodeModules.has(from)) {
      if (target.startsWith('ts/episodes/') && !coreEpisodeModules.has(target)) {
        violations.push(`P4: core helper ${from} must not import episode module ${target}`);
      }
    } else if (dispatcherEpisodeModules.has(from)) {
      if (target === 'ts/episodes.ts') {
        violations.push(`P7: dispatcher ${from} must not import barrel ${target}`);
      }
    } else if (!allowedEpisodeDeps.has(target)) {
      violations.push(`P4: episode module ${from} must not import ${target}`);
    }
  }

  // Phase 5, R1 & H4: ts/render/** modules never import back into ts/renderer.ts.
  if (from.startsWith('ts/render/') && target === 'ts/renderer.ts') {
    violations.push(`P5/R1: ${from} must not import ${target}`);
  }

  // Phase 6: ts/sim/runtime.ts imports no other ts/sim/* file; ts/sim/effects.ts imports only ts/sim/runtime.ts within ts/sim/.
  if (from === 'ts/sim/runtime.ts' && target.startsWith('ts/sim/')) {
    violations.push(`P6: ${from} must not import ${target}`);
  }
  if (from === 'ts/sim/effects.ts' && target.startsWith('ts/sim/') && target !== 'ts/sim/runtime.ts') {
    violations.push(`P6: ${from} must not import ${target} (only ts/sim/runtime.ts allowed within ts/sim/)`);
  }

  return violations;
}

function evaluateTestEdge(from: string, target: string): string[] {
  const violations: string[] = [];

  // R4: Nothing in tests/ imports ts/app.ts.
  if (target === 'ts/app.ts') {
    violations.push(`R4: ${from} must not import ${target}`);
  }

  // H1: Test suites and helpers never cross-import *.test.ts or *.ui.ts files; shared fixtures live in tests/helpers/ or tests/fixtures/.
  if (target.endsWith('.test.ts') || target.endsWith('.ui.ts')) {
    violations.push(`H1: ${from} must not import test suite ${target}`);
  }
  if (from.startsWith('tests/helpers/') && target.startsWith('tests/sim/')) {
    violations.push(`H1: ${from} must not import split sim test module ${target}`);
  }

  return violations;
}

describe('Module import boundaries (ts/**/*.ts, tests/**/*.ts)', () => {
  it('enforces R1–R4 and H2–H4 architectural import rules across ts/', () => {
    const files = collectTsFiles(TS_ROOT).sort();
    const violations: string[] = [];

    for (const absFile of files) {
      const from = toRepoPosix(absFile);
      const imports = parseImports(absFile);

      for (const imp of imports) {
        if (!imp.resolved) continue;
        violations.push(...evaluateTsEdge(from, imp.resolved, imp.isDynamic));
      }
    }

    assert.deepEqual(violations, [], `Module boundary violations:\n${violations.join('\n')}`);
  });

  it('enforces R4 and H1 import rules across tests/', () => {
    const files = collectTsFiles(TESTS_ROOT).sort();
    assert.ok(files.length > 0, 'Expected TypeScript files under tests/');
    const violations: string[] = [];

    for (const absFile of files) {
      const from = toRepoPosix(absFile);
      const imports = parseImports(absFile);

      for (const imp of imports) {
        if (!imp.resolved) continue;
        violations.push(...evaluateTestEdge(from, imp.resolved));
      }
    }

    assert.deepEqual(violations, [], `Test boundary violations:\n${violations.join('\n')}`);
  });

  it('flags synthetic barrel, sibling, and app.ts back-imports for H1–H4 folders', () => {
    // Valid H1–H4 edges
    assert.deepEqual(evaluateTsEdge('ts/ui/controllers/hud.ts', 'ts/ui/controllers/domRefs.ts', false), []);
    assert.deepEqual(evaluateTsEdge('ts/app.ts', 'ts/app/domCache.ts', false), []);
    assert.deepEqual(evaluateTsEdge('ts/app/bindings.ts', 'ts/app/keyboard.ts', false), []);
    assert.deepEqual(evaluateTestEdge('tests/sim-core.test.ts', 'tests/helpers/simFixtures.ts'), []);
    assert.deepEqual(evaluateTestEdge('tests/sim/core.test.ts', 'tests/helpers/simFixtures.ts'), []);

    // Forbidden H1–H4 edges
    assert.ok(evaluateTsEdge('ts/ui/controllers/hud.ts', 'ts/ui/controllers.ts', false).some((v) => v.startsWith('R2:')));
    assert.ok(evaluateTsEdge('ts/ui/controllers/hud.ts', 'ts/ui/controllers/overlays.ts', false).some((v) => v.startsWith('H2:')));
    assert.ok(evaluateTsEdge('ts/ui/controllers/domRefs.ts', 'ts/ui/controllers/hud.ts', false).some((v) => v.startsWith('H2:')));
    assert.ok(evaluateTsEdge('ts/app/screensaver.ts', 'ts/app.ts', false).some((v) => v.startsWith('R4:')));
    assert.ok(evaluateTsEdge('ts/ui/controllers/hud.ts', 'ts/app/settings.ts', false).some((v) => v.startsWith('H3:')));
    assert.ok(evaluateTsEdge('ts/render/episodePipeline.ts', 'ts/renderer.ts', false).some((v) => v.startsWith('P5/R1:')));
    assert.ok(evaluateTestEdge('tests/sim-core.test.ts', 'ts/app.ts').some((v) => v.startsWith('R4:')));
    assert.ok(evaluateTestEdge('tests/sim-core.test.ts', 'tests/sim-episodes.test.ts').some((v) => v.startsWith('H1:')));
    assert.ok(evaluateTestEdge('tests/helpers/simFixtures.ts', 'tests/sim/core.test.ts').some((v) => v.startsWith('H1:')));
  });
});
