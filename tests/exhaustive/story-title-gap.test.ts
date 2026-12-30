import { readFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';
import { repoRoot } from '../helpers/repo.js';

describe('story-title-gap', () => {
  it('base .story-title must not contain min-height: calc(1.3em * 2)', () => {
    const cssPath = `${repoRoot()}/styles/04-story-dock-modals.css`;
    const css = readFileSync(cssPath, 'utf8');

    // Extract the base .story-title block (before any @media rules).
    const baseBlock = css
      .split('.story-title')[1]            // first occurrence after the selector
      .split('}')[0] + '}';                // up to the closing brace

    assert.ok(
      !baseBlock.includes('min-height: calc(1.3em * 2)'),
      'Base .story-title must not contain min-height: calc(1.3em * 2)',
    );
  });

  it('base .story-title must retain margin: 0 0 6px', () => {
    const cssPath = `${repoRoot()}/styles/04-story-dock-modals.css`;
    const css = readFileSync(cssPath, 'utf8');

    const baseBlock = css
      .split('.story-title')[1]
      .split('}')[0] + '}';

    assert.ok(
      baseBlock.includes('margin: 0 0 6px'),
      'Base .story-title must retain margin: 0 0 6px',
    );
  });
});
