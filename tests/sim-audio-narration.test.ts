import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { OceanAudio } from '../ts/audio.js';
import {
  DocumentaryNarrator,
  EPISODE_BOUNDARY_HOLD_MAX_SEC,
  NARRATION_CUES,
  clampEpisodeDtForNarration,
  getDescentMilestoneCueId,
  pickNaturalistVoice,
  pickReadAloudVoice,
  shouldTriggerNarrationCue,
} from '../ts/narrator.js';

describe('Audio Resilience Outside Browser DOM', () => {
  it('safely handles init and playback calls when window/AudioContext is unavailable', () => {
    const audio = new OceanAudio();
    assert.doesNotThrow(() => {
      audio.init();
      audio.setEnabled(false);
      audio.setEnabled(true);
      audio.playSpout();
      audio.playSplash();
      audio.playWeddellTrill();
      audio.playBubbleFlush();
      audio.playNarwhalClick(false);
      audio.playNarwhalClick(true);
      audio.playTuskTap();
      audio.playSonarClick(true, 0.9);
      audio.playChime();
      audio.playVictory();
      audio.playCompleteTripleChime();
      audio.playIceCrack();
      audio.playFrostShimmer();
      audio.playVentRumble();
      audio.playMineralShimmer();
      audio.playHumpbackTrumpet();
      audio.playBubbleNetChorus();
    });
  });

  it('reuses a single cached 2-second noise buffer across the habitat bed and all 6 filtered-noise SFX', () => {
    let createBufferCalls = 0;
    const bufferSources: Array<{ loop: boolean; startArgs: number[]; buffer: unknown }> = [];
    const noopParam = {
      value: 0,
      setValueAtTime: () => {},
      linearRampToValueAtTime: () => {},
      exponentialRampToValueAtTime: () => {},
      setTargetAtTime: () => {},
    };

    class MockAudioContext {
      public readonly sampleRate = 48_000;
      public readonly currentTime = 1.5;
      public readonly state = 'running';
      public readonly destination = {};
      public resume = async () => {};
      public createGain = () => ({ gain: { ...noopParam }, connect: () => {} });
      public createBiquadFilter = () => ({
        type: 'lowpass',
        frequency: { ...noopParam },
        Q: { ...noopParam },
        connect: () => {},
      });
      public createOscillator = () => ({
        type: 'sine',
        frequency: { ...noopParam },
        connect: () => {},
        start: () => {},
        stop: () => {},
      });
      public createBuffer = (_channels: number, length: number, sampleRate: number) => {
        createBufferCalls += 1;
        const data = new Float32Array(length);
        return {
          duration: length / sampleRate,
          getChannelData: () => data,
        };
      };
      public createBufferSource = () => {
        const record = { loop: false, startArgs: [] as number[], buffer: null as unknown };
        bufferSources.push(record);
        return {
          get buffer() {
            return record.buffer;
          },
          set buffer(v: unknown) {
            record.buffer = v;
          },
          get loop() {
            return record.loop;
          },
          set loop(v: boolean) {
            record.loop = v;
          },
          connect: () => {},
          start: (...args: number[]) => {
            record.startArgs = args;
          },
          stop: () => {},
        };
      };
    }

    const globalObj = globalThis as { window?: unknown };
    const hadWindow = 'window' in globalObj;
    const prevWindow = globalObj.window;
    globalObj.window = { AudioContext: MockAudioContext };

    try {
      const audio = new OceanAudio();
      audio.init();
      audio.playSpout();
      audio.playSplash();
      audio.playBubbleFlush();
      audio.playIceCrack();
      audio.playVentRumble();
      audio.playGlideEngage();

      // Bed: 3 looped noise layers (rumble, slosh, hiss) share the cached noise buffer; 3 crackle loops use their own buffers.
      const BED_SOURCES = 6;
      assert.equal(createBufferCalls, 4, '1 shared 2-s noise buffer + 3 crackle buffers');
      assert.equal(bufferSources.length, BED_SOURCES + 6);
      const noiseBuffer = bufferSources[0]!.buffer;
      for (let i = 0; i < BED_SOURCES; i++) assert.equal(bufferSources[i]!.loop, true);
      for (let i = 0; i < 3; i++) assert.equal(bufferSources[i]!.buffer, noiseBuffer);

      const expectedDurations = [0.75, 0.9, 0.34, 0.24, 0.9, 0.65];
      for (let i = 0; i < expectedDurations.length; i++) {
        assert.equal(bufferSources[BED_SOURCES + i]!.buffer, noiseBuffer, 'SFX reuse the cached noise buffer');
        const args = bufferSources[BED_SOURCES + i]!.startArgs;
        assert.equal(args.length, 3);
        assert.ok(args[1]! >= 0 && args[1]! <= 2 - expectedDurations[i]! + 1e-6);
        assert.equal(args[2], expectedDurations[i]);
      }
    } finally {
      if (hadWindow) {
        globalObj.window = prevWindow;
      } else {
        delete globalObj.window;
      }
    }
  });
});

