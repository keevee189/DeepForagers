import { afterEach, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DIVER_ORDER } from '../ts/divers.js';
import { EPISODE_CATALOG } from '../ts/episodes.js';
import type { SimulationState } from '../ts/types.js';
import { buildAtlasCatalog } from '../ts/ui/atlasCatalog.js';
import { ExperienceCard } from '../ts/ui/experienceCard.js';
import { buildBrandText } from '../ts/ui/hudText.js';

/** Just enough of a DOM element for the card. */
class FakeNode {
  className = '';
  textContent = '';
  readonly attributes = new Map<string, string>();
  readonly children: FakeNode[] = [];
  readonly listeners = new Map<string, (e: unknown) => void>();
  private readonly classes = new Set<string>();
  readonly classList = {
    add: (...names: string[]): void => names.forEach((n) => this.classes.add(n)),
    remove: (...names: string[]): void => names.forEach((n) => this.classes.delete(n)),
    contains: (name: string): boolean => this.classes.has(name),
  };
  addEventListener(type: string, fn: (e: unknown) => void): void { this.listeners.set(type, fn); }
  setAttribute(name: string, value: string): void { this.attributes.set(name, value); }
  append(...nodes: FakeNode[]): void { this.children.push(...nodes); }
  contains(node: unknown): boolean { return node === this || this.children.some((c) => c.contains(node)); }
  focus(): void { focused = this; }
}

let focused: FakeNode | null = null;
const saved = { document: globalThis.document, Node: globalThis.Node };

function setup(start: { paused?: boolean; hover?: boolean; started?: boolean } = {}) {
  const page = new FakeNode();
  Object.assign(globalThis, { Node: FakeNode, document: Object.assign(page, { createElement: () => new FakeNode() }) });
  const world = { paused: start.paused ?? start.hover ?? false, hover: start.hover ?? false, factCard: false };
  const [card, button, playPause] = [new FakeNode(), new FakeNode(), new FakeNode()];
  card.classList.add('hidden');
  const el = (n: FakeNode): HTMLElement => n as unknown as HTMLElement;
  const sut = new ExperienceCard(
    { card: el(card), button: el(button) as HTMLButtonElement, playPause: el(playPause) },
    {
      getState: () => ({ diver: 'whale', episode: null }) as unknown as SimulationState,
      isStarted: () => start.started ?? true,
      isPaused: () => world.paused,
      setPaused: (flag) => { world.paused = flag; },
      isPausedByHeroHover: () => world.hover,
      setPausedByHeroHover: (flag) => { world.hover = flag; },
      setHeroInspectLatched: () => {},
    },
    () => {
      if (!world.factCard) return;
      world.factCard = false;
      world.paused = false;
    }
  );
  return {
    sut, world, button, card, playPause,
    click: () => button.listeners.get('click')!({}),
    pointerDown: (target: FakeNode) => page.listeners.get('pointerdown')!({ target }),
  };
}

describe('the card behind the story icon', () => {
  beforeEach(() => { focused = null; });
  afterEach(() => { Object.assign(globalThis, saved); });

  it('pauses while open and goes on after a second click, with the focus back on the icon', () => {
    const t = setup();
    t.click();
    assert.deepEqual([t.sut.isOpen(), t.world.paused, t.sut.hasPauseOwnership()], [true, true, true]);
    assert.equal(focused, t.card);
    t.click();
    assert.deepEqual([t.sut.isOpen(), t.world.paused, t.sut.hasPauseOwnership()], [false, false, false]);
    assert.equal(focused, t.button);
  });

  it('keeps a pause from before', () => {
    const t = setup({ paused: true });
    t.click();
    t.click();
    assert.equal(t.world.paused, true);
  });

  it('takes over the pause of a hovered animal and goes on afterwards', () => {
    const t = setup({ hover: true });
    t.click();
    assert.deepEqual([t.world.hover, t.world.paused], [false, true]);
    t.click();
    assert.equal(t.world.paused, false);
  });

  it('closes on a click outside, but leaves Play/Pause to decide about the pause', () => {
    const t = setup();
    t.click();
    t.pointerDown(t.card);
    t.pointerDown(t.playPause);
    assert.equal(t.sut.isOpen(), true);
    t.sut.release();
    assert.deepEqual([t.sut.isOpen(), t.world.paused, t.sut.hasPauseOwnership()], [false, true, false]);

    const u = setup();
    u.click();
    u.pointerDown(new FakeNode());
    assert.deepEqual([u.sut.isOpen(), u.world.paused], [false, false]);
  });

  it('replaces an open fact card and takes over its pause', () => {
    const t = setup({ paused: true });
    t.world.factCard = true;
    t.click();
    assert.deepEqual([t.world.factCard, t.world.paused], [false, true]);
    t.click();
    assert.equal(t.world.paused, false);
  });

  it('stays closed on the start screen', () => {
    const t = setup({ started: false });
    t.click();
    assert.deepEqual([t.sut.isOpen(), t.world.paused], [false, false]);
  });

  it('has a card, a name and a place for every story and dive', () => {
    const ids = new Set(buildAtlasCatalog().map((e) => e.id));
    for (const diver of DIVER_ORDER) {
      const brand = buildBrandText(diver);
      assert.ok(ids.has(`diver:${diver}`) && brand.title && brand.subtitle, diver);
    }
    for (const ep of Object.values(EPISODE_CATALOG)) {
      const brand = buildBrandText('whale', ep.id);
      assert.ok(ids.has(`episode:${ep.id}`) && brand.title && brand.subtitle && ep.emoji, ep.id);
    }
  });
});
