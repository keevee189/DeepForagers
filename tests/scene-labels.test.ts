import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { pillHitsRect } from '../ts/render/hudLayout.js';
import {
  LABEL_MIN_AGE_SEC,
  LABEL_SWAP_FADE_SEC,
  MAX_SCENE_LABELS,
  SceneLabelManager,
  labelEvictionPriority,
  segmentCrossesRect,
  type SceneLabelRequest,
} from '../ts/render/sceneLabels.js';
import {
  SPLASH_LIFETIME_SEC,
  SPLASH_MAX_WAIT_SEC,
  addPopup,
} from '../ts/sim/runtime.js';
import { updateEffects } from '../ts/sim/wildlife.js';
import { PanelCadenceThrottle, panelTextShape } from '../ts/ui/panelCadence.js';
import { makeHitTestState } from './helpers/simFixtures.js';

function req(
  id: string,
  text: string,
  kind: 'scene' | 'xray' | 'spotlight' = 'xray',
  anchor = { x: 640, y: 400 },
  extra: Partial<SceneLabelRequest> = {}
): SceneLabelRequest {
  return {
    id,
    text,
    color: '#38e8ff',
    kind,
    anchor,
    bw: 100,
    bh: 22,
    ...extra,
  };
}

describe('SceneLabelManager (text-labels)', () => {
  const focal = { x: 640, y: 400 };
  const hud = {
    topInset: 60,
    bottomInset: 100,
    obstacles: [],
    viewportW: 1280,
    viewportH: 800,
  };

  it('caps active labels at 4 (briefly 5 only during a 0.5 s cross-fade swap)', () => {
    const mgr = new SceneLabelManager();
    const initial = [
      req('a', 'Gills', 'xray', { x: 600, y: 360 }),
      req('b', 'Heart', 'xray', { x: 680, y: 360 }),
      req('c', 'Liver', 'xray', { x: 600, y: 440 }),
      req('d', 'Electro', 'xray', { x: 680, y: 440 }),
      req('e', 'Extra', 'xray', { x: 640, y: 400 }),
    ];
    const placed0 = mgr.update(0, 'ctx1', focal, initial, 1280, 800, { hud });
    assert.equal(mgr.activeCount, MAX_SCENE_LABELS);
    assert.equal(placed0.length, MAX_SCENE_LABELS);

    // At t = 3.1 s, a spotlight arrives: evicts oldest eligible open-ended label with a 0.5 s cross-fade.
    const withSpot = [
      ...initial.slice(0, 4),
      req('spot', 'Oahu Seamount', 'spotlight', { x: 700, y: 350 }, { ttlSec: 4.0 }),
    ];
    const duringSwap = mgr.update(LABEL_MIN_AGE_SEC + 0.1, 'ctx1', focal, withSpot, 1280, 800, { hud });
    assert.equal(mgr.activeCount, MAX_SCENE_LABELS);
    assert.equal(duringSwap.length, MAX_SCENE_LABELS + 1, '5 visible only during cross-fade swap');
    assert.equal(duringSwap.filter((p) => p.fadingOut).length, 1);

    // After fade finishes, back to 4.
    const afterSwap = mgr.update(
      LABEL_MIN_AGE_SEC + 0.1 + LABEL_SWAP_FADE_SEC + 0.05,
      'ctx1',
      focal,
      withSpot,
      1280,
      800,
      { hud }
    );
    assert.equal(afterSwap.length, MAX_SCENE_LABELS);
    assert.equal(afterSwap.filter((p) => p.fadingOut).length, 0);
  });

  it('evicts scene labels before X-Ray organs, respects species organ priority, and lets evicted labels return', () => {
    const mgr = new SceneLabelManager();
    const s = (id: string, text: string, kind: 'scene' | 'xray') =>
      req(id, text, kind, focal, { priority: labelEvictionPriority('bluefin_tuna', kind, text) });

    const base = [
      s('rete', 'Rete Mirabile', 'xray'),
      s('heart', 'Heart', 'xray'),
      s('stomach', 'Stomach', 'xray'),
      s('scene1', 'Thermal Front', 'scene'),
    ];
    mgr.update(0, 'tuna', focal, base, 1280, 800, { hud });
    assert.equal(mgr.activeCount, 4);

    // Before 3 s: spotlight must wait.
    assert.equal(mgr.canAcceptSpotlight(2.5), false);
    assert.equal(mgr.canAcceptSpotlight(3.0), true);

    // At t = 3.5 s, spotlight evicts the scene label first (lowest priority).
    const spot = req('sp1', 'Ram Cruise', 'spotlight', focal, { ttlSec: 4.0 });
    const swap = mgr.update(3.5, 'tuna', focal, [...base, spot], 1280, 800, { hud });
    const evicted = swap.find((p) => p.fadingOut);
    assert.ok(evicted, 'expected an evicted label');
    assert.equal(evicted.id, 'scene1');

    // When spotlight expires at t = 7.6 s, the evicted scene label returns to the freed slot.
    const returned = mgr.update(7.6, 'tuna', focal, base, 1280, 800, { hud });
    assert.ok(returned.some((p) => p.id === 'scene1' && !p.fadingOut), 'evicted label should return');
  });

  it('keeps each label in its exact fixed slot relative to the focal anchor (no hopping)', () => {
    const mgr = new SceneLabelManager();
    const items = [
      req('g', 'Gills', 'xray', { x: 400, y: 170 }),
      req('h', 'Heart', 'xray', { x: 440, y: 210 }),
    ];
    const landscapeHud = {
      topInset: 44,
      bottomInset: 24,
      obstacles: [],
      viewportW: 844,
      viewportH: 390,
    };
    const p1 = mgr.update(0, 'ls', { x: 422, y: 195 }, items, 844, 390, { hud: landscapeHud });
    const p2 = mgr.update(1.5, 'ls', { x: 452, y: 205 }, items, 844, 390, { hud: landscapeHud });

    for (const id of ['g', 'h']) {
      const a = p1.find((p) => p.id === id)!;
      const b = p2.find((p) => p.id === id)!;
      assert.equal(a.slotId, b.slotId, `${id} must stay in same slot`);
      assert.ok(Math.abs((a.lx - 422) - (b.lx - 452)) < 0.01, `${id} X offset from focal stays constant`);
      assert.ok(Math.abs((a.ly - 195) - (b.ly - 205)) < 0.01, `${id} Y offset from focal stays constant`);
    }
  });

  it('allows at most one rare fixed-text switch per chapter after >= 3 s', () => {
    const mgr = new SceneLabelManager();
    const p0 = mgr.update(0, 'ch1', focal, [req('gills', 'Gills: OPEN')], 1280, 800, { hud });
    assert.equal(p0[0]!.text, 'Gills: OPEN');

    // Too early (< 3 s): text stays unchanged.
    const pEarly = mgr.update(1.5, 'ch1', focal, [req('gills', 'Gills: SEALED')], 1280, 800, { hud });
    assert.equal(pEarly.find((p) => !p.fadingOut)!.text, 'Gills: OPEN');

    // At 3.2 s: first switch happens with cross-fade.
    const pSwitch = mgr.update(3.2, 'ch1', focal, [req('gills', 'Gills: SEALED')], 1280, 800, { hud });
    assert.equal(pSwitch.find((p) => !p.fadingOut)!.text, 'Gills: SEALED');

    // Second switch in the same chapter is suppressed.
    const pSecond = mgr.update(8.0, 'ch1', focal, [req('gills', 'Gills: OPEN')], 1280, 800, { hud });
    assert.equal(pSecond.find((p) => !p.fadingOut)!.text, 'Gills: SEALED');
  });

  it('F5: segmentCrossesRect ignores labels safely above the voice panel', () => {
    const voicePanel = { x: 420, y: 180, w: 300, h: 180 };
    // Segment high above the panel (y = 90)
    assert.equal(segmentCrossesRect(200, 90, 780, 90, voicePanel), false);
    // Segment cutting straight through the panel (y = 260)
    assert.equal(segmentCrossesRect(200, 260, 780, 260, voicePanel), true);
  });

  it('allows 2 concurrent 3.0 s splashes, queues a 3rd until one retires, and warns if dropped', () => {
    const state = makeHitTestState();
    addPopup(state, 100, 20, 'FIRST!');
    addPopup(state, 120, 20, 'SECOND!');
    addPopup(state, 140, 20, 'THIRD!');
    assert.equal(state.popups.length, 3);
    assert.equal(state.popups.filter((p) => p.active !== false).length, 2);
    assert.equal(state.popups[0]!.life, SPLASH_LIFETIME_SEC);
    assert.equal(state.popups[1]!.life, SPLASH_LIFETIME_SEC);
    assert.equal(state.popups[2]!.active, false, '3rd splash waits in queue');

    // Waiting splash stays queued and emits a console.warn when it exceeds SPLASH_MAX_WAIT_SEC.
    const warnings: string[] = [];
    const origWarn = console.warn;
    console.warn = (...args: unknown[]) => { warnings.push(args.join(' ')); };
    try {
      updateEffects(state, SPLASH_MAX_WAIT_SEC + 0.1, 4.5);
    } finally {
      console.warn = origWarn;
    }
    assert.equal(warnings.length, 1);
    assert.ok(warnings[0]!.includes('THIRD!'), `expected warning mentioning THIRD!, got: ${warnings[0]}`);
    assert.equal(state.popups.filter((p) => p.text === 'THIRD!').length, 0);

    // Promote a fresh queued splash once one active splash retires.
    const s2 = makeHitTestState();
    addPopup(s2, 100, 20, 'ONE!');
    addPopup(s2, 120, 20, 'TWO!');
    updateEffects(s2, 2.0, 4.5);
    addPopup(s2, 140, 20, 'THREE!');
    updateEffects(s2, 1.1, 4.5);
    const activeTexts = s2.popups.filter((p) => p.active !== false).map((p) => p.text);
    assert.ok(activeTexts.includes('THREE!'), 'queued splash promoted when slot freed');
  });

  it('PanelCadenceThrottle throttles numeric changes to 2 Hz and flushes PK/word/chapter changes immediately', () => {
    const throttle = new PanelCadenceThrottle();
    assert.equal(panelTextShape('23.0 m/s'), panelTextShape('15.4 m/s'));

    assert.equal(throttle.sample('spd', '10.0 m/s', 0, 'ep:1'), '10.0 m/s');
    assert.equal(throttle.sample('spd', '14.2 m/s', 0.2, 'ep:1'), '10.0 m/s', 'held within 0.5 s');
    assert.equal(throttle.sample('spd', '18.7 m/s', 0.5, 'ep:1'), '18.7 m/s', 'updated at 0.5 s');
    assert.equal(throttle.sample('spd', '23.0 m/s PK', 0.6, 'ep:1'), '23.0 m/s PK', 'PK flushes immediately');
    assert.equal(throttle.sample('spd', 'CRUISE', 0.7, 'ep:1'), 'CRUISE', 'word change flushes immediately');
    assert.equal(throttle.sample('spd', '1.0 m/s', 0.75, 'ep:2'), '1.0 m/s', 'chapter switch flushes immediately');
  });

  it('retires off-screen spotlights immediately and keeps distant spotlight badges local', () => {
    const mgr = new SceneLabelManager();
    const spotOnScreen = req('sp_far', 'Counter-Illumination', 'spotlight', { x: 1180, y: 620 }, { ttlSec: 4.0 });
    const placed = mgr.update(0, 'ctx_sp', focal, [spotOnScreen], 1280, 800, { hud });
    assert.equal(placed.length, 1);
    const dist = Math.hypot(placed[0]!.lx - 1180, placed[0]!.ly - 620);
    assert.ok(dist <= 220, `expected distant spotlight badge local to target (dist=${Math.round(dist)})`);

    // When target moves off-screen (or stops being requested), badge does NOT keep a stale leader line.
    const gone = mgr.update(0.5, 'ctx_sp', focal, [req('sp_far', 'Counter-Illumination', 'spotlight', { x: 1400, y: 900 }, { ttlSec: 4.0 })], 1280, 800, { hud });
    assert.equal(gone.length, 0, 'off-screen spotlight must not render');
    assert.equal(mgr.activeCount, 0, 'off-screen spotlight retired immediately');
  });

  it('keeps distant xray and scene labels within 200px of their targets without overlapping siblings', () => {
    const mgr = new SceneLabelManager();
    const farXray = req('x_far', 'Meral Saddle Spring', 'xray', { x: 220, y: 620 });
    const farScene = req('s_far', 'Sinker', 'scene', { x: 1120, y: 580 });
    const placed = mgr.update(0, 'ctx_far', focal, [farXray, farScene], 1280, 800, { hud });
    assert.equal(placed.length, 2);
    for (const p of placed) {
      const dist = Math.hypot(p.lx - p.anchor.x, p.ly - p.anchor.y);
      assert.ok(dist <= 200, `${p.id} must stay close to anchor (dist=${Math.round(dist)})`);
    }
  });

  it('omits a distant label instead of drawing it under an obstacle when all local spots are blocked', () => {
    const mgr = new SceneLabelManager();
    const blockedHud = {
      ...hud,
      obstacles: [{ x: 0, y: 460, w: 420, h: 340 }],
    };
    const farXray = req('x_blocked', 'Blocked Organ', 'xray', { x: 200, y: 600 });
    const placed = mgr.update(0, 'ctx_blk', focal, [farXray], 1280, 800, { hud: blockedHud });
    assert.equal(placed.length, 0, 'blocked local label must not draw under obstacle');
  });

  it('pushes organ pills clear of an excluded bottom-center Mode / Playback Sign rect', () => {
    const mgr = new SceneLabelManager();
    const modeSignRect = { x: 470, y: 574, w: 340, h: 28 };
    const shrimpFocal = { x: 560, y: 520 };
    const items = [
      req('saddle', 'Meral Saddle Spring', 'xray', { x: 600, y: 540 }),
      req('eyes', '16-Ch Eyes', 'xray', { x: 620, y: 490 }),
      req('club', 'Bouligand Armor Club', 'xray', { x: 580, y: 545 }),
      req('gills', 'Pleopod Gills', 'xray', { x: 480, y: 520 }),
    ];
    const placed = mgr.update(0, 'ep:mantis:3', shrimpFocal, items, 1280, 800, {
      hud: { topInset: 60, bottomInset: 190, obstacles: [], viewportW: 1280, viewportH: 800 },
      exclusions: [modeSignRect],
    });
    for (const p of placed) {
      assert.equal(
        pillHitsRect(p.lx, p.ly, p.bw, p.bh, modeSignRect, 8),
        false,
        `${p.id} must clear bottom-center Mode / Playback Sign`
      );
    }
  });

  it('keeps placement mode locked when an anchor crosses 200px mid-life and holds exiting label position (M1)', () => {
    const mgr = new SceneLabelManager();
    const first = mgr.update(0, 'ctx_m1', focal, [req('a', 'Heart', 'xray', { x: 600, y: 400 })], 1280, 800, { hud });
    assert.equal(first.length, 1);
    const startX = first[0]!.lx;
    const startY = first[0]!.ly;

    // Move anchor > 200 px away from slot — active label keeps its fixed slot instead of jumping to local mode.
    const moved = mgr.update(1.0, 'ctx_m1', focal, [req('a', 'Heart', 'xray', { x: 300, y: 400 })], 1280, 800, { hud });
    assert.equal(moved.length, 1);
    assert.equal(moved[0]!.lx, startX, 'slot-mode label must not jump horizontally when anchor crosses 200 px');
    assert.equal(moved[0]!.ly, startY, 'slot-mode label must not jump vertically when anchor crosses 200 px');

    // Fill all 4 slots then evict 'a' with a spotlight at t = 4.0 — 'a' fades at its last drawn coordinates.
    mgr.update(1.1, 'ctx_m1', focal, [
      req('a', 'Heart', 'xray', { x: 600, y: 400 }),
      req('b', 'Gills', 'xray', { x: 700, y: 400 }),
      req('c', 'Liver', 'xray', { x: 600, y: 450 }),
      req('d', 'Rete', 'xray', { x: 700, y: 450 }),
    ], 1280, 800, { hud });
    const swap = mgr.update(4.5, 'ctx_m1', focal, [
      req('a', 'Heart', 'xray', { x: 600, y: 400 }),
      req('b', 'Gills', 'xray', { x: 700, y: 400 }),
      req('c', 'Liver', 'xray', { x: 600, y: 450 }),
      req('d', 'Rete', 'xray', { x: 700, y: 450 }),
      req('sp', 'Badge', 'spotlight', { x: 600, y: 400 }, { ttlSec: 4.0 }),
    ], 1280, 800, { hud });
    const exiting = swap.find((p) => p.fadingOut);
    assert.ok(exiting, 'expected an exiting label during cross-fade');
    assert.equal(exiting!.lx, startX, 'fading label must remain at its last X');
    assert.equal(exiting!.ly, startY, 'fading label must remain at its last Y');
  });

  it('resets switched text when time rewinds on replay (M2) and enforces once-per-chapter switch for stable id (M3)', () => {
    const mgr = new SceneLabelManager();
    const t0 = mgr.update(0, 'diver:seal:ch1:tr0', focal, [req('xray:seal:blood_flow', 'Blood: Full Flow', 'xray', { x: 640, y: 400 })], 1280, 800, { hud });
    assert.equal(t0[0]!.text, 'Blood: Full Flow');

    // Before 3 s, switch is held.
    const t1 = mgr.update(1.0, 'diver:seal:ch1:tr0', focal, [req('xray:seal:blood_flow', 'Blood: Core Only', 'xray', { x: 640, y: 400 })], 1280, 800, { hud });
    assert.equal(t1.find((p) => !p.fadingOut)!.text, 'Blood: Full Flow');

    // At >= 3 s, single switch happens.
    const t3 = mgr.update(3.2, 'diver:seal:ch1:tr0', focal, [req('xray:seal:blood_flow', 'Blood: Core Only', 'xray', { x: 640, y: 400 })], 1280, 800, { hud });
    assert.equal(t3.find((p) => !p.fadingOut)!.text, 'Blood: Core Only');

    // Second switch back in the same chapter is blocked (no flip-flop).
    const t7 = mgr.update(7.0, 'diver:seal:ch1:tr0', focal, [req('xray:seal:blood_flow', 'Blood: Full Flow', 'xray', { x: 640, y: 400 })], 1280, 800, { hud });
    assert.equal(t7.find((p) => !p.fadingOut)!.text, 'Blood: Core Only');

    // Time rewind (replay R) resets the manager so the true text shows immediately.
    const rewound = mgr.update(0.1, 'diver:seal:ch1:tr0', focal, [req('xray:seal:blood_flow', 'Blood: Full Flow', 'xray', { x: 640, y: 400 })], 1280, 800, { hud });
    assert.equal(rewound[0]!.text, 'Blood: Full Flow');
  });

  it('keeps drawReplayPill width, x, and text anchor fixed across live ms digit changes', async () => {
    const { drawReplayPill, SLOW_MO_PILL_STYLE } = await import('../ts/render/episodesShared.js');
    const charWidths: Record<string, number> = { '1': 4, '4': 8, '8': 9, '0': 9 };
    const textXs: number[] = [];
    const ctx = {
      save() {},
      restore() {},
      beginPath() {},
      arc() {},
      fill() {},
      stroke() {},
      font: '',
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 0,
      globalAlpha: 1,
      textAlign: 'left',
      textBaseline: 'middle',
      measureText(s: string) {
        let w = 0;
        for (const ch of s) w += charWidths[ch] ?? 7;
        return { width: w };
      },
      fillText(_s: string, x: number) {
        textXs.push(x);
      },
    } as unknown as CanvasRenderingContext2D;
    const rctx = { roundRect() {}, hudLayout: { topInset: 60, bottomInset: 190, obstacles: [], viewportW: 1280, viewportH: 800 } } as never;
    const r1 = drawReplayPill(ctx, rctx, '↺  REPLAY • 500× SLOWER  (1.11 ms)', 640, 1280, 800, { ...SLOW_MO_PILL_STYLE, minW: 210 });
    const r2 = drawReplayPill(ctx, rctx, '↺  REPLAY • 500× SLOWER  (4.08 ms)', 640, 1280, 800, { ...SLOW_MO_PILL_STYLE, minW: 210 });
    const r3 = drawReplayPill(ctx, rctx, '↺  REPLAY • 500× SLOWER  (8.88 ms)', 640, 1280, 800, { ...SLOW_MO_PILL_STYLE, minW: 210 });
    assert.equal(r1.w, r2.w);
    assert.equal(r2.w, r3.w);
    assert.equal(r1.x, r2.x);
    assert.equal(r2.x, r3.x);
    assert.equal(textXs[0], textXs[1]);
    assert.equal(textXs[1], textXs[2]);
  });

  it('prevents overlapping labels when two local labels move toward each other (M6)', () => {
    const mgr = new SceneLabelManager();
    const a0 = req('la', 'Heart Slows', 'xray', { x: 200, y: 400 }, { bw: 120, priority: 200 });
    const b0 = req('lb', 'Windpipe folds flat', 'xray', { x: 420, y: 400 }, { bw: 140, priority: 100 });
    mgr.update(0, 'ctx_m6', { x: 900, y: 400 }, [a0, b0], 1280, 800, { hud });

    // Move both anchors onto the same point — the lower-priority overlapping label is omitted instead of overlapping.
    const a1 = req('la', 'Heart Slows', 'xray', { x: 300, y: 400 }, { bw: 120, priority: 200 });
    const b1 = req('lb', 'Windpipe folds flat', 'xray', { x: 305, y: 400 }, { bw: 140, priority: 100 });
    const placed = mgr.update(1.0, 'ctx_m6', { x: 900, y: 400 }, [a1, b1], 1280, 800, { hud });
    for (let i = 0; i < placed.length; i++) {
      for (let j = i + 1; j < placed.length; j++) {
        const p = placed[i]!;
        const q = placed[j]!;
        assert.equal(
          pillHitsRect(p.lx, p.ly, p.bw, p.bh, { x: q.lx - q.bw / 2, y: q.ly - q.bh / 2, w: q.bw, h: q.bh }, 4),
          false,
          `${p.id} and ${q.id} must never overlap`
        );
      }
    }
  });

  it('caps drawCuttlefishKineticBadge non-sign banners at 3.0 s (M5)', async () => {
    const { drawCuttlefishKineticBadge, resetBannerSplashState } = await import('../ts/render/episodesShared.js');
    resetBannerSplashState();
    let drawn = 0;
    const ctx = {
      save() {},
      restore() {},
      translate() {},
      rotate() {},
      scale() {},
      createLinearGradient() { return { addColorStop() {} }; },
      measureText(s: string) { return { width: s.length * 14 }; },
      strokeText() {},
      fillText() { drawn++; },
      font: '',
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 0,
      lineJoin: 'round',
      textAlign: 'center',
      textBaseline: 'middle',
      globalAlpha: 1,
      shadowColor: '',
      shadowBlur: 0,
      shadowOffsetY: 0,
    } as unknown as CanvasRenderingContext2D;
    const baseRctx = {
      hudLayout: { topInset: 60, bottomInset: 190, obstacles: [], viewportW: 1280, viewportH: 800 },
      sceneCtxKey: 'ep:swordfish:ch2',
      reducedMotion: false,
    };
    drawCuttlefishKineticBadge(ctx, { ...baseRctx, sceneTimeSec: 10.0 } as never, 640, 100, 'LOCKED!', '#fde047', 1280, 800);
    assert.equal(drawn, 1, 'banner draws at start');
    drawCuttlefishKineticBadge(ctx, { ...baseRctx, sceneTimeSec: 10.5 } as never, 640, 100, 'LOCKED!', '#fde047', 1280, 800);
    assert.equal(drawn, 2, 'banner still draws at +0.5 s');
    drawCuttlefishKineticBadge(ctx, { ...baseRctx, sceneTimeSec: 11.0 } as never, 640, 100, 'LOCKED!', '#fde047', 1280, 800);
    drawCuttlefishKineticBadge(ctx, { ...baseRctx, sceneTimeSec: 11.5 } as never, 640, 100, 'LOCKED!', '#fde047', 1280, 800);
    drawCuttlefishKineticBadge(ctx, { ...baseRctx, sceneTimeSec: 12.0 } as never, 640, 100, 'LOCKED!', '#fde047', 1280, 800);
    drawCuttlefishKineticBadge(ctx, { ...baseRctx, sceneTimeSec: 12.5 } as never, 640, 100, 'LOCKED!', '#fde047', 1280, 800);
    const beforeExpire = drawn;
    drawCuttlefishKineticBadge(ctx, { ...baseRctx, sceneTimeSec: 13.0 } as never, 640, 100, 'LOCKED!', '#fde047', 1280, 800);
    assert.equal(drawn, beforeExpire, 'banner must stop drawing at 3.0 s');
  });

  it('does not leave an own fillText property on ctx after drawSideCard (M7)', async () => {
    const { drawSideCard } = await import('../ts/render/sideCards.js');
    const proto = { fillText() {} };
    const ctx = Object.create(proto) as CanvasRenderingContext2D;
    ctx.save = () => {};
    ctx.restore = () => {};
    (ctx as { globalAlpha: number }).globalAlpha = 1;
    const ep = { kind: 'hammerhead_breath_hold', sideCardOpen: true } as never;
    const rctx = { sceneTimeSec: 1.0, sceneCtxKey: 'ep:hammerhead:ch1' } as never;
    drawSideCard(ctx, rctx, ep, 1, 1280, 800, () => {
      ctx.fillText('Core 25.0°C', 10, 10);
    });
    assert.equal(Object.prototype.hasOwnProperty.call(ctx, 'fillText'), false, 'ctx must not keep an own fillText shadow');
  });

  it('never flips a label across a moving waterline band in small sub-pixel steps (667x375, 844x390, 874x402)', () => {
    for (const [w, h] of [[667, 375], [844, 390], [874, 402]] as const) {
      const mgr = new SceneLabelManager();
      const card = { x: w - 197, y: 120, w: 185, h: 100 };
      const focalY = h * 0.44;
      let firstSideBelow: boolean | null = null;
      let t = 0;
      for (let by = 60; by <= 130; by += 0.3) {
        t += 0.05;
        const band = { x: 0, y: by, w, h: 48 };
        const bandMidY = band.y + band.h * 0.5;
        const out = mgr.update(
          t,
          `diver:bluefin_tuna:ch3|${w}x${h}`,
          { x: w * 0.5, y: focalY },
          [req('ul', 'Hydraulic 2nd Dorsal', 'xray', { x: w * 0.5 - 70, y: focalY - 20 }, { bw: 112, bh: 22 })],
          w,
          h,
          {
            hud: { topInset: 58, bottomInset: 70, obstacles: [card], viewportW: w, viewportH: h },
            exclusions: [band],
          }
        );
        const ul = out.find((p) => p.id === 'ul');
        if (!ul) continue;
        const below = ul.ly >= bandMidY;
        if (firstSideBelow === null) firstSideBelow = below;
        else assert.equal(below, firstSideBelow, `UL flipped across waterline at ${w}x${h}, band.y=${by.toFixed(1)}`);
      }
    }
  });
});
