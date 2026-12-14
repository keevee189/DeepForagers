import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { repoRoot, listSources, scanSources } from './helpers/repo.js';

describe('test-helpers', () => {
  it('repoRoot() resolves to a folder containing package.json', () => {
    const root = repoRoot();
    assert.ok(fs.existsSync(path.join(root, 'package.json')), `package.json not found at ${root}`);
  });

  it('repoRoot() resolves to a folder containing ts/', () => {
    const root = repoRoot();
    assert.ok(fs.existsSync(path.join(root, 'ts')), `ts/ not found at ${root}`);
  });

  it("listSources('ts/render/episodes') returns >= 5 .ts files", () => {
    const files = listSources('ts/render/episodes');
    assert.ok(files.length >= 5, `expected >= 5 files, got ${files.length}`);
  });

  it("scanSources('ts/render', 'export function replayPillTopY') returns exactly one hit ending in hudLayout.ts:<n>", () => {
    const hits = scanSources('ts/render', 'export function replayPillTopY');
    assert.equal(hits.length, 1, `expected exactly 1 hit, got ${hits.length}: ${hits.join(', ')}`);
    assert.ok(
      /hudLayout\.ts:\d+$/.test(hits[0]),
      `expected hit to end in 'hudLayout.ts:<n>', got '${hits[0]}'`,
    );
  });

  it('listSources throws when relDir does not exist', () => {
    assert.throws(() => listSources('no/such/dir'));
  });

  it("listSources returns [] (throws) when ext matches nothing", () => {
    assert.throws(() => listSources('ts', '.nope'));
  });
});
