/**
 * @fileoverview Documentary-style voiceover narration engine ("Planet Earth" naturalist archetype).
 * Plays pre-generated Gemini TTS `.wav` clips from `audio/narration/<id>.wav` via Web Audio when
 * available, with seamless offline Web Speech API fallback, anti-queue pacing, and SFX ducking.
 */

import { DIVER_SPECS } from './divers.js';
import {
  NARRATION_CUES,
  type NarrationCue,
  type NarrationPriority,
} from './content.js';
import type { DiverSpecies, NarrationCueId } from './types.js';

export type { NarrationCueId, NarrationCue, NarrationPriority };
export { NARRATION_CUES };

export interface NarrationGateInput {
  enabled: boolean;
  paused: boolean;
  speedMultiplier: number;
  cueId: NarrationCueId;
  priority: NarrationPriority;
  isCurrentlySpeaking: boolean;
  alreadySpokenInTrip: ReadonlySet<string>;
}

export interface VoiceCandidate {
  name: string;
  lang: string;
  localService?: boolean;
}

/** Maps a diver + prey target to its species- and prey-specific hunt narration cue. */
export function getHuntCueId(
  diver: DiverSpecies,
  preyId: string,
  habitat: 'pelagic' | 'benthic'
): NarrationCueId {
  if (preyId === 'colossal_squid') return 'hunt_colossal';
  return DIVER_SPECS[diver].narration.huntCue[habitat];
}

/** Maps a diver + dive type to its species-unique surfacing & recovery narration cue. */
export function getReturnCueId(diver: DiverSpecies, isSleepDive: boolean): NarrationCueId {
  if (isSleepDive) return 'return_sleep';
  return DIVER_SPECS[diver].narration.returnCue;
}

/** Maps a diver + descent milestone depth to its optional documentary narration cue. */
export function getDescentMilestoneCueId(
  diver: DiverSpecies,
  milestoneDepth: number
): NarrationCueId | null {
  return DIVER_SPECS[diver].narration.milestoneCues[milestoneDepth] ?? null;
}

/**
 * Pure anti-queue pacing gate:
 * - Skips all narration when disabled, paused, already spoken this trip, or running at >= 2x speed.
 * - Drops overlapping 'standard' cues while a line is already speaking (zero backlog stacking).
 * - Allows 'major' chapter/phase transitions to cleanly interrupt and replace older speech.
 */
export function shouldTriggerNarrationCue(input: NarrationGateInput): boolean {
  if (!input.enabled) return false;
  if (input.paused) return false;
  if (input.speedMultiplier >= 2) return false;
  if (input.alreadySpokenInTrip.has(input.cueId)) return false;
  if (input.isCurrentlySpeaking && input.priority === 'standard') return false;
  return true;
}

/** Scores browser SpeechSynthesis voices to pick the warmest, calmest English naturalist voice. */
export function pickNaturalistVoice<T extends VoiceCandidate>(voices: readonly T[]): T | null {
  if (voices.length === 0) return null;

  let best: T | null = null;
  let bestScore = -Infinity;

  for (const v of voices) {
    const lang = v.lang.toLowerCase();
    if (!lang.startsWith('en')) continue;

    let score = 0;
    const name = v.name.toLowerCase();
    if (lang.startsWith('en-gb')) score += 30;
    else if (lang.startsWith('en-au')) score += 16;
    else if (lang.startsWith('en-us')) score += 10;

    if (name.includes('google uk english male')) score += 45;
    if (name.includes('daniel') || name.includes('arthur') || name.includes('oliver')) score += 35;
    if (name.includes('natural') || name.includes('enhanced') || name.includes('premium')) score += 20;
    if (name.includes('male')) score += 12;
    if (v.localService) score += 4;

    if (score > bestScore) {
      bestScore = score;
      best = v;
    }
  }

  return best ?? voices[0];
}

