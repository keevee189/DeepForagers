/**
 * @fileoverview Documentary-style voiceover narration engine ("Planet Earth" naturalist archetype).
 * Plays pre-generated Gemini TTS `.wav` clips from `audio/narration/<id>.wav` via Web Audio when
 * available, with seamless offline Web Speech API fallback, anti-queue pacing, and SFX ducking.
 */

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
  | 'whalefall_ch0'
  | 'whalefall_ch1'
  | 'whalefall_ch2'
  | 'whalefall_ch3'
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
  | 'hunt_whale_pelagic'
  | 'hunt_whale_benthic'
  | 'hunt_seal_pelagic'
  | 'hunt_seal_benthic'
  | 'hunt_weddell_ice'
  | 'hunt_narwhal_trench'
  | 'return_whale'
  | 'return_seal'
  | 'return_weddell'
  | 'return_narwhal'
  | 'return_sleep';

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
 * Information-dense naturalist documentary scripts (~20–32 words, ~6–9 s each) crafted
 * for warm, unhurried vocal delivery—highlighting deep-sea physics, physiological
 * adaptations, prey biology, and species-unique foraging and surfacing behaviors.
 */
export const NARRATION_CUES: Record<NarrationCueId, NarrationCue> = {
  // Episode 1 — The Antarctic Brinicle
  brinicle_ch0: {
    id: 'brinicle_ch0',
    priority: 'major',
    text: 'Above us, minus twenty degree polar air freezes pure water into sea ice—expelling concentrated, hyper-salty liquid brine through microscopic channels.',
    clipPath: 'audio/narration/brinicle_ch0.wav',
  },
  brinicle_ch1: {
    id: 'brinicle_ch1',
    priority: 'major',
    text: 'Too salty to freeze at minus six degrees, this dense brine plume sinks through warmer seawater—instantly crystallizing a hollow, porous stalactite of ice.',
    clipPath: 'audio/narration/brinicle_ch1.wav',
  },
  brinicle_ch2: {
    id: 'brinicle_ch2',
    priority: 'major',
    text: 'Contact with the Antarctic seabed. Guided by the slope, the supercooled brine fans outward into a creeping, crystalline sheet of anchor ice.',
    clipPath: 'audio/narration/brinicle_ch2.wav',
  },
  brinicle_ch3: {
    id: 'brinicle_ch3',
    priority: 'major',
    text: 'Warm-blooded Weddell seals and antifreeze-blooded icefish dart clear, while slow-moving sea stars and urchins risk being entombed in solid frost.',
    clipPath: 'audio/narration/brinicle_ch3.wav',
  },

  // Episode 2 — Black Smokers & Yeti Crabs
  hydrothermal_ch0: {
    id: 'hydrothermal_ch0',
    priority: 'major',
    text: 'Two thousand four hundred meters down, tectonic fissures split Antarctica’s East Scotia Ridge—drawing frigid seawater deep into superheated volcanic rock.',
    clipPath: 'audio/narration/hydrothermal_ch0.wav',
  },
  hydrothermal_ch1: {
    id: 'hydrothermal_ch1',
    priority: 'major',
    text: 'Superheated to three hundred eighty degrees, mineral-rich fluid erupts skyward—yet under two hundred forty atmospheres of pressure, it cannot boil.',
    clipPath: 'audio/narration/hydrothermal_ch1.wav',
  },
  hydrothermal_ch2: {
    id: 'hydrothermal_ch2',
    priority: 'major',
    text: 'Crowded into the narrow twenty-degree thermal halo, blind pale Yeti crabs wave hairy claws to cultivate dense gardens of sulfur-eating bacteria.',
    clipPath: 'audio/narration/hydrothermal_ch2.wav',
  },
  hydrothermal_ch3: {
    id: 'hydrothermal_ch3',
    priority: 'major',
    text: 'No photon of sunlight ever penetrates here. Chemosynthesis—converting toxic hydrogen sulfide into living energy—powers an entire polar oasis.',
    clipPath: 'audio/narration/hydrothermal_ch3.wav',
  },

  // Episode 3 — Abyssal Whale Fall
  whalefall_ch0: {
    id: 'whalefall_ch0',
    priority: 'major',
    text: 'At the sunlit surface, pod mates gently prop up a weakened elder for one final breath—a documented act of cetacean compassion before it slips silently into the abyss.',
    clipPath: 'audio/narration/whalefall_ch0.wav',
  },
  whalefall_ch1: {
    id: 'whalefall_ch1',
    priority: 'major',
    text: 'Two thousand two hundred meters down, one whale delivers two thousand years of marine snow—drawing sleeper sharks, knot-tying hagfish, rattails, and giant isopods across the dark seabed.',
    clipPath: 'audio/narration/whalefall_ch1.wav',
  },
  whalefall_ch2: {
    id: 'whalefall_ch2',
    priority: 'major',
    text: 'Months later, crimson feathery Osedax—mouthless bone-eating zombie worms—bloom across the ivory skeleton, using acid-secreting roots and symbiotic bacteria to unlock deep bone lipids.',
    clipPath: 'audio/narration/whalefall_ch2.wav',
  },
  whalefall_ch3: {
    id: 'whalefall_ch3',
    priority: 'major',
    text: 'Five years on, anaerobic bacteria convert marrow lipids into hydrogen sulfide—powering a glowing chemosynthetic reef of clams, crabs, and octopuses that can thrive for fifty years.',
    clipPath: 'audio/narration/whalefall_ch3.wav',
  },

  // Core Polar Deep Diver Launches
  launch_whale: {
    id: 'launch_whale',
    priority: 'major',
    text: 'At the Antarctic ice edge, a forty-five-ton bull sperm whale packs his muscles with oxygen-rich myoglobin, lifts his flukes, and plunges toward the abyss.',
    clipPath: 'audio/narration/launch_whale.wav',
  },
  launch_seal: {
    id: 'launch_seal',
    priority: 'major',
    text: 'Unlike whales, this three-ton Southern elephant seal exhales before diving—emptying his lungs to cut buoyancy and prevent nitrogen bubbles at extreme depth.',
    clipPath: 'audio/narration/launch_seal.wav',
  },
  launch_weddell: {
    id: 'launch_weddell',
    priority: 'major',
    text: 'Slipping through a glowing fast-ice breathing hole, our Weddell seal leaves the freezing air behind—relying on massive blood volume for an hour-long under-ice hunt.',
    clipPath: 'audio/narration/launch_weddell.wav',
  },
  launch_narwhal: {
    id: 'launch_narwhal',
    priority: 'major',
    text: 'Beneath Baffin Bay’s winter pack ice and emerald aurora, a lone Arctic narwhal angles downward—his three-meter spiral tusk sensing salinity and temperature.',
    clipPath: 'audio/narration/launch_narwhal.wav',
  },

  // Signature X-Ray & Depth Adaptation Milestones
  adapt_whale_lungs: {
    id: 'adapt_whale_lungs',
    priority: 'standard',
    text: 'At one hundred meters—eleven atmospheres of pressure—flexible hinged ribs let his lungs collapse completely, sealing nitrogen away so he never suffers the bends.',
    clipPath: 'audio/narration/adapt_whale_lungs.wav',
  },
  adapt_whale_spermaceti: {
    id: 'adapt_whale_spermaceti',
    priority: 'standard',
    text: 'Cold water drawn through his nasal passage chills tons of waxy spermaceti oil, increasing its density so he glides effortlessly downward without burning oxygen.',
    clipPath: 'audio/narration/adapt_whale_spermaceti.wav',
  },
  adapt_whale_midnight: {
    id: 'adapt_whale_midnight',
    priority: 'standard',
    text: 'One thousand meters down—the midnight zone, over one hundred atmospheres of pressure. Two-hundred-thirty-decibel sonar clicks paint the pitch-black trench in acoustic detail.',
    clipPath: 'audio/narration/adapt_whale_midnight.wav',
  },
  adapt_seal_vaso: {
    id: 'adapt_seal_vaso',
    priority: 'standard',
    text: 'Extreme vasoconstriction clamps blood flow to his skin and flippers, rerouting warm, oxygen-packed blood exclusively to his heart, brain, and swimming muscles.',
    clipPath: 'audio/narration/adapt_seal_vaso.wav',
  },
  adapt_seal_bradycardia: {
    id: 'adapt_seal_bradycardia',
    priority: 'standard',
    text: 'His heart rate plunges from ninety down to just six beats per minute—conserving enough oxygen in his dark red muscles to stay submerged for two hours.',
    clipPath: 'audio/narration/adapt_seal_bradycardia.wav',
  },
  adapt_seal_record: {
    id: 'adapt_seal_record',
    priority: 'standard',
    text: 'Past one thousand meters into Antarctica’s inverted warmer deep current—over one hundred atmospheres of crushing pressure, deeper than any other seal on Earth.',
    clipPath: 'audio/narration/adapt_seal_record.wav',
  },
  adapt_weddell_spleen: {
    id: 'adapt_weddell_spleen',
    priority: 'standard',
    text: 'His oversized spleen contracts like a living scuba tank, injecting millions of freshly oxygenated red blood cells straight into his bloodstream mid-dive.',
    clipPath: 'audio/narration/adapt_weddell_spleen.wav',
  },
  adapt_weddell_trill: {
    id: 'adapt_weddell_trill',
    priority: 'standard',
    text: 'Descending laser-like trills reverberate off the solid ice ceiling while his giant, rod-rich eyes pick out faint silhouettes against the backlit frost above.',
    clipPath: 'audio/narration/adapt_weddell_trill.wav',
  },
  adapt_narwhal_sonar: {
    id: 'adapt_narwhal_sonar',
    priority: 'standard',
    text: 'He focuses a razor-thin five-degree sonar beam—the narrowest acoustic spotlight of any animal—cutting cleanly through ice echoes to map dark Arctic trenches.',
    clipPath: 'audio/narration/adapt_narwhal_sonar.wav',
  },
  adapt_narwhal_tusk: {
    id: 'adapt_narwhal_tusk',
    priority: 'standard',
    text: 'Ten million microscopic nerve tubules inside his inside-out spiral tooth detect tiny shifts in pressure, salinity, and cold Arctic currents five hundred meters down.',
    clipPath: 'audio/narration/adapt_narwhal_tusk.wav',
  },

  // Sleep Reveals
  sleep_whale: {
    id: 'sleep_whale',
    priority: 'major',
    text: 'Suspended vertically nose-up in the quiet upper column, the pod enters the briefest sleep of any mammal—drifting completely motionless for twelve restorative minutes.',
    clipPath: 'audio/narration/sleep_whale.wav',
  },
  sleep_seal: {
    id: 'sleep_seal',
    priority: 'major',
    text: 'Three hundred meters below patrolling orcas and sharks, his brain enters REM sleep—flipping belly-up into a slow, corkscrewing drift like a falling leaf.',
    clipPath: 'audio/narration/sleep_seal.wav',
  },
  sleep_weddell: {
    id: 'sleep_weddell',
    priority: 'major',
    text: 'Buoyant just beneath his glowing fast-ice breathing hole, the Weddell seal naps in total safety—shielded from open-ocean killer whales by meters of solid ice.',
    clipPath: 'audio/narration/sleep_weddell.wav',
  },
  sleep_narwhal: {
    id: 'sleep_narwhal',
    priority: 'major',
    text: 'With unihemispheric sleep, one half of his brain shuts down to rest while the other keeps one eye open—tracking shifting pack ice so his air lead never closes.',
    clipPath: 'audio/narration/sleep_narwhal.wav',
  },

  // Species- & Prey-Specific Hunt Reveals
  hunt_colossal: {
    id: 'hunt_colossal',
    priority: 'major',
    text: 'In the pitch-black midnight zone, six-hundred-click-per-second sonar buzzes lock onto a colossal squid—armed with swiveling hooks and dinner-plate eyes—for a sudden suction ambush.',
    clipPath: 'audio/narration/hunt_colossal.wav',
  },
  hunt_whale_pelagic: {
    id: 'hunt_whale_pelagic',
    priority: 'major',
    text: 'Clicks accelerate into a rapid terminal creak. Pinpointing a bioluminescent deep-sea squid in total darkness, the bull opens his narrow jaw to engulf it by suction.',
    clipPath: 'audio/narration/hunt_whale_pelagic.wav',
  },
  hunt_whale_benthic: {
    id: 'hunt_whale_benthic',
    priority: 'major',
    text: 'Skimming the muddy abyssal shelf, his booming sonar flushes out giant Antarctic toothfish—deep-sea predators whose blood carries natural antifreeze proteins.',
    clipPath: 'audio/narration/hunt_whale_benthic.wav',
  },
  hunt_seal_pelagic: {
    id: 'hunt_seal_pelagic',
    priority: 'major',
    text: 'Without echolocation, his beaded whiskers read faint hydrodynamic wakes left thirty seconds earlier by glowing lanternfish—and strike through the dark water column.',
    clipPath: 'audio/narration/hunt_seal_pelagic.wav',
  },
  hunt_seal_benthic: {
    id: 'hunt_seal_benthic',
    priority: 'major',
    text: 'Hugging the freezing continental slope, his hypersensitive whiskers pick up subtle fin-beats of camouflaged skates and deep-sea cod buried in the glacial silt.',
    clipPath: 'audio/narration/hunt_seal_benthic.wav',
  },
  hunt_weddell_ice: {
    id: 'hunt_weddell_ice',
    priority: 'major',
    text: 'Blowing sudden bursts of air into icy crevices, the Weddell seal flushes out hiding Antarctic silverfish and antifreeze-blooded toothfish for a swift under-ice pursuit.',
    clipPath: 'audio/narration/hunt_weddell_ice.wav',
  },
  hunt_narwhal_trench: {
    id: 'hunt_narwhal_trench',
    priority: 'major',
    text: 'Sweeping his five-degree laser sonar across Baffin Bay’s muddy floor, the narwhal zeroes in on camouflaged Greenland halibut and Arctic cod—using his tusk to tap and stun prey.',
    clipPath: 'audio/narration/hunt_narwhal_trench.wav',
  },

  // Species-Unique Surfacing & Recovery Cues
  return_whale: {
    id: 'return_whale',
    priority: 'standard',
    text: 'Ascending from the abyss, his collapsed lungs reinflate and his heart rebounds to sixty beats per minute—erupting in a forty-five-degree spout of warm vapor.',
    clipPath: 'audio/narration/return_whale.wav',
  },
  return_seal: {
    id: 'return_seal',
    priority: 'standard',
    text: 'Breaking the swell, his heart surges past ninety beats per minute—flushing lactic acid and recharging his myoglobin in just two minutes before his next deep plunge.',
    clipPath: 'audio/narration/return_seal.wav',
  },
  return_weddell: {
    id: 'return_weddell',
    priority: 'standard',
    text: 'Gliding home to his glowing fast-ice breathing hole, his spleen relaxes to store fresh red blood cells while his teeth keep the icy rim from freezing shut.',
    clipPath: 'audio/narration/return_weddell.wav',
  },
  return_narwhal: {
    id: 'return_narwhal',
    priority: 'standard',
    text: 'Surfacing into a narrow Arctic ice lead beneath the northern lights, his heart accelerates from a four-beat-per-minute freeze to repay his deep winter oxygen debt.',
    clipPath: 'audio/narration/return_narwhal.wav',
  },
  return_sleep: {
    id: 'return_sleep',
    priority: 'standard',
    text: 'Rested and alert, our polar diver rises gently to the surface—oxygen reserves barely touched after a quiet, predator-free recovery nap.',
    clipPath: 'audio/narration/return_sleep.wav',
  },
};

