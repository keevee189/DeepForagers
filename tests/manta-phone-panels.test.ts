import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createMantaRicochetState, shrinkMantaPanel, stepMantaRicochetEpisode, toggleMantaPanel } from '../ts/episodes.js';
import { mantaPanels, mantaTelemetryCardRect } from '../ts/render/mantaPanels.js';
import type { MantaRicochetState } from '../ts/types.js';

/** `plans/features/phone-view` §2: small by default, tap for more, tap again to shrink. */
describe('manta panels on an upright phone', () => {
  const [W, H] = [390, 844];
  const open = (ep: MantaRicochetState, w = W, h = H): string[] =>
    Object.entries(mantaPanels(ep, w, h)).flatMap(([name, box]) => (box && box.alpha > 0.5 ? [name] : []));
  /** Plays on to a point of the story clock; chapter 3 runs from 62 to 95 s. */
  const playTo = (ep: MantaRicochetState, sec: number): void => {
    while (ep.elapsed < sec) stepMantaRicochetEpisode(ep, 0.1);
  };
  const fresh = (): MantaRicochetState => createMantaRicochetState(0, W, H);

  it('starts with the numbers, opens the close-up in chapter 3, then leaves its icon', () => {
    const ep = fresh();
    assert.deepEqual(open(ep), ['numbers']);
    playTo(ep, 78);
    assert.deepEqual(open(ep), ['lens'], 'only one big panel');
    playTo(ep, 97);
    assert.deepEqual(open(ep), ['numbers', 'icon']);
    toggleMantaPanel(ep, 'lens');
    assert.deepEqual(open(ep), ['lens'], 'the icon opens it in a later chapter');
    toggleMantaPanel(ep, 'lens');
    assert.deepEqual(open(ep), ['numbers', 'icon']);
  });

  it('opens and shrinks the full card, and chapter 3 closes it for the close-up', () => {
    const ep = fresh();
    toggleMantaPanel(ep, 'card');
    assert.deepEqual(open(ep), ['card']);
    toggleMantaPanel(ep, 'card');
    assert.deepEqual(open(ep), ['numbers']);
    toggleMantaPanel(ep, 'card');
    playTo(ep, 78);
    assert.deepEqual(open(ep), ['lens']);
  });

  it('keeps the close-up shrunk for the rest of chapter 3, and shows it again when the chapter starts over', () => {
    const ep = fresh();
    playTo(ep, 74);
    toggleMantaPanel(ep, 'lens');
    playTo(ep, 80);
    assert.deepEqual(open(ep), ['numbers', 'icon']);
    ep.elapsed = 62;
    stepMantaRicochetEpisode(ep, 0);
    playTo(ep, 78);
    assert.deepEqual(open(ep), ['lens']);
  });

  it('never opens two big panels when one is tapped while the other is open', () => {
    const ep = fresh();
    playTo(ep, 97);
    toggleMantaPanel(ep, 'card');
    assert.deepEqual(open(ep), ['card', 'icon']);
    toggleMantaPanel(ep, 'lens');
    assert.deepEqual(open(ep), ['lens']);
  });

  it('Esc shrinks what the player opened, and leaves the story\'s own close-up alone', () => {
    const ep = fresh();
    assert.equal(shrinkMantaPanel(ep), false);
    toggleMantaPanel(ep, 'card');
    assert.equal(shrinkMantaPanel(ep), true);
    assert.deepEqual(open(ep), ['numbers']);
    playTo(ep, 78);
    assert.equal(shrinkMantaPanel(ep), false);
    playTo(ep, 97);
    toggleMantaPanel(ep, 'lens');
    assert.equal(shrinkMantaPanel(ep), true);
    assert.deepEqual(open(ep), ['numbers', 'icon']);
  });

  it('counts the icon\'s time only while the story runs, so a pause freezes its pulse', () => {
    const ep = fresh();
    playTo(ep, 97);
    const sec = ep.lensIconSec ?? 0;
    assert.ok(sec > 0);
    stepMantaRicochetEpisode(ep, 0);
    assert.equal(ep.lensIconSec, sec);
  });

  it('leaves every other screen as it was, whatever was opened on the phone', () => {
    for (const [w, h] of [[844, 390], [768, 1024], [1280, 800]] as const) {
      const ep = fresh();
      toggleMantaPanel(ep, 'lens');
      assert.deepEqual(open(ep, w, h), ['card'], `${w}x${h}`);
      playTo(ep, 78);
      assert.deepEqual(open(ep, w, h), ['card', 'lens'], `${w}x${h} in chapter 3`);
    }
    assert.deepEqual(mantaTelemetryCardRect(1280, 800), { x: 1114, y: 368, w: 152, h: 224 });
  });

  it('keeps every panel on screen and under the dive readouts', () => {
    for (const [w, h] of [[320, 568], [360, 640], [390, 844], [600, 960]] as const) {
      const ep = fresh();
      const boxes = [mantaPanels(ep, w, h).numbers!];
      playTo(ep, 97);
      for (const panel of ['card', 'lens'] as const) {
        toggleMantaPanel(ep, panel);
        boxes.push(mantaPanels(ep, w, h)[panel]!);
      }
      for (const { rect } of boxes) {
        assert.ok(rect.x >= 8 && rect.x + rect.w <= w - 8 && rect.y >= 104 + 8, `${w}x${h}: ${JSON.stringify(rect)}`);
        assert.ok(rect.w >= 44 && rect.h >= 44, 'large enough for a finger');
      }
    }
  });

  it('clears the sideways chapter circle on iPhone SE (667×375) and wider landscape phones', () => {
    for (const [w, h] of [[667, 375], [844, 390]] as const) {
      const ep = fresh();
      playTo(ep, 78);
      const lens = mantaPanels(ep, w, h).lens!;
      const circleTop = h - 122;
      assert.ok(
        lens.rect.y + lens.rect.h <= circleTop - 8,
        `${w}x${h}: lens bottom ${lens.rect.y + lens.rect.h} must clear chapter circle top ${circleTop}`
      );
    }
  });
});
