/**
 * Enforces `rules/standards/episode-soundscape-spec.md` (fix: plans/fixes/episode-soundscape-richness, §2.7):
 * registry completeness, habitat gap limits, boundary-hold continuity, cue ownership, quiet completion,
 * determinism, mix budget (bed + incidental peaks via a fake AudioContext), the incidental voice cap,
 * and the completion-chime behaviour (P3).
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { OceanAudio } from '../ts/audio.js';
import { EPISODE_CATALOG } from '../ts/episodes.js';
import { createEpisodeTripState, createSimRuntime, stepSimulation, type SimEvent, type SimSoundId } from '../ts/simEngine.js';
import {
  BED_MIX_BUDGET,
  EPISODE_SOUNDSCAPE,
  HABITAT_PRESETS,
  SOFT_INCIDENTAL_GAIN,
  SOUND_CUES,
  bedMixTotal,
  computeBedMix,
  deepenHabitat,
  diverHabitat,
  episodeChapterCues,
  episodeHabitat,
  episodeIncidentalMode,
  episodeOpeningCue,
  habitatGapLimitSec,
  habitatIntervalSec,
  ownsCue,
} from '../ts/soundscape.js';
import type { RareEpisodeId, SimulationState } from '../ts/types.js';

const DT = 1 / 30;
const EPISODE_IDS = Object.keys(EPISODE_CATALOG) as RareEpisodeId[];
const INCIDENTAL_PEAK_BUDGET = 0.06;
const MAX_HUSH_WINDOW_SEC = 12;
const MAX_HUSH_FRACTION = 0.2;

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Onset {
  t: number;
  sound: SimSoundId | 'sonar';
  incidental: boolean;
}

interface EpisodeRun {
  onsets: Onset[];
  durationSec: number;
  state: SimulationState;
  /** Per-step samples: time, hush flag, habitat gap limit. */
  samples: { t: number; hush: boolean; limit: number }[];
  emitted: SimSoundId[];
}

/** Runs an episode headlessly like the app: opening cue at t = 0, chapter stingers on (deduplicated) announcements. */
function runEpisode(id: RareEpisodeId, seed: number): EpisodeRun {
  const rng = mulberry32(seed);
  const state = createEpisodeTripState(id, 'seal', { viewportWidth: 1280, pxPerMeter: 4.5, creatures: [], rng });
  const runtime = createSimRuntime(0, rng);
  const onsets: Onset[] = [{ t: 0, sound: episodeOpeningCue(id), incidental: false }];
  const emitted: SimSoundId[] = [episodeOpeningCue(id)];
  const samples: EpisodeRun['samples'] = [];
  let announced = -1;
  let t = 0;
  while (t < 600 && state.phase !== 'COMPLETE') {
    const events = stepSimulation(state, DT, { viewportWidth: 1280, pxPerMeter: 4.5, rng }, runtime);
    t += DT;
    for (const ev of events) {
      if (ev.kind === 'sound') {
        onsets.push({ t, sound: ev.sound, incidental: ev.incidental === true });
        emitted.push(ev.sound);
      } else if (ev.kind === 'sound_sonar_click' || ev.kind === 'sound_coda_click' || ev.kind === 'sound_narwhal_click') {
        onsets.push({ t, sound: 'sonar', incidental: false });
      } else if (ev.kind === 'announce_episode_chapter' && ev.chapter !== announced && state.episode) {
        announced = ev.chapter;
        for (const cue of episodeChapterCues(state.episode, ev.chapter)) {
          onsets.push({ t, sound: cue, incidental: false });
          emitted.push(cue);
        }
      }
    }
    if (state.episode) {
      samples.push({
        t,
        hush: (state.phase as string) !== 'COMPLETE' && episodeIncidentalMode(state.episode) === 'hush',
        limit: habitatGapLimitSec(episodeHabitat(state.episode, state.whale.depth)),
      });
    }
  }
  onsets.sort((x, y) => x.t - y.t);
  return { onsets, durationSec: t, state, samples, emitted };
}

// --- Fake AudioContext (records envelope peaks) -----------------------------

interface FakeParam {
  value: number;
  setValueAtTime(v: number): FakeParam;
  linearRampToValueAtTime(v: number): FakeParam;
  exponentialRampToValueAtTime(v: number): FakeParam;
  setTargetAtTime(): FakeParam;
  cancelScheduledValues(): FakeParam;
}

