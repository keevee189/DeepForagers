import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { evaluateDolphinMudRingState, DOLPHIN_MUD_RING_DURATION_SEC } from '../../ts/episodes/dolphinMudRing.js';
import { smallSideCard } from '../../ts/render/sideCards.js';
import { createEpisodeTripState } from '../../ts/simEngine.js';
import type { DolphinMudRingState } from '../../ts/types.js';

/** Widths in the app's own font, measured in a browser: labels in 700 11.5px Nunito, values in 800 12px Nunito. */
const LABEL_PX: Record<string, number> = { 'Ring Size': 49, 'Mullet Caught': 77 };
const VALUE_PX: Record<string, number> = { Forming: 45, 'Forming...': 56, 'Closed (~8.0 m)': 90, 'Fading (~8.0 m)': 89, Settling: 45 };
/** Every "Whipped (~x.x m)" is 103 px wide (all digits are equally wide). Other words: a generous 7 px per letter. */
const valuePx = (text: string): number => (/^Whipped \(~\d\.\d m\)$/.test(text) ? 103 : VALUE_PX[text] ?? text.length * 7);
const labelPx = (text: string): number => LABEL_PX[text] ?? text.length * 7;
const PADDING_PX = 12;
const MIN_GAP_PX = 10;

describe('dolphin-ring-size-touches: the small numbers card keeps its words apart', () => {
  it('leaves a gap between every label and its value, through the whole story', () => {
    const ep = createEpisodeTripState('dolphin_mud_ring', 'whale', { viewportWidth: 390 }).episode as DolphinMudRingState;
    const tooTight = new Set<string>();
    let whipped = 0;
    for (let t = 0; t <= DOLPHIN_MUD_RING_DURATION_SEC; t += 0.5) {
      const now = evaluateDolphinMudRingState(t);
      Object.assign(ep, { chapter: now.chapter, mulletCaught: now.mulletCaught, ringStageLabel: now.ringStageLabel });
      if (now.ringStageLabel.startsWith('Whipped')) whipped++;
      const card = smallSideCard(ep);
      assert.ok(card.w <= 390 - 2 * 14, `the card fits on the screen: ${card.w} px`);
      for (const { label, value } of card.rows) {
        if (!label) continue;
        const gap = card.w - 2 * PADDING_PX - labelPx(label) - valuePx(value);
        if (gap < MIN_GAP_PX) tooTight.add(`${label} | ${value}: ${gap} px`);
      }
    }
    assert.ok(whipped > 0, 'the longest value was tried');
    assert.deepEqual([...tooTight], [], `at least ${MIN_GAP_PX} px between a label and its value`);
  });
});
