import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..', '..');
const TS_ROOT = path.join(REPO_ROOT, 'ts');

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

describe('Module import boundaries (ts/**/*.ts)', () => {
  it('enforces R1–R4 architectural import rules', () => {
    const files = collectTsFiles(TS_ROOT).sort();
    const violations: string[] = [];

    for (const absFile of files) {
      const from = toRepoPosix(absFile);
      const imports = parseImports(absFile);

      for (const imp of imports) {
        const target = imp.resolved;
        if (!target) continue;

        // R1: Only ts/render/episodes.ts imports render/episodes/**, and only via dynamic import().
        if (target.startsWith('ts/render/episodes/')) {
          const fromInsideRenderEpisodes = from.startsWith('ts/render/episodes/');
          if (from === 'ts/render/episodes.ts') {
            if (!imp.isDynamic) {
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

        // Phase 5 & R1: ts/render/{portrait,hitTest,sceneMath,layerDeps,heroOverlays,seafloor,waterColumn,surfaceLayers}.ts must not import ts/renderer.ts.
        if (
          (from === 'ts/render/portrait.ts' ||
            from === 'ts/render/hitTest.ts' ||
            from === 'ts/render/sceneMath.ts' ||
            from === 'ts/render/layerDeps.ts' ||
            from === 'ts/render/heroOverlays.ts' ||
            from === 'ts/render/seafloor.ts' ||
            from === 'ts/render/waterColumn.ts' ||
            from === 'ts/render/surfaceLayers.ts') &&
          target === 'ts/renderer.ts'
        ) {
          violations.push(`P5/R1: ${from} must not import ${target}`);
        }

        // Phase 6: ts/sim/runtime.ts imports no other ts/sim/* file; ts/sim/effects.ts imports only ts/sim/runtime.ts within ts/sim/.
        if (from === 'ts/sim/runtime.ts' && target.startsWith('ts/sim/')) {
          violations.push(`P6: ${from} must not import ${target}`);
        }
        if (from === 'ts/sim/effects.ts' && target.startsWith('ts/sim/') && target !== 'ts/sim/runtime.ts') {
          violations.push(`P6: ${from} must not import ${target} (only ts/sim/runtime.ts allowed within ts/sim/)`);
        }
      }
    }

    assert.deepEqual(violations, [], `Module boundary violations:\n${violations.join('\n')}`);
  });
});
