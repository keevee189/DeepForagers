import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildSystemInstruction } from '../../ts/chatContext.js';
import { KAME_HOLD_HINT_MS, KAME_LATCH_THRESHOLD_MS } from '../../ts/voiceDock.js';
import { getKameLifeStage, kameIconSvg, kameVentralIconSvg } from '../../ts/icons.js';
import { HudController } from '../../ts/ui/controllers.js';

describe('kame-hold-to-talk: hold timing and life stages', () => {
  it('defines 600ms latch threshold and 3s first-time hint', () => {
    assert.equal(KAME_LATCH_THRESHOLD_MS, 600);
    assert.equal(KAME_HOLD_HINT_MS, 3000);
  });

  it('maps chapter progress to 4 Kame life stages from hatchling to elder', () => {
    assert.equal(getKameLifeStage(1, 4), 'hatchling');
    assert.equal(getKameLifeStage(2, 4), 'juvenile');
    assert.equal(getKameLifeStage(3, 4), 'adult');
    assert.equal(getKameLifeStage(4, 4), 'elder');
    assert.equal(getKameLifeStage(1, 3), 'hatchling');
    assert.equal(getKameLifeStage(3, 3), 'elder');
    assert.equal(getKameLifeStage(undefined, undefined), 'hatchling');
  });

  it('renders distinct dorsal and ventral SVGs across Kame life stages', () => {
    const hatchling = kameIconSvg('kame-icon-svg', { stage: 'hatchling' });
    const juvenile = kameIconSvg('kame-icon-svg', { stage: 'juvenile' });
    const adult = kameIconSvg('kame-icon-svg', { stage: 'adult' });
    const elder = kameIconSvg('kame-icon-svg', { stage: 'elder' });
    const ventral = kameVentralIconSvg('adult');

    assert.ok(hatchling.includes('#263842'));
    assert.ok(juvenile.includes('#5f7440'));
    assert.ok(adult.includes('#2f8f6a'));
    assert.ok(elder.includes('#8cc63f'));
    assert.ok(ventral.includes('#e4f3d8'));
  });

  it('skips Kame flip animation under prefers-reduced-motion (R12)', () => {
    const prevWindow = (globalThis as Record<string, unknown>).window;
    const iconClasses = new Set<string>();
    const storyArchiveIcon = {
      innerHTML: '',
      classList: {
        add: (c: string) => iconClasses.add(c),
        remove: (c: string) => iconClasses.delete(c),
        contains: (c: string) => iconClasses.has(c),
      },
    };
    try {
      (globalThis as Record<string, unknown>).window = {
        matchMedia: () => ({ matches: true }),
        setTimeout: globalThis.setTimeout.bind(globalThis),
        clearTimeout: globalThis.clearTimeout.bind(globalThis),
      };
      const hud = new HudController({ storyArchiveIcon } as unknown as ConstructorParameters<typeof HudController>[0]);
      (hud as unknown as { _flipKameToStage: (s: string) => void })._flipKameToStage('adult');
      assert.equal(iconClasses.has('is-flipping-mid'), false);
      assert.equal(hud.getKameStage(), 'adult');
      assert.ok(storyArchiveIcon.innerHTML.includes('#2f8f6a'));
    } finally {
      (globalThis as Record<string, unknown>).window = prevWindow;
    }
  });

  it('jumps backward from elder to hatchling on backward chapter jump (R12)', () => {
    assert.equal(getKameLifeStage(4, 4), 'elder');
    assert.equal(getKameLifeStage(1, 4), 'hatchling');
  });

  it('identifies the guide as Kame and never Gemini Marine Guide in system prompt (S2)', () => {
    const prompt = buildSystemInstruction({
      entityId: 'scene_whale',
      entityKind: 'scene',
      name: 'Bull Sperm Whale',
      depthLabel: 'Surface • 0 m',
      description: 'Diving sperm whale',
      interaction: 'Click to inspect',
      activeDiver: 'whale',
      currentDepthMeters: 0,
      pressureAtm: 1,
      tempC: -1.2,
      phase: 'SURFACE',
      xrayMode: false,
    });
    assert.ok(prompt.includes('Kame'));
    assert.ok(!prompt.includes('Gemini Marine Guide'));
  });
});