const KNOWN_UK_FEMALE_VOICES = [
  'libby',
  'sonia',
  'maisie',
  'kate',
  'serena',
  'stephanie',
  'martha',
];

const KNOWN_UK_MALE_PATTERNS: readonly RegExp[] = [
  /\bmale\b/,
  /\bdaniel\b/,
  /\barthur\b/,
  /\boliver\b/,
  /\bryan\b/,
  /\bthomas\b/,
  /\bgeorge\b/,
];

/** Picks a UK English female voice for Kame chat Read aloud, falling back to pickNaturalistVoice. */
export function pickReadAloudVoice<T extends VoiceCandidate>(voices: readonly T[]): T | null {
  if (voices.length === 0) return null;

  const isUkEnglish = (v: T): boolean =>
    v.lang.toLowerCase().replace(/_/g, '-').startsWith('en-gb');

  const googleUkFemale = voices.find((v) =>
    v.name.toLowerCase().includes('google uk english female')
  );
  if (googleUkFemale) return googleUkFemale;

  const knownUkFemale = voices.find((v) => {
    if (!isUkEnglish(v)) return false;
    const name = v.name.toLowerCase();
    return KNOWN_UK_FEMALE_VOICES.some((candidate) => name.includes(candidate));
  });
  if (knownUkFemale) return knownUkFemale;

  const otherUkNonMale = voices.find((v) => {
    if (!isUkEnglish(v)) return false;
    const name = v.name.toLowerCase();
    return !KNOWN_UK_MALE_PATTERNS.some((pattern) => pattern.test(name));
  });
  if (otherUkNonMale) return otherUkNonMale;

  return pickNaturalistVoice(voices);
}

export const COMPLETE_CHIME_QUIET_DELAY_SEC = 2.0;
export const EPISODE_BOUNDARY_HOLD_MAX_SEC = 8.0;

export interface EpisodeBoundaryHoldInput {
  elapsed: number;
  duration: number;
  dt: number;
  chapterBoundariesSec: readonly [number, number, number];
  narratorBusy: boolean;
  holdSec: number;
  realDt: number;
  maxHoldSec?: number;
}

/**
 * Pure episode-clock gate: when documentary narration is still finishing at the end
 * of a chapter (or episode), gently holds `ep.elapsed` 20 ms shy of the upcoming
 * boundary so visuals, Story Dock, and the next chapter's voiceover transition together
 * without cutting off audio mid-sentence. Capped by `maxHoldSec` (default 8 s) so a
 * stalled Web Speech callback can never freeze an episode.
 */
export function clampEpisodeDtForNarration(
  input: EpisodeBoundaryHoldInput
): { effectiveDt: number; nextHoldSec: number; holding: boolean } {
  const safeDt = Math.max(0, input.dt);
  if (!input.narratorBusy || safeDt <= 0) {
    return { effectiveDt: safeDt, nextHoldSec: 0, holding: false };
  }

  const maxHold = input.maxHoldSec ?? EPISODE_BOUNDARY_HOLD_MAX_SEC;
  const boundaries = [...input.chapterBoundariesSec, input.duration];
  const nextBoundary = boundaries.find((b) => b > input.elapsed + 1e-4);
  if (nextBoundary === undefined) {
    return { effectiveDt: safeDt, nextHoldSec: 0, holding: false };
  }

  const holdTarget = Math.max(input.elapsed, nextBoundary - 0.02);
  if (input.elapsed + safeDt >= holdTarget && input.holdSec < maxHold) {
    const effectiveDt = Math.max(0, holdTarget - input.elapsed);
    const nextHoldSec = input.holdSec + Math.max(0, input.realDt);
    return { effectiveDt, nextHoldSec, holding: true };
  }

  return { effectiveDt: safeDt, nextHoldSec: 0, holding: false };
}

export interface CompleteChimeWaitInput {
  pending: boolean;
  quietSec: number;
  realDt: number;
  isComplete: boolean;
  narratorBusy: boolean;
  hasSpotlight: boolean;
  hasPopups: boolean;
  hasSonarWaves: boolean;
  delaySec?: number;
}

