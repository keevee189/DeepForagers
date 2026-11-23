// Documentary-style voiceover narration engine ("Planet Earth" naturalist archetype)
// Supports pre-generated static Gemini TTS clips in audio/narration/<id>.wav with
// seamless offline Web Speech API fallback, strict anti-queue pacing, and SFX ducking hooks.

import type { DiverSpecies } from './types.js';

export type NarrationPriority = 'major' | 'standard';

export type NarrationCueId =
  | 'brinicle_ch0'
  | 'brinicle_ch1'
  | 'brinicle_ch2'
  | 'brinicle_ch3'
  | 'hydrothermal_ch0'
  | 'hydrothermal_ch1'
  | 'hydrothermal_ch2'
  | 'hydrothermal_ch3'
  | 'launch_whale'
  | 'launch_seal'
  | 'launch_weddell'
  | 'launch_narwhal'
  | 'adapt_whale_lungs'
  | 'adapt_whale_spermaceti'
  | 'adapt_whale_midnight'
  | 'adapt_seal_vaso'
  | 'adapt_seal_bradycardia'
  | 'adapt_seal_record'
  | 'adapt_weddell_spleen'
  | 'adapt_weddell_trill'
  | 'adapt_narwhal_sonar'
  | 'adapt_narwhal_tusk'
  | 'sleep_whale'
  | 'sleep_seal'
  | 'sleep_weddell'
  | 'sleep_narwhal'
  | 'hunt_colossal'
  | 'hunt_benthic'
  | 'hunt_pelagic'
  | 'surface_return';

export interface NarrationCue {
  id: NarrationCueId;
  priority: NarrationPriority;
  text: string;
  clipPath: string;
}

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

/**
 * Spoken-cadence naturalist documentary scripts (10–18 words, ~3–5 s each) crafted
 * specifically for warm, unhurried vocal delivery complementing the visual HUD.
 */
