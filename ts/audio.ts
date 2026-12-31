/**
 * @fileoverview Procedural Web Audio API synthesizer for Living Ocean Atlas.
 * Generates the 4-layer habitat soundscape bed (`setSoundscape`), blowhole spouts, breaches, echolocation clicks,
 * whale codas, hydrothermal vents, species cues, and UI chimes completely offline—with automatic ducking during narration.
 * Cue routing, ownership, and the bed depth law live in `ts/soundscape.ts` (`rules/standards/episode-soundscape-spec.md`).
 */

import { computeBedMix, type BedMix, type HabitatPreset, type SoundMethod } from './soundscape.js';

interface WebkitWindow extends Window {
  webkitAudioContext?: typeof AudioContext;
}

interface FilteredNoiseOptions {
  duration: number;
  filterType: BiquadFilterType;
  startFreq: number;
  midFreq?: { value: number; at: number };
  endFreq?: number;
  freqRamp?: 'exponential' | 'linear';
  q?: number;
  peakGain: number;
  attackSec: number;
  releaseSec?: number;
}

export class OceanAudio {
  private ctx: AudioContext | null = null;
  public enabled = true;
  public isDucked = false;
  private bedMuted = false;
  private sfxBus: GainNode | null = null;
  private bed: {
    master: GainNode;
    rumble: GainNode;
    slosh: GainNode;
    hiss: GainNode;
    hissFilter: BiquadFilterNode;
    crackleDense: GainNode;
    crackleSparse: GainNode;
    crackleTicks: GainNode;
  } | null = null;
  private bedMix: BedMix = computeBedMix('open_pelagic', 0);
  /** Temporary per-cue gain-scale node (`playCue`); synths connect through `_outputNode()`. */
  private outputOverride: GainNode | null = null;
  /** End times (ctx seconds) of active incidental voices, for the 4-voice cap. */
  private incidentalVoices: number[] = [];
  private noiseBuffer: AudioBuffer | null = null;
  private noiseBufferCtx: AudioContext | null = null;

  /** Lazily creates and resumes the Web Audio `AudioContext`, master ducking bus, and ambient ocean bed. */
  public init(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    if (typeof window === 'undefined') return;
    const win = window as WebkitWindow;
    const AudioCtx = window.AudioContext || win.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.sfxBus = this.ctx.createGain();
    this.sfxBus.gain.value = this.isDucked ? 0.38 : 1.0;
    this.sfxBus.connect(this.ctx.destination);
    this._setupBed();
  }

  /** Exposes the active `AudioContext` so `DocumentaryNarrator` can decode and play studio `.wav` clips. */
  public getContext(): AudioContext | null {
    return this.ctx;
  }

  /** Returns true when Web Audio has not yet been unlocked by a user gesture. */
  public isLocked(): boolean {
    return !this.ctx || this.ctx.state !== 'running';
  }

  /** Smoothly ducks ambient ocean rumble & SFX by ~8 dB while documentary narration speaks. */
  public setDucking(active: boolean): void {
    this.isDucked = active;
    if (this.sfxBus && this.ctx) {
      const target = active ? 0.38 : 1.0;
      const tau = active ? 0.14 : 0.25;
      this.sfxBus.gain.setTargetAtTime(target, this.ctx.currentTime, tau);
    }
  }

  /** Returns the shared ducking master gain node (or direct destination if not yet wired). */
  private _outputNode(): AudioNode {
    return this.outputOverride ?? this.sfxBus ?? this.ctx!.destination;
  }

  /** Maximum simultaneous incidental voices (spec rule 7); extra cues are dropped, not queued. */
  public static readonly MAX_INCIDENTAL_VOICES = 4;
  /** Assumed lifetime (s) of one incidental voice for the voice cap. */
  private static readonly INCIDENTAL_VOICE_SEC = 2.5;

  /**
   * Plays a `SOUND_CUES` synth by name, optionally through a temporary gain-scale node so incidental cues stay
   * inside the mix budget. Incidental cues obey the 4-voice cap; story-beat cues always play.
   */
  public playCue(method: SoundMethod, gain = 1, incidental = false): void {
    if (!this.enabled || !this.ctx) return;
    if (incidental) {
      const now = this.ctx.currentTime;
      this.incidentalVoices = this.incidentalVoices.filter((end) => end > now);
      if (this.incidentalVoices.length >= OceanAudio.MAX_INCIDENTAL_VOICES) return;
      this.incidentalVoices.push(now + OceanAudio.INCIDENTAL_VOICE_SEC);
    }
    const play = this[method] as () => void;
    if (gain === 1) {
      play.call(this);
      return;
    }
    const scale = this.ctx.createGain();
    scale.gain.value = gain;
    scale.connect(this._outputNode());
    this.outputOverride = scale;
    try {
      play.call(this);
    } finally {
      this.outputOverride = null;
    }
    if (typeof setTimeout === 'function') {
      setTimeout(() => scale.disconnect(), 6000);
    }
  }

  /** Toggles all procedural ocean SFX and ambient rumble on or off cleanly. */
  public setEnabled(flag: boolean): void {
    this.enabled = flag;
    if (this.bed && this.ctx) {
      this.bed.master.gain.setTargetAtTime(flag && !this.bedMuted ? 1 : 0, this.ctx.currentTime, 0.15);
    }
  }

  /** Silences or restores only the continuous habitat bed (e.g., muted on the Atlas landing page). */
  public setBedMuted(muted: boolean): void {
    this.bedMuted = muted;
    if (this.bed && this.ctx) {
      this.bed.master.gain.setTargetAtTime(this.enabled && !muted ? 1 : 0, this.ctx.currentTime, 0.15);
    }
  }

  /**
   * Glides the 4-layer bed toward a habitat preset at a depth (call ≤ 10 Hz). Slosh fades within a few metres,
   * the pelagic hiss darkens and softens with depth, the rumble grows (`computeBedMix`).
   */
  public setSoundscape(preset: HabitatPreset, depthM: number, calm = false): void {
    this.bedMix = computeBedMix(preset, depthM, calm);
    if (!this.bed || !this.ctx) return;
    const now = this.ctx.currentTime;
    const tau = 1.2;
    const m = this.bedMix;
    this.bed.rumble.gain.setTargetAtTime(m.rumble, now, tau);
    this.bed.slosh.gain.setTargetAtTime(m.slosh, now, tau);
    this.bed.hiss.gain.setTargetAtTime(m.hiss, now, tau);
    this.bed.hissFilter.frequency.setTargetAtTime(m.hissCutoffHz, now, tau);
    this.bed.crackleDense.gain.setTargetAtTime(m.crackleDense, now, tau);
    this.bed.crackleSparse.gain.setTargetAtTime(m.crackleSparse, now, tau);
    this.bed.crackleTicks.gain.setTargetAtTime(m.crackleTicks, now, tau);
  }

  /** Current bed mix target (for diagnostics and tests). */
  public getBedMix(): BedMix {
    return this.bedMix;
  }

  /** Pre-generates a mono white-noise `AudioBuffer` used for surf, spouts, splashes, and vent plumes. */
  private _createNoiseBuffer(durationSeconds: number): AudioBuffer {
    const ctx = this.ctx!;
    const bufferSize = Math.floor(ctx.sampleRate * durationSeconds);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  /** Returns a cached 2-second mono white-noise `AudioBuffer` bound to the active `AudioContext`. */
  private _getNoiseBuffer(): AudioBuffer {
    if (!this.noiseBuffer || this.noiseBufferCtx !== this.ctx) {
      this.noiseBuffer = this._createNoiseBuffer(2);
      this.noiseBufferCtx = this.ctx;
    }
    return this.noiseBuffer;
  }

  /** Plays a short filtered noise burst from the shared cached noise buffer. */
  private _playFilteredNoise(opts: FilteredNoiseOptions): void {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const buffer = this._getNoiseBuffer();
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = opts.filterType;
    filter.frequency.setValueAtTime(opts.startFreq, now);
    if (opts.midFreq) {
      filter.frequency.exponentialRampToValueAtTime(opts.midFreq.value, now + opts.midFreq.at);
    }
    if (opts.endFreq !== undefined) {
      if (opts.freqRamp === 'linear') {
        filter.frequency.linearRampToValueAtTime(opts.endFreq, now + opts.duration);
      } else {
        filter.frequency.exponentialRampToValueAtTime(opts.endFreq, now + opts.duration);
      }
    }
    if (opts.q !== undefined) {
      filter.Q.value = opts.q;
    }

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(opts.peakGain, now + opts.attackSec);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (opts.releaseSec ?? opts.duration));

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this._outputNode());