/**
 * Pure wall-clock gate for the completion triple chime: waits until `COMPLETE`
 * has zero active voiceover, spotlights, popups, or sonar waves, then requires
 * `delaySec` (default `2.0 s`) of continuous quiet before signaling `shouldPlay`.
 */
export function stepCompleteChimeWait(input: CompleteChimeWaitInput): {
  pending: boolean;
  quietSec: number;
  shouldPlay: boolean;
} {
  if (!input.pending || !input.isComplete) {
    return { pending: false, quietSec: 0, shouldPlay: false };
  }
  if (input.narratorBusy || input.hasSpotlight || input.hasPopups || input.hasSonarWaves) {
    return { pending: true, quietSec: 0, shouldPlay: false };
  }
  const delaySec = Math.max(0, input.delaySec ?? COMPLETE_CHIME_QUIET_DELAY_SEC);
  const nextQuiet = input.quietSec + Math.max(0, input.realDt);
  if (nextQuiet >= delaySec) {
    return { pending: false, quietSec: 0, shouldPlay: true };
  }
  return { pending: true, quietSec: nextQuiet, shouldPlay: false };
}

export interface DocumentaryNarratorOptions {
  getAudioContext?: () => AudioContext | null;
  onSpeakingChange?: (speaking: boolean) => void;
}

/**
 * Documentary voiceover engine that plays pre-generated studio clips from `audio/narration/*.wav`
 * when present, and falls back smoothly to calm Web Speech API synthesis with zero API key needed.
 */
export class DocumentaryNarrator {
  public enabled = true;
  public isSpeaking = false;

  private readonly getAudioContext: () => AudioContext | null;
  private readonly onSpeakingChange: (speaking: boolean) => void;
  private readonly spokenThisTrip = new Set<string>();
  private readonly clipCache = new Map<string, AudioBuffer | null>();
  private readonly pendingClipLoads = new Map<string, Promise<AudioBuffer | null>>();
  private activeSource: AudioBufferSourceNode | null = null;
  private activeGain: GainNode | null = null;
  private playToken = 0;
  private pendingToken: number | null = null;
  private deferredMajorCue: { cue: NarrationCue; speedMultiplier: number } | null = null;
  /** Cue currently loading or speaking (cleared when it finishes naturally or is stopped). */
  private currentCue: NarrationCue | null = null;
  /**
   * Latest line interrupted by a pause or by 2× fast-forward (or a chapter line skipped while paused or at 2×),
   * replayed by `resumeInterrupted` once playback continues at normal speed.
   * `offsetSec` > 0 resumes a recorded clip mid-sentence after a pause.
   */
  private resumeCue: { cue: NarrationCue; offsetSec: number } | null = null;
  /** Context time & playback rate at which the active clip started (to compute the pause offset). */
  private activeStartCtxTime = 0;
  private activeStartOffsetSec = 0;
  private activePlaybackRate = 1;

  /** Creates a narrator controller bound to an optional shared Web Audio context and speaking-state callback. */
  constructor(options: DocumentaryNarratorOptions = {}) {
    this.getAudioContext = options.getAudioContext ?? (() => null);
    this.onSpeakingChange = options.onSpeakingChange ?? (() => {});
  }

  /** Returns true while a narration clip or speech utterance is actively loading, speaking, or deferred. */
  public get isBusy(): boolean {
    return this.isSpeaking || this.pendingToken !== null || this.deferredMajorCue !== null;
  }

  /** Enables or disables voiceover narration, immediately halting active playback when muted. */
  public setEnabled(flag: boolean): void {
    this.enabled = flag;
    if (!flag) {
      this.resumeCue = null;
      this.stop();
    }
  }