export const NARRATION_CUES: Record<NarrationCueId, NarrationCue> = {
  // Episode 1 — The Antarctic Brinicle
  brinicle_ch0: {
    id: 'brinicle_ch0',
    priority: 'major',
    text: 'Above us, bitter polar air freezes the sea—squeezing out heavy, super-salty liquid brine.',
    clipPath: 'audio/narration/brinicle_ch0.wav',
  },
  brinicle_ch1: {
    id: 'brinicle_ch1',
    priority: 'major',
    text: 'Colder than minus six degrees, this dense brine plunges downward—flash-freezing a hollow chimney of ice.',
    clipPath: 'audio/narration/brinicle_ch1.wav',
  },
  brinicle_ch2: {
    id: 'brinicle_ch2',
    priority: 'major',
    text: 'Touchdown on the Antarctic seabed. The icy finger spreads outward into a shimmering web of frost.',
    clipPath: 'audio/narration/brinicle_ch2.wav',
  },
  brinicle_ch3: {
    id: 'brinicle_ch3',
    priority: 'major',
    text: 'Swift fish and our Weddell seal glide safely clear, while slow sea stars brace for the frost.',
    clipPath: 'audio/narration/brinicle_ch3.wav',
  },

  // Episode 2 — Black Smokers & Yeti Crabs
  hydrothermal_ch0: {
    id: 'hydrothermal_ch0',
    priority: 'major',
    text: 'Two thousand four hundred meters down, volcanic cracks tear open Antarctica’s pitch-black ocean floor.',
    clipPath: 'audio/narration/hydrothermal_ch0.wav',
  },
  hydrothermal_ch1: {
    id: 'hydrothermal_ch1',
    priority: 'major',
    text: 'Three hundred eighty degree water blasts skyward—yet under crushing deep-sea pressure, it never boils.',
    clipPath: 'audio/narration/hydrothermal_ch1.wav',
  },
  hydrothermal_ch2: {
    id: 'hydrothermal_ch2',
    priority: 'major',
    text: 'In the warm twenty-degree halo, fluffy white Yeti crabs wave hairy claws to farm glowing bacteria.',
    clipPath: 'audio/narration/hydrothermal_ch2.wav',
  },
  hydrothermal_ch3: {
    id: 'hydrothermal_ch3',
    priority: 'major',
    text: 'No sunlight ever reaches here. Chemistry alone powers a thriving oasis in the polar abyss.',
    clipPath: 'audio/narration/hydrothermal_ch3.wav',
  },

  // Core Polar Deep Diver Launches
  launch_whale: {
    id: 'launch_whale',
    priority: 'major',
    text: 'At the edge of Antarctic ice, a forty-five-ton bull sperm whale prepares to plunge into the dark.',
    clipPath: 'audio/narration/launch_whale.wav',
  },
  launch_seal: {
    id: 'launch_seal',
    priority: 'major',
    text: 'Exhaling before he dives, a giant Southern elephant seal slips effortlessly beneath the freezing swell.',
    clipPath: 'audio/narration/launch_seal.wav',
  },
  launch_weddell: {
    id: 'launch_weddell',
    priority: 'major',
    text: 'Beneath a glowing fast-ice breathing hole, our Weddell seal charges his blood with stored oxygen.',
    clipPath: 'audio/narration/launch_weddell.wav',
  },
  launch_narwhal: {
    id: 'launch_narwhal',
    priority: 'major',
    text: 'Under Arctic pack ice and northern lights, a lone narwhal tests the freezing water with his spiral tusk.',
    clipPath: 'audio/narration/launch_narwhal.wav',
  },

  // Signature X-Ray & Depth Adaptation Milestones
  adapt_whale_lungs: {
    id: 'adapt_whale_lungs',
    priority: 'standard',
    text: 'One hundred meters down, hinged ribs let his lungs fold safely flat under rising pressure.',
    clipPath: 'audio/narration/adapt_whale_lungs.wav',
  },
  adapt_whale_spermaceti: {
    id: 'adapt_whale_spermaceti',
    priority: 'standard',
    text: 'Icy water cools the waxy spermaceti oil in his head, helping him sink with almost no effort.',
    clipPath: 'audio/narration/adapt_whale_spermaceti.wav',
  },
  adapt_whale_midnight: {
    id: 'adapt_whale_midnight',
    priority: 'standard',
    text: 'One thousand meters deep—total darkness. His booming sonar clicks paint the abyss in sound.',
    clipPath: 'audio/narration/adapt_whale_midnight.wav',
  },
  adapt_seal_vaso: {
    id: 'adapt_seal_vaso',
    priority: 'standard',
    text: 'Blood vessels to his flippers tighten, saving warm oxygen strictly for his heart and brain.',
    clipPath: 'audio/narration/adapt_seal_vaso.wav',
  },
  adapt_seal_bradycardia: {
    id: 'adapt_seal_bradycardia',
    priority: 'standard',
    text: 'His heartbeat slows to just eight beats per minute, stretching one breath across the twilight zone.',
    clipPath: 'audio/narration/adapt_seal_bradycardia.wav',
  },
  adapt_seal_record: {
    id: 'adapt_seal_record',
    priority: 'standard',
    text: 'Past one thousand meters—no other seal on Earth dives into crushing abyssal darkness like this.',
    clipPath: 'audio/narration/adapt_seal_record.wav',
  },
  adapt_weddell_spleen: {
    id: 'adapt_weddell_spleen',
    priority: 'standard',
    text: 'His spleen squeezes like a sponge, pumping extra oxygen-rich red blood cells into circulation.',
    clipPath: 'audio/narration/adapt_weddell_spleen.wav',
  },
  adapt_weddell_trill: {
    id: 'adapt_weddell_trill',
    priority: 'standard',
    text: 'Eerie descending trills echo beneath the frozen ceiling as giant dark-adapted eyes scan for fish.',
    clipPath: 'audio/narration/adapt_weddell_trill.wav',
  },
  adapt_narwhal_sonar: {
    id: 'adapt_narwhal_sonar',
    priority: 'standard',
    text: 'He projects a razor-thin five-degree sonar beam—the narrowest acoustic spotlight of any animal on Earth.',
    clipPath: 'audio/narration/adapt_narwhal_sonar.wav',
  },
  adapt_narwhal_tusk: {
    id: 'adapt_narwhal_tusk',
    priority: 'standard',
    text: 'Ten million nerve endings inside his spiral tusk sense subtle shifts in the freezing Arctic trench.',
    clipPath: 'audio/narration/adapt_narwhal_tusk.wav',
  },

  // Sleep Reveals
  sleep_whale: {
    id: 'sleep_whale',
    priority: 'major',
    text: 'Suspended vertically beneath the waves, the pod drifts in silent, motionless rest for twelve peaceful minutes.',
    clipPath: 'audio/narration/sleep_whale.wav',
  },
  sleep_seal: {
    id: 'sleep_seal',
    priority: 'major',
    text: 'Safely below surface predators, he flips upside down—spiraling gently downward like a falling leaf in sleep.',
    clipPath: 'audio/narration/sleep_seal.wav',
  },
  sleep_weddell: {
    id: 'sleep_weddell',
    priority: 'major',
    text: 'Weightless beneath his glowing ice hole, our Weddell seal naps safely away from open-ocean predators.',
    clipPath: 'audio/narration/sleep_weddell.wav',
  },
  sleep_narwhal: {
    id: 'sleep_narwhal',
    priority: 'major',
    text: 'One half of his brain rests while the other stays alert—never losing sight of the shifting ice lead.',
    clipPath: 'audio/narration/sleep_narwhal.wav',
  },

  // Hunt Reveals & Surfacing
  hunt_colossal: {
    id: 'hunt_colossal',
    priority: 'major',
    text: 'Deep in the midnight zone, rapid sonar buzzes lock onto a giant—the elusive colossal squid.',
    clipPath: 'audio/narration/hunt_colossal.wav',
  },
  hunt_benthic: {
    id: 'hunt_benthic',
    priority: 'major',
    text: 'Skimming smoothly just above the continental shelf, the hunter tracks hidden prey along the muddy seabed.',
    clipPath: 'audio/narration/hunt_benthic.wav',
  },
  hunt_pelagic: {
    id: 'hunt_pelagic',
    priority: 'major',
    text: 'Target locked in the dark water column—our polar diver accelerates smoothly into the final chase.',
    clipPath: 'audio/narration/hunt_pelagic.wav',
  },
  surface_return: {
    id: 'surface_return',
    priority: 'standard',
    text: 'Mission complete. Rising back toward polar light for a deep, triumphant breath of crisp air.',
    clipPath: 'audio/narration/surface_return.wav',
  },
};

