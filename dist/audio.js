// Synthesized Web Audio sound effects for Deep Dive Antarctica
export class OceanAudio {
    ctx = null;
    enabled = true;
    ambientGain = null;
    init() {
        if (this.ctx) {
            if (this.ctx.state === 'suspended') {
                void this.ctx.resume();
            }
            return;
        }
        if (typeof window === 'undefined')
            return;
        const win = window;
        const AudioCtx = window.AudioContext || win.webkitAudioContext;
        if (!AudioCtx)
            return;
        this.ctx = new AudioCtx();
        this._setupAmbient();
    }
    setEnabled(flag) {
        this.enabled = flag;
        if (this.ambientGain && this.ctx) {
            this.ambientGain.gain.setTargetAtTime(flag ? 0.035 : 0, this.ctx.currentTime, 0.15);
        }
    }
    _createNoiseBuffer(durationSeconds) {
        const ctx = this.ctx;
        const bufferSize = Math.floor(ctx.sampleRate * durationSeconds);
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        return buffer;
    }
    _setupAmbient() {
        if (!this.ctx)
            return;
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
        this.ambientGain.connect(this.ctx.destination);
        noise.start();
    }
    playSpout() {
        if (!this.enabled || !this.ctx)
            return;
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
        gain.connect(this.ctx.destination);
        src.start(now);
    }
    playSplash() {
        if (!this.enabled || !this.ctx)
            return;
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
        gain.connect(this.ctx.destination);
        src.start(now);
    }
    playSonarClick(isBuzz = false, proximity = 0) {
        if (!this.enabled || !this.ctx)
            return;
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
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + dur + 0.02);
    }
    _playNotes(notes, type, stepDelay, peakGain, noteDuration) {
        if (!this.enabled || !this.ctx)
            return;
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
            gain.connect(this.ctx.destination);
            osc.start(start);
            osc.stop(start + noteDuration + 0.03);
        }
    }
    playChime() {
        this._playNotes([523.25, 659.25, 783.99], 'sine', 0.07, 0.08, 0.35);
    }
    playVictory() {
        this._playNotes([392.0, 523.25, 659.25, 783.99, 1046.5], 'triangle', 0.09, 0.1, 0.45);
    }
}
//# sourceMappingURL=audio.js.map