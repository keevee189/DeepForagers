import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { listSources, scanSources } from './helpers/repo.js';
import {
  drawReplayPill,
  REWIND_PILL_STYLE,
  SLOW_MO_PILL_STYLE,
  type EpisodeRenderContext,
} from '../ts/render/episodesShared.js';
import { replayPillTopY } from '../ts/render/hudLayout.js';

function makeStubCtx(measuredWidth: number) {
  const calls: { arcs: number; fillTextArgs: Array<{ text: string; x: number; y: number }> } = {
    arcs: 0,
    fillTextArgs: [],
  };
  const ctx = {
    font: '',
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    globalAlpha: 1,
    textAlign: 'left',
    textBaseline: 'alphabetic',
    save() {},
    restore() {},
    measureText(_text: string) {
      return { width: measuredWidth };
    },
    beginPath() {},
    arc() {
      calls.arcs++;
    },
    fill() {},
    stroke() {},
    fillText(text: string, x: number, y: number) {
      calls.fillTextArgs.push({ text, x, y });
    },
  } as unknown as CanvasRenderingContext2D;
  return { ctx, calls };
}

function makeStubRctx(hudLayout: EpisodeRenderContext['hudLayout'] = null): EpisodeRenderContext {
  return {
    hudLayout,
    depthToY: () => 0,
    drawGlowSprite: () => {},
    roundRect: () => {},
    getCachedGradient: () => ({} as CanvasGradient),
  };
}

describe('drawReplayPill', () => {
  it('returns rect at replayPillTopY with width = max(minW, measure + pad) when minW wins', () => {
    const { ctx, calls } = makeStubCtx(120);
    const hud = { topInset: 60, bottomInset: 0, obstacles: [], viewportW: 1280, viewportH: 800 };
    const rctx = makeStubRctx(hud);
    const rect = drawReplayPill(ctx, rctx, '↺  REWINDING STRIKE…', 500, 1280, 800, {
      ...REWIND_PILL_STYLE,
      minW: 210,
    });
    assert.equal(rect.y, replayPillTopY(hud, 1280, 800));
    assert.equal(rect.w, 210);
    assert.equal(rect.h, REWIND_PILL_STYLE.h);
    assert.equal(rect.x, 500 - 210 * 0.5);
    assert.equal(calls.arcs, 0);
    assert.equal(calls.fillTextArgs[0].x, rect.x + rect.w * 0.5);
  });

  it('expands width to measure + pad when text exceeds minW and clamps pillX >= 12', () => {
    const { ctx, calls } = makeStubCtx(260);
    const rctx = makeStubRctx(null);
    const rect = drawReplayPill(ctx, rctx, '↺  SLOW-MO REPLAY • 50× SLOWER', 50, 390, 844, {
      ...SLOW_MO_PILL_STYLE,
      minW: 246,
      pulseDot: { color: 'rgb(245, 185, 66)', phase: 1.0 },
    });
    assert.equal(rect.y, replayPillTopY(null, 390, 844));
    assert.equal(rect.w, 260 + SLOW_MO_PILL_STYLE.pad);
    assert.equal(rect.x, 12);
    assert.equal(calls.arcs, 1);
    assert.equal(calls.fillTextArgs[0].x, rect.x + rect.w * 0.5 + 7);
  });
});

describe('source scan: replay pills use drawReplayPill', () => {
  it('no file under ts/render/episodes/ draws rewind/slow-mo pill labels outside drawReplayPill(', () => {
    const files = listSources('ts/render/episodes');
    assert.ok(files.length > 0, 'expected episode source files');

    const badHits: string[] = [];
    for (const file of files) {
      const lines = fs.readFileSync(file, 'utf8').split('\n');
      lines.forEach((line, idx) => {
        if (
          (line.includes('↺  REWINDING') || line.includes('SLOW-MO REPLAY •')) &&
          !line.includes('drawReplayPill(') &&
          // A pure label helper may return the label for drawReplayPill (e.g. cuttlefishSlowMoPill).
          !/return \{ label: `/.test(line)
        ) {
          badHits.push(`${file}:${idx + 1}`);
        }
      });
    }
    assert.equal(badHits.length, 0, `found pill label outside drawReplayPill(: ${badHits.join(', ')}`);
  });

  it('no file under ts/render/episodes/ calls replayPillTopY or assigns replayPillY =', () => {
    const topYHits = scanSources('ts/render/episodes', 'replayPillTopY');
    assert.equal(topYHits.length, 0, `found replayPillTopY hit(s): ${topYHits.join(', ')}`);
    const pillYHits = scanSources('ts/render/episodes', /\breplayPillY\s*=/);
    assert.equal(pillYHits.length, 0, `found replayPillY = assignment(s): ${pillYHits.join(', ')}`);
  });
});