class FakeAudioContext {
  public currentTime = 0;
  public sampleRate = 8000;
  public state = 'running';
  public peak = 0;
  public gainNodes = 0;
  public destination = this.node({});
  public resume(): Promise<void> {
    return Promise.resolve();
  }
  private param(track: boolean): FakeParam {
    const ctx = this;
    return {
      value: 0,
      setValueAtTime(v) {
        this.value = v;
        return this;
      },
      linearRampToValueAtTime(v) {
        if (track) ctx.peak = Math.max(ctx.peak, v);
        return this;
      },
      exponentialRampToValueAtTime(v) {
        if (track) ctx.peak = Math.max(ctx.peak, v);
        return this;
      },
      setTargetAtTime() {
        return this;
      },
      cancelScheduledValues() {
        return this;
      },
    };
  }
  private node<T extends object>(extra: T): T & { connect(): unknown; disconnect(): void; start(): void; stop(): void } {
    return {
      connect() {
        return this;
      },
      disconnect() {},
      start() {},
      stop() {},
      ...extra,
    };
  }
  public createGain() {
    this.gainNodes++;
    return this.node({ gain: this.param(true) });
  }
  public createOscillator() {
    return this.node({ frequency: this.param(false), detune: this.param(false), type: 'sine' });
  }
  public createBiquadFilter() {
    return this.node({ frequency: this.param(false), Q: this.param(false), gain: this.param(false), type: 'lowpass' });
  }
  public createBufferSource() {
    return this.node({ buffer: null, loop: false, playbackRate: this.param(false) });
  }
  public createBuffer(_channels: number, length: number, sampleRate: number) {
    const data = new Float32Array(length);
    return { duration: length / sampleRate, getChannelData: () => data };
  }
}

/** An `OceanAudio` wired to a fake context (no bed), for measuring synth envelopes. */
function fakeAudio(): { audio: OceanAudio; ctx: FakeAudioContext } {
  const audio = new OceanAudio();
  const ctx = new FakeAudioContext();
  (audio as unknown as { ctx: FakeAudioContext }).ctx = ctx;
  return { audio, ctx };
}

function measurePeak(method: (typeof SOUND_CUES)[SimSoundId]['audioMethod']): number {
  const { audio, ctx } = fakeAudio();
  (audio[method] as () => void).call(audio);
  return ctx.peak;
}

// --- Tests ------------------------------------------------------------------

