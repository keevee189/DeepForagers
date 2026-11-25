/**
 * @fileoverview Procedural Web Audio API synthesizer for DeepForagers.
 * Generates ambient polar ocean rumble, blowhole spouts, breaches, echolocation clicks, whale
 * codas, hydrothermal vents, and UI chimes completely offline—with automatic ducking during narration.
 */

interface WebkitWindow extends Window {
  webkitAudioContext?: typeof AudioContext;
}

export class OceanAudio {
  private ctx: AudioContext | null = null;
  public enabled = true;
  public isDucked = false;
  private sfxBus: GainNode | null = null;
  private ambientGain: GainNode | null = null;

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
    this._setupAmbient();
  }

  /** Exposes the active `AudioContext` so `DocumentaryNarrator` can decode and play studio `.wav` clips. */
  public getContext(): AudioContext | null {
    return this.ctx;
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
    return this.sfxBus ?? this.ctx!.destination;
  }

  /** Toggles all procedural ocean SFX and ambient rumble on or off cleanly. */
  public setEnabled(flag: boolean): void {
    this.enabled = flag;
    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.setTargetAtTime(flag ? 0.035 : 0, this.ctx.currentTime, 0.15);
    }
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

  /** Starts the continuous low-pass filtered deep-ocean ambient rumble loop. */
  private _setupAmbient(): void {
    if (!this.ctx) return;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this._createNoiseBuffer(2);
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 140;

    this.ambientGain = this.ctx.createGain();
    this.ambientGain.gain.value = this.enabled ? 0.035 : 0;

    noise.connect(filter);
    filter.connect(this.ambientGain);
    this.ambientGain.connect(this._outputNode());
    noise.start();
  }

  /** Synthesizes a pressurized cetacean blowhole exhale spout using band-pass filtered noise. */
  public playSpout(): void {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const dur = 0.75;
    const src = this.ctx.createBufferSource();
    src.buffer = this._createNoiseBuffer(dur);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(650, now);
    filter.frequency.exponentialRampToValueAtTime(1600, now + 0.25);
    filter.frequency.exponentialRampToValueAtTime(420, now + dur);
    filter.Q.value = 1.6;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this._outputNode());
    src.start(now);
  }

  /** Synthesizes a heavy polar surface breach splash with low-end impact thump and foam hiss. */
  public playSplash(): void {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const dur = 0.9;
    const src = this.ctx.createBufferSource();
    src.buffer = this._createNoiseBuffer(dur);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(200, now + dur);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this._outputNode());
    src.start(now);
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
  public playChime(): void {
    this._playNotes([523.25, 659.25, 783.99], 'sine', 0.07, 0.08, 0.35);
  }

  /** Plays an uplifting five-note celebration arpeggio upon catching prey or completing a dive. */
  public playVictory(): void {
    this._playNotes([392.0, 523.25, 659.25, 783.99, 1046.5], 'triangle', 0.09, 0.1, 0.45);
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
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const dur = 0.34;
    const src = this.ctx.createBufferSource();
    src.buffer = this._createNoiseBuffer(dur);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(2400, now + dur);
    filter.Q.value = 3.2;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this._outputNode());
    src.start(now);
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
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this._createNoiseBuffer(0.24);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(1900, now);

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.001, now);
    nGain.gain.linearRampToValueAtTime(0.11, now + 0.012);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    src.connect(filter);
    filter.connect(nGain);
    nGain.connect(this._outputNode());
    src.start(now);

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
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const dur = 0.9;
    const src = this.ctx.createBufferSource();
    src.buffer = this._createNoiseBuffer(dur);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(160, now);
    filter.frequency.linearRampToValueAtTime(95, now + dur);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.18);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this._outputNode());
    src.start(now);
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
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const dur = 0.65;
    const src = this.ctx.createBufferSource();
    src.buffer = this._createNoiseBuffer(dur);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(280, now);
    filter.frequency.exponentialRampToValueAtTime(95, now + dur);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.06, now + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this._outputNode());
    src.start(now);
  }
}