/** Maps a diver + descent milestone depth to its optional documentary narration cue. */
export function getDescentMilestoneCueId(
  diver: DiverSpecies,
  milestoneDepth: number
): NarrationCueId | null {
  if (diver === 'whale') {
    if (milestoneDepth === 100) return 'adapt_whale_lungs';
    if (milestoneDepth === 250) return 'adapt_whale_spermaceti';
    if (milestoneDepth === 1000) return 'adapt_whale_midnight';
    return null;
  }
  if (diver === 'seal') {
    if (milestoneDepth === 120) return 'adapt_seal_vaso';
    if (milestoneDepth === 225) return 'adapt_seal_bradycardia';
    if (milestoneDepth === 1015) return 'adapt_seal_record';
    return null;
  }
  if (diver === 'weddell') {
    if (milestoneDepth === 105) return 'adapt_weddell_spleen';
    if (milestoneDepth === 210) return 'adapt_weddell_trill';
    return null;
  }
  if (diver === 'narwhal') {
    if (milestoneDepth === 160) return 'adapt_narwhal_sonar';
    if (milestoneDepth === 520) return 'adapt_narwhal_tusk';
    return null;
  }
  return null;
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
  private activeSource: AudioBufferSourceNode | null = null;
  private activeGain: GainNode | null = null;
  private playToken = 0;

  constructor(options: DocumentaryNarratorOptions = {}) {
    this.getAudioContext = options.getAudioContext ?? (() => null);
    this.onSpeakingChange = options.onSpeakingChange ?? (() => {});
  }

  public setEnabled(flag: boolean): void {
    this.enabled = flag;
    if (!flag) {
      this.stop();
    }
  }

  public resetTrip(): void {
    this.spokenThisTrip.clear();
    this.stop();
  }

  public stop(): void {
    this.playToken += 1;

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

  public speak(cueId: NarrationCueId, paused: boolean, speedMultiplier: number): boolean {
    const cue = NARRATION_CUES[cueId];
    if (!cue) return false;

    const allowed = shouldTriggerNarrationCue({
      enabled: this.enabled,
      paused,
      speedMultiplier,
      cueId,
      priority: cue.priority,
      isCurrentlySpeaking: this.isSpeaking,
      alreadySpokenInTrip: this.spokenThisTrip,
    });
    if (!allowed) return false;

    this.spokenThisTrip.add(cueId);

    // Non-browser environment (e.g. Node tests): record trigger without touching DOM audio APIs
    if (typeof window === 'undefined') return true;

    this.stop();
    const token = ++this.playToken;
    void this._playClipOrFallback(cue, speedMultiplier, token);
    return true;
  }

  private async _playClipOrFallback(
    cue: NarrationCue,
    speedMultiplier: number,
    token: number
  ): Promise<void> {
    const clip = await this._loadClip(cue.clipPath);
    if (token !== this.playToken || !this.enabled) return;

    const ctx = this.getAudioContext();
    if (clip && ctx) {
      this._playAudioBuffer(ctx, clip, speedMultiplier, token);
      return;
    }

    this._playSpeechSynthesis(cue.text, speedMultiplier, token);
  }

  private async _loadClip(clipPath: string): Promise<AudioBuffer | null> {
    if (this.clipCache.has(clipPath)) {
      return this.clipCache.get(clipPath) ?? null;
    }
    const ctx = this.getAudioContext();
    if (!ctx || typeof fetch !== 'function') {
      this.clipCache.set(clipPath, null);
      return null;
    }

    try {
      const resp = await fetch(clipPath);
      if (!resp.ok) {
        this.clipCache.set(clipPath, null);
        return null;
      }
      const arr = await resp.arrayBuffer();
      const decoded = await ctx.decodeAudioData(arr);
      this.clipCache.set(clipPath, decoded);
      return decoded;
    } catch {
      this.clipCache.set(clipPath, null);
      return null;
    }
  }

  private _playAudioBuffer(
    ctx: AudioContext,
    buffer: AudioBuffer,
    speedMultiplier: number,
    token: number
  ): void {
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = speedMultiplier > 1 ? 1.08 : 1.0;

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
      this._setSpeaking(false);
    };

    src.start(now);
  }

  private _playSpeechSynthesis(text: string, speedMultiplier: number, token: number): void {
    if (
      typeof window === 'undefined' ||
      !('speechSynthesis' in window) ||
      typeof SpeechSynthesisUtterance === 'undefined'
    ) {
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
        this._setSpeaking(true);
      };
      utterance.onend = () => {
        if (token !== this.playToken) return;
        this._setSpeaking(false);
      };
      utterance.onerror = () => {
        if (token !== this.playToken) return;
        this._setSpeaking(false);
      };

      synth.speak(utterance);
    } catch {
      this._setSpeaking(false);
    }
  }

  private _setSpeaking(flag: boolean): void {
    if (this.isSpeaking === flag) return;
    this.isSpeaking = flag;
    this.onSpeakingChange(flag);
  }
}