describe('Episode soundscape standard (rules/standards/episode-soundscape-spec.md)', () => {
  it('registry covers every Rare Ocean Episode and every cue resolves to a unique synth', () => {
    for (const id of EPISODE_IDS) {
      const entry = EPISODE_SOUNDSCAPE[id];
      assert.ok(entry, `missing EPISODE_SOUNDSCAPE entry for ${id}`);
      assert.equal(entry.habitat.length, 4, `${id} needs one habitat per chapter`);
      for (const h of entry.habitat) assert.ok(HABITAT_PRESETS.includes(h), `${id}: unknown habitat ${h}`);
      assert.ok(SOUND_CUES[entry.openingCue], `${id}: opening cue not in SOUND_CUES`);
      assert.ok(entry.incidental.length >= 2, `${id}: incidental pool needs at least 2 cues`);
      for (const cue of entry.incidental) assert.ok(SOUND_CUES[cue.id], `${id}: incidental ${cue.id} not in SOUND_CUES`);
    }
    const methods = Object.values(SOUND_CUES).map((c) => c.audioMethod);
    assert.equal(new Set(methods).size, methods.length, 'two SimSoundIds share one synth method (borrowed cue)');
    for (const m of methods) {
      assert.equal(typeof OceanAudio.prototype[m], 'function', `OceanAudio.${m} does not exist`);
    }
  });

  for (const id of EPISODE_IDS) {
    for (const seed of [42, 7]) {
      it(`${id} (seed ${seed}): no SFX gap beyond its habitat limit; hush windows within limits`, () => {
        const run = runEpisode(id, seed);
        assert.equal(run.onsets[0]?.t, 0, 'opening cue fires at t = 0');
        let lastOnset = 0;
        let limitSinceLast = 0;
        let hushStart: number | null = null;
        let hushTotal = 0;
        let onsetIdx = 1;
        const tolerance = DT + 0.05;
        for (const sample of run.samples) {
          limitSinceLast = Math.max(limitSinceLast, sample.limit);
          if (sample.hush) {
            if (hushStart === null) hushStart = sample.t;
            lastOnset = sample.t;
            limitSinceLast = 0;
          } else if (hushStart !== null) {
            const len = sample.t - hushStart;
            assert.ok(len <= MAX_HUSH_WINDOW_SEC, `${id}: hush window ${len.toFixed(1)} s > ${MAX_HUSH_WINDOW_SEC} s at ${hushStart.toFixed(1)} s`);
            hushTotal += len;
            hushStart = null;
          }
          while (onsetIdx < run.onsets.length && run.onsets[onsetIdx]!.t <= sample.t + 1e-9) {
            const gap = run.onsets[onsetIdx]!.t - lastOnset;
            if (!sample.hush) {
              assert.ok(
                gap <= limitSinceLast + tolerance,
                `${id}: ${gap.toFixed(2)} s gap ending at ${run.onsets[onsetIdx]!.t.toFixed(1)} s exceeds ${limitSinceLast} s`
              );
            }
            lastOnset = run.onsets[onsetIdx]!.t;
            limitSinceLast = sample.limit;
            onsetIdx++;
          }
        }
        const tail = run.durationSec - lastOnset;
        assert.ok(tail <= limitSinceLast + tolerance, `${id}: ${tail.toFixed(2)} s of silence before completion`);
        assert.ok(hushTotal / run.durationSec <= MAX_HUSH_FRACTION, `${id}: hush covers ${((hushTotal / run.durationSec) * 100).toFixed(0)} % of runtime`);
      });
    }
  }

  it('every emitted cue is owned by its episode or shared (no borrowed species sounds)', () => {
    for (const id of EPISODE_IDS) {
      const run = runEpisode(id, 42);
      for (const sound of new Set(run.emitted)) {
        assert.ok(ownsCue(sound, id), `${id} emits ${sound}, owned by ${JSON.stringify(SOUND_CUES[sound].owner)}`);
      }
    }
  });

  it('incidental cues keep playing through a narration boundary hold (simDt = 0, state.time advancing)', () => {
    const rng = mulberry32(3);
    const state = createEpisodeTripState('sailfish_invisible_sword', 'seal', { creatures: [], rng });
    const runtime = createSimRuntime(0, rng);
    const env = { viewportWidth: 1280, pxPerMeter: 4.5, rng };
    for (let t = 0; t < 5; t += DT) stepSimulation(state, DT, env, runtime);
    const elapsedBefore = state.episode!.elapsed;
    let incidental = 0;
    for (let t = 0; t < 20; t += DT) {
      state.time += DT; // what app.ts does while holding
      const events = stepSimulation(state, 0, env, runtime);
      incidental += events.filter((e) => e.kind === 'sound' && e.incidental).length;
    }
    assert.equal(state.episode!.elapsed, elapsedBefore, 'episode clock held');
    assert.ok(incidental >= 4, `only ${incidental} incidental cues during a 20 s hold`);
  });

  it('is quiet from COMPLETE until chime + 3 s, then continues at about half density', () => {
    const rng = mulberry32(11);
    const state = createEpisodeTripState('manta_ricochet', 'seal', { creatures: [], rng });
    const runtime = createSimRuntime(0, rng);
    const env = { viewportWidth: 1280, pxPerMeter: 4.5, rng };
    let t = 0;
    while (state.phase !== 'COMPLETE' && t < 600) {
      stepSimulation(state, DT, env, runtime);
      t += DT;
    }
    assert.equal(state.phase, 'COMPLETE');
    const countIncidental = (seconds: number): number => {
      let n = 0;
      for (let s = 0; s < seconds; s += DT) {
        n += stepSimulation(state, DT, env, runtime).filter((e: SimEvent) => e.kind === 'sound' && e.incidental).length;
      }
      return n;
    };
    assert.equal(countIncidental(6), 0, 'no incidental cues before the chime');
    runtime.chimePlayedAt = state.time;
    assert.equal(countIncidental(2.9), 0, 'no incidental cues within 3 s of the chime');
    const after = countIncidental(60);
    const [minInt, maxInt] = habitatIntervalSec(episodeHabitat(state.episode!, state.whale.depth));
    assert.ok(after >= Math.floor(60 / (2 * maxInt)) - 1, `too few post-chime cues (${after})`);
    assert.ok(after <= Math.ceil(60 / (2 * minInt)) + 1, `post-chime cues not at half density (${after})`);
  });

  it('is deterministic for a given seed', () => {
    const a = runEpisode('mantis_shrimp_strike', 5).onsets.map((o) => `${o.t.toFixed(3)}:${o.sound}`);
    const b = runEpisode('mantis_shrimp_strike', 5).onsets.map((o) => `${o.t.toFixed(3)}:${o.sound}`);
    assert.deepEqual(a, b);
  });

  it('keeps the bed inside its budget and follows the depth law', () => {
    for (const preset of HABITAT_PRESETS) {
      for (const depth of [0, 2, 10, 50, 150, 250, 600, 1200, 2500, 4000]) {
        for (const calm of [false, true]) {
          const mix = computeBedMix(preset, depth, calm);
          assert.ok(bedMixTotal(mix) <= BED_MIX_BUDGET + 1e-9, `${preset} @ ${depth} m: bed ${bedMixTotal(mix).toFixed(3)} > ${BED_MIX_BUDGET}`);
        }
      }
      const shallow = computeBedMix(preset, 0);
      const deep = computeBedMix(preset, 1500);
      assert.ok(deep.slosh <= shallow.slosh, `${preset}: slosh must fade with depth`);
      assert.ok(deep.hissCutoffHz < shallow.hissCutoffHz, `${preset}: hiss must darken with depth`);
      assert.ok(deep.hiss > 0, `${preset}: pelagic hiss persists at depth (claims row 2)`);
    }
    assert.equal(deepenHabitat('coral_reef', 300), 'twilight');
    assert.equal(deepenHabitat('surface_waves', 1200), 'abyssal');
    assert.equal(deepenHabitat('abyssal', 0), 'abyssal');
    assert.equal(diverHabitat('narwhal'), 'under_ice');
    assert.equal(diverHabitat('weddell'), 'under_ice');
    assert.equal(diverHabitat('whale'), 'surface_waves');
  });

  it('keeps every incidental cue (with its gain scale) at or under the 0.06 peak budget', () => {
    for (const id of EPISODE_IDS) {
      for (const cue of EPISODE_SOUNDSCAPE[id].incidental) {
        const peak = measurePeak(SOUND_CUES[cue.id].audioMethod) * (cue.gain ?? 1);
        assert.ok(peak <= INCIDENTAL_PEAK_BUDGET + 1e-9, `${id}: incidental ${cue.id} peaks at ${peak.toFixed(3)}`);
      }
    }
    assert.ok(SOFT_INCIDENTAL_GAIN < 1);
  });

  it('caps simultaneous incidental voices at 4 but never drops story-beat cues', () => {
    const { audio } = fakeAudio();
    let calls = 0;
    (audio as unknown as { playDeepTick: () => void }).playDeepTick = () => {
      calls++;
    };
    for (let i = 0; i < 6; i++) audio.playCue('playDeepTick', 1, true);
    assert.equal(calls, OceanAudio.MAX_INCIDENTAL_VOICES);
    for (let i = 0; i < 3; i++) audio.playCue('playDeepTick', 1, false);
    assert.equal(calls, OceanAudio.MAX_INCIDENTAL_VOICES + 3);
  });

  it('routes scaled cues through a temporary gain node and restores the output afterwards', () => {
    const { audio, ctx } = fakeAudio();
    const before = ctx.gainNodes;
    audio.playCue('playSchoolSwish', 0.5, true);
    assert.ok(ctx.gainNodes > before + 1, 'scale node + envelope node created');
    assert.equal((audio as unknown as { outputOverride: unknown }).outputOverride, null);
  });
});

describe('Completion triple chime (P3, folded into the soundscape fix)', () => {
  it('resets narration ducking before striking', () => {
    const { audio } = fakeAudio();
    audio.isDucked = true;
    audio.playCompleteTripleChime();
    assert.equal(audio.isDucked, false);
  });

  it('does nothing (and creates no AudioContext) when audio is disabled', () => {
    const audio = new OceanAudio();
    audio.enabled = false;
    audio.playCompleteTripleChime();
    assert.equal(audio.getContext(), null);
  });

  it('lazily creates the AudioContext (and the fading-in bed) for deep-link visitors', () => {
    const g = globalThis as unknown as { window?: unknown };
    const hadWindow = 'window' in g;
    const prev = g.window;
    g.window = { AudioContext: FakeAudioContext };
    try {
      const audio = new OceanAudio();
      audio.playCompleteTripleChime();
      assert.ok(audio.getContext(), 'context created');
      assert.ok((audio as unknown as { bed: unknown }).bed, 'bed built');
    } finally {
      if (hadWindow) g.window = prev;
      else delete g.window;
    }
  });
});
