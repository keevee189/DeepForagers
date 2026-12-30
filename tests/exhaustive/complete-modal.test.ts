import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { repoRoot } from '../helpers/repo.js';

describe('complete-modal-landscape-fit', () => {
  const root = repoRoot();

  it('index.html #complete-overlay omits the redundant EXPEDITION COMPLETE eyebrow', () => {
    const html = readFileSync(`${root}/index.html`, 'utf8');
    const dialogMatch = html.match(/<dialog[^>]*id="complete-overlay"[\s\S]*?<\/dialog>/);
    assert.ok(dialogMatch, 'Expected #complete-overlay dialog in index.html');
    assert.ok(
      !dialogMatch[0].includes('EXPEDITION COMPLETE'),
      '#complete-overlay must not contain the EXPEDITION COMPLETE eyebrow',
    );
  });

  it('ts/app/completeModal.ts sets completeTitle to meta.title without Episode Complete suffix', () => {
    const src = readFileSync(`${root}/ts/app/completeModal.ts`, 'utf8');
    assert.ok(
      src.includes('host.dom.completeTitle.textContent = meta.title;'),
      'showCompleteModal must set completeTitle.textContent directly to meta.title',
    );
    assert.ok(
      !src.includes('Episode Complete!'),
      'showCompleteModal must not append "— Episode Complete!"',
    );
  });

  it('styles/04-story-dock-modals.css makes .overlay.complete-overlay full-viewport and adds landscape fit rules', () => {
    const css = readFileSync(`${root}/styles/04-story-dock-modals.css`, 'utf8');

    const overlayMatch = css.match(/\.overlay\.complete-overlay\s*\{([^}]*)\}/);
    assert.ok(overlayMatch, 'Expected .overlay.complete-overlay rule');
    const overlayBody = overlayMatch[1];
    assert.match(overlayBody, /top:\s*0\s*;/, '.overlay.complete-overlay must set top: 0');
    assert.doesNotMatch(overlayBody, /top:\s*72px/, '.overlay.complete-overlay must not leave a 72px top gap');
    assert.match(overlayBody, /z-index:\s*50\s*;/, '.overlay.complete-overlay must use z-index: 50');

    const mediaHeader = '@media (orientation: landscape) and (max-height: 500px)';
    const landscapeBlocks: string[] = [];
    let searchFrom = 0;
    while (true) {
      const idx = css.indexOf(mediaHeader, searchFrom);
      if (idx === -1) break;
      const openIdx = css.indexOf('{', idx);
      let depth = 0;
      let endIdx = openIdx;
      for (let i = openIdx; i < css.length; i++) {
        if (css[i] === '{') depth++;
        else if (css[i] === '}') {
          depth--;
          if (depth === 0) {
            endIdx = i;
            break;
          }
        }
      }
      landscapeBlocks.push(css.slice(openIdx + 1, endIdx));
      searchFrom = endIdx + 1;
    }

    assert.ok(
      landscapeBlocks.length > 0,
      'Expected @media (orientation: landscape) and (max-height: 500px) block in 04-story-dock-modals.css',
    );
    const cardMatch = landscapeBlocks
      .map((block) => block.match(/\.complete-card\s*\{([^}]*)\}/))
      .find((m) => m !== null);
    assert.ok(cardMatch, 'Expected .complete-card rule inside landscape media query');
    assert.match(cardMatch[1], /max-height:\s*100%\s*;/, 'Landscape .complete-card must cap max-height: 100%');
    assert.match(cardMatch[1], /overflow-y:\s*auto\s*;/, 'Landscape .complete-card must allow overflow-y: auto');
  });
});
