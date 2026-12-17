import assert from 'node:assert/strict';
import test from 'node:test';
import { formatSpeciesCoinLabel, buildUnifiedQaCardDom } from '../ts/ui/chatHistoryUi.js';
import { clampFactPopupPosition } from '../ts/ui/sceneText.js';

interface MockEl {
  tagName: string;
  className: string;
  textContent: string;
  innerHTML: string;
  title: string;
  type?: string;
  disabled?: boolean;
  dataset: Record<string, string>;
  attributes: Record<string, string>;
  children: MockEl[];
  listeners: Record<string, Array<(ev?: unknown) => void>>;
  classList: {
    add: (...c: string[]) => void;
    remove: (...c: string[]) => void;
    toggle: (c: string, force?: boolean) => void;
    contains: (c: string) => boolean;
  };
  appendChild: (child: MockEl) => MockEl;
  setAttribute: (k: string, v: string) => void;
  getAttribute: (k: string) => string | undefined;
  addEventListener: (ev: string, fn: (ev?: unknown) => void) => void;
  querySelector: (sel: string) => MockEl | null;
  click: () => void;
}

function makeEl(tagName = 'div'): MockEl {
  const classes = new Set<string>();
  const el: MockEl = {
    tagName: tagName.toUpperCase(),
    className: '',
    textContent: '',
    innerHTML: '',
    title: '',
    dataset: {},
    attributes: {},
    children: [],
    listeners: {},
    classList: {
      add: (...cs) => cs.forEach((c) => classes.add(c)),
      remove: (...cs) => cs.forEach((c) => classes.delete(c)),
      toggle: (c, force) => {
        if (force === undefined ? !classes.has(c) : force) classes.add(c);
        else classes.delete(c);
      },
      contains: (c) => classes.has(c),
    },
    appendChild(child) {
      el.children.push(child);
      return child;
    },
    setAttribute(k, v) {
      el.attributes[k] = v;
    },
    getAttribute(k) {
      return el.attributes[k];
    },
    addEventListener(ev, fn) {
      (el.listeners[ev] ??= []).push(fn);
    },
    querySelector(sel) {
      const cls = sel.startsWith('.') ? sel.slice(1) : '';
      const walk = (node: MockEl): MockEl | null => {
        if (cls && node.className.split(/\s+/).includes(cls)) return node;
        for (const c of node.children) {
          const hit = walk(c);
          if (hit) return hit;
        }
        return null;
      };
      return walk(el);
    },
    click() {
      for (const fn of el.listeners.click ?? []) fn({});
    },
  };
  return el;
}

test('formatSpeciesCoinLabel trims parenthetical taxonomy and whitespace', () => {
  assert.equal(
    formatSpeciesCoinLabel('Bull Sperm Whale (Physeter macrocephalus)'),
    'Bull Sperm Whale'
  );
  assert.equal(formatSpeciesCoinLabel('  Emperor Penguin  '), 'Emperor Penguin');
});

test('clampFactPopupPosition returns null on mobile or missing anchor and clamps on desktop', () => {
  assert.equal(clampFactPopupPosition(200, 300, 390, 844), null);
  assert.equal(clampFactPopupPosition(undefined, 300, 1280, 800), null);

  const normal = clampFactPopupPosition(300, 260, 1280, 800);
  assert.ok(normal);
  assert.equal(normal.left, 328);
  assert.ok(normal.top >= 76 && normal.top <= 800 - 320 - 96);

  // Near right-side Gemini drawer in coin mode: anchors directly above/aligned with the coin
  const nearCoin = clampFactPopupPosition(1210, 500, 1280, 800, { mode: 'coin' });
  assert.ok(nearCoin);
  assert.equal(nearCoin.left, 1210 - 352 + 24);
  assert.equal(nearCoin.top, 500 - 320 - 12);
});

test('buildUnifiedQaCardDom renders bottom-right animal coin without inline subject pill', () => {
  const prevDoc = globalThis.document;
  (globalThis as unknown as { document: { createElement: (t: string) => MockEl } }).document = {
    createElement: (t: string) => makeEl(t),
  };
  try {
    let renderedPortrait = false;
    let clickedCoin = false;
    const footer = makeEl('div') as unknown as HTMLDivElement;
    const speakBtn = makeEl('button') as unknown as HTMLButtonElement;

    const card = buildUnifiedQaCardDom('What does it eat?', {
      subjectName: 'Bull Sperm Whale (Physeter macrocephalus)',
      subjectTarget: { kind: 'diver', diver: 'whale' },
      replayDisabled: false,
      speakFooter: { footer, speakBtn },
      onRenderPortrait: () => {
        renderedPortrait = true;
      },
      onSubjectClick: () => {
        clickedCoin = true;
      },
      onCopy: async () => true,
      onReplay: () => undefined,
      onDelete: () => undefined,
    });

    const root = card.root as unknown as MockEl;
    assert.equal(root.querySelector('.gemini-qa-subject'), null);
    const coin = root.querySelector('.gemini-qa-coin');
    assert.ok(coin);
    assert.equal(coin.dataset.speciesLabel, 'Bull Sperm Whale');
    assert.equal(renderedPortrait, true);
    coin.click();
    assert.equal(clickedCoin, true);
  } finally {
    (globalThis as unknown as { document: typeof prevDoc }).document = prevDoc;
  }
});