  /**
   * Silences narration for a pause (`'pause'`) or a switch to 2× (`'fast_forward'`) while remembering the line
   * that was speaking, loading, or queued. After a pause, a recorded clip resumes from where it stopped
   * (minus a short lead-in); after fast-forward, or for Web Speech lines, the sentence restarts.
   */
  public suspend(reason: 'pause' | 'fast_forward'): void {
    const deferred = this.deferredMajorCue?.cue ?? null;
    const current = this.currentCue;
    let next: { cue: NarrationCue; offsetSec: number } | null = null;

    if (deferred) {
      next = { cue: deferred, offsetSec: 0 };
    } else if (current) {
      let offsetSec = 0;
      const ctx = this.getAudioContext();
      const buffer = this.activeSource?.buffer ?? null;
      if (reason === 'pause' && ctx && buffer) {
        const played = this.activeStartOffsetSec + (ctx.currentTime - this.activeStartCtxTime) * this.activePlaybackRate;
        offsetSec = Math.max(0, played - 0.25);
        if (played >= buffer.duration - 0.3) {
          offsetSec = -1; // Line had essentially finished: nothing to resume
        }
      }
      if (offsetSec >= 0) {
        next = { cue: current, offsetSec };
      }
    }

    if (next) {
      this.resumeCue = next;
    }
    this.stop();
  }

  /**
   * Replays the line remembered by `suspend` (or skipped while paused / at 2×) once playback is running
   * below 2× again. Returns true when a line was resumed.
   */
  public resumeInterrupted(paused: boolean, speedMultiplier: number): boolean {
    const pending = this.resumeCue;
    if (!pending || !this.enabled || paused || speedMultiplier >= 2) return false;
    this.resumeCue = null;
    this.spokenThisTrip.add(pending.cue.id);
    if (typeof window === 'undefined') return true;
    this.stop();
    const token = ++this.playToken;
    this.pendingToken = token;
    this.currentCue = pending.cue;
    void this._playClipOrFallback(pending.cue, speedMultiplier, token, pending.offsetSec);
    return true;
  }

  /** Returns the line waiting to resume after a pause or fast-forward (for tests & diagnostics). */
  public get pendingResume(): { cueId: NarrationCueId; offsetSec: number } | null {
    return this.resumeCue ? { cueId: this.resumeCue.cue.id, offsetSec: this.resumeCue.offsetSec } : null;
  }

  /** Clears per-trip cue deduplication state and stops any active voiceover for a fresh dive. */
  public resetTrip(): void {
    this.spokenThisTrip.clear();
    this.resumeCue = null;
    this.stop();
  }

  /** Smoothly fades out any playing Web Audio clip and cancels pending Web Speech synthesis. */
  public stop(): void {
    this.playToken += 1;
    this.pendingToken = null;
    this.deferredMajorCue = null;
    this.currentCue = null;

    if (this.activeSource) {
      const src = this.activeSource;
      const gain = this.activeGain;
      this.activeSource = null;
      this.activeGain = null;
      const ctx = this.getAudioContext();
      if (ctx && gain) {
        try {
          const now = ctx.currentTime;
          gain.gain.cancelScheduledValues(now);
          gain.gain.setValueAtTime(gain.gain.value, now);
          gain.gain.linearRampToValueAtTime(0.0001, now + 0.16);
          src.stop(now + 0.18);
        } catch {
          try {
            src.stop();
          } catch {
            // Already stopped
          }
        }
      } else {
        try {
          src.stop();
        } catch {
          // Already stopped
        }
      }
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore browser speech synthesis errors
      }
    }

