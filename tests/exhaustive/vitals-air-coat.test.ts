import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { repoRoot } from '../helpers/repo.js';

describe('Vitals panel hidden rows (air-coat-on-other-divers)', () => {
  it('every vital-row class hidden with .hidden in the vitals panel has a CSS display: none rule', () => {
    const html = readFileSync(join(repoRoot(), 'index.html'), 'utf8');
    const panelStart = html.indexOf('class="hud-panel-big vitals-panel-big"');
    assert.ok(panelStart >= 0, 'vitals-panel-big not found in index.html');
    const panelEnd = html.indexOf('id="btn-expand-vitals"', panelStart);
    assert.ok(panelEnd > panelStart, 'end of vitals-panel-big not found in index.html');
    const panelHtml = html.slice(panelStart, panelEnd);

    const hiddenRowClasses = new Set<string>();
    for (const match of panelHtml.matchAll(/class="([^"]*\bvital-row\b[^"]*)"/g)) {
      const classes = match[1]!.split(/\s+/).filter(Boolean);
      if (classes.includes('hidden')) {
        for (const cls of classes) {
          if (cls !== 'hidden') hiddenRowClasses.add(cls);
        }
      }
    }

    assert.ok(
      hiddenRowClasses.has('vital-row'),
      'Expected #vital-row-air-coat in vitals-panel-big to carry class="vital-row hidden"'
    );

    const stylesDir = join(repoRoot(), 'styles');
    const allCss = readdirSync(stylesDir)
      .filter((f) => f.endsWith('.css'))
      .sort()
      .map((f) => readFileSync(join(stylesDir, f), 'utf8'))
      .join('\n');

    for (const rowClass of hiddenRowClasses) {
      const escaped = rowClass.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const hideRule = new RegExp(`\\.${escaped}\\.hidden\\s*\\{[^}]*display\\s*:\\s*none\\b[^}]*\\}`);
      assert.match(
        allCss,
        hideRule,
        `Missing CSS rule ".${rowClass}.hidden { display: none; }" in styles/`
      );
    }
  });

  it('places .vital-row.hidden { display: none; } after .vital-row in styles/03-hud-globe.css', () => {
    const css = readFileSync(join(repoRoot(), 'styles/03-hud-globe.css'), 'utf8');
    const baseIdx = css.search(/\.vital-row\s*\{/);
    const hiddenMatch = /\.vital-row\.hidden\s*\{([^}]*)\}/.exec(css);
    assert.ok(baseIdx >= 0, '.vital-row rule not found in styles/03-hud-globe.css');
    assert.ok(hiddenMatch, '.vital-row.hidden rule not found in styles/03-hud-globe.css');
    assert.ok(
      hiddenMatch.index > baseIdx,
      '.vital-row.hidden must come after .vital-row so display: none wins'
    );
    assert.match(hiddenMatch[1]!, /display\s*:\s*none\b/);
  });
});
