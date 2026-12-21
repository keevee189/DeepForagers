import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { LiveVoiceClient, SILENCE_EXIT_MS, isMockVoiceTestMode } from '../ts/liveVoiceClient.js';
import {
  VOICE_QA_STORAGE_KEYS,
  VoiceDockController,
  buildVoiceSystemInstruction,
  isVoiceTestMode,
  loadVoiceQaSettings,
  saveVoiceQaSettings,
} from '../ts/voiceDock.js';
import { makeClassList, makeDom, makeEl } from './helpers/voiceDockHarness.js';

describe('kame-hold-to-talk: test mode, mockVoice, and spoken language', () => {
  it('forces voice limit to 1 when ?test=true without overwriting localStorage', () => {
    assert.equal(isVoiceTestMode('?diver=whale&test=true'), true);
    assert.equal(isVoiceTestMode('?diver=whale'), false);
    assert.equal(isVoiceTestMode(undefined), false);
  });

  it('activates mock voice mode only when both ?test=true and mockVoice=1|true are set, and simulates a full turn or clean cancel', async (t) => {
    assert.equal(isMockVoiceTestMode('?diver=whale&test=true&mockVoice=1'), true);
    assert.equal(isMockVoiceTestMode('?test=true&mockVoice=true'), true);
    assert.equal(isMockVoiceTestMode('?test=true'), false);
    assert.equal(isMockVoiceTestMode('?mockVoice=1'), false);
    assert.equal(isMockVoiceTestMode(undefined), false);

    t.mock.timers.enable({ apis: ['setTimeout'] });
    const phases: string[] = [];
    const turns: Array<{ question: string; answer: string; interrupted: boolean }> = [];
    const client = new LiveVoiceClient({
      mockMode: true,
      onPhaseChange: (p) => phases.push(p),
      onTurnComplete: (res) => turns.push(res),
    });

    const started = await client.startHandsFree('CTX');
    assert.equal(started, true);
    assert.equal(client.getPhase(), 'listening');

    t.mock.timers.tick(450);
    assert.equal(client.getPhase(), 'thinking');

    t.mock.timers.tick(300);
    assert.equal(client.getPhase(), 'answering');

    t.mock.timers.tick(500);
    assert.equal(client.getPhase(), 'listening');
    assert.equal(turns.length, 1);
    assert.equal(turns[0]!.interrupted, false);

    // Second scripted follow-up turn (+1.5 s after turn 1)
    t.mock.timers.tick(1500);
    assert.equal(client.getPhase(), 'listening');
    t.mock.timers.tick(450);
    assert.equal(client.getPhase(), 'thinking');
    t.mock.timers.tick(300);
    assert.equal(client.getPhase(), 'answering');
    t.mock.timers.tick(500);
    assert.equal(client.getPhase(), 'listening');
    assert.equal(turns.length, 2);
    assert.equal(turns[1]!.interrupted, false);

    // Normal silence exit ends at idle after turn 2
    t.mock.timers.tick(SILENCE_EXIT_MS);
    assert.equal(client.getPhase(), 'idle');
    assert.deepEqual(phases, [
      'listening',
      'thinking',
      'answering',
      'listening',
      'thinking',
      'answering',
      'listening',
      'idle',
    ]);

    // Early cancellation clears mock timers and emits an interrupted turn with empty answer
    await client.startHandsFree('CTX');
    assert.equal(client.getPhase(), 'listening');
    client.stopEarly();
    assert.equal(client.getPhase(), 'idle');
    t.mock.timers.tick(4000);
    assert.equal(turns.length, 3);
    assert.equal(turns[2]!.interrupted, true);
    assert.equal(turns[2]!.answer, '');
    client.dispose();
  });

  it('exposes 0 and 1 limit options in ?test=true mode without persisting them to localStorage', () => {
    const prevWindow = (globalThis as Record<string, unknown>).window;
    const prevDocument = (globalThis as Record<string, unknown>).document;
    const prevNavigatorDesc = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
    const store = new Map<string, string>([[VOICE_QA_STORAGE_KEYS.enabled, 'true']]);
    try {
      Object.defineProperty(globalThis, 'navigator', {
        value: { onLine: true },
        configurable: true,
      });
      (globalThis as Record<string, unknown>).window = {
        location: { search: '?diver=whale&test=true' },
        localStorage: {
          getItem: (k: string) => store.get(k) ?? null,
          setItem: (k: string, v: string) => {
            store.set(k, v);
          },
        },
        addEventListener: () => {},
        setTimeout: globalThis.setTimeout.bind(globalThis),
        clearTimeout: globalThis.clearTimeout.bind(globalThis),
      };
      (globalThis as Record<string, unknown>).document = {
        createElement: () => ({
          value: '',
          textContent: '',
          dataset: {} as Record<string, string>,
        }),
      };

      const options: Array<{ value: string; textContent: string; dataset: Record<string, string> }> = [
        { value: '4', textContent: '4 (Recommended)', dataset: {} },
        { value: '6', textContent: '6', dataset: {} },
        { value: '8', textContent: '8', dataset: {} },
      ];
      const settingsVoiceLimitSelect = makeEl({
        options,
        insertBefore: (
          node: { value: string; textContent: string; dataset: Record<string, string> },
          ref: unknown
        ) => {
          const idx = options.indexOf(ref as (typeof options)[number]);
          if (idx >= 0) options.splice(idx, 0, node);
          else options.unshift(node);
        },
      });
      Object.defineProperty(settingsVoiceLimitSelect, 'firstChild', {
        get: () => options[0] ?? null,
      });
      const storyVoiceLimitMsg = makeEl({ classList: makeClassList(['hidden']) });
      const kameVoiceCount = makeEl({ classList: makeClassList(['hidden']) });

      const ctrl = new VoiceDockController(
        makeDom({
          kameVoiceCount,
          storyVoiceLimitMsg,
          qaBars: makeEl({ classList: makeClassList(['hidden']) }),
          btnGeminiSend: makeEl(),
          btnFactAskSend: makeEl(),
          settingsVoiceLimitSelect,
        }),
        {
          isDiveStarted: () => true,
          isScreensaverActive: () => false,
          isGeminiEnabled: () => true,
          isGeminiDrawerOpen: () => false,
          isChatStreaming: () => false,
          getChapterKey: () => 'diver:whale',
          getSystemInstruction: () => 'ctx',
          onTapKame: () => {},
          onOpenTypeInstead: () => {},
          onOpenFactDrawerForVoice: () => {},
          onRecordChatQa: () => {},
          onSuspendStory: () => {},
          onResumeStory: () => {},
          onRecordQa: () => {},
        }
      );

      assert.deepEqual(
        options.map((o) => o.value),
        ['0', '1', '4', '6', '8']
      );
      assert.equal(settingsVoiceLimitSelect.value, '1');
      assert.equal(ctrl.isBudgetExhausted(), false);

      settingsVoiceLimitSelect.value = '0';
      settingsVoiceLimitSelect.dispatch('change');
      assert.equal(ctrl.isBudgetExhausted(), true);
      assert.equal(kameVoiceCount.textContent, '0/0');
      assert.equal(storyVoiceLimitMsg.classList.contains('hidden'), false);
      assert.equal(store.get(VOICE_QA_STORAGE_KEYS.limitPerChapter), undefined);
    } finally {
      (globalThis as Record<string, unknown>).window = prevWindow;
      (globalThis as Record<string, unknown>).document = prevDocument;
      if (prevNavigatorDesc) {
        Object.defineProperty(globalThis, 'navigator', prevNavigatorDesc);
      }
    }
  });

  it('persists spoken inputLanguage with en-US default and appends language hint to voice instruction', () => {
    const store = new Map<string, string>();
    const mockStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
    };
    assert.equal(loadVoiceQaSettings(mockStorage).inputLanguage, 'en-US');
    saveVoiceQaSettings(mockStorage, { enabled: true, limitPerChapter: 4, inputLanguage: 'pt-BR' });
    assert.equal(loadVoiceQaSettings(mockStorage).inputLanguage, 'pt-BR');
    store.set(VOICE_QA_STORAGE_KEYS.inputLanguage, 'invalid-lang');
    assert.equal(loadVoiceQaSettings(mockStorage).inputLanguage, 'en-US');

    const promptPt = buildVoiceSystemInstruction('BASE', 'pt-BR');
    assert.ok(promptPt.includes('Portuguese (pt-BR)'));
    const promptAuto = buildVoiceSystemInstruction('BASE', 'auto');
    assert.ok(!promptAuto.includes('transcribe and interpret their speech'));
  });
});