/** Maps a diver + prey target to its species- and prey-specific hunt narration cue. */
export function getHuntCueId(
  diver: DiverSpecies,
  preyId: string,
  habitat: 'pelagic' | 'benthic'
): NarrationCueId {
  if (preyId === 'colossal_squid') return 'hunt_colossal';
  if (diver === 'narwhal') return 'hunt_narwhal_trench';
  if (diver === 'weddell') return 'hunt_weddell_ice';
  if (diver === 'seal') {
    return habitat === 'benthic' ? 'hunt_seal_benthic' : 'hunt_seal_pelagic';
  }
  return habitat === 'benthic' ? 'hunt_whale_benthic' : 'hunt_whale_pelagic';
}

/** Maps a diver + dive type to its species-unique surfacing & recovery narration cue. */
export function getReturnCueId(diver: DiverSpecies, isSleepDive: boolean): NarrationCueId {
  if (isSleepDive) return 'return_sleep';
  if (diver === 'seal') return 'return_seal';
  if (diver === 'weddell') return 'return_weddell';
  if (diver === 'narwhal') return 'return_narwhal';
  return 'return_whale';
}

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
  private readonly pendingClipLoads = new Map<string, Promise<AudioBuffer | null>>();
  private activeSource: AudioBufferSourceNode | null = null;
  private activeGain: GainNode | null = null;
  private playToken = 0;
  private pendingToken: number | null = null;

  /** Creates a narrator controller bound to an optional shared Web Audio context and speaking-state callback. */
  constructor(options: DocumentaryNarratorOptions = {}) {
    this.getAudioContext = options.getAudioContext ?? (() => null);
    this.onSpeakingChange = options.onSpeakingChange ?? (() => {});
  }

  /** Enables or disables voiceover narration, immediately halting active playback when muted. */
  public setEnabled(flag: boolean): void {
    this.enabled = flag;
    if (!flag) {
      this.stop();
    }
  }

  /** Clears per-trip cue deduplication state and stops any active voiceover for a fresh dive. */
  public resetTrip(): void {
    this.spokenThisTrip.clear();
    this.stop();
  }

  /** Smoothly fades out any playing Web Audio clip and cancels pending Web Speech synthesis. */
  public stop(): void {
    this.playToken += 1;
    this.pendingToken = null;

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

  /** Attempts to play `cueId` if permitted by `shouldTriggerNarrationCue`; returns true if triggered. */
  public speak(cueId: NarrationCueId, paused: boolean, speedMultiplier: number): boolean {
    const cue = NARRATION_CUES[cueId];
    if (!cue) return false;

    const allowed = shouldTriggerNarrationCue({
      enabled: this.enabled,
      paused,
      speedMultiplier,
      cueId,
      priority: cue.priority,
      isCurrentlySpeaking: this.isSpeaking || this.pendingToken !== null,
      alreadySpokenInTrip: this.spokenThisTrip,
    });
    if (!allowed) return false;

    this.spokenThisTrip.add(cueId);

    // Non-browser environment (e.g. Node tests): record trigger without touching DOM audio APIs
    if (typeof window === 'undefined') return true;

    this.stop();
    const token = ++this.playToken;
    this.pendingToken = token;
    void this._playClipOrFallback(cue, speedMultiplier, token);
    return true;
  }

  /** Loads the static `.wav` clip for `cue` if available, falling back to browser SpeechSynthesis. */
  private async _playClipOrFallback(
    cue: NarrationCue,
    speedMultiplier: number,
    token: number
  ): Promise<void> {
    const clip = await this._loadClip(cue.clipPath);
    if (token !== this.playToken || !this.enabled) {
      if (this.pendingToken === token) this.pendingToken = null;
      return;
    }

    const ctx = this.getAudioContext();
    if (clip && ctx) {
      if (this.pendingToken === token) this.pendingToken = null;
      this._playAudioBuffer(ctx, clip, speedMultiplier, token);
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
        this._setSpeaking(false);
      };
      utterance.onerror = () => {
        if (token !== this.playToken) return;
        if (this.pendingToken === token) this.pendingToken = null;
        this._setSpeaking(false);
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