    this._setSpeaking(false);
  }

  /** Attempts to play `cueId` if permitted by `shouldTriggerNarrationCue`; returns true if triggered or deferred. */
  public speak(
    cueId: NarrationCueId,
    paused: boolean,
    speedMultiplier: number,
    options?: { deferIfBusy?: boolean }
  ): boolean {
    const cue = NARRATION_CUES[cueId];
    if (!cue) return false;

    const currentlyBusy = this.isSpeaking || this.pendingToken !== null;
    const allowed = shouldTriggerNarrationCue({
      enabled: this.enabled,
      paused,
      speedMultiplier,
      cueId,
      priority: cue.priority,
      isCurrentlySpeaking: currentlyBusy,
      alreadySpokenInTrip: this.spokenThisTrip,
    });
    if (!allowed) {
      // A major chapter/phase line skipped only because playback is paused or at 2× becomes the line to resume
      if (
        (paused || speedMultiplier >= 2) &&
        this.enabled &&
        cue.priority === 'major' &&
        !this.spokenThisTrip.has(cueId)
      ) {
        this.resumeCue = { cue, offsetSec: 0 };
      }
      return false;
    }

    this.spokenThisTrip.add(cueId);
    // A fresh line supersedes any older interrupted one
    this.resumeCue = null;

    // Non-browser environment (e.g. Node tests): record trigger without touching DOM audio APIs
    if (typeof window === 'undefined') return true;

    // When requested (live dive & episode playback), let the current sentence finish naturally
    // before starting the next major cue (1-slot latest-wins queue, zero multi-cue backlog).
    if (options?.deferIfBusy && currentlyBusy && cue.priority === 'major') {
      this.deferredMajorCue = { cue, speedMultiplier };
      return true;
    }

    this.stop();
    const token = ++this.playToken;
    this.pendingToken = token;
    this.currentCue = cue;
    void this._playClipOrFallback(cue, speedMultiplier, token);
    return true;
  }

  /** Plays a standalone narration clip immediately (respecting mute/enabled), restarting cleanly if already playing. */
  public playOnce(cueId: NarrationCueId): boolean {
    if (!this.enabled) return false;
    const cue = NARRATION_CUES[cueId];
    if (!cue) return false;
    if (typeof window === 'undefined') return true;
    this.stop();
    const token = ++this.playToken;
    this.pendingToken = token;
    this.currentCue = cue;
    void this._playClipOrFallback(cue, 1, token);
    return true;
  }

  /** Plays the single deferred major cue (if any) immediately after the current sentence finishes naturally. */
  private _flushDeferredMajorCue(): void {
    const next = this.deferredMajorCue;
    if (!next || !this.enabled) {
      this.deferredMajorCue = null;
      return;
    }
    this.deferredMajorCue = null;
    const token = ++this.playToken;
    this.pendingToken = token;
    this.currentCue = next.cue;
    void this._playClipOrFallback(next.cue, next.speedMultiplier, token);
  }

  /** Loads the static `.wav` clip for `cue` if available, falling back to browser SpeechSynthesis. */
  private async _playClipOrFallback(
    cue: NarrationCue,
    speedMultiplier: number,
    token: number,
    offsetSec = 0
  ): Promise<void> {
    const clip = await this._loadClip(cue.clipPath);
    if (token !== this.playToken || !this.enabled) {
      if (this.pendingToken === token) this.pendingToken = null;
      return;
    }

    const ctx = this.getAudioContext();
    if (clip && ctx) {
      if (this.pendingToken === token) this.pendingToken = null;
      this._playAudioBuffer(ctx, clip, speedMultiplier, token, offsetSec);
      return;
    }

    this._playSpeechSynthesis(cue.text, speedMultiplier, token);
  }

  /**
   * Fetches and decodes a narration `.wav` clip into `AudioBuffer`.
   * Only caches decoded hits and permanent HTTP 404 misses; transient errors and uninitialized
   * `AudioContext` states are never cached so later retries succeed.
   */
  private async _loadClip(clipPath: string): Promise<AudioBuffer | null> {
    if (this.clipCache.has(clipPath)) {
      return this.clipCache.get(clipPath) ?? null;
    }
    const ctx = this.getAudioContext();
    if (!ctx || typeof fetch !== 'function') {
      return null;
    }

    const inFlight = this.pendingClipLoads.get(clipPath);
    if (inFlight) {
      return inFlight;
    }

    const loadPromise = (async (): Promise<AudioBuffer | null> => {
      try {
        const resp = await fetch(clipPath);
        if (resp.status === 404) {
          this.clipCache.set(clipPath, null);
          return null;
        }
        if (!resp.ok) {
          return null;
        }
        const arr = await resp.arrayBuffer();
        const decoded = await ctx.decodeAudioData(arr);
        this.clipCache.set(clipPath, decoded);
        return decoded;
      } catch {
        return null;
      }
    })().finally(() => {
      this.pendingClipLoads.delete(clipPath);
    });

    this.pendingClipLoads.set(clipPath, loadPromise);
    return loadPromise;
  }

  /** Schedules an `AudioBufferSourceNode` with a gentle fade-in and subtle rate bump above 1x speed. */
  private _playAudioBuffer(
    ctx: AudioContext,
    buffer: AudioBuffer,
    speedMultiplier: number,
    token: number,
    offsetSec = 0
  ): void {
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const rate = speedMultiplier > 1 ? 1.08 : 1.0;
    src.playbackRate.value = rate;
    const startOffset = Math.max(0, Math.min(offsetSec, Math.max(0, buffer.duration - 0.05)));

    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.95, now + 0.08);

    src.connect(gain);
    gain.connect(ctx.destination);

    this.activeSource = src;
    this.activeGain = gain;
    this._setSpeaking(true);

    src.onended = () => {
      if (token !== this.playToken) return;
      this.activeSource = null;
      this.activeGain = null;
      this.currentCue = null;
      this._setSpeaking(false);
      this._flushDeferredMajorCue();
    };

    this.activeStartCtxTime = now;
    this.activeStartOffsetSec = startOffset;
    this.activePlaybackRate = rate;
    src.start(now, startOffset);
  }

  /** Offline fallback that speaks `text` using the highest-scored naturalist Web Speech voice. */
  private _playSpeechSynthesis(text: string, speedMultiplier: number, token: number): void {
    if (
      typeof window === 'undefined' ||
      !('speechSynthesis' in window) ||
      typeof SpeechSynthesisUtterance === 'undefined'
    ) {
      if (this.pendingToken === token) this.pendingToken = null;
      return;
    }

    try {
      const synth = window.speechSynthesis;
      const utterance = new SpeechSynthesisUtterance(text);
      const voices = synth.getVoices();
      const chosen = pickNaturalistVoice(voices);
      if (chosen) {
        utterance.voice = chosen;
        utterance.lang = chosen.lang;
      } else {
        utterance.lang = 'en-GB';
      }
      utterance.rate = speedMultiplier > 1 ? 1.02 : 0.92;
      utterance.pitch = 0.94;
      utterance.volume = 0.95;

      utterance.onstart = () => {
        if (token !== this.playToken) return;
        if (this.pendingToken === token) this.pendingToken = null;
        this._setSpeaking(true);
      };
      utterance.onend = () => {
        if (token !== this.playToken) return;
        if (this.pendingToken === token) this.pendingToken = null;
        this.currentCue = null;
        this._setSpeaking(false);
        this._flushDeferredMajorCue();
      };
      utterance.onerror = () => {
        if (token !== this.playToken) return;
        if (this.pendingToken === token) this.pendingToken = null;
        this.currentCue = null;
        this._setSpeaking(false);
        this._flushDeferredMajorCue();
      };

      synth.speak(utterance);
    } catch {
      if (this.pendingToken === token) this.pendingToken = null;
      this._setSpeaking(false);
    }
  }

  /** Updates `isSpeaking` and notifies the host callback (used to duck ocean SFX and animate the HUD wave). */
  private _setSpeaking(flag: boolean): void {
    if (this.isSpeaking === flag) return;
    this.isSpeaking = flag;
    this.onSpeakingChange(flag);
  }
}