describe('Documentary Voiceover Narration & Audio Ducking', () => {
  it('provides information-dense naturalist cues for all episode chapters, hunts, and species-unique returns', () => {
    const keys = Object.keys(NARRATION_CUES);
    assert.ok(keys.length >= 36, `expected expanded cue catalog, got ${keys.length}`);

    for (const id of [
      'brinicle_ch0',
      'brinicle_ch1',
      'brinicle_ch2',
      'brinicle_ch3',
      'hydrothermal_ch0',
      'hydrothermal_ch1',
      'hydrothermal_ch2',
      'hydrothermal_ch3',
      'launch_whale',
      'launch_seal',
      'launch_weddell',
      'launch_narwhal',
      'hunt_colossal',
      'hunt_whale_pelagic',
      'hunt_seal_pelagic',
      'hunt_weddell_ice',
      'hunt_narwhal_trench',
    ] as const) {
      const cue = NARRATION_CUES[id];
      assert.equal(cue.priority, 'major');
      const wordCount = cue.text.trim().split(/\s+/).length;
      assert.ok(wordCount >= 16 && wordCount <= 36, `${id} wordCount=${wordCount} out of spoken range`);
      assert.ok(cue.clipPath.startsWith('audio/narration/'));
    }

    assert.equal(getDescentMilestoneCueId('whale', 100), 'adapt_whale_lungs');
    assert.equal(getDescentMilestoneCueId('seal', 225), 'adapt_seal_bradycardia');
    assert.equal(getDescentMilestoneCueId('weddell', 105), 'adapt_weddell_spleen');
    assert.equal(getDescentMilestoneCueId('narwhal', 160), 'adapt_narwhal_sonar');
    assert.equal(getDescentMilestoneCueId('whale', 9999), null);
  });

  it('enforces anti-queue pacing, 2x auto-skip, deduplication, and major-cue priority', () => {
    const spoken = new Set<string>(['launch_whale']);

    // Skips when disabled, paused, already spoken, or at >= 2x speed
    assert.equal(
      shouldTriggerNarrationCue({
        enabled: false,
        paused: false,
        speedMultiplier: 1,
        cueId: 'brinicle_ch0',
        priority: 'major',
        isCurrentlySpeaking: false,
        alreadySpokenInTrip: spoken,
      }),
      false
    );
    assert.equal(
      shouldTriggerNarrationCue({
        enabled: true,
        paused: true,
        speedMultiplier: 1,
        cueId: 'brinicle_ch0',
        priority: 'major',
        isCurrentlySpeaking: false,
        alreadySpokenInTrip: spoken,
      }),
      false
    );
    assert.equal(
      shouldTriggerNarrationCue({
        enabled: true,
        paused: false,
        speedMultiplier: 2,
        cueId: 'brinicle_ch0',
        priority: 'major',
        isCurrentlySpeaking: false,
        alreadySpokenInTrip: spoken,
      }),
      false
    );
    assert.equal(
      shouldTriggerNarrationCue({
        enabled: true,
        paused: false,
        speedMultiplier: 1,
        cueId: 'launch_whale',
        priority: 'major',
        isCurrentlySpeaking: false,
        alreadySpokenInTrip: spoken,
      }),
      false
    );

    // Drops overlapping standard cue, but lets major chapter beat replace older speech
    assert.equal(
      shouldTriggerNarrationCue({
        enabled: true,
        paused: false,
        speedMultiplier: 1.5,
        cueId: 'adapt_whale_lungs',
        priority: 'standard',
        isCurrentlySpeaking: true,
        alreadySpokenInTrip: spoken,
      }),
      false
    );
    assert.equal(
      shouldTriggerNarrationCue({
        enabled: true,
        paused: false,
        speedMultiplier: 1.5,
        cueId: 'brinicle_ch1',
        priority: 'major',
        isCurrentlySpeaking: true,
        alreadySpokenInTrip: spoken,
      }),
      true
    );
  });

  it('prefers warm British/naturalist English voices and handles ducking/non-DOM execution safely', () => {
    const picked = pickNaturalistVoice([
      { name: 'French Female', lang: 'fr-FR' },
      { name: 'Generic US', lang: 'en-US' },
      { name: 'Google UK English Male', lang: 'en-GB', localService: false },
    ]);
    assert.equal(picked?.name, 'Google UK English Male');
    assert.equal(pickNaturalistVoice([]), null);

    const audio = new OceanAudio();
    assert.equal(audio.isDucked, false);
    audio.setDucking(true);
    assert.equal(audio.isDucked, true);
    audio.setDucking(false);
    assert.equal(audio.isDucked, false);

    const narrator = new DocumentaryNarrator();
    assert.equal(narrator.speak('brinicle_ch0', false, 1), true);
    assert.equal(narrator.speak('brinicle_ch0', false, 1), false); // deduplicated in trip
    narrator.resetTrip();
    assert.equal(narrator.speak('brinicle_ch0', false, 1), true); // allowed after reset
    assert.equal(narrator.speak('brinicle_ch1', false, 2), false); // skipped at 2x
    narrator.setEnabled(false);
    assert.equal(narrator.speak('brinicle_ch2', false, 1), false);
  });

  it('pickReadAloudVoice prefers UK English female voices while leaving pickNaturalistVoice unchanged', () => {
    const chromeVoices = [
      { name: 'Google US English', lang: 'en-US', localService: false },
      { name: 'Google UK English Male', lang: 'en-GB', localService: false },
      { name: 'Google UK English Female', lang: 'en-GB', localService: false },
    ];
    assert.equal(pickReadAloudVoice(chromeVoices)?.name, 'Google UK English Female');
    assert.equal(pickNaturalistVoice(chromeVoices)?.name, 'Google UK English Male');

    const edgeVoices = [
      { name: 'Microsoft Ryan Online (Natural) - English (United Kingdom)', lang: 'en-GB', localService: false },
      { name: 'Microsoft Libby Online (Natural) - English (United Kingdom)', lang: 'en-GB', localService: false },
    ];
    assert.equal(
      pickReadAloudVoice(edgeVoices)?.name,
      'Microsoft Libby Online (Natural) - English (United Kingdom)'
    );

    const appleVoices = [
      { name: 'Daniel', lang: 'en-GB', localService: true },
      { name: 'Serena', lang: 'en-GB', localService: true },
    ];
    assert.equal(pickReadAloudVoice(appleVoices)?.name, 'Serena');

    const androidVoices = [
      { name: 'Daniel', lang: 'en-GB', localService: true },
      { name: 'English United Kingdom', lang: 'en_GB', localService: true },
      { name: 'Samantha', lang: 'en-US', localService: true },
    ];
    assert.equal(pickReadAloudVoice(androidVoices)?.name, 'English United Kingdom');

    // Generic UK voice containing "Female" must not be rejected by "male" substring match
    const genericFemaleVoices = [
      { name: 'Daniel', lang: 'en-GB', localService: true },
      { name: 'UK Female', lang: 'en-GB', localService: true },
    ];
    assert.equal(pickReadAloudVoice(genericFemaleVoices)?.name, 'UK Female');

    // Error-before-start retry excludes the failed voice and picks the next UK female / en-GB option
    const onlineAndLocal = [
      { name: 'Google UK English Female', lang: 'en-GB', localService: false },
      { name: 'Martha', lang: 'en-GB', localService: true },
    ];
    const primary = pickReadAloudVoice(onlineAndLocal);
    assert.equal(primary?.name, 'Google UK English Female');
    const retry = pickReadAloudVoice(onlineAndLocal.filter((v) => v !== primary));
    assert.equal(retry?.name, 'Martha');

    // Falls back to pickNaturalistVoice when no non-male en-GB voice exists
    const maleOnly = [
      { name: 'Daniel', lang: 'en-GB', localService: true },
      { name: 'Samantha', lang: 'en-US', localService: true },
    ];
    assert.equal(pickReadAloudVoice(maleOnly)?.name, 'Daniel');
    assert.equal(pickReadAloudVoice([]), null);
  });

  it('avoids caching null before AudioContext or on transient errors, deduplicates fetches, and guards async major cues', async () => {
    const globalObj = globalThis as { window?: unknown; fetch?: unknown };
    const hadWindow = 'window' in globalObj;
    const prevWindow = globalObj.window;
    const prevFetch = globalObj.fetch;

    let readyCtx: AudioContext | null = null;
    let startedBuffers = 0;
    const noopParam = {
      value: 0,
      setValueAtTime: () => {},
      linearRampToValueAtTime: () => {},
      exponentialRampToValueAtTime: () => {},
      cancelScheduledValues: () => {},
    };
    const mockCtx = {
      currentTime: 0,
      destination: {},
      decodeAudioData: async () => ({ duration: 1.0 }) as AudioBuffer,
      createGain: () => ({ gain: { ...noopParam }, connect: () => {} }),
      createBufferSource: () => ({
        buffer: null as AudioBuffer | null,
        playbackRate: { value: 1 },
        onended: null as (() => void) | null,
        connect: () => {},
        start: () => {
          startedBuffers += 1;
        },
        stop: () => {},
      }),
    } as unknown as AudioContext;

    const fetchCalls: string[] = [];
    let fetchMode: 'transient503' | '404' | 'ok' | 'deferred' = 'transient503';
    let resolveDeferred: ((resp: Response) => void) | null = null;

    globalObj.window = {};
    globalObj.fetch = async (input: string) => {
      fetchCalls.push(input);
      if (fetchMode === 'transient503') {
        return { ok: false, status: 503, arrayBuffer: async () => new ArrayBuffer(0) } as Response;
      }
      if (fetchMode === '404') {
        return { ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(0) } as Response;
      }
      if (fetchMode === 'deferred') {
        return new Promise<Response>((resolve) => {
          resolveDeferred = resolve;
        });
      }
      return { ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(8) } as Response;
    };

    try {
      const narrator = new DocumentaryNarrator({ getAudioContext: () => readyCtx });

      // 1. Speaking before AudioContext is ready must not poison clipCache
      assert.equal(narrator.speak('launch_whale', false, 1), true);
      await new Promise((r) => setTimeout(r, 0));
      assert.equal(fetchCalls.length, 0);

      // 2. Transient HTTP 503 must not poison clipCache
      readyCtx = mockCtx;
      narrator.resetTrip();
      fetchMode = 'transient503';
      assert.equal(narrator.speak('launch_whale', false, 1), true);
      await new Promise((r) => setTimeout(r, 0));
      assert.equal(fetchCalls.length, 1);

      // 3. Subsequent retry with 200 OK succeeds and plays decoded AudioBuffer
      narrator.resetTrip();
      fetchMode = 'ok';
      assert.equal(narrator.speak('launch_whale', false, 1), true);
      await new Promise((r) => setTimeout(r, 0));
      assert.equal(fetchCalls.length, 2);
      assert.equal(startedBuffers, 1);

      // 4. Permanent 404 IS cached so repeated playback does not re-fetch
      fetchMode = '404';
      assert.equal(narrator.speak('brinicle_ch0', false, 1), true);
      await new Promise((r) => setTimeout(r, 0));
      assert.equal(fetchCalls.length, 3);
      narrator.resetTrip();
      assert.equal(narrator.speak('brinicle_ch0', false, 1), true);
      await new Promise((r) => setTimeout(r, 0));
      assert.equal(fetchCalls.length, 3);

      // 5. Concurrent _loadClip calls for the same URL share one in-flight fetch
      fetchMode = 'deferred';
      const loader = (narrator as unknown as { _loadClip(p: string): Promise<AudioBuffer | null> });
      const p1 = loader._loadClip('audio/narration/shared_test.wav');
      const p2 = loader._loadClip('audio/narration/shared_test.wav');
      assert.equal(fetchCalls.length, 4);
      resolveDeferred!({ ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(8) } as Response);
      const [buf1, buf2] = await Promise.all([p1, p2]);
      assert.ok(buf1 && buf1 === buf2);

      // 6. In-flight async major cue blocks standard cues from preempting it before decode finishes
      narrator.resetTrip();
      fetchMode = 'deferred';
      assert.equal(narrator.speak('launch_seal', false, 1), true);
      assert.equal(narrator.speak('adapt_seal_bradycardia', false, 1), false);
      resolveDeferred!({ ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(8) } as Response);
      await new Promise((r) => setTimeout(r, 0));
      assert.equal(startedBuffers, 2);
      assert.equal(narrator.isSpeaking, true);

      // 7. With deferIfBusy: true, a major transition waits for the active clip to finish naturally before playing
      const startedNodes: AudioBufferSourceNode[] = [];
      const prevCreateBufferSource = mockCtx.createBufferSource;
      mockCtx.createBufferSource = () => {
        const node = prevCreateBufferSource();
        const origStart = node.start;
        node.start = () => {
          origStart();
          startedNodes.push(node);
        };
        return node;
      };
      narrator.resetTrip();
      fetchMode = 'ok';
      assert.equal(narrator.speak('launch_whale', false, 1, { deferIfBusy: true }), true);
      await new Promise((r) => setTimeout(r, 0));
      assert.equal(startedBuffers, 3);
      assert.equal(narrator.speak('hunt_whale_pelagic', false, 1, { deferIfBusy: true }), true);
      await new Promise((r) => setTimeout(r, 0));
      assert.equal(startedBuffers, 3, 'Deferred major cue must not interrupt active clip');
      assert.equal(narrator.isBusy, true);
      startedNodes.at(-1)?.onended?.(new Event('ended'));
      await new Promise((r) => setTimeout(r, 0));
      assert.equal(startedBuffers, 4, 'Deferred major cue plays immediately once active clip finishes');

      // Explicit stop() discards any pending deferred major cue
      assert.equal(narrator.speak('brinicle_ch1', false, 1, { deferIfBusy: true }), true);
      narrator.stop();
      assert.equal(narrator.isBusy, false);
    } finally {
      if (hadWindow) {
        globalObj.window = prevWindow;
      } else {
        delete globalObj.window;
      }
      globalObj.fetch = prevFetch;
    }
  });

  it('resumes narration after 2× fast-forward (restart) and after pause (same spot in the clip)', async () => {
    const globalObj = globalThis as { window?: unknown; fetch?: unknown };
    const hadWindow = 'window' in globalObj;
    const prevWindow = globalObj.window;
    const prevFetch = globalObj.fetch;

    const started: Array<{ clip: string; offset: number }> = [];
    let lastFetched = '';
    const noopParam = {
      value: 0,
      setValueAtTime: () => {},
      linearRampToValueAtTime: () => {},
      exponentialRampToValueAtTime: () => {},
      cancelScheduledValues: () => {},
    };
    const mockCtx = {
      currentTime: 0,
      destination: {},
      decodeAudioData: async () => ({ duration: 20, tag: lastFetched }) as unknown as AudioBuffer,
      createGain: () => ({ gain: { ...noopParam }, connect: () => {} }),
      createBufferSource: () => {
        const node = {
          buffer: null as (AudioBuffer & { tag?: string }) | null,
          playbackRate: { value: 1 },
          onended: null as (() => void) | null,
          connect: () => {},
          start: (_when?: number, offset?: number) => {
            started.push({ clip: node.buffer?.tag ?? '?', offset: offset ?? 0 });
          },
          stop: () => {},
        };
        return node;
      },
    } as unknown as AudioContext & { currentTime: number };

    globalObj.window = {};
    globalObj.fetch = async (input: string) => {
      lastFetched = input.split('/').pop() ?? input;
      return { ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(8) } as Response;
    };
    const tick = (): Promise<void> => new Promise((r) => setTimeout(r, 0));

    try {
      const narrator = new DocumentaryNarrator({ getAudioContext: () => mockCtx });
      // Read through a function so TypeScript doesn't narrow the getter after an `assert.equal(..., null)`
      const pendingResume = (): { cueId: string; offsetSec: number } | null => narrator.pendingResume;

      // 1. 1× → 2× mid-sentence → 0.5×: the interrupted line restarts from the beginning
      assert.equal(narrator.speak('brinicle_ch0', false, 1), true);
      await tick();
      mockCtx.currentTime = 4;
      narrator.suspend('fast_forward');
      assert.equal(narrator.isBusy, false, '2× silences narration');
      assert.equal(narrator.resumeInterrupted(false, 0.5), true);
      await tick();
      assert.deepEqual(started.at(-1), { clip: 'brinicle_ch0.wav', offset: 0 });
      assert.equal(narrator.resumeInterrupted(false, 1), false, 'Resume line is consumed once');

      // 2. A chapter line skipped while at 2× becomes the line to resume (latest wins), but only below 2× & unpaused
      narrator.suspend('fast_forward');
      assert.equal(narrator.speak('brinicle_ch1', false, 2), false);
      assert.equal(pendingResume()?.cueId, 'brinicle_ch1');
      assert.equal(narrator.resumeInterrupted(false, 2), false, 'Still at 2× → stay silent');
      assert.equal(narrator.resumeInterrupted(true, 1), false, 'Paused → wait');
      assert.equal(narrator.resumeInterrupted(false, 1), true);
      await tick();
      assert.equal(started.at(-1)?.clip, 'brinicle_ch1.wav');

      // 3. Pause 6 s into a clip → resume picks up from ~5.75 s (0.25 s lead-in), not from the start
      mockCtx.currentTime = 10;
      assert.equal(narrator.speak('brinicle_ch2', false, 1), true);
      await tick();
      mockCtx.currentTime = 16;
      narrator.suspend('pause');
      assert.equal(narrator.isSpeaking, false);
      assert.ok(Math.abs((pendingResume()?.offsetSec ?? 0) - 5.75) < 1e-6);
      assert.equal(narrator.resumeInterrupted(false, 1), true);
      await tick();
      assert.equal(started.at(-1)?.clip, 'brinicle_ch2.wav');
      assert.ok(Math.abs(started.at(-1)!.offset - 5.75) < 1e-6, 'Clip resumes mid-sentence');

      // 4. Pausing again tracks the accumulated position (5.75 s + 3 s played since resume)
      mockCtx.currentTime = 19;
      narrator.suspend('pause');
      assert.ok(Math.abs((pendingResume()?.offsetSec ?? 0) - 8.5) < 1e-6);
      narrator.resumeInterrupted(false, 1);
      await tick();

      // 5. A line that had essentially finished is not replayed after the pause
      mockCtx.currentTime = 19 + 11.5;
      narrator.suspend('pause');
      assert.equal(pendingResume(), null);

      // 6. A chapter line that fires while paused waits for resume
      assert.equal(narrator.speak('brinicle_ch3', true, 1), false);
      assert.equal(pendingResume()?.cueId, 'brinicle_ch3');

      // 7. Turning narration off or starting a new trip forgets the pending line
      narrator.resetTrip();
      assert.equal(narrator.resumeInterrupted(false, 1), false);
      assert.equal(narrator.speak('brinicle_ch3', false, 2), false);
      narrator.setEnabled(false);
      narrator.setEnabled(true);
      assert.equal(narrator.resumeInterrupted(false, 1), false);
    } finally {
      if (hadWindow) {
        globalObj.window = prevWindow;
      } else {
        delete globalObj.window;
      }
      globalObj.fetch = prevFetch;
    }
  });

  it('holds episode chapter boundaries cleanly until narration completes (with 8s safety cap)', () => {
    const boundaries: readonly [number, number, number] = [20, 42, 68];
    // 1. Mid-chapter passes dt through untouched even while narrator is busy
    const mid = clampEpisodeDtForNarration({
      elapsed: 12.0,
      duration: 90,
      dt: 0.1,
      chapterBoundariesSec: boundaries,
      narratorBusy: true,
      holdSec: 0,
      realDt: 0.1,
    });
    assert.equal(mid.holding, false);
    assert.equal(mid.effectiveDt, 0.1);

    // 2. Crossing 20 s boundary while speaking holds 20 ms shy of 20 s
    const hold = clampEpisodeDtForNarration({
      elapsed: 19.95,
      duration: 90,
      dt: 0.1,
      chapterBoundariesSec: boundaries,
      narratorBusy: true,
      holdSec: 0,
      realDt: 0.1,
    });
    assert.equal(hold.holding, true);
    assert.ok(Math.abs(19.95 + hold.effectiveDt - 19.98) < 1e-6);
    assert.equal(hold.nextHoldSec, 0.1);

    // 3. Once narrator finishes, boundary advances immediately
    const released = clampEpisodeDtForNarration({
      elapsed: 19.98,
      duration: 90,
      dt: 0.1,
      chapterBoundariesSec: boundaries,
      narratorBusy: false,
      holdSec: 2.5,
      realDt: 0.1,
    });
    assert.equal(released.holding, false);
    assert.equal(released.effectiveDt, 0.1);
    assert.equal(released.nextHoldSec, 0);

    // 4. Safety cap (8 s) prevents stalling if speech synthesis never fires onended
    const capped = clampEpisodeDtForNarration({
      elapsed: 19.98,
      duration: 90,
      dt: 0.1,
      chapterBoundariesSec: boundaries,
      narratorBusy: true,
      holdSec: EPISODE_BOUNDARY_HOLD_MAX_SEC,
      realDt: 0.1,
    });
    assert.equal(capped.holding, false);
    assert.equal(capped.effectiveDt, 0.1);
  });
});