    const maxOffset = Math.max(0, buffer.duration - opts.duration);
    const offset = maxOffset > 0 ? Math.random() * maxOffset : 0;
    if (opts.duration > buffer.duration) {
      src.loop = true;
      src.start(now, offset);
      src.stop(now + opts.duration);
    } else {
      src.start(now, offset, opts.duration);
    }
  }

  /** Renders a looped crackle buffer of short decaying impulses (snapping-shrimp style) at `perSec` impulses/s. */
  private _createCrackleBuffer(perSec: number, seconds = 4): AudioBuffer {
    const ctx = this.ctx!;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    const count = Math.max(1, Math.round(perSec * seconds));
    const burst = Math.max(8, Math.floor(ctx.sampleRate * 0.002));
    for (let k = 0; k < count; k++) {
      const at = Math.floor(Math.random() * Math.max(1, len - burst));
      const amp = 0.35 + Math.random() * 0.65;
      for (let i = 0; i < burst; i++) {
        data[at + i] = (data[at + i] ?? 0) + (Math.random() * 2 - 1) * amp * Math.exp(-i / (burst * 0.25));
      }
    }
    return buffer;
  }

  /**
   * Builds the fixed 4-layer habitat bed once (no per-frame node churn): L1 low rumble, L2 surface slosh with a slow
   * swell, L3 pelagic hiss with a depth-driven low-pass, L4 crackle (dense / sparse / ticks). Fades in over ~2 s.
   */
  private _setupBed(): void {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const noise = this._getNoiseBuffer();
    const m = this.bedMix;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0, now);
    master.gain.linearRampToValueAtTime(this.enabled && !this.bedMuted ? 1 : 0, now + 2);
    master.connect(this._outputNode());

    const loop = (buffer: AudioBuffer, offset: number): AudioBufferSourceNode => {
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      src.start(now, offset % Math.max(0.01, buffer.duration));
      return src;
    };
    const level = (value: number): GainNode => {
      const g = ctx.createGain();
      g.gain.value = value;
      g.connect(master);
      return g;
    };

    // L1 low rumble
    const rumble = level(m.rumble);
    const rumbleFilter = ctx.createBiquadFilter();
    rumbleFilter.type = 'lowpass';
    rumbleFilter.frequency.value = 140;
    loop(noise, 0).connect(rumbleFilter);
    rumbleFilter.connect(rumble);

    // L2 surface slosh with a slow ~0.11 Hz swell
    const slosh = level(m.slosh);
    const sloshFilter = ctx.createBiquadFilter();
    sloshFilter.type = 'bandpass';
    sloshFilter.frequency.value = 700;
    sloshFilter.Q.value = 0.7;
    const swell = ctx.createGain();
    swell.gain.value = 0.65;
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.11;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 0.35;
    lfo.connect(lfoDepth);
    lfoDepth.connect(swell.gain);
    lfo.start(now);
    loop(noise, 0.7).connect(sloshFilter);
    sloshFilter.connect(swell);
    swell.connect(slosh);

    // L3 pelagic hiss, darker with depth
    const hiss = level(m.hiss);
    const hissFilter = ctx.createBiquadFilter();
    hissFilter.type = 'lowpass';
    hissFilter.frequency.value = m.hissCutoffHz;
    loop(noise, 1.3).connect(hissFilter);
    hissFilter.connect(hiss);

    // L4 crackle: dense (coral reef), sparse (temperate reef), ticks (ice / deep)
    const crackleHp = (gain: GainNode): BiquadFilterNode => {
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 2000;
      hp.connect(gain);
      return hp;
    };
    const crackleDense = level(m.crackleDense);
    const crackleSparse = level(m.crackleSparse);
    const crackleTicks = level(m.crackleTicks);
    loop(this._createCrackleBuffer(45), 0).connect(crackleHp(crackleDense));
    loop(this._createCrackleBuffer(12), 0).connect(crackleHp(crackleSparse));
    loop(this._createCrackleBuffer(2.5), 0).connect(crackleHp(crackleTicks));

    this.bed = { master, rumble, slosh, hiss, hissFilter, crackleDense, crackleSparse, crackleTicks };
  }

  /** Synthesizes a pressurized cetacean blowhole exhale spout using band-pass filtered noise. */
  public playSpout(): void {
    this._playFilteredNoise({
      duration: 0.75,
      filterType: 'bandpass',
      startFreq: 650,
      midFreq: { value: 1600, at: 0.25 },
      endFreq: 420,
      q: 1.6,
      peakGain: 0.18,
      attackSec: 0.1,
    });
  }

  /** Synthesizes a heavy polar surface breach splash with low-end impact thump and foam hiss. */
  public playSplash(): void {
    this._playFilteredNoise({
      duration: 0.9,
      filterType: 'lowpass',
      startFreq: 1400,
      endFreq: 200,
      peakGain: 0.24,
      attackSec: 0.06,
    });
  }

  /** Synthesizes a sharp echolocation click (or higher-pitched terminal hunting buzz scaled by `proximity`). */
  public playSonarClick(isBuzz = false, proximity = 0): void {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    // Scale pitch & crispness as whale closes in on prey (search click -> 10-30 kHz terminal buzz feel)
    const p = Math.max(0, Math.min(1, proximity));
    osc.type = isBuzz ? 'sawtooth' : 'triangle';
    const baseFreq = isBuzz
      ? 1100 + p * 900 + Math.random() * 240
      : 240 + p * 420;
    const dur = isBuzz ? 0.024 : 0.085 - p * 0.035;

    osc.frequency.setValueAtTime(baseFreq * 1.8, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.45, now + dur);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(isBuzz ? 0.055 : 0.13, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.015);

    osc.connect(gain);
    gain.connect(this._outputNode());
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  /** Helper that schedules a short sequence of melodic sine/triangle tones (used for chimes and victory fanfare). */
  private _playNotes(
    notes: readonly number[],
    type: OscillatorType,
    stepDelay: number,
    peakGain: number,
    noteDuration: number
  ): void {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    for (let idx = 0; idx < notes.length; idx++) {
      const freq = notes[idx];
      const start = now + idx * stepDelay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(peakGain, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + noteDuration);
      osc.connect(gain);
      gain.connect(this._outputNode());
      osc.start(start);
      osc.stop(start + noteDuration + 0.03);
    }
  }

  /** Plays a bright three-note discovery chime when clicking a creature or logging a new species. */
  public playChime(volume = 0.07): void {
    this._playNotes([523.25, 659.25, 783.99], 'sine', volume, 0.08, 0.35);
  }

  /** Plays an uplifting five-note celebration arpeggio upon catching prey or completing a dive. */
  public playVictory(): void {
    this._playNotes([392.0, 523.25, 659.25, 783.99, 1046.5], 'triangle', 0.09, 0.1, 0.45);
  }

  /** Plays a warm, unmistakable three-strike ascending triple chime once an episode or expedition finishes. */
  public playCompleteTripleChime(): void {
    if (!this.enabled) return;
    if (!this.ctx) {
      this.init();
    }
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    if (this.isDucked) {
      this.setDucking(false);
    }
    const now = this.ctx.currentTime;
    const strikes: ReadonlyArray<{
      delay: number;
      freq: number;
      type: OscillatorType;
      peak: number;
      dur: number;
    }> = [
      { delay: 0.0, freq: 523.25, type: 'sine', peak: 0.18, dur: 0.48 },
      { delay: 0.0, freq: 783.99, type: 'triangle', peak: 0.09, dur: 0.38 },
      { delay: 0.28, freq: 659.25, type: 'sine', peak: 0.18, dur: 0.50 },
      { delay: 0.28, freq: 987.77, type: 'triangle', peak: 0.09, dur: 0.40 },
      { delay: 0.56, freq: 783.99, type: 'sine', peak: 0.17, dur: 0.80 },
      { delay: 0.56, freq: 1046.5, type: 'sine', peak: 0.19, dur: 0.98 },
    ];
    for (const s of strikes) {
      const start = now + s.delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = s.type;
      osc.frequency.setValueAtTime(s.freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(s.peak, start + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.001, start + s.dur);
      osc.connect(gain);
      gain.connect(this._outputNode());
      osc.start(start);
      osc.stop(start + s.dur + 0.03);
    }
  }

  /** Synthesizes the iconic descending sci-fi "laser-beam" underwater trill of a Weddell seal. */
  public playWeddellTrill(): void {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const dur = 0.62;

    const carrier = this.ctx.createOscillator();
    carrier.type = 'sine';
    carrier.frequency.setValueAtTime(2450, now);
    carrier.frequency.exponentialRampToValueAtTime(420, now + dur);

    // Subtle FM vibrato for eerie sci-fi under-ice warble
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(24, now);
    lfoGain.gain.setValueAtTime(115, now);
    lfo.connect(lfoGain);
    lfoGain.connect(carrier.frequency);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.085, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    carrier.connect(gain);
    gain.connect(this._outputNode());
    carrier.start(now);
    lfo.start(now);
    carrier.stop(now + dur + 0.04);
    lfo.stop(now + dur + 0.04);
  }

  /** Synthesizes a rapid fizzy bubble-flush stream used by Weddell seals to dislodge hiding fish. */
  public playBubbleFlush(): void {
    this._playFilteredNoise({
      duration: 0.34,
      filterType: 'bandpass',
      startFreq: 900,
      endFreq: 2400,
      q: 3.2,
      peakGain: 0.11,
      attackSec: 0.04,
    });
  }

  /** Synthesizes a surging champagne-fizz micro-bubble boundary-layer burst as an Emperor Penguin doubles speed on ascent. */
  public playMicroBubbleBoost(): void {
    if (!this.enabled || !this.ctx) return;
    this._playFilteredNoise({
      duration: 0.72,
      filterType: 'bandpass',
      startFreq: 1400,
      endFreq: 4200,
      q: 2.2,
      peakGain: 0.12,
      attackSec: 0.06,
      releaseSec: 0.38,
    });
    const now = this.ctx.currentTime;
    const sweep = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    sweep.type = 'sine';
    sweep.frequency.setValueAtTime(380, now);
    sweep.frequency.exponentialRampToValueAtTime(1180, now + 0.45);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.045, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
    sweep.connect(gain);
    gain.connect(this._outputNode());
    sweep.start(now);
    sweep.stop(now + 0.55);
  }

  /** Synthesizes the Narwhal's crisp, razor-directional 5° laser-beam sonar tick. */
  public playNarwhalClick(isBuzz = false): void {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isBuzz ? 4600 : 3400, now);
    osc.frequency.exponentialRampToValueAtTime(isBuzz ? 2800 : 1850, now + 0.032);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(isBuzz ? 0.08 : 0.06, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.036);

    osc.connect(gain);
    gain.connect(this._outputNode());
    osc.start(now);
    osc.stop(now + 0.042);
  }

  /** Synthesizes a slow, muffled hydrofoil flipper whoosh for a leatherback turtle's wing-flight stroke. */
  public playLeatherbackFlipperStroke(): void {
    if (!this.enabled || !this.ctx) return;
    this._playFilteredNoise({
      duration: 0.55,
      filterType: 'bandpass',
      startFreq: 180,
      endFreq: 95,
      q: 1.4,
      peakGain: 0.038,
      attackSec: 0.12,
      releaseSec: 0.28,
    });
  }

  /** Synthesizes a leatherback's esophageal swallow thump + expelled seawater squirt. */
  public playLeatherbackGulp(): void {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const thump = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(145, now);
    thump.frequency.exponentialRampToValueAtTime(62, now + 0.18);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.04, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    thump.connect(gain);
    gain.connect(this._outputNode());
    thump.start(now);
    thump.stop(now + 0.25);

    this._playFilteredNoise({
      duration: 0.36,
      filterType: 'bandpass',
      startFreq: 900,
      endFreq: 420,
      q: 2.0,
      peakGain: 0.045,
      attackSec: 0.04,
      releaseSec: 0.22,
    });
  }

  /** Synthesizes a neutral surface water splash when a leatherback surfaces off Nova Scotia. */
  public playLeatherbackSurfaceSplash(): void {
    if (!this.enabled || !this.ctx) return;
    this._playFilteredNoise({
      duration: 0.45,
      filterType: 'bandpass',
      startFreq: 340,
      endFreq: 140,
      q: 1.1,
      peakGain: 0.048,
      attackSec: 0.05,
      releaseSec: 0.26,
    });
  }

  /** Synthesizes the percussive underwater Tusk-Tap stun cue when a Narwhal taps Arctic prey. */
  public playTuskTap(): void {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;

    const thump = this.ctx.createOscillator();
    const thumpGain = this.ctx.createGain();
    thump.type = 'triangle';
    thump.frequency.setValueAtTime(360, now);
    thump.frequency.exponentialRampToValueAtTime(95, now + 0.09);
    thumpGain.gain.setValueAtTime(0.001, now);
    thumpGain.gain.linearRampToValueAtTime(0.16, now + 0.008);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    thump.connect(thumpGain);
    thumpGain.connect(this._outputNode());
    thump.start(now);
    thump.stop(now + 0.12);

    const ping = this.ctx.createOscillator();
    const pingGain = this.ctx.createGain();
    ping.type = 'sine';
    ping.frequency.setValueAtTime(1650, now + 0.015);
    ping.frequency.exponentialRampToValueAtTime(920, now + 0.18);
    pingGain.gain.setValueAtTime(0.001, now + 0.015);
    pingGain.gain.linearRampToValueAtTime(0.075, now + 0.03);
    pingGain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    ping.connect(pingGain);
    pingGain.connect(this._outputNode());
    ping.start(now + 0.015);
    ping.stop(now + 0.21);
  }

  /** Synthesizes a crisp underwater ice crystal crack during Antarctic Brinicle formation. */
  public playIceCrack(): void {
    if (!this.enabled || !this.ctx) return;
    this._playFilteredNoise({
      duration: 0.24,
      filterType: 'highpass',
      startFreq: 1900,
      peakGain: 0.11,
      attackSec: 0.012,
      releaseSec: 0.22,
    });

    const now = this.ctx.currentTime;
    const ping = this.ctx.createOscillator();
    const pGain = this.ctx.createGain();
    ping.type = 'sine';
    ping.frequency.setValueAtTime(2200, now);
    ping.frequency.exponentialRampToValueAtTime(1320, now + 0.24);
    pGain.gain.setValueAtTime(0.001, now);
    pGain.gain.linearRampToValueAtTime(0.06, now + 0.015);
    pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    ping.connect(pGain);
    pGain.connect(this._outputNode());
    ping.start(now);
    ping.stop(now + 0.27);
  }

  /** Synthesizes a delicate crystalline frost shimmer as the brinicle seabed web grows. */
  public playFrostShimmer(): void {
    this._playNotes([1568, 2093, 2637], 'sine', 0.085, 0.035, 0.24);
  }

  /** Synthesizes the deep, turbulent abyssal hydrothermal vent mineral plume rumble. */
  public playVentRumble(): void {
    this._playFilteredNoise({
      duration: 0.9,
      filterType: 'lowpass',
      startFreq: 160,
      endFreq: 95,
      freqRamp: 'linear',
      peakGain: 0.08,
      attackSec: 0.18,
    });
  }

  /** Synthesizes warm mineral bubbles for hydrothermal Yeti Crab chemosynthesis plumes. */
  public playMineralShimmer(): void {
    this._playNotes([660, 880, 1175], 'triangle', 0.095, 0.032, 0.28);
  }

  /** Synthesizes a resonant golden Sperm Whale clan "coda" click (call vs deeper reply). */
  public playCodaClick(isReply = false, beatIndex = 0): void {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const baseFreq = (isReply ? 250 : 340) + beatIndex * 10;

    const osc = this.ctx.createOscillator();
    const harm = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    harm.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq * 1.65, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.62, now + 0.085);
    harm.frequency.setValueAtTime(baseFreq * 2.4, now);
    harm.frequency.exponentialRampToValueAtTime(baseFreq * 0.9, now + 0.065);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

    osc.connect(gain);
    harm.connect(gain);
    gain.connect(this._outputNode());
    osc.start(now);
    harm.start(now);
    osc.stop(now + 0.11);
    harm.stop(now + 0.11);
  }

  /** Synthesizes a delicate crystalline bioluminescent pulse chime for alarmed deep jellies. */
  public playBiolumPulse(): void {
    this._playNotes([1046.5, 1318.5, 1760], 'sine', 0.055, 0.032, 0.22);
  }

  /** Synthesizes a soft, low-pass filtered underwater slipstream hush when Glide Mode engages. */
  public playGlideEngage(): void {
    this._playFilteredNoise({
      duration: 0.65,
      filterType: 'lowpass',
      startFreq: 280,
      endFreq: 95,
      peakGain: 0.06,
      attackSec: 0.14,
    });
  }

  /** Synthesizes the 120 dB acoustic trumpet blast used to pin krill beneath a humpback bubble net. */
  public playHumpbackTrumpet(): void {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;

    const fund = this.ctx.createOscillator();
    const oct = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    fund.type = 'sawtooth';
    oct.type = 'triangle';
    fund.frequency.setValueAtTime(215, now);
    fund.frequency.exponentialRampToValueAtTime(340, now + 0.24);
    fund.frequency.exponentialRampToValueAtTime(185, now + 0.85);

    oct.frequency.setValueAtTime(430, now);
    oct.frequency.exponentialRampToValueAtTime(660, now + 0.24);
    oct.frequency.exponentialRampToValueAtTime(370, now + 0.85);

    filter.type = 'lowpass';
    filter.Q.value = 2.6;
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.exponentialRampToValueAtTime(980, now + 0.22);
    filter.frequency.exponentialRampToValueAtTime(420, now + 0.85);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.09);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.88);

    fund.connect(filter);
    oct.connect(filter);
    filter.connect(gain);
    gain.connect(this._outputNode());

    fund.start(now);
    oct.start(now);
    fund.stop(now + 0.9);
    oct.stop(now + 0.9);
  }

  /** Synthesizes the cooperative humpback feeding chorus and rising bubble shimmer. */
  public playBubbleNetChorus(): void {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;

    const voiceA = this.ctx.createOscillator();
    const voiceB = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    voiceA.type = 'sine';
    voiceB.type = 'triangle';
    voiceA.frequency.setValueAtTime(132, now);
    voiceA.frequency.exponentialRampToValueAtTime(168, now + 0.95);
    voiceB.frequency.setValueAtTime(198, now);
    voiceB.frequency.exponentialRampToValueAtTime(232, now + 0.95);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.095, now + 0.22);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.05);

    voiceA.connect(gain);
    voiceB.connect(gain);
    gain.connect(this._outputNode());

    voiceA.start(now);
    voiceB.start(now);
    voiceA.stop(now + 1.08);
    voiceB.stop(now + 1.08);

    this._playFilteredNoise({
      duration: 0.75,
      filterType: 'bandpass',
      startFreq: 680,
      endFreq: 1480,
      freqRamp: 'exponential',
      peakGain: 0.04,
      attackSec: 0.16,
    });
  }

  /** Synthesizes a distinctive pulsed Type B1 Antarctic orca call during pack-ice scouting. */
  public playOrcaCall(): void {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;

    const oscA = this.ctx.createOscillator();
    const oscB = this.ctx.createOscillator();
    const pulseMod = this.ctx.createOscillator();
    const pulseDepth = this.ctx.createGain();
    const gain = this.ctx.createGain();

    oscA.type = 'sawtooth';
    oscB.type = 'triangle';
    oscA.frequency.setValueAtTime(940, now);
    oscA.frequency.exponentialRampToValueAtTime(1680, now + 0.18);
    oscA.frequency.exponentialRampToValueAtTime(720, now + 0.56);

    oscB.frequency.setValueAtTime(1410, now);
    oscB.frequency.exponentialRampToValueAtTime(2460, now + 0.18);
    oscB.frequency.exponentialRampToValueAtTime(1060, now + 0.56);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 2.8;
    filter.frequency.setValueAtTime(1250, now);
    filter.frequency.exponentialRampToValueAtTime(1950, now + 0.22);
    filter.frequency.exponentialRampToValueAtTime(880, now + 0.56);

    pulseMod.type = 'sine';
    pulseMod.frequency.setValueAtTime(28, now);
    pulseDepth.gain.setValueAtTime(0.032, now);
    pulseMod.connect(pulseDepth);
    pulseDepth.connect(gain.gain);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.085, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);

    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(gain);
    gain.connect(this._outputNode());

    oscA.start(now);
    oscB.start(now);
    pulseMod.start(now);
    oscA.stop(now + 0.6);
    oscB.stop(now + 0.6);
    pulseMod.stop(now + 0.6);
  }

  /** Synthesizes the swelling rush of a constructive wash wave sweeping across a pack-ice floe. */
  public playWaveWash(): void {
    this._playFilteredNoise({
      duration: 1.45,
      filterType: 'bandpass',
      startFreq: 220,
      endFreq: 640,
      freqRamp: 'exponential',
      q: 1.3,
      peakGain: 0.13,
      attackSec: 0.28,
      releaseSec: 0.55,
    });
    this._playFilteredNoise({
      duration: 1.35,
      filterType: 'lowpass',
      startFreq: 360,
      endFreq: 160,
      freqRamp: 'linear',
      peakGain: 0.09,
      attackSec: 0.35,
      releaseSec: 0.6,
    });
  }

  /** Synthesizes deep low-frequency cold-seep methane bubble pops and abyssal basin hum. */
  public playBrineSeep(): void {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(92, now);
    osc.frequency.exponentialRampToValueAtTime(165, now + 0.14);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.05, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(gain);
    gain.connect(this._outputNode());
    osc.start(now);
    osc.stop(now + 0.2);
  }

  /** Synthesizes the dense liquid thump when a sinking carcass bounces off the 165 PSU halocline. */
  public playBrineBounce(): void {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(58, now + 0.28);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
    osc.connect(gain);
    gain.connect(this._outputNode());
    osc.start(now);
    osc.stop(now + 0.36);
  }

  /** Synthesizes a rapid water-thrash burst when a shocked cutthroat eel recoils above the halocline. */
  public playBrineRecoil(): void {
    this._playFilteredNoise({
      duration: 0.55,
      filterType: 'bandpass',
      startFreq: 320,
      endFreq: 980,
      freqRamp: 'exponential',
      q: 1.8,
      peakGain: 0.11,
      attackSec: 0.05,
      releaseSec: 0.32,
    });
  }

  /** Synthesizes an ethereal twilight crystalline chime chord for the Barreleye episode. */
  public playTwilightShimmer(): void {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const freqs = [528, 792] as const;
    for (let i = 0; i < freqs.length; i++) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freqs[i]!, now);
      osc.frequency.exponentialRampToValueAtTime(freqs[i]! * 1.03, now + 0.65);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(i === 0 ? 0.045 : 0.025, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
      osc.connect(gain);
      gain.connect(this._outputNode());
      osc.start(now);
      osc.stop(now + 0.75);
    }
  }

  /** Synthesizes a crisp, delicate suction-nip chirp when the Barreleye snatches a copepod. */
  public playBarreleyeSnatch(): void {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.16);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.085, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(gain);
    gain.connect(this._outputNode());
    osc.start(now);
    osc.stop(now + 0.2);
  }

  /** Synthesizes microscopic static crackles + glass-rim ping when nematocysts deflect off the dome. */
  public playNematocystDeflect(): void {
    this._playFilteredNoise({
      duration: 0.24,
      filterType: 'highpass',
      startFreq: 1800,
      endFreq: 4200,
      freqRamp: 'exponential',
      q: 2.2,
      peakGain: 0.075,
      attackSec: 0.01,
      releaseSec: 0.18,
    });
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1320, now);
    osc.frequency.exponentialRampToValueAtTime(1040, now + 0.22);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.045, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    osc.connect(gain);
    gain.connect(this._outputNode());
    osc.start(now);
    osc.stop(now + 0.26);
  }

  /** Synthesizes a sharp underwater whip-crack & cavitation pop for Episode 9 Beat 3a (1.0×). */
  public playThresherWhipCrack(): void {
    this._playFilteredNoise({
      duration: 0.28,
      filterType: 'bandpass',
      startFreq: 2600,
      endFreq: 680,
      freqRamp: 'exponential',
      q: 1.6,
      peakGain: 0.16,
      attackSec: 0.004,
      releaseSec: 0.22,
    });
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.16);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
    osc.connect(gain);
    gain.connect(this._outputNode());
    osc.start(now);
    osc.stop(now + 0.21);
  }

  /** Synthesizes a deep, time-stretched slow-motion sub-bass boom for Episode 9 Beat 3b (0.25×). */
  public playThresherSlowMoBoom(): void {
    this._playFilteredNoise({
      duration: 0.95,
      filterType: 'lowpass',
      startFreq: 420,
      endFreq: 110,
      freqRamp: 'exponential',
      q: 1.2,
      peakGain: 0.12,
      attackSec: 0.08,
      releaseSec: 0.72,
    });
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.85);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.15, now + 0.09);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.92);
    osc.connect(gain);
    gain.connect(this._outputNode());
    osc.start(now);
    osc.stop(now + 0.96);
  }

  /** Synthesizes a rising underwater rush of water as the blue whale's flukes power into its lunge (Episode 11). */
  public playBlueWhaleLungeWhoosh(): void {
    this._playFilteredNoise({
      duration: 2.2,
      filterType: 'lowpass',
      startFreq: 180,
      endFreq: 900,
      freqRamp: 'exponential',
      q: 0.9,
      peakGain: 0.11,
      attackSec: 1.4,
      releaseSec: 0.7,
    });
  }

  /** Synthesizes the deep, swelling "whump" of the pleated throat pouch filling with water (Episode 11). */
  public playBlueWhaleGulp(): void {
    this._playFilteredNoise({
      duration: 2.6,
      filterType: 'lowpass',
      startFreq: 520,
      endFreq: 90,
      freqRamp: 'exponential',
      q: 1.4,
      peakGain: 0.14,
      attackSec: 0.25,
      releaseSec: 2.1,
    });
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(70, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 2.2);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.3);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
    osc.connect(gain);
    gain.connect(this._outputNode());
    osc.start(now);
    osc.stop(now + 2.5);
  }

  /** Synthesizes one deep "lub-dub" heartbeat of a blue whale's car-sized heart (Episode 11). */
  public playBlueWhaleHeartbeat(): void {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    for (const [offset, peak, freq] of [
      [0, 0.18, 52],
      [0.32, 0.12, 44],
    ] as const) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + offset);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.6, now + offset + 0.28);
      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.linearRampToValueAtTime(peak, now + offset + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.3);
      osc.connect(gain);
      gain.connect(this._outputNode());
      osc.start(now + offset);
      osc.stop(now + offset + 0.32);
    }
  }

  /** Synthesizes the explosive exhale of a blue whale's 9 m surface spout (Episode 11). */
  public playBlueWhaleSpout(): void {
    this._playFilteredNoise({
      duration: 1.8,
      filterType: 'bandpass',
      startFreq: 1400,
      endFreq: 420,
      freqRamp: 'exponential',
      q: 0.7,
      peakGain: 0.15,
      attackSec: 0.05,
      releaseSec: 1.5,
    });
  }

  /** Synthesizes the marine iguana sliding off the lava into the surf (Episode 12). */
  public playIguanaSplash(): void {
    this._playFilteredNoise({
      duration: 0.9,
      filterType: 'bandpass',
      startFreq: 1900,
      endFreq: 380,
      freqRamp: 'exponential',
      q: 0.8,
      peakGain: 0.13,
      attackSec: 0.02,
      releaseSec: 0.85,
    });
  }

  /** Synthesizes a slow wave surge washing back and forth over the algae reef (Episode 12). */
  public playIguanaSurge(): void {
    this._playFilteredNoise({
      duration: 3.2,
      filterType: 'lowpass',
      startFreq: 260,
      midFreq: { value: 820, at: 1.4 },
      endFreq: 240,
      freqRamp: 'exponential',
      q: 0.6,
      peakGain: 0.06,
      attackSec: 1.3,
      releaseSec: 3.1,
    });
  }

  /** Synthesizes a soft, shivery two-note "brrr" cue when the iguana reaches its turn-back temperature (Episode 12). */
  public playIguanaTurnBack(): void {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    for (const [offset, freq] of [
      [0, 659],
      [0.22, 494],
    ] as const) {
      const osc = this.ctx.createOscillator();
      const vib = this.ctx.createOscillator();
      const vibGain = this.ctx.createGain();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + offset);
      vib.frequency.setValueAtTime(18, now + offset);
      vibGain.gain.setValueAtTime(freq * 0.025, now + offset);
      vib.connect(vibGain);
      vibGain.connect(osc.frequency);
      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.linearRampToValueAtTime(0.07, now + offset + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.5);
      osc.connect(gain);
      gain.connect(this._outputNode());
      osc.start(now + offset);
      vib.start(now + offset);
      osc.stop(now + offset + 0.52);
      vib.stop(now + offset + 0.52);
    }
  }

  /** Synthesizes the marine iguana's comic "CHOO!" salt sneeze: a bright hiss burst over a soft puff (Episode 12). */
  public playIguanaSneeze(): void {
    this._playFilteredNoise({
      duration: 0.6,
      filterType: 'bandpass',
      startFreq: 3400,
      endFreq: 900,
      freqRamp: 'exponential',
      q: 1.1,
      peakGain: 0.18,
      attackSec: 0.015,
      releaseSec: 0.55,
    });
    this._playFilteredNoise({
      duration: 0.35,
      filterType: 'lowpass',
      startFreq: 700,
      endFreq: 200,
      freqRamp: 'exponential',
      q: 0.7,
      peakGain: 0.12,
      attackSec: 0.01,
      releaseSec: 0.3,
    });
  }

  /** One oscillator note with an attack/decay envelope and an optional pitch glide (Episode 13 helpers). */
  private _playSweepTone(opts: {
    type: OscillatorType;
    startFreq: number;
    endFreq: number;
    peakGain: number;
    attackSec: number;
    durationSec: number;
    offsetSec?: number;
  }): void {
    if (!this.enabled || !this.ctx) return;
    const t0 = this.ctx.currentTime + (opts.offsetSec ?? 0);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = opts.type;
    osc.frequency.setValueAtTime(opts.startFreq, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, opts.endFreq), t0 + opts.durationSec);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(opts.peakGain, t0 + opts.attackSec);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + opts.durationSec);
    osc.connect(gain);
    gain.connect(this._outputNode());
    osc.start(t0);
    osc.stop(t0 + opts.durationSec + 0.02);
  }

  /** Synthesizes the swordfish tipping down into its dawn dive: a long, falling water rush (Episode 13). */
  public playSwordfishDive(): void {
    this._playFilteredNoise({
      duration: 3.4,
      filterType: 'lowpass',
      startFreq: 1400,
      endFreq: 180,
      freqRamp: 'exponential',
      q: 0.7,
      peakGain: 0.09,
      attackSec: 0.4,
      releaseSec: 3.2,
    });
  }

  /** Synthesizes the low, warm hum of the eye heater organ (Episode 13). */
  public playSwordfishHeaterHum(): void {
    this._playSweepTone({ type: 'sine', startFreq: 92, endFreq: 98, peakGain: 0.06, attackSec: 0.8, durationSec: 2.6 });
    this._playSweepTone({ type: 'triangle', startFreq: 184, endFreq: 196, peakGain: 0.02, attackSec: 0.8, durationSec: 2.4 });
  }

  /** Synthesizes a soft "shutter" tick for each jerky snapshot in the cold-eye view (Episode 13). */
  public playSwordfishColdTick(): void {
    this._playFilteredNoise({
      duration: 0.06,
      filterType: 'highpass',
      startFreq: 3200,
      endFreq: 2600,
      freqRamp: 'exponential',
      q: 0.8,
      peakGain: 0.05,
      attackSec: 0.004,
      releaseSec: 0.05,
    });
  }

  /** Shared replay slow-mo onset: a whoosh whose pitch drops as time slows down (Ep 12 bullet-time, Ep 13–17 Beat C). */
  public playReplaySlowMoOnset(): void {
    this._playFilteredNoise({
      duration: 1.6,
      filterType: 'bandpass',
      startFreq: 2600,
      endFreq: 220,
      freqRamp: 'exponential',
      q: 1.4,
      peakGain: 0.12,
      attackSec: 0.05,
      releaseSec: 1.5,
    });
    this._playSweepTone({ type: 'sawtooth', startFreq: 330, endFreq: 82, peakGain: 0.03, attackSec: 0.05, durationSec: 1.4 });
  }

  /** Synthesizes the two-tone target-lock ping (Episode 13). */
  public playSwordfishLock(): void {
    this._playSweepTone({ type: 'sine', startFreq: 880, endFreq: 880, peakGain: 0.06, attackSec: 0.01, durationSec: 0.18 });
    this._playSweepTone({ type: 'sine', startFreq: 1320, endFreq: 1320, peakGain: 0.06, attackSec: 0.01, durationSec: 0.3, offsetSec: 0.14 });
  }

  /** Synthesizes the sideways sword slash: a fast bright swish (Episode 13). */
  public playSwordfishSlash(): void {
    this._playFilteredNoise({
      duration: 0.45,
      filterType: 'bandpass',
      startFreq: 900,
      endFreq: 4200,
      freqRamp: 'exponential',
      q: 2.2,
      peakGain: 0.16,
      attackSec: 0.02,
      releaseSec: 0.4,
    });
  }

  /** Shared soft underwater swallow (Ep 12 swordfish squid, Ep 13 gannet sardine). */
  public playFishSwallow(): void {
    this._playSweepTone({ type: 'sine', startFreq: 210, endFreq: 70, peakGain: 0.1, attackSec: 0.02, durationSec: 0.35 });
  }

  /** Synthesizes the rising wind whistle as the Cape Gannet plunges toward 98 km/h (Episode 14). */
  public playGannetPlungeRush(): void {
    this._playFilteredNoise({
      duration: 1.5,
      filterType: 'bandpass',
      startFreq: 380,
      endFreq: 1450,
      freqRamp: 'exponential',
      q: 1.8,
      peakGain: 0.11,
      attackSec: 0.2,
      releaseSec: 0.45,
    });
  }


  /** Synthesizes the punchy 1.0x real-speed 98 km/h plunge splash crack (Episode 14 Beat 2a). */
  public playGannetRealSplash(): void {
    this._playFilteredNoise({
      duration: 0.55,
      filterType: 'bandpass',
      startFreq: 2400,
      endFreq: 380,
      freqRamp: 'exponential',
      q: 1.0,
      peakGain: 0.24,
      attackSec: 0.008,
      releaseSec: 0.42,
    });
    this._playSweepTone({ type: 'sine', startFreq: 190, endFreq: 58, peakGain: 0.15, attackSec: 0.006, durationSec: 0.3 });
  }

  /** Synthesizes the soft reverse sweep during Episode 14 Beat 2b rewind. */
  public playGannetRewindWhoosh(): void {
    this._playSweepTone({ type: 'sine', startFreq: 200, endFreq: 600, peakGain: 0.07, attackSec: 0.08, durationSec: 0.55 });
    this._playFilteredNoise({
      duration: 0.52,
      filterType: 'bandpass',
      startFreq: 400,
      endFreq: 1500,
      freqRamp: 'exponential',
      q: 1.8,
      peakGain: 0.06,
      attackSec: 0.06,
      releaseSec: 0.28,
    });
  }

  /** Synthesizes deep sub-bass underwater bubble-cone compression during 0.22x slow-mo (Episode 14 Beat 2c). */
  public playGannetSlowMoBoom(): void {
    this._playFilteredNoise({
      duration: 1.1,
      filterType: 'lowpass',
      startFreq: 320,
      endFreq: 75,
      freqRamp: 'exponential',
      q: 1.0,
      peakGain: 0.18,
      attackSec: 0.04,
      releaseSec: 0.85,
    });
    this._playSweepTone({ type: 'sine', startFreq: 110, endFreq: 38, peakGain: 0.16, attackSec: 0.03, durationSec: 0.95 });
  }

  /** Synthesizes rhythmic underwater wingbeats through the bubble wake (Episode 14). */
  public playGannetUnderwaterFlight(): void {
    this._playFilteredNoise({
      duration: 0.55,
      filterType: 'lowpass',
      startFreq: 420,
      endFreq: 160,
      freqRamp: 'exponential',
      q: 0.8,
      peakGain: 0.12,
      attackSec: 0.05,
      releaseSec: 0.4,
    });
  }

  /** Synthesizes a soft rhythmic shimmer hum as the Passing Cloud wave sweeps across the skin (Episode 15). */
  public playCuttlefishPassingCloud(): void {
    this._playSweepTone({
      type: 'sine',
      startFreq: 260,
      endFreq: 420,
      peakGain: 0.08,
      attackSec: 0.12,
      durationSec: 0.9,
    });
    this._playSweepTone({
      type: 'triangle',
      startFreq: 180,
      endFreq: 310,
      peakGain: 0.05,
      attackSec: 0.18,
      durationSec: 0.95,
    });
  }


  /** Synthesizes the sharp wet hydraulic pop of Beat 3a's 1.0x real-speed tentacle snap (Episode 15). */
  public playCuttlefishSnap(): void {
    this._playFilteredNoise({
      duration: 0.12,
      filterType: 'bandpass',
      startFreq: 2400,
      endFreq: 520,
      freqRamp: 'exponential',
      q: 2.6,
      peakGain: 0.2,
      attackSec: 0.003,
      releaseSec: 0.09,
    });
    this._playSweepTone({
      type: 'sine',
      startFreq: 420,
      endFreq: 110,
      peakGain: 0.13,
      attackSec: 0.003,
      durationSec: 0.1,
    });
  }

  /** Synthesizes the soft reverse sweep during Episode 15 Beat 3b rewind. */
  public playCuttlefishRewindWhoosh(): void {
    this._playSweepTone({
      type: 'sine',
      startFreq: 220,
      endFreq: 620,
      peakGain: 0.07,
      attackSec: 0.08,
      durationSec: 0.55,
    });
    this._playFilteredNoise({
      duration: 0.52,
      filterType: 'bandpass',
      startFreq: 400,
      endFreq: 1500,
      freqRamp: 'exponential',
      q: 1.8,
      peakGain: 0.06,
      attackSec: 0.06,
      releaseSec: 0.28,
    });
  }

  /** Synthesizes a stretched low hydraulic resonance for Episode 15 Beat 3c slow-mo replay. */
  public playCuttlefishSlowMoPulse(): void {
    this._playFilteredNoise({
      duration: 0.9,
      filterType: 'lowpass',
      startFreq: 520,
      endFreq: 140,
      freqRamp: 'exponential',
      q: 1.2,
      peakGain: 0.13,
      attackSec: 0.04,
      releaseSec: 0.65,
    });
    this._playSweepTone({
      type: 'sine',
      startFreq: 140,
      endFreq: 58,
      peakGain: 0.1,
      attackSec: 0.04,
      durationSec: 0.85,
    });
  }

  /** Synthesizes the pressurized mantle siphon jet burst & ink pseudomorph release (Episode 15). */
  public playCuttlefishSiphonJet(): void {
    this._playFilteredNoise({
      duration: 0.68,
      filterType: 'bandpass',
      startFreq: 1150,
      endFreq: 260,
      freqRamp: 'exponential',
      q: 1.1,
      peakGain: 0.17,
      attackSec: 0.02,
      releaseSec: 0.48,
    });
    this._playSweepTone({
      type: 'sine',
      startFreq: 160,
      endFreq: 52,
      peakGain: 0.11,
      attackSec: 0.015,
      durationSec: 0.36,
    });
  }

  /** Synthesizes the tense exoskeleton spring creak as the meral saddle loads (Episode 16). */
  public playMantisSaddleCreak(): void {
    this._playSweepTone({
      type: 'triangle',
      startFreq: 145,
      endFreq: 295,
      peakGain: 0.075,
      attackSec: 0.08,
      durationSec: 0.65,
    });
    this._playSweepTone({
      type: 'sine',
      startFreq: 420,
      endFreq: 540,
      peakGain: 0.04,
      attackSec: 0.25,
      durationSec: 0.42,
    });
  }

  /** Synthesizes Hit #1's sharp 23 m/s dactyl club impact against the snail shell (Episode 16). */
  public playMantisHit1Thwack(): void {
    this._playFilteredNoise({
      duration: 0.18,
      filterType: 'bandpass',
      startFreq: 2400,
      endFreq: 520,
      freqRamp: 'exponential',
      q: 2.6,
      peakGain: 0.2,
      attackSec: 0.004,
      releaseSec: 0.14,
    });
    this._playSweepTone({
      type: 'sine',
      startFreq: 290,
      endFreq: 68,
      peakGain: 0.14,
      attackSec: 0.004,
      durationSec: 0.16,
    });
  }

  /** Synthesizes Hit #2's violent cavitation bubble collapse & sonoluminescence pop (Episode 16). */
  public playMantisHit2Cavitation(): void {
    this._playFilteredNoise({
      duration: 0.34,
      filterType: 'bandpass',
      startFreq: 3100,
      endFreq: 340,
      freqRamp: 'exponential',
      q: 1.9,
      peakGain: 0.22,
      attackSec: 0.003,
      releaseSec: 0.26,
    });
    this._playSweepTone({
      type: 'sine',
      startFreq: 860,
      endFreq: 82,
      peakGain: 0.15,
      attackSec: 0.003,
      durationSec: 0.28,
    });
  }

  /** Synthesizes a shimmering reef warning chord for the meral-spread display (Episode 16). */
  public playMantisMeralFlare(): void {
    this._playSweepTone({
      type: 'sine',
      startFreq: 320,
      endFreq: 480,
      peakGain: 0.075,
      attackSec: 0.1,
      durationSec: 0.72,
    });
    this._playSweepTone({
      type: 'triangle',
      startFreq: 220,
      endFreq: 360,
      peakGain: 0.05,
      attackSec: 0.14,
      durationSec: 0.78,
    });
  }

  /** Synthesizes the blazing 2.7 ms real-speed double-crack snap (Episode 16 Beat 3a). */
  public playMantisRealSpeedSnap(): void {
    this._playFilteredNoise({
      duration: 0.09,
      filterType: 'bandpass',
      startFreq: 3400,
      endFreq: 680,
      freqRamp: 'exponential',
      q: 2.8,
      peakGain: 0.24,
      attackSec: 0.002,
      releaseSec: 0.075,
    });
    this._playSweepTone({
      type: 'sine',
      startFreq: 960,
      endFreq: 110,
      peakGain: 0.16,
      attackSec: 0.002,
      durationSec: 0.085,
    });
  }

  /** Synthesizes a soft reverse tape-scrub whoosh during documentary rewind (Episode 16 Beat 3b). */
  public playMantisRewindWhoosh(): void {
    this._playSweepTone({
      type: 'sine',
      startFreq: 220,
      endFreq: 640,
      peakGain: 0.07,
      attackSec: 0.08,
      durationSec: 0.55,
    });
    this._playFilteredNoise({
      duration: 0.52,
      filterType: 'bandpass',
      startFreq: 420,
      endFreq: 1600,
      freqRamp: 'exponential',
      q: 1.8,
      peakGain: 0.06,
      attackSec: 0.06,
      releaseSec: 0.28,
    });
  }

  /** Soft hydrodynamic unfurl sweep when Reef Manta cephalic lobes open (Episode 17 Ch 1). */
  public playMantaLobeUnfurl(): void {
    this._playFilteredNoise({
      duration: 0.65,
      filterType: 'bandpass',
      startFreq: 260,
      endFreq: 680,
      freqRamp: 'exponential',
      q: 1.4,
      peakGain: 0.075,
      attackSec: 0.12,
      releaseSec: 0.35,
    });
    this._playSweepTone({
      type: 'sine',
      startFreq: 190,
      endFreq: 310,
      peakGain: 0.045,
      attackSec: 0.1,
      durationSec: 0.6,
    });
  }

  /** Graceful low-frequency wingbeat whoosh as the Reef Manta pitches into 360° barrel-rolls (Episode 17 Ch 2). */
  public playMantaBarrelWhoosh(): void {
    this._playFilteredNoise({
      duration: 1.15,
      filterType: 'lowpass',
      startFreq: 380,
      endFreq: 160,
      freqRamp: 'exponential',
      q: 1.1,
      peakGain: 0.11,
      attackSec: 0.22,
      releaseSec: 0.55,
    });
    this._playSweepTone({
      type: 'sine',
      startFreq: 130,
      endFreq: 86,
      peakGain: 0.06,
      attackSec: 0.18,
      durationSec: 0.95,
    });
  }

  /** Crisp laminar-water + micro-vortex shimmer when the Ricochet Cross-Section Lens opens (Episode 17 Ch 3). */
  public playMantaRicochetShimmer(): void {
    this._playSweepTone({
      type: 'triangle',
      startFreq: 520,
      endFreq: 880,
      peakGain: 0.055,
      attackSec: 0.08,
      durationSec: 0.52,
    });
    this._playFilteredNoise({
      duration: 0.72,
      filterType: 'bandpass',
      startFreq: 1100,
      endFreq: 2200,
      freqRamp: 'exponential',
      q: 2.2,
      peakGain: 0.05,
      attackSec: 0.1,
      releaseSec: 0.38,
    });
  }

  /** Warm tropical harmonic swell as six companion Reef Mantas form the living cyclone wall (Episode 17 Ch 4). */
  public playMantaCycloneSwell(): void {
    this._playSweepTone({
      type: 'sine',
      startFreq: 165,
      endFreq: 247,
      peakGain: 0.065,
      attackSec: 0.25,
      durationSec: 1.1,
    });
    this._playSweepTone({
      type: 'triangle',
      startFreq: 247,
      endFreq: 330,
      peakGain: 0.04,
      attackSec: 0.32,
      durationSec: 1.15,
    });
  }

  /** Subtle 15 µV electroreception lock ping when Lorenzini snout pores detect the red mullet (Episode 18 Ch 1). */
  public playElectricRayLorenziniPing(): void {
    this._playSweepTone({
      type: 'sine',
      startFreq: 420,
      endFreq: 690,
      peakGain: 0.055,
      attackSec: 0.05,
      durationSec: 0.42,
    });
    this._playSweepTone({
      type: 'triangle',
      startFreq: 840,
      endFreq: 1120,
      peakGain: 0.03,
      attackSec: 0.08,
      durationSec: 0.34,
    });
  }

  /** Rising capacitive charge hum as the 500-cell electrocyte stack primes to 100% (Episode 18 Ch 2). */
  public playElectricRayChargeHum(): void {
    this._playSweepTone({
      type: 'sine',
      startFreq: 78,
      endFreq: 196,
      peakGain: 0.07,
      attackSec: 0.25,
      durationSec: 1.1,
    });
    this._playSweepTone({
      type: 'triangle',
      startFreq: 156,
      endFreq: 392,
      peakGain: 0.035,
      attackSec: 0.3,
      durationSec: 1.05,
    });
  }

  /** Crisp 1.0x real-speed 200 V stun crackle and sand-burst impulse (Episode 18 Beat 3a). */
  public playElectricRayRealSpeedShock(): void {
    this._playFilteredNoise({
      duration: 0.34,
      filterType: 'bandpass',
      startFreq: 2600,
      endFreq: 650,
      freqRamp: 'exponential',
      q: 1.5,
      peakGain: 0.16,
      attackSec: 0.01,
      releaseSec: 0.22,
    });
    this._playSweepTone({
      type: 'sawtooth',
      startFreq: 240,
      endFreq: 68,
      peakGain: 0.11,
      attackSec: 0.008,
      durationSec: 0.28,
    });
  }

  /** Soft reverse tape-scrub whoosh during Beat 3b documentary rewind (Episode 18 Beat 3b). */
  public playElectricRayRewindWhoosh(): void {
    this._playSweepTone({
      type: 'sine',
      startFreq: 210,
      endFreq: 620,
      peakGain: 0.07,
      attackSec: 0.08,
      durationSec: 0.54,
    });
    this._playFilteredNoise({
      duration: 0.5,
      filterType: 'bandpass',
      startFreq: 420,
      endFreq: 1650,
      freqRamp: 'exponential',
      q: 1.8,
      peakGain: 0.055,
      attackSec: 0.06,
      releaseSec: 0.26,
    });
  }

  /** Time-stretched 25x slow-mo 200 Hz tetanic pulse volley + sub-bass dipole hum (Episode 18 Beat 3c). */
  public playElectricRaySlowMoVolley(): void {
    this._playSweepTone({
      type: 'sawtooth',
      startFreq: 110,
      endFreq: 155,
      peakGain: 0.065,
      attackSec: 0.12,
      durationSec: 0.92,
    });
    this._playFilteredNoise({
      duration: 0.85,
      filterType: 'bandpass',
      startFreq: 950,
      endFreq: 2100,
      freqRamp: 'exponential',
      q: 2.0,
      peakGain: 0.08,
      attackSec: 0.1,
      releaseSec: 0.45,
    });
  }

  /** Gentle granular sand-flutter settle as the ray re-cloaks on the seabed (Episode 18 Ch 4). */
  public playElectricRaySandSettle(): void {
    this._playFilteredNoise({
      duration: 0.95,
      filterType: 'lowpass',
      startFreq: 850,
      endFreq: 240,
      freqRamp: 'exponential',
      q: 1.0,
      peakGain: 0.085,
      attackSec: 0.18,
      releaseSec: 0.52,
    });
  }

  // -------------------------------------------------------------------------
  // Soundscape fix (episode-soundscape-richness): shared incidental generics
  // Incidental cues peak ≤ 0.06 (spec rule 7); story-beat cues may be louder.
  // -------------------------------------------------------------------------

  /** Shared: water moving as a school of fish turns past (atmosphere, not a call). */
  public playSchoolSwish(): void {
    this._playFilteredNoise({
      duration: 0.9,
      filterType: 'bandpass',
      startFreq: 500,
      midFreq: { value: 1400, at: 0.35 },
      endFreq: 600,
      q: 1.2,
      peakGain: 0.045,
      attackSec: 0.25,
    });
  }

  /** Shared: a short stream of rising bubble "bloops". */
  public playBubbleStream(): void {
    const n = 5 + Math.floor(Math.random() * 4);
    for (let i = 0; i < n; i++) {
      const f = 600 + Math.random() * 900;
      this._playSweepTone({
        type: 'sine',
        startFreq: f,
        endFreq: f * 1.6,
        peakGain: 0.03,
        attackSec: 0.008,
        durationSec: 0.06,
        offsetSec: i * 0.07 + Math.random() * 0.03,
      });
    }
  }

  /** Shared: low stuttering sea-ice creak. */
  public playIceCreak(): void {
    const base = 200 + Math.random() * 60;
    for (let i = 0; i < 7; i++) {
      this._playSweepTone({
        type: 'triangle',
        startFreq: base + i * 6,
        endFreq: base * 0.8,
        peakGain: 0.03,
        attackSec: 0.006,
        durationSec: 0.045,
        offsetSec: i * 0.055,
      });
    }
    this._playFilteredNoise({ duration: 0.5, filterType: 'bandpass', startFreq: 1800, endFreq: 1500, q: 6, peakGain: 0.018, attackSec: 0.05 });
  }

  /** Shared: one to three sparse, unattributed deep-water ticks. */
  public playDeepTick(): void {
    const n = 1 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) {
      const f = 2400 + Math.random() * 800;
      this._playSweepTone({ type: 'sine', startFreq: f, endFreq: f * 0.9, peakGain: 0.025, attackSec: 0.002, durationSec: 0.02, offsetSec: i * (0.09 + Math.random() * 0.12) });
    }
  }

  /** Shared: another diver hitting the water somewhere nearby (e.g. a gannet flock). */
  public playDistantPlunge(): void {
    this._playFilteredNoise({ duration: 0.45, filterType: 'lowpass', startFreq: 2200, endFreq: 400, peakGain: 0.05, attackSec: 0.01 });
    this._playSweepTone({ type: 'sine', startFreq: 120, endFreq: 60, peakGain: 0.03, attackSec: 0.01, durationSec: 0.3 });
  }

  /** Shared: slow, very low deep-water rumble swell. */
  public playDeepRumble(): void {
    this._playFilteredNoise({ duration: 1.6, filterType: 'lowpass', startFreq: 110, endFreq: 60, freqRamp: 'linear', peakGain: 0.055, attackSec: 0.5 });
  }

  /** Shared opening cue: bubble burst as the camera slips under the surface. */
  public playDiveEntry(): void {
    this._playFilteredNoise({ duration: 0.8, filterType: 'bandpass', startFreq: 1200, endFreq: 3200, q: 1.5, peakGain: 0.07, attackSec: 0.03, releaseSec: 0.7 });
    this.playBubbleStream();
  }

  /** Shared replay rewind: a soft reverse sweep (high-speed-replay-spec Beat B). */
  public playReplayRewind(): void {
    this._playFilteredNoise({ duration: 0.7, filterType: 'bandpass', startFreq: 3000, endFreq: 600, q: 1.6, peakGain: 0.07, attackSec: 0.4, releaseSec: 0.7 });
    this._playSweepTone({ type: 'sine', startFreq: 900, endFreq: 300, peakGain: 0.03, attackSec: 0.3, durationSec: 0.65 });
  }

  // -------------------------------------------------------------------------
  // Species / habitat incidental cues
  // -------------------------------------------------------------------------

  /** Ep 1: thin crystalline brine trickle beneath the sea ice. */
  public playBrinicleBrineTrickle(): void {
    this._playFilteredNoise({ duration: 1.1, filterType: 'bandpass', startFreq: 4200, endFreq: 3600, q: 8, peakGain: 0.022, attackSec: 0.2 });
    for (let i = 0; i < 3; i++) {
      this._playSweepTone({ type: 'sine', startFreq: 1800 - i * 120, endFreq: 1500 - i * 120, peakGain: 0.02, attackSec: 0.005, durationSec: 0.12, offsetSec: 0.15 + i * 0.22 });
    }
  }

  /** Ep 2: vent bubbles popping out of a black-smoker chimney with a faint hiss. */
  public playVentBubbleTick(): void {
    for (let i = 0; i < 4; i++) {
      const f = 400 + Math.random() * 300;
      this._playSweepTone({ type: 'sine', startFreq: f, endFreq: f * 1.4, peakGain: 0.035, attackSec: 0.006, durationSec: 0.05, offsetSec: i * 0.11 + Math.random() * 0.05 });
    }
    this._playFilteredNoise({ duration: 0.4, filterType: 'bandpass', startFreq: 2500, endFreq: 2200, q: 3, peakGain: 0.015, attackSec: 0.05 });
  }

  /** Ep 9: the thresher's long tail sweeping through the water while cruising. */
  public playThresherTailSweep(): void {
    this._playFilteredNoise({ duration: 1.0, filterType: 'bandpass', startFreq: 300, midFreq: { value: 900, at: 0.4 }, endFreq: 350, q: 1.4, peakGain: 0.05, attackSec: 0.35 });
  }

  /** Ep 10: distant blue whale moan, pitched up into the audible range (claims row 4: atmosphere, not a reproduction). */
  public playBlueWhaleCall(): void {
    this._playSweepTone({ type: 'sine', startFreq: 140, endFreq: 110, peakGain: 0.045, attackSec: 0.6, durationSec: 2.6 });
    this._playSweepTone({ type: 'sine', startFreq: 280, endFreq: 220, peakGain: 0.015, attackSec: 0.6, durationSec: 2.4 });
  }

  /** Ep 11: Pacific surf breaking on Fernandina's lava shore. */
  public playIguanaSurfBreak(): void {
    this._playFilteredNoise({ duration: 1.4, filterType: 'lowpass', startFreq: 2600, endFreq: 500, peakGain: 0.055, attackSec: 0.35 });
  }

  /** Ep 14: rippling fin skirt of a hovering cuttlefish. */
  public playCuttlefishFinRipple(): void {
    this._playFilteredNoise({ duration: 0.6, filterType: 'bandpass', startFreq: 900, endFreq: 1500, q: 2, peakGain: 0.035, attackSec: 0.2 });
  }

  /** Ep 15: coral rubble shifting near the mantis shrimp's burrow. */
  public playMantisRubbleTick(): void {
    const n = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) {
      const f = 1800 + Math.random() * 800;
      this._playSweepTone({ type: 'triangle', startFreq: f, endFreq: f * 0.7, peakGain: 0.04, attackSec: 0.002, durationSec: 0.015, offsetSec: i * (0.06 + Math.random() * 0.08) });
    }
  }

  /** Ep 16: slow, soft wingbeat of a passing reef manta. */
  public playMantaWingSwoosh(): void {
    this._playFilteredNoise({ duration: 1.3, filterType: 'lowpass', startFreq: 700, endFreq: 300, peakGain: 0.05, attackSec: 0.5 });
  }

  /** Ep 17: sand grains shifting over the buried ray (movement only; claims row 6: no ray click). */
  public playElectricRaySandShift(): void {
    this._playFilteredNoise({ duration: 0.5, filterType: 'bandpass', startFreq: 2200, endFreq: 1800, q: 1, peakGain: 0.035, attackSec: 0.1 });
    this._playSweepTone({ type: 'sine', startFreq: 200, endFreq: 120, peakGain: 0.02, attackSec: 0.02, durationSec: 0.2 });
  }

  /** Ep 18: a hammerhead's broad, slow tail sweep (lower and slower than the thresher's). */
  public playHammerheadTailSweep(): void {
    this._playFilteredNoise({ duration: 1.1, filterType: 'lowpass', startFreq: 600, endFreq: 250, peakGain: 0.05, attackSec: 0.4 });
  }

  // -------------------------------------------------------------------------
  // Ep 18 Hammerhead & Ep 19 Sailfish signature cues (replacing borrowed synths)
  // -------------------------------------------------------------------------

  /** Ep 18: muffled fleshy press as the hammerhead seals its mouth and gill slits for the breath-hold. */
  public playHammerheadGillSeal(): void {
    this._playSweepTone({ type: 'sine', startFreq: 160, endFreq: 70, peakGain: 0.11, attackSec: 0.01, durationSec: 0.25 });
    this._playFilteredNoise({ duration: 0.35, filterType: 'lowpass', startFreq: 900, endFreq: 200, peakGain: 0.06, attackSec: 0.01 });
  }

  /** Ep 18: rising two-tone sensory "lock" as the cephalofoil's electroreceptors find buried prey (story cue). */
  public playHammerheadElectroLock(): void {
    this._playSweepTone({ type: 'sine', startFreq: 520, endFreq: 780, peakGain: 0.07, attackSec: 0.01, durationSec: 0.16 });
    this._playSweepTone({ type: 'sine', startFreq: 780, endFreq: 1170, peakGain: 0.07, attackSec: 0.01, durationSec: 0.26, offsetSec: 0.11 });
  }

  /** Ep 18: rising pressure swell as the hammerhead climbs out of the cold deep. */
  public playHammerheadAscentChill(): void {
    this._playFilteredNoise({ duration: 1.6, filterType: 'bandpass', startFreq: 200, endFreq: 900, q: 1.2, peakGain: 0.08, attackSec: 0.7 });
    this._playSweepTone({ type: 'sine', startFreq: 220, endFreq: 440, peakGain: 0.03, attackSec: 0.6, durationSec: 1.5 });
  }

  /** Ep 19 Beat A: the slender bill's light, high swish (unlike the swordfish's heavy slash). */
  public playSailfishRealSlash(): void {
    this._playFilteredNoise({ duration: 0.22, filterType: 'bandpass', startFreq: 5200, endFreq: 2000, q: 2.5, peakGain: 0.14, attackSec: 0.008, releaseSec: 0.2 });
    this._playSweepTone({ type: 'sine', startFreq: 3000, endFreq: 1800, peakGain: 0.05, attackSec: 0.002, durationSec: 0.03 });
  }

  /** Ep 19 Beat C: the same swish time-stretched for the slow-mo replay. */
  public playSailfishSlowMoSlash(): void {
    this._playFilteredNoise({ duration: 1.4, filterType: 'bandpass', startFreq: 3200, endFreq: 900, q: 2, peakGain: 0.12, attackSec: 0.25, releaseSec: 1.35 });
    this._playSweepTone({ type: 'sine', startFreq: 520, endFreq: 240, peakGain: 0.04, attackSec: 0.2, durationSec: 1.4 });
  }

  /** Ep 19: small snap and swallow as the hero sailfish takes its sardine. */
  public playSailfishCatch(): void {
    this._playSweepTone({ type: 'triangle', startFreq: 900, endFreq: 400, peakGain: 0.09, attackSec: 0.003, durationSec: 0.06 });
    this._playFilteredNoise({ duration: 0.3, filterType: 'lowpass', startFreq: 800, endFreq: 200, peakGain: 0.06, attackSec: 0.02 });
  }

  // -------------------------------------------------------------------------
  // Ep 21 Giant Pacific Octopus (water, movement and texture only: octopuses make no calls)
  // -------------------------------------------------------------------------

  /** Ep 21: a soft siphon jet pushing water (over the eggs, or a pounce). Slower and breathier than the cuttlefish jet. */
  public playOctopusSiphonWhoosh(): void {
    this._playFilteredNoise({ duration: 0.9, filterType: 'bandpass', startFreq: 520, endFreq: 260, q: 0.9, peakGain: 0.05, attackSec: 0.25, releaseSec: 0.6 });
  }

  /** Ep 21: a small crab or scavenger scuttling over rock (quick, dry, quiet ticks). */
  public playOctopusCrabScuttle(): void {
    for (let i = 0; i < 4; i++) {
      const f = 2600 + Math.random() * 900;
      this._playSweepTone({ type: 'triangle', startFreq: f, endFreq: f * 0.8, peakGain: 0.035, attackSec: 0.002, durationSec: 0.02, offsetSec: i * (0.05 + Math.random() * 0.05) });
    }
  }

  /** Ep 21 Ch 2 stinger: stones settling as she closes the den entrance. */
  public playPebbleSettle(): void {
    this._playSweepTone({ type: 'sine', startFreq: 210, endFreq: 140, peakGain: 0.07, attackSec: 0.004, durationSec: 0.12 });
    this._playSweepTone({ type: 'sine', startFreq: 260, endFreq: 170, peakGain: 0.05, attackSec: 0.004, durationSec: 0.1, offsetSec: 0.16 });
    this._playFilteredNoise({ duration: 0.4, filterType: 'lowpass', startFreq: 900, endFreq: 300, peakGain: 0.03, attackSec: 0.01 });
  }

  /** Ep 21 Ch 4 stinger: a soft, high, airy shimmer for hatching night (a texture, not a call). */
  public playHatchShimmer(): void {
    for (let i = 0; i < 5; i++) {
      const f = 1800 + i * 260;
      this._playSweepTone({ type: 'sine', startFreq: f, endFreq: f * 1.06, peakGain: 0.025, attackSec: 0.15, durationSec: 0.9, offsetSec: i * 0.18 });
    }
  }
  /** Ep 22: soft mantle jet pulse in open water. */
  public playHumboldtJetPulse(): void {
    this._playFilteredNoise({ duration: 0.36, filterType: 'lowpass', startFreq: 420, endFreq: 160, peakGain: 0.045, attackSec: 0.04, releaseSec: 0.28 });
    this._playSweepTone({ type: 'sine', startFreq: 130, endFreq: 75, peakGain: 0.028, attackSec: 0.03, durationSec: 0.28 });
  }

  /** Ep 22 Beat A: crisp sub-half-second tentacle snap at real speed. */
  public playHumboldtRealSnap(): void {
    this._playFilteredNoise({ duration: 0.16, filterType: 'bandpass', startFreq: 3800, endFreq: 1400, q: 2.2, peakGain: 0.12, attackSec: 0.005, releaseSec: 0.14 });
    this._playSweepTone({ type: 'triangle', startFreq: 1600, endFreq: 550, peakGain: 0.05, attackSec: 0.002, durationSec: 0.045 });
  }

  /** Ep 22 Beat C: time-stretched tentacle grip & beak hand-off in slow-mo. */
  public playHumboldtSlowMoGrip(): void {
    this._playFilteredNoise({ duration: 1.2, filterType: 'bandpass', startFreq: 2200, endFreq: 680, q: 2.0, peakGain: 0.09, attackSec: 0.2, releaseSec: 1.1 });
    this._playSweepTone({ type: 'sine', startFreq: 360, endFreq: 150, peakGain: 0.035, attackSec: 0.15, durationSec: 1.2 });
  }

  /** Ep 22 Ch 4: regular sperm whale search click in the twilight dark (C19). */
  public playHumboldtWhaleClick(): void {
    this._playSweepTone({ type: 'sine', startFreq: 2400, endFreq: 1200, peakGain: 0.042, attackSec: 0.001, durationSec: 0.025 });
    this._playFilteredNoise({ duration: 0.03, filterType: 'bandpass', startFreq: 2800, endFreq: 1600, q: 3.0, peakGain: 0.035, attackSec: 0.001, releaseSec: 0.025 });
  }

  /** Ep 22 Ch 4: muffled ink-cloud puff in water. */
  public playHumboldtInkPuff(): void {
    this._playFilteredNoise({ duration: 0.45, filterType: 'lowpass', startFreq: 520, endFreq: 140, peakGain: 0.08, attackSec: 0.02, releaseSec: 0.4 });
  }

  /** Ep 22 Ch 4: powerful giant-nerve escape jet surge. */
  public playHumboldtEscapeJet(): void {
    this._playFilteredNoise({ duration: 0.55, filterType: 'bandpass', startFreq: 900, endFreq: 240, q: 1.4, peakGain: 0.13, attackSec: 0.015, releaseSec: 0.5 });
    this._playSweepTone({ type: 'sine', startFreq: 220, endFreq: 85, peakGain: 0.06, attackSec: 0.01, durationSec: 0.45 });
  }

  /** Ep 22 Ch 4: hollow jaw snap closing on empty ink. */
  public playHumboldtWhaleJawMiss(): void {
    this._playSweepTone({ type: 'triangle', startFreq: 260, endFreq: 68, peakGain: 0.11, attackSec: 0.004, durationSec: 0.14 });
    this._playFilteredNoise({ duration: 0.24, filterType: 'lowpass', startFreq: 480, endFreq: 120, peakGain: 0.07, attackSec: 0.01, releaseSec: 0.22 });
  }

  /** Ep 10: soft rhythmic push of water through the mucus house (tail pump; no animal call, larvaceans make none). */
  public playLarvaceanTailPump(): void {
    this._playFilteredNoise({ duration: 0.9, filterType: 'lowpass', startFreq: 260, endFreq: 120, peakGain: 0.04, attackSec: 0.3, releaseSec: 0.55 });
    this._playSweepTone({ type: 'sine', startFreq: 70, endFreq: 55, peakGain: 0.018, attackSec: 0.25, durationSec: 0.7 });
  }

  /** Ep 10 Ch 4: soft deflating slump as the empty house collapses into a sinker. */
  public playLarvaceanHouseSlump(): void {
    this._playFilteredNoise({ duration: 1.3, filterType: 'lowpass', startFreq: 380, endFreq: 90, peakGain: 0.05, attackSec: 0.08, releaseSec: 1.15 });
    this._playSweepTone({ type: 'sine', startFreq: 110, endFreq: 48, peakGain: 0.03, attackSec: 0.06, durationSec: 1.1 });
  }

  /** Hero Diver C (Cuvier's Beaked Whale): brief surface breath before vanishing downward. */
  public playBeakedSpout(): void {
    this._playFilteredNoise({ duration: 0.42, filterType: 'bandpass', startFreq: 1100, endFreq: 420, q: 1.3, peakGain: 0.05, attackSec: 0.04, releaseSec: 0.34 });
  }

  /** Hero Diver C (Cuvier's Beaked Whale): focused cyan echolocation click below ~475 m (C4). */
  public playBeakedSonarClick(): void {
    this._playSweepTone({ type: 'sine', startFreq: 3100, endFreq: 1650, peakGain: 0.042, attackSec: 0.001, durationSec: 0.022 });
  }

  /** Hero Diver C (Cuvier's Beaked Whale): quiet piston-tongue suction water rush in Phase 3 (C7). */
  public playBeakedSuction(): void {
    this._playFilteredNoise({ duration: 0.65, filterType: 'bandpass', startFreq: 680, endFreq: 210, q: 1.6, peakGain: 0.052, attackSec: 0.08, releaseSec: 0.5 });
    this._playSweepTone({ type: 'sine', startFreq: 145, endFreq: 62, peakGain: 0.03, attackSec: 0.06, durationSec: 0.55 });
  }

  /** Hero Diver D (Pacific Bluefin Tuna): crisp hydrodynamic water rush on hydraulic-fin burst turn. */
  public playBluefinHydraulicBurst(): void {
    this._playFilteredNoise({ duration: 0.45, filterType: 'bandpass', startFreq: 920, endFreq: 280, q: 1.4, peakGain: 0.05, attackSec: 0.03, releaseSec: 0.36 });
  }

  /** Ep 23: gentle underwater moonlight shimmer opening cue. */
  public playCoralMoonlightChime(): void {
    this._playSweepTone({ type: 'sine', startFreq: 520, endFreq: 680, peakGain: 0.038, attackSec: 0.06, durationSec: 0.45 });
  }

  /** Ep 23: soft water-swell pulse as coral polyps extend tentacles (no animal call). */
  public playCoralPolypPulse(): void {
    this._playFilteredNoise({ duration: 0.42, filterType: 'lowpass', startFreq: 320, endFreq: 140, peakGain: 0.036, attackSec: 0.08, releaseSec: 0.3 });
  }

  /** Ep 23: delicate buoyant droplet release pop as bundles erupt. */
  public playCoralBundlePop(): void {
    this._playSweepTone({ type: 'sine', startFreq: 420, endFreq: 760, peakGain: 0.04, attackSec: 0.01, durationSec: 0.14 });
  }

  /** Ep 23: soft rising bubble-snow shimmer. */
  public playCoralBubbleRise(): void {
    this._playFilteredNoise({ duration: 0.36, filterType: 'bandpass', startFreq: 1200, endFreq: 1850, q: 2.4, peakGain: 0.038, attackSec: 0.04, releaseSec: 0.28 });
  }

  /** Ep 23: calm surface slick water lap in Ch 4. */
  public playCoralSlickLap(): void {
    this._playFilteredNoise({ duration: 0.55, filterType: 'lowpass', startFreq: 460, endFreq: 180, peakGain: 0.04, attackSec: 0.1, releaseSec: 0.4 });
  }

  // -------------------------------------------------------------------------
  // Ep 24 Bottlenose Dolphin — "The Mud-Ring Net"
  // -------------------------------------------------------------------------

  /** Ep 24: crisp blowhole exhale / surface breath (C9). */
  public playDolphinBlowholeBreath(): void {
    this._playFilteredNoise({ duration: 0.34, filterType: 'bandpass', startFreq: 1400, endFreq: 680, q: 1.8, peakGain: 0.05, attackSec: 0.02, releaseSec: 0.25 });
  }

  /** Ep 24: low fluke-beat thump kicking up carbonate mud from the shallow bank. */
  public playDolphinFlukeThump(): void {
    this._playSweepTone({ type: 'sine', startFreq: 115, endFreq: 55, peakGain: 0.052, attackSec: 0.01, durationSec: 0.22 });
  }

  /** Ep 24: swirling carbonate silt curtain whoosh. */
  public playDolphinSiltWhoosh(): void {
    this._playFilteredNoise({ duration: 0.48, filterType: 'lowpass', startFreq: 520, endFreq: 210, peakGain: 0.044, attackSec: 0.08, releaseSec: 0.36 });
  }

  /** Ep 24: quiet melon-focused echolocation click train in turbid shallows (C6). */
  public playDolphinClickTrain(): void {
    for (let i = 0; i < 4; i++) {
      this._playSweepTone({ type: 'sine', startFreq: 2400 + i * 180, endFreq: 1500, peakGain: 0.028, attackSec: 0.002, durationSec: 0.018 });
    }
  }

  /** Ep 24 Beat A: blink-fast 1.0x airborne mullet splash & mid-air jaw snap. */
  public playDolphinSnapReal(): void {
    this._playFilteredNoise({ duration: 0.16, filterType: 'bandpass', startFreq: 2800, endFreq: 950, q: 1.6, peakGain: 0.058, attackSec: 0.005, releaseSec: 0.14 });
    this._playSweepTone({ type: 'triangle', startFreq: 820, endFreq: 280, peakGain: 0.05, attackSec: 0.002, durationSec: 0.05 });
  }

  /** Ep 24 Beat C: time-stretched slow-mo splash & conical-jaw snap. */
  public playDolphinSnapSlow(): void {
    this._playFilteredNoise({ duration: 0.9, filterType: 'bandpass', startFreq: 1400, endFreq: 380, q: 1.4, peakGain: 0.048, attackSec: 0.14, releaseSec: 0.72 });
    this._playSweepTone({ type: 'sine', startFreq: 360, endFreq: 140, peakGain: 0.036, attackSec: 0.08, durationSec: 0.65 });
  }

  /** Ep 24 Ch 3-4: surface splash as a leaping mullet is caught. */
  public playDolphinSplashCatch(): void {
    this._playFilteredNoise({ duration: 0.28, filterType: 'bandpass', startFreq: 1900, endFreq: 520, q: 1.3, peakGain: 0.045, attackSec: 0.01, releaseSec: 0.22 });
  }
}
