/**
 * @fileoverview Main browser controller and simulation loop for DeepForagers.
 * Owns the central `SimulationState`, DOM/HUD bindings, interactive click-trail hit testing,
 * Polar Field Guide, Gemini Sidekick streaming drawer, Rare Ocean Episodes, and the dive phase
 * state machine:
 *   IDLE -> BREACHING -> BREATHING -> FLUKING -> DESCENDING -> (HUNTING <-> REPOSITIONING | SLEEPING) -> ASCENDING -> SURFACING -> COMPLETE.
 */

import {
  HERO_BIO_CARDS,
  PREY_CATALOG,
  WILDLIFE_CATALOG,
  WHALE_ADAPTATIONS,
  DESCENT_MILESTONES,
  SEAL_DESCENT_MILESTONES,
  WEDDELL_DESCENT_MILESTONES,
  NARWHAL_DESCENT_MILESTONES,
  OPEN_OCEAN_TRENCH_DEPTH,
  SHELF_APPROACH_SPEED_PX,
  appendBathymetryTransition,
  applySafeFloorClearance,
  buildDiveProfilePoints,
  computeBathymetryBaseDepthAtX,
  computeBenthicDiverTarget,
  computeBenthicPreyMotion,
  computeDescentEcholocation,
  computeHeroInspectTargetZoom,
  computeHuntDuration,
  computeHuntingBuzz,
  computeHydrostaticPressure,
  computeNarwhalLaserSonar,
  computeNarwhalTargetBpm,
  computeNarwhalTuskSensitivity,
  computeOceanTemperature,
  computeOxygenDrainPerSec,
  computeRepositionVerticalRate,
  computeSeafloorDepthAtX,
  computeSealLungVolume,
  computeSealTargetBpm,
  computeSealVasoconstriction,
  computeSquidJetCycle,
  computeStrokeAndGlideState,
  computeTargetBpm,
  stepHeroInspectZoom,
  computeTargetLungVolume,
  computeWeddellLungVolume,
  computeWeddellSpleenContraction,
  computeWeddellTargetBpm,
  computeWeddellTrillStatus,
  computeWhiskerTracking,
  getCatchCompleteStoryText,
  getDiverInteraction,
  getDiverMouthOffset,
  getNegativeBuoyancyThreshold,
  getPreyCatalogForDiver,
  getSpermWhaleCodaPattern,
  getZoneForDepth,
  isWildlifeInDiverRegion,
  pickRandomTrip,
} from './data.js';
import { OceanAudio } from './audio.js';
import {
  DocumentaryNarrator,
  getDescentMilestoneCueId,
  getHuntCueId,
  getReturnCueId,
  pickNaturalistVoice,
  type NarrationCueId,
} from './narrator.js';
import {
  EPISODE_CATALOG,
  computeBrineDensityExcess,
  computeDiveProgress,
  computeEpisodeProgress,
  computeWaterBoilingPoint,
  createBrinicleEpisodeState,
  createHydrothermalEpisodeState,
  createWhaleFallEpisodeState,
  getEpisodeHazard,
  maybePickRareEpisode,
  stepBrinicleEpisode,
  stepHydrothermalEpisode,
  stepWhaleFallEpisode,
} from './episodes.js';
import { diverSilhouetteSvg, iconHtml } from './icons.js';
import { OceanRenderer, hitTestScene, type PortraitTarget } from './renderer.js';
import { fetchChatHealth, streamChatQuestion } from './chatClient.js';
import { shouldReloadForBuildVersion } from './pwa.js';
import {
  getStarterChips,
  normalizeGeminiFontSize,
  splitSpeechChunks,
  type ChatEntityKind,
  type ChatEntitySnapshot,
  type GeminiChatFontSize,
} from './chatContext.js';
import {
  applyMarineCollisionAvoidance,
  applyOrthogonalStartleImpulse,
  findClearSpawnPosition,
  getHeroEnvelope,
} from './steering.js';
import { ClickTrailBuffer, type ClickTrailEntry } from './hitHistory.js';
import type {
  CreatureInstance,
  DiveMode,
  DiverSpecies,
  GuideTab,
  HoveredTarget,
  PreyItem,
  RareEpisodeId,
  SimulationState,
  WhaleState,
  WildlifeItem,
} from './types.js';

type ClickTrailPayload =
  | { kind: 'prey'; data: PreyItem }
  | { kind: 'creature'; data: WildlifeItem; instance: CreatureInstance };

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface DomRefs {
  appRoot: HTMLElement;
  btnBrand: HTMLButtonElement;
  brandIcon: HTMLElement;
  brandTitle: HTMLElement;
  brandSubtitle: HTMLElement;
  labelSense: HTMLElement;
  factInteractionLabel: HTMLElement;
  zonePill: HTMLElement;
  zoneDot: HTMLElement;
  zoneName: HTMLElement;
  zoneRange: HTMLElement;
  zoneLightLabel: HTMLElement;
  depthValue: HTMLElement;
  depthSparklineLine: SVGPolylineElement;
  whaleMarker: HTMLElement;
  targetMarker: HTMLElement;
  targetMarkerLabel: HTMLElement;
  episodeProgressRail: HTMLElement;
  episodeProgressFill: HTMLElement;
  epTick1: HTMLElement;
  epTick2: HTMLElement;
  epTick3: HTMLElement;
  valOxygen: HTMLElement;
  barOxygen: HTMLElement;
  valBpm: HTMLElement;
  barBpm: HTMLElement;
  valLungs: HTMLElement;
  barLungs: HTMLElement;
  glideIndicator: HTMLElement;
  glideEffortText: HTMLElement;
  glideTooltipTitle: HTMLElement;
  glideTooltipBody: HTMLElement;
  valPressure: HTMLElement;
  barPressure: HTMLElement;
  valTemp: HTMLElement;
  valSonar: HTMLElement;
  valDiveTime: HTMLElement;
  missionBadge: HTMLElement;
  missionTitle: HTMLElement;
  missionPreyEmoji: HTMLElement;
  missionPreyLabel: HTMLElement;
  missionPreyName: HTMLElement;
  missionCaughtRow: HTMLElement;
  missionCaughtBadges: HTMLElement;
  storyIcon: HTMLElement;
  storyPhase: HTMLElement;
  storyTitle: HTMLElement;
  storyText: HTMLElement;
  spottedCount: HTMLElement;
  welcomeOverlay: HTMLElement;
  completeOverlay: HTMLElement;
  completeHero: HTMLElement;
  completeTitle: HTMLElement;
  completeSummary: HTMLElement;
  sumDepth: HTMLElement;
  sumPrey: HTMLElement;
  sumSpotted: HTMLElement;
  factPopup: HTMLElement;
  factZoneBar: HTMLElement;
  factDiverIcon: HTMLElement;
  factEmoji: HTMLElement;
  factName: HTMLElement;
  factDepth: HTMLElement;
  factDesc: HTMLElement;
  factInteractionText: HTMLElement;
  factAskBar: HTMLElement;
  factAskForm: HTMLFormElement;
  factAskInput: HTMLInputElement;
  btnFactOpenDrawer: HTMLButtonElement;
  btnFactAskSend: HTMLButtonElement;
  geminiDrawer: HTMLElement;
  geminiZoneBar: HTMLElement;
  geminiPortrait: HTMLCanvasElement;
  geminiEntityName: HTMLElement;
  geminiEntityMeta: HTMLElement;
  geminiFactSummary: HTMLElement;
  geminiStarterChips: HTMLElement;
  geminiMessages: HTMLElement;
  geminiChatForm: HTMLFormElement;
  geminiChatInput: HTMLInputElement;
  btnGeminiFont11: HTMLButtonElement;
  btnGeminiFont12: HTMLButtonElement;
  btnExpandGemini: HTMLButtonElement;
  btnCloseGemini: HTMLButtonElement;
  btnGeminiSend: HTMLButtonElement;
  guideOverlay: HTMLElement;
  guideContent: HTMLElement;
  guideFilters: HTMLElement;
  guideProgressText: HTMLElement;
  guideProgressFill: HTMLElement;
  tabCountPrey: HTMLElement;
  tabCountNeighbors: HTMLElement;
  playPauseIcon: HTMLElement;
  playPauseLabel: HTMLElement;
  speedIcon: HTMLElement;
  speedLabel: HTMLElement;
  xrayIcon: HTMLElement;
  xrayLabel: HTMLElement;
  soundIcon: HTMLElement;
  soundLabel: HTMLElement;
  narratorIcon: HTMLElement;
  narratorLabel: HTMLElement;
  narratorWave: HTMLElement;
  cinemaIcon: HTMLElement;
  shortcutsIcon: HTMLElement;
  installIcon: HTMLElement;
  guideIcon: HTMLElement;
  shortcutsPopover: HTMLElement;
  discoverHint: HTMLElement;
  stepActionLabel: HTMLElement;
  stepNames: NodeListOf<HTMLElement>;
  phaseSteps: NodeListOf<HTMLElement>;
  stepLines: NodeListOf<HTMLElement>;
  mobDepth: HTMLElement;
  mobOxygen: HTMLElement;
  mobBpm: HTMLElement;
  mobZone: HTMLElement;
  btnPlayPause: HTMLButtonElement;
  btnSpeed: HTMLButtonElement;
  btnXray: HTMLButtonElement;
  btnSound: HTMLButtonElement;
  btnNarrator: HTMLButtonElement;
  btnCinema: HTMLButtonElement;
  btnExitCinema: HTMLButtonElement;
  btnShortcuts: HTMLButtonElement;
  btnCloseShortcuts: HTMLButtonElement;
  btnDismissHint: HTMLButtonElement;
  btnInstall: HTMLButtonElement;
  btnGuide: HTMLButtonElement;
  btnCloseGuide: HTMLButtonElement;
  btnNewDive: HTMLButtonElement;
  btnStartAdventure: HTMLButtonElement;
  btnDiveAgain: HTMLButtonElement;
  btnCloseWelcome: HTMLButtonElement;
  btnCloseComplete: HTMLButtonElement;
  btnCloseFact: HTMLButtonElement;
}

interface FactPopupData {
  entityKind: ChatEntityKind;
  entityId: string;
  emoji: string;
  name: string;
  depthLabel: string;
  desc: string;
  interaction: string;
  huntFact?: string;
  portraitTarget: PortraitTarget;
}

// ==================== DOM HELPERS ====================

/** Renders plain text with lightweight `**bold**` highlights safely via DOM nodes (no `innerHTML`). */
function appendFormattedChatText(container: HTMLElement, text: string): void {
  container.textContent = '';
  const parts = text.split(/(\*\*[^*\n]+\*\*)/g);
  for (const part of parts) {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      const strong = document.createElement('strong');
      strong.textContent = part.slice(2, -2);
      container.appendChild(strong);
    } else if (part.length > 0) {
      container.appendChild(document.createTextNode(part));
    }
  }
}

/** Looks up a required DOM element by ID and throws early at startup if missing. */
function requireElement<T extends Element>(id: string): T {
  const el = document.getElementById(id);
  if (!el) {
    throw new Error(`Required DOM element #${id} not found.`);
  }
  return el as unknown as T;
}

/** Returns true when two optional canvas hover targets refer to the same entity. */
function sameHoveredTarget(a: HoveredTarget | null, b: HoveredTarget | null): boolean {
  if (a === b) return true;
  if (!a || !b || a.kind !== b.kind) return false;
  if (a.kind === 'creature' && b.kind === 'creature') return a.creatureId === b.creatureId;
  if (a.kind === 'episode_feature' && b.kind === 'episode_feature') return a.featureId === b.featureId;
  return true;
}

export class SpermWhaleApp {
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: OceanRenderer;
  private readonly audio: OceanAudio;
  private readonly narrator: DocumentaryNarrator;
  private readonly dom: DomRefs;

  private readonly discoveredPrey = new Set<string>();
  private readonly discoveredWildlife = new Set<string>();
  private tripNumber = 0;
  private activeExperience: 'divers' | 'episodes' = 'divers';
  private selectedDiver: DiverSpecies = 'whale';
  private selectedMode: DiveMode = 'random';
  private selectedEpisode: RareEpisodeId = 'brinicle';
  private activeGuideTab: GuideTab = 'prey';
  private activeGuideFilter = 'all';

  private started = false;
  private paused = false;
  private cinemaMode = false;
  private hasInspectedCreature = false;
  private hintDismissed = false;
  private pausedByFactPopup = false;
  private pausedByGeminiDrawer = false;
  private pausedByHeroHover = false;
  private deferredInstallPrompt: BeforeInstallPromptEvent | null = null;
  private geminiEnabled = false;
  private knownBuildVersion: string | null = null;
  private swRegistration: ServiceWorkerRegistration | null = null;
  private pendingAppReload = false;
  private reloadingApp = false;
  private lastUpdateCheckMs = 0;
  private activeFactData: FactPopupData | null = null;
  private activeChatSnapshot: ChatEntitySnapshot | null = null;
  private activeInteractionId: string | null = null;
  private chatAbortController: AbortController | null = null;
  private chatStreaming = false;
  private geminiExpanded = false;
  private geminiFontSize: GeminiChatFontSize = 11;
  private activeSpeakBtn: HTMLButtonElement | null = null;
  private chatSpeechToken = 0;
  private readonly clickTrail = new ClickTrailBuffer<ClickTrailPayload>(1000, 50);
  private readonly entityTrailKeys = new WeakMap<object, string>();
  private nextEntityTrailId = 1;
  private pendingCodaEvents: Array<{
    delay: number;
    source: 'hero' | 'neighbor';
    creature?: CreatureInstance;
    beatIndex: number;
  }> = [];
  private traceSampleTimer = 0;
  private episodeAudioTimer = 0;
  private tripMaxProgressPct = 0;
  private heroInspectLatched = false;
  private lastHeroHoverMs = -Infinity;
  private renderDirty = true;
  private hudDirty = true;
  private readonly hudCache = new Map<string, string>();
  private cachedTraceRef: readonly number[] | null = null;
  private cachedTraceLen = -1;
  private cachedTraceLast = Number.NaN;
  private cachedTracePoints = '0,100 100,100';
  private speedMultiplier = 1;
  private readonly speeds: readonly number[] = [1, 1.5, 2];
  private speedIdx = 0;
  private readonly pxPerMeter = 4.5;
  private heroVx = 0;
  private heroVDepth = 0;
  private lastFrame: number;

  private readonly state: SimulationState;

  /** Initializes the renderer, audio, narrator, default simulation state, and DOM bindings. */
  constructor() {
    this.canvas = requireElement<HTMLCanvasElement>('ocean-canvas');
    this.renderer = new OceanRenderer(this.canvas);
    this.audio = new OceanAudio();
    this.narrator = new DocumentaryNarrator({
      getAudioContext: () => this.audio.getContext(),
      onSpeakingChange: (speaking) => {
        this.audio.setDucking(speaking);
        if (this.dom?.narratorWave) {
          this.dom.narratorWave.classList.toggle('hidden', !speaking);
        }
      },
    });

    this.state = {
      diver: 'whale',
      time: 0,
      phase: 'IDLE',
      phaseTimer: 0,
      cameraX: 0,
      cameraDepth: 0,
      pxPerMeter: this.pxPerMeter,
      xrayMode: true,
      targetDepth: 800,
      maxDepthReached: 800,
      seafloorDepth: null,
      bathymetry: null,
      huntDuration: 6.5,
      huntDir: 1,
      repositionWaypoint: null,
      foragingStops: [],
      currentStopIndex: 0,
      caughtPreyThisTrip: [],
      diveTraceDepths: [],
      hoveredTarget: null,
      heroInspectZoom: 1,
      diveElapsedMinutes: 0,
      isSleepDive: false,
      sleepDepth: 0,
      episode: null,
      targetPreyData: PREY_CATALOG[0],
      triggeredMilestones: new Set(),
      spottedThisTrip: new Set(),
      breathCount: 0,
      breachSplashed: false,
      secondRecoverySpout: false,
      sonarTimer: 0,
      sonarLabel: 'Quiet',
      whale: {
        x: window.innerWidth * 0.5,
        depth: 4,
        angle: 0,
        facing: 1,
        scale: 1.08,
        swimFreq: 3.4,
        swimPhase: 0,
        glideFactor: 0,
        flukeEffortPct: 100,
        jawOpen: 0,
        upsideDown: false,
        spermacetiCool: 0,
        vasoconstriction: 0,
        whiskerGlow: 0,
        spleenContraction: 0,
        trillGlow: 0,
        tuskPulse: 0.3,
        sleepHemisphere: 'left',
        lungVolume: 1.0,
        heartPhase: 0,
        sonarFlash: 0,
        oxygen: 68,
        bpm: 56,
      },
      prey: null,
      creatures: [],
      sonarWaves: [],
      particles: [],
      popups: [],
    };

    this.dom = this._cacheDOM();
    this._initControlIcons();
    this._initGeminiFontSize();
    this._bindEvents();
    this._applyDiverUI('whale');
    this._syncLaunchCta();
    this._renderFieldGuide('prey');

    this._initPwa();
    this._refreshGeminiAvailability();

    this.lastFrame = performance.now();
    requestAnimationFrame((t) => this._loop(t));
  }

  // ==================== DOM CACHING & INITIALIZATION ====================

  /** Queries and caches all HUD, overlay, Field Guide, and Gemini drawer DOM references once at startup. */
  private _cacheDOM(): DomRefs {
    return {
      appRoot: requireElement('app'),
      btnBrand: requireElement<HTMLButtonElement>('btn-brand'),
      brandIcon: requireElement('brand-icon'),
      brandTitle: requireElement('brand-title'),
      brandSubtitle: requireElement('brand-subtitle'),
      labelSense: requireElement('label-sense'),
      factInteractionLabel: requireElement('fact-interaction-label'),
      zonePill: requireElement('zone-pill'),
      zoneDot: requireElement('zone-dot'),
      zoneName: requireElement('zone-name'),
      zoneRange: requireElement('zone-range'),
      zoneLightLabel: requireElement('zone-light-label'),
      depthValue: requireElement('depth-value'),
      depthSparklineLine: requireElement<SVGPolylineElement>('depth-sparkline-line'),
      whaleMarker: requireElement('whale-marker'),
      targetMarker: requireElement('target-marker'),
      targetMarkerLabel: requireElement('target-marker-label'),
      episodeProgressRail: requireElement('episode-progress-rail'),
      episodeProgressFill: requireElement('episode-progress-fill'),
      epTick1: requireElement('ep-tick-1'),
      epTick2: requireElement('ep-tick-2'),
      epTick3: requireElement('ep-tick-3'),
      valOxygen: requireElement('val-oxygen'),
      barOxygen: requireElement('bar-oxygen'),
      valBpm: requireElement('val-bpm'),
      barBpm: requireElement('bar-bpm'),
      valLungs: requireElement('val-lungs'),
      barLungs: requireElement('bar-lungs'),
      glideIndicator: requireElement('glide-indicator'),
      glideEffortText: requireElement('glide-effort-text'),
      glideTooltipTitle: requireElement('glide-tooltip-title'),
      glideTooltipBody: requireElement('glide-tooltip-body'),
      valPressure: requireElement('val-pressure'),
      barPressure: requireElement('bar-pressure'),
      valTemp: requireElement('val-temp'),
      valSonar: requireElement('val-sonar'),
      valDiveTime: requireElement('val-dive-time'),
      missionBadge: requireElement('mission-badge'),
      missionTitle: requireElement('mission-title'),
      missionPreyEmoji: requireElement('mission-prey-emoji'),
      missionPreyLabel: requireElement('mission-prey-label'),
      missionPreyName: requireElement('mission-prey-name'),
      missionCaughtRow: requireElement('mission-caught-row'),
      missionCaughtBadges: requireElement('mission-caught-badges'),
      storyIcon: requireElement('story-icon'),
      storyPhase: requireElement('story-phase'),
      storyTitle: requireElement('story-title'),
      storyText: requireElement('story-text'),
      spottedCount: requireElement('spotted-count'),
      welcomeOverlay: requireElement('welcome-overlay'),
      completeOverlay: requireElement('complete-overlay'),
      completeHero: requireElement('complete-hero'),
      completeTitle: requireElement('complete-title'),
      completeSummary: requireElement('complete-summary'),
      sumDepth: requireElement('sum-depth'),
      sumPrey: requireElement('sum-prey'),
      sumSpotted: requireElement('sum-spotted'),
      factPopup: requireElement('fact-popup'),
      factZoneBar: requireElement('fact-zone-bar'),
      factDiverIcon: requireElement('fact-diver-icon'),
      factEmoji: requireElement('fact-emoji'),
      factName: requireElement('fact-name'),
      factDepth: requireElement('fact-depth'),
      factDesc: requireElement('fact-desc'),
      factInteractionText: requireElement('fact-interaction-text'),
      factAskBar: requireElement('fact-ask-bar'),
      factAskForm: requireElement<HTMLFormElement>('fact-ask-form'),
      factAskInput: requireElement<HTMLInputElement>('fact-ask-input'),
      btnFactOpenDrawer: requireElement<HTMLButtonElement>('btn-fact-open-drawer'),
      btnFactAskSend: requireElement<HTMLButtonElement>('btn-fact-ask-send'),
      geminiDrawer: requireElement('gemini-drawer'),
      geminiZoneBar: requireElement('gemini-zone-bar'),
      geminiPortrait: requireElement<HTMLCanvasElement>('gemini-portrait'),
      geminiEntityName: requireElement('gemini-entity-name'),
      geminiEntityMeta: requireElement('gemini-entity-meta'),
      geminiFactSummary: requireElement('gemini-fact-summary'),
      geminiStarterChips: requireElement('gemini-starter-chips'),
      geminiMessages: requireElement('gemini-messages'),
      geminiChatForm: requireElement<HTMLFormElement>('gemini-chat-form'),
      geminiChatInput: requireElement<HTMLInputElement>('gemini-chat-input'),
      btnGeminiFont11: requireElement<HTMLButtonElement>('btn-gemini-font-11'),
      btnGeminiFont12: requireElement<HTMLButtonElement>('btn-gemini-font-12'),
      btnExpandGemini: requireElement<HTMLButtonElement>('btn-expand-gemini'),
      btnCloseGemini: requireElement<HTMLButtonElement>('btn-close-gemini'),
      btnGeminiSend: requireElement<HTMLButtonElement>('btn-gemini-send'),
      guideOverlay: requireElement('guide-overlay'),
      guideContent: requireElement('guide-content'),
      guideFilters: requireElement('guide-filters'),
      guideProgressText: requireElement('guide-progress-text'),
      guideProgressFill: requireElement('guide-progress-fill'),
      tabCountPrey: requireElement('tab-count-prey'),
      tabCountNeighbors: requireElement('tab-count-neighbors'),
      playPauseIcon: requireElement('play-pause-icon'),
      playPauseLabel: requireElement('play-pause-label'),
      speedIcon: requireElement('speed-icon'),
      speedLabel: requireElement('speed-label'),
      xrayIcon: requireElement('xray-icon'),
      xrayLabel: requireElement('xray-label'),
      soundIcon: requireElement('sound-icon'),
      soundLabel: requireElement('sound-label'),
      narratorIcon: requireElement('narrator-icon'),
      narratorLabel: requireElement('narrator-label'),
      narratorWave: requireElement('narrator-wave'),
      cinemaIcon: requireElement('cinema-icon'),
      shortcutsIcon: requireElement('shortcuts-icon'),
      installIcon: requireElement('install-icon'),
      guideIcon: requireElement('guide-icon'),
      shortcutsPopover: requireElement('shortcuts-popover'),
      discoverHint: requireElement('discover-hint'),
      stepActionLabel: requireElement('step-action-label'),
      stepNames: document.querySelectorAll<HTMLElement>('#phase-stepper .step-name'),
      phaseSteps: document.querySelectorAll<HTMLElement>('#phase-stepper .phase-step'),
      stepLines: document.querySelectorAll<HTMLElement>('#phase-stepper .step-line'),
      mobDepth: requireElement('mob-depth'),
      mobOxygen: requireElement('mob-oxygen'),
      mobBpm: requireElement('mob-bpm'),
      mobZone: requireElement('mob-zone'),
      btnPlayPause: requireElement<HTMLButtonElement>('btn-play-pause'),
      btnSpeed: requireElement<HTMLButtonElement>('btn-speed'),
      btnXray: requireElement<HTMLButtonElement>('btn-xray'),
      btnSound: requireElement<HTMLButtonElement>('btn-sound'),
      btnNarrator: requireElement<HTMLButtonElement>('btn-narrator'),
      btnCinema: requireElement<HTMLButtonElement>('btn-cinema'),
      btnExitCinema: requireElement<HTMLButtonElement>('btn-exit-cinema'),
      btnShortcuts: requireElement<HTMLButtonElement>('btn-shortcuts'),
      btnCloseShortcuts: requireElement<HTMLButtonElement>('btn-close-shortcuts'),
      btnDismissHint: requireElement<HTMLButtonElement>('btn-dismiss-hint'),
      btnInstall: requireElement<HTMLButtonElement>('btn-install'),
      btnGuide: requireElement<HTMLButtonElement>('btn-guide'),
      btnCloseGuide: requireElement<HTMLButtonElement>('btn-close-guide'),
      btnNewDive: requireElement<HTMLButtonElement>('btn-new-dive'),
      btnStartAdventure: requireElement<HTMLButtonElement>('btn-start-adventure'),
      btnDiveAgain: requireElement<HTMLButtonElement>('btn-dive-again'),
      btnCloseWelcome: requireElement<HTMLButtonElement>('btn-close-welcome'),
      btnCloseComplete: requireElement<HTMLButtonElement>('btn-close-complete'),
      btnCloseFact: requireElement<HTMLButtonElement>('btn-close-fact'),
    };
  }

  /** Injects inline SVG icons into the top-bar control buttons at startup. */
  private _initControlIcons(): void {
    this.dom.playPauseIcon.innerHTML = iconHtml('pause');
    this.dom.speedIcon.innerHTML = iconHtml('gauge');
    this.dom.xrayIcon.innerHTML = iconHtml('scan');
    this.dom.soundIcon.innerHTML = iconHtml('volume2');
    this.dom.narratorIcon.innerHTML = iconHtml('mic');
    this.dom.cinemaIcon.innerHTML = iconHtml('eyeOff');
    this.dom.shortcutsIcon.innerHTML = iconHtml('keyboard');
    this.dom.installIcon.innerHTML = iconHtml('download');
    this.dom.guideIcon.innerHTML = iconHtml('bookOpen');
  }

  /** Triggers a single-shot page reload when a newer PWA build or service worker activates. */
  private _scheduleAppReload(): void {
    if (this.reloadingApp) return;
    if (!this.dom.geminiDrawer.classList.contains('hidden')) {
      this.pendingAppReload = true;
      return;
    }
    this.pendingAppReload = false;
    this.reloadingApp = true;
    window.location.reload();
  }

  /** Polls `/api/health` (throttled) and asks the service worker to check for new deployments. */
  private _checkForAppUpdates(force = false): void {
    const now = Date.now();
    if (!force && now - this.lastUpdateCheckMs < 20_000) {
      return;
    }
    this.lastUpdateCheckMs = now;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      this._refreshGeminiAvailability();
      return;
    }
    void this.swRegistration?.update().catch(() => {
      // Ignore transient background SW update failures while offline or restarting
    });
    this._refreshGeminiAvailability();
  }

  /** Queries `/api/health` to enable or hide Gemini Sidekick controls and detect server build updates. */
  private _refreshGeminiAvailability(): void {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      this.geminiEnabled = false;
      if (this.activeFactData && !this.dom.factPopup.classList.contains('hidden')) {
        this.dom.factAskBar.classList.add('hidden');
      }
      return;
    }

    void fetchChatHealth().then((health) => {
      this.geminiEnabled = health.ok && health.geminiEnabled;
      if (this.activeFactData && !this.dom.factPopup.classList.contains('hidden')) {
        this.dom.factAskBar.classList.toggle('hidden', !this.geminiEnabled);
      }
      if (health.ok && health.buildVersion) {
        if (this.knownBuildVersion === null) {
          this.knownBuildVersion = health.buildVersion;
        } else if (shouldReloadForBuildVersion(this.knownBuildVersion, health.buildVersion)) {
          this.knownBuildVersion = health.buildVersion;
          void this.swRegistration?.update().catch(() => {
            // Best-effort SW refresh before reloading
          });
          this._scheduleAppReload();
        }
      }
    });
  }

  /** Registers the root `/sw.js` Service Worker and wires visibility/focus auto-update checks. */
  private _initPwa(): void {
    if ('serviceWorker' in navigator) {
      const hadController = Boolean(navigator.serviceWorker.controller);
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!hadController) return;
        this._scheduleAppReload();
      });

      void navigator.serviceWorker
        .register('/sw.js', { type: 'module', scope: '/' })
        .then((reg) => {
          this.swRegistration = reg;
          void reg.update().catch(() => {
            // Ignore transient update check failures
          });
        })
        .catch(() => {
          // Graceful no-op in contexts where Service Workers are restricted
        });
    }

    window.addEventListener('beforeinstallprompt', (event: Event) => {
      event.preventDefault();
      this.deferredInstallPrompt = event as BeforeInstallPromptEvent;
      this.dom.btnInstall.classList.remove('hidden');
    });

    window.addEventListener('appinstalled', () => {
      this.deferredInstallPrompt = null;
      this.dom.btnInstall.classList.add('hidden');
    });

    this.dom.btnInstall.addEventListener('click', () => {
      const promptEvent = this.deferredInstallPrompt;
      if (!promptEvent) return;
      this.deferredInstallPrompt = null;
      void promptEvent.prompt().then(() =>
        promptEvent.userChoice.then((choice) => {
          if (choice.outcome === 'accepted') {
            this.dom.btnInstall.classList.add('hidden');
          }
        })
      );
    });

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        this._checkForAppUpdates();
      }
    });

    window.addEventListener('focus', () => {
      this._checkForAppUpdates();
    });

    window.addEventListener('online', () => {
      this._checkForAppUpdates(true);
    });

    window.addEventListener('offline', () => {
      this._refreshGeminiAvailability();
    });

    window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        this._checkForAppUpdates();
      }
    }, 60_000);
  }

  // ==================== EVENT LISTENERS & KEYBOARD SHORTCUTS ====================

  /** Wires all button clicks, canvas hover/click handlers, Gemini drawer forms, and global keyboard shortcuts. */
  private _bindEvents(): void {
    window.addEventListener('resize', () => {
      this.renderer.resize();
      this.clickTrail.clear();
      if (this.state.phase === 'IDLE') {
        this.state.whale.x = this.renderer.width * 0.5;
      }
      this._markDirty(false);
    });

    const diverButtons = document.querySelectorAll<HTMLButtonElement>('.diver-btn');
    diverButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const diver = (btn.dataset.diver as DiverSpecies | undefined) ?? 'whale';
        this.selectedDiver = diver;
        this._applyDiverUI(diver);
        if (!this.started) {
          this.state.diver = diver;
          this._markDirty(true);
        }
      });
    });

    const modeButtons = document.querySelectorAll<HTMLButtonElement>('.mode-btn');
    modeButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = (btn.dataset.mode as DiveMode | undefined) ?? 'random';
        this.selectedMode = mode;
        modeButtons.forEach((b) => {
          b.classList.toggle('active', b.dataset.mode === mode);
        });
        this._syncLaunchCta();
      });
    });

    const expTabs = document.querySelectorAll<HTMLButtonElement>('.exp-tab');
    expTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const exp = (tab.dataset.exp as 'divers' | 'episodes' | undefined) ?? 'divers';
        this._setExperienceTab(exp);
      });
    });

    const episodeCards = document.querySelectorAll<HTMLButtonElement>('.episode-card');
    episodeCards.forEach((card) => {
      card.addEventListener('click', () => {
        const ep = (card.dataset.episode as RareEpisodeId | undefined) ?? 'brinicle';
        this.selectedEpisode = ep;
        episodeCards.forEach((c) => {
          const active = c.dataset.episode === ep;
          c.classList.toggle('active', active);
          c.setAttribute('aria-pressed', String(active));
        });
        this._syncLaunchCta();
      });
    });

    const segDiverButtons = document.querySelectorAll<HTMLButtonElement>('.diver-seg-btn');
    segDiverButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const diver = (btn.dataset.diver as DiverSpecies | undefined) ?? 'whale';
        if (this.started && this.state.diver === diver && !this.state.episode) return;
        this._switchDiver(diver);
      });
    });

    this.dom.btnStartAdventure.addEventListener('click', () => {
      this.audio.init();
      this._closeExperienceModals();
      this.started = true;
      this.startNewTrip(this.activeExperience === 'episodes' ? this.selectedEpisode : this.selectedMode);
    });

    this.dom.btnDiveAgain.addEventListener('click', () => {
      this.audio.init();
      this._closeExperienceModals();
      this.started = true;
      this.startNewTrip(this.activeExperience === 'episodes' ? this.selectedEpisode : this.selectedMode);
    });

    this.dom.btnNewDive.addEventListener('click', () => {
      this.audio.init();
      this._closeExperienceModals();
      this.started = true;
      this.startNewTrip('random');
    });

    this.dom.btnBrand.addEventListener('click', () => {
      this.audio.init();
      this._setShortcutsOpen(false);
      const anyModalOpen =
        !this.dom.welcomeOverlay.classList.contains('hidden') ||
        !this.dom.completeOverlay.classList.contains('hidden');
      if (anyModalOpen) {
        this._closeExperienceModals();
        return;
      }
      if (this.state.phase === 'COMPLETE') {
        this._showCompleteModal();
      } else {
        this.dom.completeOverlay.classList.add('hidden');
        this.dom.welcomeOverlay.classList.remove('hidden');
        this._syncBrandToggleState();
      }
    });

    this.dom.btnCloseWelcome.addEventListener('click', () => this._closeExperienceModals());
    this.dom.welcomeOverlay.addEventListener('click', (e: MouseEvent) => {
      if (e.target === this.dom.welcomeOverlay) this._closeExperienceModals();
    });

    this.dom.btnCloseComplete.addEventListener('click', () => this._closeExperienceModals());
    this.dom.completeOverlay.addEventListener('click', (e: MouseEvent) => {
      if (e.target === this.dom.completeOverlay) this._closeExperienceModals();
    });

    this.dom.btnPlayPause.addEventListener('click', () => {
      this.pausedByFactPopup = false;
      this.pausedByGeminiDrawer = false;
      this.pausedByHeroHover = false;
      this._setPaused(!this.paused);
    });

    this.dom.btnSpeed.addEventListener('click', () => {
      this.speedIdx = (this.speedIdx + 1) % this.speeds.length;
      this.speedMultiplier = this.speeds[this.speedIdx];
      this.dom.speedLabel.textContent = `${this.speedMultiplier}×`;
      if (this.speedMultiplier >= 2) {
        this.narrator.stop();
      }
    });

    this.dom.btnXray.addEventListener('click', () => {
      this.state.xrayMode = !this.state.xrayMode;
      if (!this.state.xrayMode) {
        this.heroInspectLatched = false;
        if (this.pausedByHeroHover && !this.pausedByFactPopup && !this.pausedByGeminiDrawer) {
          this.pausedByHeroHover = false;
          this._setPaused(false);
        }
      }
      this._refreshXrayButtonLabel();
      this.dom.btnXray.classList.toggle('active-toggle', this.state.xrayMode);
      this._markDirty(false);
    });

    this.dom.btnSound.addEventListener('click', () => {
      this.audio.init();
      const next = !this.audio.enabled;
      this.audio.setEnabled(next);
      this.dom.soundIcon.innerHTML = iconHtml(next ? 'volume2' : 'volumeX');
      this.dom.soundLabel.textContent = next ? 'Audio' : 'Muted';
      this.dom.btnSound.classList.toggle('muted-toggle', !next);
    });

    this.dom.btnNarrator.addEventListener('click', () => {
      this.audio.init();
      const next = !this.narrator.enabled;
      this.narrator.setEnabled(next);
      this.dom.narratorIcon.innerHTML = iconHtml(next ? 'mic' : 'micOff');
      this.dom.narratorLabel.textContent = next ? 'Voice' : 'Off';
      this.dom.btnNarrator.classList.toggle('active-toggle', next);
      this.dom.btnNarrator.classList.toggle('muted-toggle', !next);
      this.dom.btnNarrator.setAttribute('aria-pressed', String(next));
    });

    this.dom.btnCinema.addEventListener('click', () => {
      this._setShortcutsOpen(false);
      this._setCinemaMode(!this.cinemaMode);
    });

    this.dom.btnExitCinema.addEventListener('click', () => {
      this._setCinemaMode(false);
    });

    this.dom.btnShortcuts.addEventListener('click', (e: MouseEvent) => {
      e.stopPropagation();
      const isHidden = this.dom.shortcutsPopover.classList.contains('hidden');
      this._setShortcutsOpen(isHidden);
    });

    this.dom.btnCloseShortcuts.addEventListener('click', () => {
      this._setShortcutsOpen(false);
    });

    this.dom.btnDismissHint.addEventListener('click', () => {
      this.hintDismissed = true;
      this.dom.discoverHint.classList.add('hidden');
    });

    document.addEventListener('click', (e: MouseEvent) => {
      if (this.dom.shortcutsPopover.classList.contains('hidden')) return;
      const target = e.target as Node | null;
      if (
        target &&
        !this.dom.shortcutsPopover.contains(target) &&
        !this.dom.btnShortcuts.contains(target)
      ) {
        this._setShortcutsOpen(false);
      }
    });

    this.dom.btnGuide.addEventListener('click', () => {
      this.pausedByHeroHover = false;
      this._setPaused(true);
      this._renderFieldGuide(this.activeGuideTab);
      this.dom.guideOverlay.classList.remove('hidden');
    });

    this.dom.btnCloseGuide.addEventListener('click', () => {
      this.dom.guideOverlay.classList.add('hidden');
      this._setPaused(false);
    });

    const tabButtons = document.querySelectorAll<HTMLButtonElement>('.tab-btn');
    tabButtons.forEach((tab) => {
      tab.addEventListener('click', () => {
        tabButtons.forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');
        this.activeGuideTab = (tab.dataset.tab as GuideTab | undefined) ?? 'prey';
        this.activeGuideFilter = 'all';
        this._renderFieldGuide(this.activeGuideTab);
      });
    });

    this.dom.btnCloseFact.addEventListener('click', () => {
      this._closeFactPopup();
    });

    this.dom.factAskForm.addEventListener('submit', (e: SubmitEvent) => {
      e.preventDefault();
      const q = this.dom.factAskInput.value.trim();
      this._openGeminiDrawer(q.length > 0 ? q : undefined);
    });

    this.dom.btnFactOpenDrawer.addEventListener('click', () => {
      const q = this.dom.factAskInput.value.trim();
      this._openGeminiDrawer(q.length > 0 ? q : undefined);
    });

    this.dom.btnGeminiFont11.addEventListener('click', () => {
      this._setGeminiFontSize(11);
    });

    this.dom.btnGeminiFont12.addEventListener('click', () => {
      this._setGeminiFontSize(12);
    });

    this.dom.btnExpandGemini.addEventListener('click', () => {
      this._setGeminiExpanded(!this.geminiExpanded);
    });

    this.dom.btnCloseGemini.addEventListener('click', () => {
      this._closeGeminiDrawer(true);
    });

    this.dom.geminiChatForm.addEventListener('submit', (e: SubmitEvent) => {
      e.preventDefault();
      const q = this.dom.geminiChatInput.value.trim();
      if (q.length > 0) {
        this.dom.geminiChatInput.value = '';
        void this._sendGeminiQuestion(q);
      }
    });

    this.canvas.addEventListener('mousemove', (e: MouseEvent) => {
      const rect = this.canvas.getBoundingClientRect();
      const hit = this._hitTestCanvas(e.clientX - rect.left, e.clientY - rect.top);
      const prevHover = this.state.hoveredTarget;
      const prevLatched = this.heroInspectLatched;
      this.state.hoveredTarget = hit;
      if (hit?.kind === 'hero') {
        this.lastHeroHoverMs = performance.now();
        const canHoverInspect =
          this.started &&
          this.state.xrayMode &&
          this.state.phase !== 'IDLE' &&
          this.state.phase !== 'COMPLETE' &&
          this.dom.guideOverlay.classList.contains('hidden');
        if (canHoverInspect) {
          if (!this.paused) {
            this.pausedByHeroHover = true;
            this._setPaused(true);
          }
          this.heroInspectLatched = true;
        }
      } else {
        if (this.pausedByHeroHover && !this.pausedByFactPopup && !this.pausedByGeminiDrawer) {
          this.pausedByHeroHover = false;
          this.heroInspectLatched = false;
          this._setPaused(false);
        } else if (hit !== null) {
          this.heroInspectLatched = false;
        }
      }
      if (!sameHoveredTarget(prevHover, hit) || prevLatched !== this.heroInspectLatched) {
        this._markDirty(false);
      }
      this.canvas.classList.toggle('can-click', hit !== null);
    });

    this.canvas.addEventListener('mouseleave', () => {
      const hadHover = this.state.hoveredTarget !== null || this.heroInspectLatched;
      this.state.hoveredTarget = null;
      if (this.pausedByHeroHover && !this.pausedByFactPopup && !this.pausedByGeminiDrawer) {
        this.pausedByHeroHover = false;
        this.heroInspectLatched = false;
        this._setPaused(false);
      }
      if (hadHover) {
        this._markDirty(false);
      }
      this.canvas.classList.remove('can-click');
    });

    this.canvas.addEventListener('click', (e: MouseEvent) => {
      const rect = this.canvas.getBoundingClientRect();
      this._handleCanvasClick(e.clientX - rect.left, e.clientY - rect.top);
    });

    window.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (!this.dom.shortcutsPopover.classList.contains('hidden')) {
          this._setShortcutsOpen(false);
        } else if (!this.dom.guideOverlay.classList.contains('hidden')) {
          this.dom.btnCloseGuide.click();
        } else if (
          !this.dom.completeOverlay.classList.contains('hidden') ||
          !this.dom.welcomeOverlay.classList.contains('hidden')
        ) {
          this._closeExperienceModals();
        } else if (!this.dom.geminiDrawer.classList.contains('hidden')) {
          this._closeGeminiDrawer(true);
        } else if (!this.dom.factPopup.classList.contains('hidden')) {
          this._closeFactPopup();
        } else if (this.cinemaMode) {
          this._setCinemaMode(false);
        }
        return;
      }

      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      const key = e.key.toLowerCase();

      if (e.code === 'Space') {
        if (!this.started) return;
        e.preventDefault();
        this.dom.btnPlayPause.click();
      } else if (key === 's') {
        this.dom.btnSpeed.click();
      } else if (key === 'x') {
        this.dom.btnXray.click();
      } else if (key === 'm') {
        this.dom.btnSound.click();
      } else if (key === 'n') {
        this.dom.btnNarrator.click();
      } else if (key === 'g') {
        if (this.dom.guideOverlay.classList.contains('hidden')) {
          this.dom.btnGuide.click();
        } else {
          this.dom.btnCloseGuide.click();
        }
      } else if (key === 'r') {
        this.dom.btnNewDive.click();
      } else if (key === 'e') {
        this.audio.init();
        const epOrder: readonly RareEpisodeId[] = ['brinicle', 'hydrothermal', 'whalefall'];
        const curIdx = this.state.episode ? epOrder.indexOf(this.state.episode.kind) : -1;
        const nextEp: RareEpisodeId = epOrder[(curIdx + 1) % epOrder.length];
        this.selectedEpisode = nextEp;
        this._setExperienceTab('episodes');
        this._closeExperienceModals();
        this.started = true;
        this.startNewTrip(nextEp);
      } else if (key === 'd') {
        const order: readonly DiverSpecies[] = ['whale', 'seal', 'weddell', 'narwhal'];
        const nextDiver = order[(order.indexOf(this.state.diver) + 1) % order.length];
        this._switchDiver(nextDiver);
      } else if (key === 'h') {
        if (!this.started) return;
        this._setShortcutsOpen(false);
        this._setCinemaMode(!this.cinemaMode);
      } else if (e.key === '?') {
        const isHidden = this.dom.shortcutsPopover.classList.contains('hidden');
        this._setShortcutsOpen(isHidden);
      }
    });
  }

  /** Switches the active polar diver species, dismisses onboarding modals, and launches a fresh trip. */
  private _switchDiver(nextDiver: DiverSpecies): void {
    this.audio.init();
    this.selectedDiver = nextDiver;
    this._applyDiverUI(nextDiver);
    this._closeExperienceModals();
    this.started = true;
    this.startNewTrip('random');
  }

  /** Toggles the keyboard shortcuts popover and synchronizes its `aria-expanded` attribute. */
  private _setShortcutsOpen(open: boolean): void {
    this.dom.shortcutsPopover.classList.toggle('hidden', !open);
    this.dom.btnShortcuts.classList.toggle('active-toggle', open);
    this.dom.btnShortcuts.setAttribute('aria-expanded', String(open));
  }

  /** Toggles distraction-free Cinema Mode (hiding HUD panels while leaving the live canvas interactive). */
  private _setCinemaMode(enabled: boolean): void {
    this.cinemaMode = enabled;
    this.dom.appRoot.classList.toggle('cinema-mode', enabled);
    this.dom.btnCinema.classList.toggle('active-toggle', enabled);
    this.dom.btnCinema.setAttribute('aria-pressed', String(enabled));
  }

  /** Switches the onboarding/complete modal tab between Polar Divers and Rare Science Episodes. */
  private _setExperienceTab(exp: 'divers' | 'episodes'): void {
    this.activeExperience = exp;
    document.querySelectorAll<HTMLButtonElement>('.exp-tab').forEach((tab) => {
      const isActive = tab.dataset.exp === exp;
      tab.classList.toggle('active', isActive);
      tab.setAttribute('aria-selected', String(isActive));
    });
    document.querySelectorAll<HTMLElement>('.exp-panel').forEach((panel) => {
      panel.classList.toggle('hidden', panel.dataset.expPanel !== exp);
    });
    this._syncLaunchCta();
  }

  /** Updates the primary launch button label, icon, and accent style to match the selected mode or episode. */
  private _syncLaunchCta(): void {
    if (this.activeExperience === 'episodes') {
      const meta = EPISODE_CATALOG[this.selectedEpisode];
      const epLabel = `Watch ${meta.shortTitle} Episode`;
      const epIcon = iconHtml('play');

      this.dom.btnStartAdventure.innerHTML = `<span>${epLabel}</span>${epIcon}`;
      this.dom.btnStartAdventure.classList.remove('sleep-cta');
      this.dom.btnStartAdventure.classList.add('episode-cta');

      this.dom.btnDiveAgain.innerHTML = `<span>${epLabel}</span>${epIcon}`;
      this.dom.btnDiveAgain.classList.remove('sleep-cta');
      this.dom.btnDiveAgain.classList.add('episode-cta');
      return;
    }

    const isSleep = this.selectedMode === 'sleep';
    const isRandom = this.selectedMode === 'random';

    const startLabel = isSleep
      ? 'Begin Sleep Dive'
      : isRandom
        ? 'Begin Ocean Adventure'
        : 'Begin Foraging Dive';
    const againLabel = isSleep ? 'Begin Sleep Dive' : 'Dive Again';
    const ctaIcon = iconHtml(isSleep ? 'moon' : 'play');

    this.dom.btnStartAdventure.innerHTML = `<span>${startLabel}</span>${ctaIcon}`;
    this.dom.btnStartAdventure.classList.toggle('sleep-cta', isSleep);
    this.dom.btnStartAdventure.classList.remove('episode-cta');

    this.dom.btnDiveAgain.innerHTML = `<span>${againLabel}</span>${ctaIcon}`;
    this.dom.btnDiveAgain.classList.toggle('sleep-cta', isSleep);
    this.dom.btnDiveAgain.classList.remove('episode-cta');
  }

  /** Updates the X-Ray toggle button icon and label (`X-Ray` vs. `Exterior`). */
  private _refreshXrayButtonLabel(): void {
    if (this.state.xrayMode) {
      this.dom.xrayIcon.innerHTML = iconHtml('scan');
      this.dom.xrayLabel.textContent = 'X-Ray';
    } else {
      this.dom.xrayIcon.innerHTML = diverSilhouetteSvg(this.state.diver, 'diver-svg-xs');
      this.dom.xrayLabel.textContent = this.state.diver === 'seal' ? 'Exterior' : 'Exterior';
    }
  }

  /** Synchronizes all diver cards, top-bar brand subtitle, depth ruler marker, and mode depth labels for `diver`. */
  private _applyDiverUI(diver: DiverSpecies): void {
    const isSeal = diver === 'seal';
    const isWeddell = diver === 'weddell';
    const isNarwhal = diver === 'narwhal';
    document.querySelectorAll<HTMLButtonElement>('.diver-btn').forEach((b) => {
      const isSelected = b.dataset.diver === diver;
      b.classList.toggle('active', isSelected);
      b.setAttribute('aria-pressed', String(isSelected));
    });
    document.querySelectorAll<HTMLButtonElement>('.diver-seg-btn').forEach((b) => {
      const isSelected = b.dataset.diver === diver;
      b.classList.toggle('active', isSelected);
      b.setAttribute('aria-pressed', String(isSelected));
    });
    document.querySelectorAll<HTMLButtonElement>('.mode-typical').forEach((b) => {
      b.textContent = isNarwhal
        ? 'Arctic Under-Ice (120–920m)'
        : isWeddell
          ? 'Under-Ice Hunt (120–460m)'
          : isSeal
            ? 'Typical Hunt (400–1000m)'
            : 'Typical Dive (500–1000m)';
    });
    document.querySelectorAll<HTMLButtonElement>('.mode-deep').forEach((b) => {
      b.textContent = isNarwhal
        ? 'Baffin Bay Deep (1100–1800m)'
        : isWeddell
          ? 'Ice-Shelf Record (500–723m)'
          : isSeal
            ? 'Deep Record (1200–2388m)'
            : 'Colossal Squid (1050–2150m)';
    });
    document.querySelectorAll<HTMLButtonElement>('.mode-sleep').forEach((b) => {
      b.textContent = isNarwhal
        ? 'Half-Brain Nap (~10m)'
        : isWeddell
          ? 'Breathing-Hole Nap (~6m)'
          : isSeal
            ? 'Sleep Spiral (~300m)'
            : 'Logging Sleep (~15m)';
    });

    this.dom.brandIcon.innerHTML = diverSilhouetteSvg(diver, 'diver-svg-brand');
    this.dom.brandTitle.textContent = 'DeepForagers';
    this.dom.brandSubtitle.textContent = isNarwhal
      ? 'Arctic Narwhal • Baffin Bay Pack Ice'
      : isWeddell
        ? 'Weddell Seal • Antarctic Fast Ice'
        : isSeal
          ? 'Southern Elephant Seal • Southern Ocean'
          : 'Bull Sperm Whale • Southern Ocean';
    this.dom.whaleMarker.innerHTML = diverSilhouetteSvg(diver, 'diver-svg-marker');
    this.dom.labelSense.innerHTML = isNarwhal
      ? `${iconHtml('sonar', 'icon-2xs')} Laser Sonar`
      : isWeddell
        ? `${iconHtml('sonar', 'icon-2xs')} Acoustics`
        : isSeal
          ? `${iconHtml('whiskers', 'icon-2xs')} Whiskers`
          : `${iconHtml('sonar', 'icon-2xs')} Sonar`;
    this.dom.factInteractionLabel.textContent = isNarwhal
      ? 'Narwhal Interaction:'
      : isWeddell
        ? 'Weddell Seal Interaction:'
        : isSeal
          ? 'Elephant Seal Interaction:'
          : 'Sperm Whale Interaction:';
    this._refreshXrayButtonLabel();
  }

  /** Pauses or resumes the simulation loop and halts active voiceover narration when paused. */
  private _setPaused(flag: boolean): void {
    this.paused = flag;
    if (flag) {
      this.narrator.stop();
      if (
        this.state.xrayMode &&
        (this.state.hoveredTarget?.kind === 'hero' ||
          performance.now() - this.lastHeroHoverMs <= 2500)
      ) {
        this.heroInspectLatched = true;
      }
    } else {
      this.heroInspectLatched = false;
      this.pausedByHeroHover = false;
    }
    this.dom.playPauseIcon.innerHTML = iconHtml(flag ? 'play' : 'pause');
    this.dom.playPauseLabel.textContent = flag ? 'Play' : 'Pause';
    this._markDirty(true);
  }

  /** Dispatches a documentary voiceover cue through `DocumentaryNarrator` respecting pause and speed gates. */
  private _narrate(cueId: NarrationCueId): void {
    this.narrator.speak(cueId, this.paused, this.speedMultiplier);
  }

  // ==================== TRIP & RARE EPISODE LIFECYCLE ====================

  /** Resets simulation state, plans a multi-stop foraging bout, sleep dive, or rare episode, and launches the trip. */
  public startNewTrip(mode: DiveMode = 'random'): void {
    this._clearBrandCompleteGlow();
    this.tripNumber += 1;
    this.clickTrail.clear();
    this.pendingCodaEvents = [];
    this.heroInspectLatched = false;
    this.state.heroInspectZoom = 1;
    this.pausedByFactPopup = false;
    this.pausedByGeminiDrawer = false;
    this.pausedByHeroHover = false;
    this._closeGeminiDrawer(false);
    this._setPaused(false);
    this.narrator.resetTrip();
    this.dom.factPopup.classList.add('hidden');
    if (!this.hasInspectedCreature && !this.hintDismissed) {
      this.dom.discoverHint.classList.remove('hidden');
    }

    let effectiveMode: DiveMode = mode;
    let triggeredSurprise = false;
    if (effectiveMode === 'random') {
      const rare = maybePickRareEpisode(this.selectedDiver);
      if (rare) {
        effectiveMode = rare;
        triggeredSurprise = true;
      }
    }
    if (effectiveMode === 'brinicle' || effectiveMode === 'hydrothermal' || effectiveMode === 'whalefall') {
      this._startEpisodeTrip(effectiveMode, triggeredSurprise);
      return;
    }

    const diver = this.selectedDiver;
    const isSeal = diver === 'seal';
    const isWeddell = diver === 'weddell';
    const isNarwhal = diver === 'narwhal';
    const { preyData, depth, stops, isSleepDive, sleepDepth } = pickRandomTrip(effectiveMode, diver);
    const s = this.state;

    this.tripMaxProgressPct = 0;
    s.episode = null;
    s.diver = diver;
    this._applyDiverUI(diver);

    const firstStop = stops[0];
    const activePrey = firstStop ? firstStop.preyData : preyData;
    const activeDepth = firstStop ? firstStop.depth : depth;
    const activeHuntDuration = firstStop ? firstStop.huntDuration : computeHuntDuration();

    s.foragingStops = stops;
    s.currentStopIndex = 0;
    s.caughtPreyThisTrip = [];
    s.diveTraceDepths = [0];
    s.hoveredTarget = null;
    this.traceSampleTimer = 0;
    this.heroVx = 0;
    this.heroVDepth = 0;
    this.canvas.classList.remove('can-click');
    s.repositionWaypoint = null;
    s.targetPreyData = activePrey;
    s.targetDepth = activeDepth;
    s.maxDepthReached = isSleepDive ? sleepDepth : Math.max(depth, ...stops.map((st) => st.depth));
    s.seafloorDepth = !isSleepDive && activePrey.habitat === 'benthic' ? activeDepth + 14 : null;
    s.bathymetry = s.seafloorDepth !== null ? [{ x: 0, depth: s.seafloorDepth }] : null;
    s.huntDuration = activeHuntDuration;
    s.huntDir = 1;
    s.diveElapsedMinutes = 0;
    const whaleCalmSleepStart = isSleepDive && s.diver === 'whale';
    s.isSleepDive = isSleepDive;
    s.sleepDepth = sleepDepth;
    s.phase = whaleCalmSleepStart || isWeddell || isNarwhal ? 'BREATHING' : 'BREACHING';
    s.phaseTimer = 0;
    s.cameraX = 0;
    s.cameraDepth = 0;
    s.triggeredMilestones = new Set();
    s.spottedThisTrip = new Set();
    s.breathCount = 0;
    s.breachSplashed = false;
    s.secondRecoverySpout = false;
    s.sonarTimer = 0;
    s.sonarWaves = [];
    s.particles = [];
    s.popups = [];

    s.whale = {
      x: whaleCalmSleepStart || isWeddell || isNarwhal ? this.renderer.width * 0.5 : this.renderer.width * 0.45,
      depth: isNarwhal ? 2.8 : isWeddell ? 2.4 : whaleCalmSleepStart ? 1.6 : (isSeal ? 3.5 : 8),
      angle: isNarwhal ? -0.15 : isWeddell ? -0.25 : whaleCalmSleepStart ? 0 : (isSeal ? -0.35 : -0.6),
      facing: 1,
      scale: isNarwhal ? 1.0 : isWeddell ? 0.94 : isSeal ? 0.96 : 1.08,
      swimFreq: isNarwhal || isWeddell || whaleCalmSleepStart ? 2.2 : (isSeal ? 5.2 : 4.5),
      swimPhase: 0,
      glideFactor: 0,
      flukeEffortPct: 100,
      jawOpen: 0,
      upsideDown: false,
      spermacetiCool: 0,
      vasoconstriction: 0,
      whiskerGlow: 0,
      spleenContraction: 0,
      trillGlow: 0,
      tuskPulse: 0.35,
      sleepHemisphere: 'left',
      lungVolume: isWeddell ? 0.85 : isSeal ? 0.9 : 1.0,
      heartPhase: 0,
      sonarFlash: 0,
      oxygen: isNarwhal ? 82 : isWeddell ? 80 : whaleCalmSleepStart ? 82 : (isSeal ? 70 : 64),
      bpm: isNarwhal ? 60 : isWeddell ? 74 : isSeal ? 98 : 58,
    };
    s.sonarLabel = isNarwhal ? 'Ice Lead Scan' : isWeddell ? 'Ice Vision' : isSeal ? 'Eyes & Whiskers' : 'Quiet';

    s.prey = {
      data: activePrey,
      x: this.renderer.width * 0.7,
      depth: activeDepth,
      facing: 1,
      visible: false,
      caught: false,
      tugTimer: 0,
      inked: false,
      mantleExpand: 0.5,
      lastJetBurst: false,
    };

    const maxWildlifeDepth = isSleepDive
      ? Math.max(sleepDepth + 80, 400)
      : Math.max(depth, ...stops.map((st) => st.depth));
    const anyBenthicStop = stops.find((st) => st.preyData.habitat === 'benthic');
    const wildlifeSeafloor =
      s.seafloorDepth ?? (anyBenthicStop ? anyBenthicStop.depth + 14 : null);
    s.creatures = this._spawnWildlife(maxWildlifeDepth, wildlifeSeafloor);

    this._syncMissionHUD();

    if (isNarwhal) {
      this._setStory(
        '🦄',
        'ARCTIC PACK-ICE LEAD • 0M',
        'Meet the Arctic Narwhal beneath the Northern Lights!',
        'Beneath the emerald Aurora Borealis of Baffin Bay, our dorsal-finless Narwhal breathes through a narrow winter ice lead—his 3-meter sensory tusk sampling the frigid water before a steep deep dive!'
      );
    } else if (isWeddell) {
      this._setStory(
        '❄️',
        'FAST-ICE BREATHING HOLE • 0M',
        'Meet the Under-Ice Weddell Seal!',
        'Living farther south than any other mammal, our Weddell seal saws open this glowing turquoise breathing hole with his upper canine teeth—loading his spleen with oxygen-rich red blood cells before slipping beneath the ice!'
      );
    } else if (isSeal) {
      this._setStory(
        '🦭',
        'SURFACE PORPOISING • 0M',
        'Meet the Mighty Bull Elephant Seal!',
        'Over 4.5 meters long and 3 tons! Our bull Southern Elephant Seal performs a low surface porpoising arc through the icy Antarctic chop before taking fast breaths to load oxygen into his blood!'
      );
    } else if (isSleepDive) {
      this._setStory(
        '💨',
        'CALM SURFACE LOGGING • 0M',
        'Gathering Quietly With the Pod',
        'No giant airborne breach before a nap! Our bull sperm whale rests peacefully at the icy surface, taking calm breaths as pod companions drift beneath the waves.'
      );
    } else {
      this._setStory(
        '🌊',
        'SURFACE BREACHING • 0M',
        'SPLASH! A Mighty Antarctic Breach!',
        'Our 17-meter bull sperm whale leaps out of the freezing Southern Ocean! Breaching shakes off itchy barnacles and sends booming splashes across the icy waves.'
      );
    }
    if (!whaleCalmSleepStart) {
      this.audio.playSplash();
    }
    const launchCue: NarrationCueId = isNarwhal
      ? 'launch_narwhal'
      : isWeddell
        ? 'launch_weddell'
        : isSeal
          ? 'launch_seal'
          : 'launch_whale';
    this._narrate(launchCue);
    this.tripMaxProgressPct = 0;
    this._syncEpisodeProgressBar();
    this._markDirty(true);
  }

  /** Initializes a dedicated 4-chapter Rare Ocean Episode (`brinicle`, `hydrothermal`, or `whalefall`). */
  private _startEpisodeTrip(episodeId: RareEpisodeId, isSurprise = false): void {
    this._clearBrandCompleteGlow();
    const s = this.state;
    this.clickTrail.clear();
    this.pendingCodaEvents = [];
    this.heroInspectLatched = false;
    this.pausedByHeroHover = false;
    s.heroInspectZoom = 1;
    const diver: DiverSpecies =
      episodeId === 'brinicle'
        ? 'weddell'
        : this.selectedDiver === 'whale' || this.selectedDiver === 'seal'
          ? this.selectedDiver
          : 'seal';

    this.selectedDiver = diver;
    s.diver = diver;
    this._applyDiverUI(diver);

    this.traceSampleTimer = 0;
    this.episodeAudioTimer = 0;
    this.tripMaxProgressPct = 0;
    this.heroVx = 0;
    this.heroVDepth = 0;
    s.hoveredTarget = null;
    this.canvas.classList.remove('can-click');

    s.foragingStops = [];
    s.bathymetry = null;
    s.currentStopIndex = 0;
    s.caughtPreyThisTrip = [];
    s.repositionWaypoint = null;
    s.isSleepDive = false;
    s.sleepDepth = 0;
    s.prey = null;
    s.triggeredMilestones = new Set();
    s.spottedThisTrip = new Set();
    s.diveElapsedMinutes = 0;
    s.sonarWaves = [];
    s.particles = [];
    s.popups = [];
    s.cameraX = 0;
    s.phase = 'DESCENDING';
    s.phaseTimer = 0;

    const anchorX = Math.max(260, this.renderer.width * 0.56);

    if (episodeId === 'brinicle') {
      s.seafloorDepth = 85;
      s.targetDepth = 85;
      s.maxDepthReached = 85;
      s.episode = createBrinicleEpisodeState(anchorX, 85);
      s.diveTraceDepths = [6];
      s.cameraDepth = 36;
      s.whale = {
        x: anchorX - 185,
        depth: 10,
        angle: 0.22,
        facing: 1,
        scale: 0.94,
        swimFreq: 3.4,
        swimPhase: 0,
        glideFactor: 0,
        flukeEffortPct: 100,
        jawOpen: 0,
        upsideDown: false,
        spermacetiCool: 0,
        vasoconstriction: 0,
        whiskerGlow: 0,
        spleenContraction: 0,
        trillGlow: 0,
        tuskPulse: 0,
        lungVolume: 0.48,
        heartPhase: 0,
        sonarFlash: 0,
        oxygen: 96,
        bpm: 48,
      };
      s.creatures = this._spawnEpisodeWildlife('brinicle', anchorX);
      s.sonarLabel = 'Ice Vision';
      this.audio.playSplash();
    } else if (episodeId === 'whalefall') {
      s.seafloorDepth = 2200;
      s.targetDepth = 2200;
      s.maxDepthReached = 2200;
      s.episode = createWhaleFallEpisodeState(anchorX, 2200);
      s.diveTraceDepths = [6];
      s.cameraDepth = 12;
      s.whale = {
        x: anchorX - 240,
        depth: 18,
        angle: 0.05,
        facing: 1,
        scale: 1.02,
        swimFreq: 2.2,
        swimPhase: 0,
        glideFactor: 0,
        flukeEffortPct: 100,
        jawOpen: 0,
        upsideDown: false,
        spermacetiCool: 0.1,
        vasoconstriction: 0,
        whiskerGlow: 0,
        lungVolume: 0.9,
        heartPhase: 0,
        sonarFlash: 0,
        oxygen: 96,
        bpm: 48,
      };
      s.creatures = this._spawnEpisodeWildlife('whalefall', anchorX);
      s.sonarLabel = 'Pod Vigil';
      this.audio.playSplash();
    } else {
      s.seafloorDepth = 2400;
      s.targetDepth = 2400;
      s.maxDepthReached = 2400;
      s.episode = createHydrothermalEpisodeState(anchorX, 2400);
      s.diveTraceDepths = [1800, 2240];
      s.cameraDepth = 2320;
      s.whale = {
        x: anchorX - 245,
        depth: 2240,
        angle: 0.55,
        facing: 1,
        scale: diver === 'seal' ? 0.96 : 1.08,
        swimFreq: diver === 'seal' ? 3.8 : 3.2,
        swimPhase: 0,
        glideFactor: 0,
        flukeEffortPct: 100,
        jawOpen: 0,
        upsideDown: false,
        spermacetiCool: diver === 'whale' ? 0.9 : 0,
        vasoconstriction: diver === 'seal' ? 0.95 : 0,
        whiskerGlow: diver === 'seal' ? 0.7 : 0,
        lungVolume: 0.14,
        heartPhase: 0,
        sonarFlash: 0,
        oxygen: 78,
        bpm: diver === 'seal' ? 9 : 14,
      };
      s.creatures = this._spawnEpisodeWildlife('hydrothermal', anchorX);
      s.sonarLabel = 'No Boil (241 atm)';
      this.audio.playVentRumble();
    }

    if (isSurprise) {
      this._addPopup(
        anchorX,
        episodeId === 'brinicle' ? 28 : episodeId === 'whalefall' ? 16 : 2310,
        '✨ RARE OCEAN DISCOVERY!',
        '#ffd166'
      );
    }

    this._syncMissionHUD();
    this._syncEpisodeProgressBar();
    this._announceEpisodeChapter(0);
    this._markDirty(true);
  }

  /** Populates the specialized wildlife cast for a Rare Ocean Episode anchored around `anchorX`. */
  private _spawnEpisodeWildlife(episodeId: RareEpisodeId, anchorX: number): CreatureInstance[] {
    const creatures: CreatureInstance[] = [];
    const byId = new Map(WILDLIFE_CATALOG.map((w) => [w.id, w]));

    const pushItem = (
      id: string,
      x: number,
      depth: number,
      vx: number
    ): void => {
      const data = byId.get(id);
      if (!data) return;
      creatures.push({
        data,
        x,
        depth,
        vx,
        vy: 0,
        phase: Math.random() * Math.PI * 2,
        interacted: false,
        flashTimer: 0,
        baseSpeed: Math.abs(vx),
        yieldFactor: 1,
        evadeSide: 0,
        evadeUrgency: 0,
        visualPitch: 0,
        frozenProgress: 0,
      });
    };

    if (episodeId === 'brinicle') {
      // Benthic sea stars & urchins scattered across the shallow 85m continental shelf
      pushItem('antarctic_sea_star', anchorX - 155, 83, 5);
      pushItem('antarctic_sea_star', anchorX + 135, 83, -5);
      pushItem('antarctic_sea_star', anchorX - 68, 83, 4);
      pushItem('antarctic_sea_urchin', anchorX + 82, 83, -4);
      pushItem('antarctic_sea_urchin', anchorX - 210, 83, 3.5);
      pushItem('antarctic_sea_urchin', anchorX + 205, 83, -3.5);
      // Fast swimmers gliding clear around the freezing brine column
      pushItem('icefish', anchorX - 120, 42, 74);
      pushItem('icefish', anchorX + 140, 56, -68);
      pushItem('penguin', anchorX + 190, 26, -110);
      pushItem('krill', anchorX - 170, 30, 32);
    } else if (episodeId === 'whalefall') {
      // Abyssal whale-fall ecosystem waiting along the 2,200 m seafloor
      pushItem('sleeper_shark', anchorX + 240, 2145, -34);
      pushItem('hagfish', anchorX - 145, 2192, 26);
      pushItem('hagfish', anchorX + 138, 2194, -24);
      pushItem('rattail_fish', anchorX - 180, 2158, 42);
      pushItem('rattail_fish', anchorX + 195, 2166, -38);
      pushItem('giant_isopod', anchorX - 108, 2198, 12);
      pushItem('giant_isopod', anchorX + 115, 2198, -12);
      pushItem('osedax_worm', anchorX - 24, 2193, 2);
      pushItem('osedax_worm', anchorX + 34, 2193, -2);
      pushItem('vent_octopus', anchorX + 175, 2188, -22);
    } else {
      // Fluffy Yeti Crab terraces warming around the 2,400m Black Smoker rift
      for (const [dx, depth, vx] of [
        [-152, 2394, 5],
        [-78, 2388, -6],
        [-58, 2376, 4],
        [72, 2384, -5],
        [152, 2394, 6],
      ] as const) {
        pushItem('yeti_crab', anchorX + dx, depth, vx);
      }
      pushItem('vent_octopus', anchorX - 195, 2368, 38);
      pushItem('vent_octopus', anchorX + 185, 2380, -34);
      pushItem('vent_shrimp', anchorX - 110, 2350, 52);
      pushItem('vent_shrimp', anchorX + 108, 2358, -48);
      pushItem('dumbo', anchorX + 225, 2328, -32);
    }
    return creatures;
  }

  /** Triggers chapter-specific story cards, voiceover narration, SFX, and callout popups for the active episode. */
  private _announceEpisodeChapter(chapter: 0 | 1 | 2 | 3): void {
    const ep = this.state.episode;
    if (!ep || ep.lastChapterAnnounced === chapter) return;
    ep.lastChapterAnnounced = chapter;

    const epCue: NarrationCueId = `${ep.kind}_ch${chapter}` as NarrationCueId;
    this._narrate(epCue);

    if (ep.kind === 'brinicle') {
      if (chapter === 0) {
        this._setStory(
          '🧊',
          'BRINICLE CH 1/4 • SALTY BRINE REJECTION',
          'Super-Cold -6.2°C Brine Squeezes Out of Freezing Ice!',
          'When polar air at -22°C freezes the sea surface, pure ice crystals push out all salt! The concentrated salty water stays liquid past -6°C—just like salt melting winter roads—and sinks heavily downward.'
        );
      } else if (chapter === 1) {
        this.audio.playIceCrack();
        this._setStory(
          '❄️',
          'BRINICLE CH 2/4 • HOLLOW ICE CHIMNEY GROWS',
          'Flash-Freezing a Crystal Icicle Under the Sea!',
          'As dense -6.2°C liquid brine plunges down the water column, it freezes surrounding -1.9°C seawater around its edges into a fragile hollow ice chimney—while agile icefish peel sideways out of its path!'
        );
      } else if (chapter === 2) {
        this.audio.playIceCrack();
        this.audio.playFrostShimmer();
        this._emitSparkles(ep.anchorX, ep.shelfDepth - 2, '#74f2ff', 24);
        this._addPopup(ep.anchorX, ep.shelfDepth - 14, 'SEABED TOUCHDOWN! 🧊', '#74f2ff');
        this._setStory(
          '⚡',
          'BRINICLE CH 3/4 • SEABED FROST RIVER!',
          'The Icicle Hits the Seafloor at 85 Meters!',
          'Because sinking brine is denser than seawater, it hugs the rocky bottom and spreads outward like an icy fog—creating an underwater "icicle of death" frost web across the shelf!'
        );
      } else {
        this.audio.playFrostShimmer();
        this._setStory(
          '⭐',
          'BRINICLE CH 4/4 • FROST WEB & SCIENCE HOOK',
          'Freezing-Point Depression in Real Polar Oceans!',
          'Slow benthic sea stars and urchins caught inside the frost web become coated in crystalline ice halos, while our swift Weddell Seal and swimming fish glide cleanly above it!'
        );
      }
    } else if (ep.kind === 'whalefall') {
      if (chapter === 0) {
        this._setStory(
          '🐋',
          'WHALE FALL CH 1/4 • SURFACE POD VIGIL (DAY 1)',
          'Caring Pod Mates Prop Up a Weakened Elder for a Final Breath',
          'In real polar oceans, Sperm Whales—alongside Orcas and Pilot Whales—exhibit epimeletic ("caregiving") behavior—gently supporting a failing pod member at the surface before letting it slip peacefully toward the abyss.'
        );
      } else if (chapter === 1) {
        this.audio.playVentRumble();
        this._addPopup(ep.anchorX, ep.seafloorDepth - 28, 'WEEKS 1–6 • 2,000 YEARS OF FOOD! 🦈', '#fbcfe8');
        this._setStory(
          '🦈',
          'WHALE FALL CH 2/4 • MOBILE SCAVENGERS (WEEKS 1–6)',
          'One Giant Delivers 2,000 Years of Food to the Barren Abyss!',
          'Resting at 2,200 m (221 atm), scent ribbons drift down-current—drawing Sleeper Sharks, knot-tying Hagfish, Rattail Fish, and Giant Deep-Sea Isopods across miles of pitch-black seabed!'
        );
      } else if (chapter === 2) {
        this.audio.playMineralShimmer();
        this._emitSparkles(ep.anchorX, ep.seafloorDepth - 10, '#f43f5e', 20);
        this._addPopup(ep.anchorX, ep.seafloorDepth - 30, 'MONTHS 2–12 • OSEDAX BONE-EATERS! 🌺', '#fda4af');
        this._setStory(
          '🌺',
          'WHALE FALL CH 3/4 • BONE-EATER BLOOM (MONTHS 2–12)',
          'Crimson "Zombie Worms" Eat Solid Bone Without a Mouth!',
          'Once the articulated ivory skeleton is bare, feathery red Osedax worms sprout across the ribs and spine—sending acid-secreting green roots and symbiotic bacteria deep into bone lipids!'
        );
      } else {
        this.audio.playMineralShimmer();
        this._emitSparkles(ep.anchorX, ep.seafloorDepth - 12, '#fde047', 22);
        this._addPopup(ep.anchorX, ep.seafloorDepth - 32, 'YEAR 5+ • SULFOPHILIC REEF! ✨', '#fef08a');
        this._setStory(
          '✨',
          'WHALE FALL CH 4/4 • SULFOPHILIC REEF (YEARS 2–5+)',
          'A Glowing Chemosynthetic Deep-Sea City for 50+ Years!',
          'Five years later, anaerobic bacteria convert deep bone marrow into hydrogen sulfide—powering glowing golden-white mats, deep-sea clams, crabs, and octopuses with zero sunlight!'
        );
      }
    } else {
      if (chapter === 0) {
        this._setStory(
          '🌋',
          'HYDROTHERMAL CH 1/4 • 2,400M RIFT DESCENT',
          'Plunging to Antarctica’s Volcanic East Scotia Ridge!',
          'In total pitch blackness at 2,400 m (241 atm weight!), deep-diving Elephant Seals and Sperm Whales pass superheated cracks in the Earth’s crust oozing mineral-rich warmth into 1.1°C water.'
        );
      } else if (chapter === 1) {
        this.audio.playVentRumble();
        this._addPopup(ep.anchorX, ep.seafloorDepth - 48, '380°C • Too High-Pressure to Boil! 🌋', '#f5b942');
        this._setStory(
          '🔥',
          'HYDROTHERMAL CH 2/4 • 380°C NO-BOIL SMOKER!',
          'Water at 380°C That Never Boils Under 241 atm Pressure!',
          'Crushing 241-atmosphere ocean pressure raises water’s critical point so high that 380°C black mineral plumes blast out as dense supercritical water—cooling quickly as dark iron-sulfide smoke rises and flattens!'
        );
      } else if (chapter === 2) {
        this.audio.playMineralShimmer();
        this._addPopup(ep.anchorX - 95, ep.seafloorDepth - 14, 'Yeti Crabs Farming Bacteria! 🦀', '#fde68a');
        this._setStory(
          '🦀',
          'HYDROTHERMAL CH 3/4 • FLUFFY YETI CRAB FARM',
          'Dancing Yeti ("Hoff") Crabs Grow Food Right on Their Chests!',
          'Hundreds of fluffy white Yeti Crabs crowd into the ~20°C Goldilocks zone around the chimneys—waving hairy claws in mineral streams to cultivate bacteria using chemical energy instead of sunlight!'
        );
      } else {
        this.audio.playMineralShimmer();
        this._setStory(
          '🪐',
          'HYDROTHERMAL CH 4/4 • EARTH TO EUROPA & ENCELADUS',
          'Life Without Sunlight—A Blueprint for Alien Oceans!',
          'Because hydrothermal vents power thriving oases of Yeti Crabs, Ghost Octopuses, and Heat-Sensing Shrimp with ZERO sunlight, NASA scientists look for similar vents beneath the icy oceans of Europa and Enceladus!'
        );
      }
    }
  }

  /** Refreshes the right-hand Mission Card (trip counter, current target prey or episode stage, and depth pin). */
  private _syncMissionHUD(): void {
    const s = this.state;
    const isSeal = s.diver === 'seal';
    const isWeddell = s.diver === 'weddell';
    const isNarwhal = s.diver === 'narwhal';

    if (s.episode) {
      const ep = s.episode;
      const meta = EPISODE_CATALOG[ep.kind];
      const chNum = ep.chapter + 1;
      this.dom.missionBadge.textContent = `RARE EPISODE • CH ${chNum}/4`;
      this.dom.missionTitle.textContent = meta.title;
      this.dom.missionPreyEmoji.textContent = meta.emoji;
      this.dom.missionPreyLabel.textContent =
        ep.kind === 'brinicle'
          ? 'Plume Physics'
          : ep.kind === 'whalefall'
            ? 'Time-Lapse Stage'
            : 'Vent Physics';
      this.dom.missionPreyName.textContent =
        ep.kind === 'brinicle'
          ? `${ep.brineTempC.toFixed(1)}°C Brine • ${Math.round(ep.brineSalinityPsu)} PSU`
          : ep.kind === 'whalefall'
            ? `${ep.timeLapseLabel}`
            : `${ep.orificeTempC}°C Vent • ${ep.pressureAtm} atm (No Boil)`;
      this.dom.missionCaughtRow.classList.add('hidden');
      const targetD = ep.kind === 'brinicle' ? ep.shelfDepth : ep.seafloorDepth;
      this.dom.targetMarker.style.top = `${Math.min(98, Math.max(4, (targetD / 2400) * 100))}%`;
      this.dom.targetMarkerLabel.innerHTML = iconHtml('sparkles', 'icon-2xs');
      this.dom.targetMarker.title = `${meta.shortTitle} (${targetD} m)`;
      return;
    }

    if (s.isSleepDive) {
      this.dom.missionBadge.textContent = `Trip #${this.tripNumber} • ${isNarwhal ? 'HALF-BRAIN ICE NAP' : isWeddell ? 'UNDER-ICE FLOAT NAP' : isSeal ? 'DRIFT SLEEP DIVE' : 'POD LOGGING NAP'}`;
      this.dom.missionTitle.textContent = isNarwhal
        ? `Half-Brain Rest (${s.sleepDepth}m)`
        : isWeddell
          ? `Breathing-Hole Nap (${s.sleepDepth}m)`
          : isSeal
            ? `Sleep Spiral (${s.sleepDepth}m)`
            : `Vertical Logging (${s.sleepDepth}m)`;
      this.dom.missionPreyEmoji.textContent = '💤';
      this.dom.missionPreyLabel.textContent = 'Sleep Bout';
      this.dom.missionPreyName.textContent = isNarwhal
        ? 'Unihemispheric Ice-Lead Rest'
        : isWeddell
          ? 'Under-Ice Rest (~15 min)'
          : isSeal
            ? 'Restorative Drift Nap (~30 min)'
            : 'Pod Power Nap (~12 min)';
      this.dom.missionCaughtRow.classList.add('hidden');
      this.dom.targetMarker.style.top = `${Math.min(98, Math.max(4, (s.sleepDepth / 2400) * 100))}%`;
      this.dom.targetMarkerLabel.innerHTML = iconHtml('moon', 'icon-2xs');
      return;
    }

    const total = Math.max(1, s.foragingStops.length);
    const stepNum = Math.min(total, s.currentStopIndex + 1);
    const pData = s.targetPreyData;
    const isDeep = s.targetDepth > 1000;

    this.dom.missionBadge.textContent = `Trip #${this.tripNumber} • Hunt ${stepNum} of ${total}`;
    this.dom.missionTitle.textContent = isDeep
      ? `Midnight Hunt (${s.targetDepth}m)`
      : `Foraging to ${s.targetDepth}m`;
    this.dom.missionPreyEmoji.textContent = pData.emoji;
    this.dom.missionPreyLabel.textContent = `Target ${stepNum}/${total}`;
    this.dom.missionPreyName.textContent = pData.name;

    if (s.caughtPreyThisTrip.length > 0) {
      this.dom.missionCaughtRow.classList.remove('hidden');
      this.dom.missionCaughtBadges.textContent = s.caughtPreyThisTrip
        .map((p) => p.emoji)
        .join(' ');
    } else {
      this.dom.missionCaughtRow.classList.add('hidden');
      this.dom.missionCaughtBadges.textContent = '';
    }

    const markerDepth = s.repositionWaypoint !== null ? s.repositionWaypoint : s.targetDepth;
    const markerPct = Math.min(98, Math.max(4, (markerDepth / 2400) * 100));
    this.dom.targetMarker.style.top = `${markerPct}%`;
    if (s.repositionWaypoint !== null) {
      this.dom.targetMarkerLabel.innerHTML = iconHtml('arrowUp', 'icon-2xs');
      this.dom.targetMarker.title = `Shallow Excursion Waypoint (~${s.repositionWaypoint} m)`;
    } else {
      this.dom.targetMarkerLabel.innerHTML = iconHtml('target', 'icon-2xs');
      this.dom.targetMarker.title = `Target Hunting Depth (${s.targetDepth} m)`;
    }
  }

  /** Spawns region-authentic polar ocean neighbors distributed across the planned dive depth range. */
  private _spawnWildlife(maxDiveDepth: number, seafloorDepth: number | null): CreatureInstance[] {
    const creatures: CreatureInstance[] = [];
    const w = this.renderer.width;
    const maxSpawnDepth = Math.max(maxDiveDepth + 60, 1000);
    const activeDiver = this.state.diver;
    const heroStart = getHeroEnvelope(activeDiver, this.state.whale, this.pxPerMeter);

    for (const data of WILDLIFE_CATALOG) {
      if (data.episodeOnly) continue;
      if (!isWildlifeInDiverRegion(data, activeDiver)) continue;
      if (data.kind === 'elephant_seal' && activeDiver === 'seal') continue;
      if (data.kind === 'seal' && activeDiver === 'weddell') continue;
      if (data.kind === 'sea_spider' && seafloorDepth === null) continue;
      if (data.minDepth > maxSpawnDepth) continue;
      const count =
        data.kind === 'orca' || data.kind === 'shark' || data.kind === 'leopard_seal' || data.kind === 'sperm_whale'
          ? 1
          : 2;
      for (let i = 0; i < count; i++) {
        const dMax = Math.min(data.maxDepth, maxSpawnDepth);
        if (dMax <= data.minDepth) continue;
        const pos = findClearSpawnPosition(
          data,
          creatures,
          {
            minX: 120,
            maxX: Math.max(180, w - 120),
            minDepth: data.minDepth,
            maxDepth: dMax,
            seafloorDepth,
            pxPerMeter: this.pxPerMeter,
          },
          heroStart
        );
        const dir = Math.random() < 0.5 ? 1 : -1;
        const speed = data.speed * (0.6 + Math.random() * 0.45);
        creatures.push({
          data,
          x: pos.x,
          depth: pos.depth,
          vx: dir * speed,
          vy: 0,
          phase: Math.random() * Math.PI * 2,
          interacted: false,
          flashTimer: 0,
          baseSpeed: speed,
          yieldFactor: 1,
          evadeSide: 0,
          evadeUrgency: 0,
          visualPitch: 0,
        });
      }
    }
    return creatures;
  }

  /** Updates the bottom Story Narration Dock icon, phase eyebrow, headline, and educational copy. */
  private _setStory(icon: string, phase: string, title: string, text: string): void {
    this.dom.storyIcon.textContent = icon;
    this.dom.storyPhase.textContent = phase;
    this.dom.storyTitle.textContent = title;
    this.dom.storyText.textContent = text;
  }

  /** Spawns a short-lived floating world-space callout badge at `(x, depth)`. */
  private _addPopup(x: number, depth: number, text: string, color = '#38e8ff'): void {
    this.state.popups.push({ x, depth, text, color, life: 2.3 });
  }

  /** Emits a 45°-angled mist plume from the Sperm Whale’s front-left blowhole (or vertical Narwhal spout). */
  private _emitSpout(whale: WhaleState): void {
    const noseX = whale.x + whale.facing * 102;
    const noseDepth = whale.depth - 5;
    for (let i = 0; i < 26; i++) {
      const spread = (Math.random() - 0.5) * 0.55;
      const angle = (whale.facing > 0 ? -Math.PI * 0.34 : -Math.PI * 0.66) + spread;
      const speed = 75 + Math.random() * 115;
      this.state.particles.push({
        x: noseX,
        depth: noseDepth,
        vx: Math.cos(angle) * speed,
        vDepth: (Math.sin(angle) * speed) / this.pxPerMeter,
        r: 4 + Math.random() * 7,
        color: i % 3 === 0 ? '#ffffff' : '#c8f5ff',
        life: 1.1 + Math.random() * 0.6,
        maxLife: 1.7,
        gravity: 28,
        opacity: 0.78,
        glow: false,
      });
    }
    this.audio.playSpout();
  }

  /** Emits warm vapor droplets and exhale bubbles around a surfacing Elephant or Weddell Seal. */
  private _emitSealBreath(seal: WhaleState): void {
    const noseX = seal.x + seal.facing * 76;
    const noseDepth = seal.depth - 2;
    for (let i = 0; i < 12; i++) {
      const spread = (Math.random() - 0.5) * 0.48;
      const angle = (seal.facing > 0 ? -Math.PI * 0.18 : -Math.PI * 0.82) + spread;
      const speed = 36 + Math.random() * 48;
      this.state.particles.push({
        x: noseX,
        depth: noseDepth,
        vx: Math.cos(angle) * speed,
        vDepth: (Math.sin(angle) * speed) / this.pxPerMeter,
        r: 2.2 + Math.random() * 3.5,
        color: i % 2 === 0 ? '#ffffff' : '#dbeafe',
        life: 0.55 + Math.random() * 0.35,
        maxLife: 0.9,
        gravity: 16,
        opacity: 0.72,
        glow: false,
      });
    }
    this.audio.playSpout();
  }

  /** Kicks up drifting seabed silt puffs when benthic prey or skimming divers disturb the ocean floor. */
  private _emitSiltCloud(x: number, floorDepth: number, count = 7): void {
    const exactFloor = computeSeafloorDepthAtX(floorDepth, x, this.pxPerMeter);
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI * (0.15 + Math.random() * 0.7);
      const speed = 18 + Math.random() * 45;
      this.state.particles.push({
        x: x + (Math.random() - 0.5) * 55,
        depth: exactFloor - 1.0,
        vx: Math.cos(angle) * speed,
        vDepth: (Math.sin(angle) * speed) / this.pxPerMeter,
        r: 4 + Math.random() * 7,
        color: i % 2 === 0 ? '#64748b' : '#475569',
        life: 0.8 + Math.random() * 0.6,
        maxLife: 1.4,
        gravity: 12,
        opacity: 0.45,
        glow: false,
      });
    }
  }

  /** Emits white foam droplets and expanding water spray when a diver breaches or dives through `0 m`. */
  private _emitSplash(x: number, depth: number, count = 24): void {
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI * (0.15 + Math.random() * 0.7);
      const speed = 60 + Math.random() * 140;
      this.state.particles.push({
        x: x + (Math.random() - 0.5) * 80,
        depth,
        vx: Math.cos(angle) * speed,
        vDepth: (Math.sin(angle) * speed) / this.pxPerMeter,
        r: 3 + Math.random() * 5,
        color: i % 2 === 0 ? '#ffffff' : '#8ae8ff',
        life: 0.9 + Math.random() * 0.6,
        maxLife: 1.5,
        gravity: 55,
        opacity: 0.9,
        glow: false,
      });
    }
  }

  /** Emits celebratory discovery sparkles when clicking a creature or reaching an episode milestone. */
  private _emitSparkles(x: number, depth: number, color = '#5bf5c8', count = 18): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 25 + Math.random() * 85;
      this.state.particles.push({
        x,
        depth,
        vx: Math.cos(ang) * spd,
        vDepth: (Math.sin(ang) * spd) / this.pxPerMeter,
        r: 2.2 + Math.random() * 3.8,
        color,
        life: 0.9 + Math.random() * 0.7,
        maxLife: 1.6,
        gravity: 0,
        opacity: 0.95,
        glow: true,
      });
    }
  }

  /** Fires a visible acoustic sonar wave from the diver’s head and plays the matching synthesized click/buzz. */
  private _emitSonar(whale: WhaleState, isBuzz = false, proximity = 0): void {
    const frontAngle = whale.facing > 0 ? whale.angle : Math.PI + whale.angle;
    const headX = whale.x + Math.cos(frontAngle) * 105;
    const headDepth = whale.depth + (Math.sin(frontAngle) * 105) / this.pxPerMeter;
    whale.sonarFlash = 1.0;
    this.state.sonarWaves.push({
      x: headX,
      depth: headDepth,
      angle: frontAngle,
      radius: 18,
      maxRadius: isBuzz ? 190 : 380 - proximity * 120,
      speed: isBuzz ? 410 : 280 + proximity * 90,
      isBuzz,
    });
    this.audio.playSonarClick(isBuzz, proximity);
  }

  /** Emits a golden Sperm Whale social coda ring from `(x, depth)` paired with a rhythmic coda click. */
  private _emitCodaWave(
    originX: number,
    originDepth: number,
    aimAngle: number,
    isReply: boolean,
    beatIndex: number,
    creature?: CreatureInstance
  ): void {
    if (isReply && creature) {
      creature.codaGlow = 1.0;
    } else {
      this.state.whale.sonarFlash = 1.0;
    }
    this.state.sonarWaves.push({
      x: originX + Math.cos(aimAngle) * (isReply ? 46 : 92),
      depth: originDepth + (Math.sin(aimAngle) * (isReply ? 46 : 92)) / this.pxPerMeter,
      angle: aimAngle,
      radius: 22,
      maxRadius: 430,
      speed: 300,
      isBuzz: false,
      isCoda: true,
    });
    this.audio.playCodaClick(isReply, beatIndex);
  }

  /** Advances scheduled multi-click Sperm Whale coda dialect exchanges by `dt` seconds. */
  private _tickCodaEvents(dt: number): void {
    if (this.pendingCodaEvents.length === 0) return;
    const s = this.state;
    const w = s.whale;
    const remaining: typeof this.pendingCodaEvents = [];

    for (const ev of this.pendingCodaEvents) {
      ev.delay -= dt;
      if (ev.delay <= 0) {
        const c = ev.creature;
        if (ev.source === 'hero' && c) {
          const aim = Math.atan2((c.depth - w.depth) * this.pxPerMeter, c.x - w.x);
          this._emitCodaWave(w.x, w.depth, aim, false, ev.beatIndex);
        } else if (c) {
          const aim =
            s.diver === 'whale'
              ? Math.atan2((w.depth - c.depth) * this.pxPerMeter, w.x - c.x)
              : c.vx >= 0
                ? 0
                : Math.PI;
          this._emitCodaWave(c.x, c.depth, aim, true, ev.beatIndex, c);
        }
      } else {
        remaining.push(ev);
      }
    }

    this.pendingCodaEvents = remaining;
  }

  // ==================== INTERACTIVE HIT-TESTING & FACT CARDS ====================

  /** Tests viewport pixel `(cx, cy)` against live prey, wildlife, episode features, and the rotated hero diver. */
  private _hitTestCanvas(cx: number, cy: number): HoveredTarget | null {
    return hitTestScene(this.state, cx, cy, this.renderer.width, this.renderer.height);
  }

  /** Returns a stable WeakMap-backed string key identifying a specific prey or creature instance in `clickTrail`. */
  private _getEntityTrailKey(prefix: 'prey' | 'creature', obj: object): string {
    let key = this.entityTrailKeys.get(obj);
    if (!key) {
      key = `${prefix}_${this.nextEntityTrailId++}`;
      this.entityTrailKeys.set(obj, key);
    }
    return key;
  }

  /** Samples current screen-space hitboxes of visible prey and wildlife into the 1-second `ClickTrailBuffer`. */
  private _recordClickTrail(nowMs: number): void {
    if (this.paused || this.renderer.width <= 0 || this.renderer.height <= 0) return;
    const s = this.state;
    const entries: ClickTrailEntry<ClickTrailPayload>[] = [];
    const pad = 120;
    const maxX = this.renderer.width + pad;
    const maxY = this.renderer.height + pad;

    if (s.prey && s.prey.visible) {
      const sx = s.prey.x - s.cameraX;
      const sy = this.renderer.depthToY(s.prey.depth, s.cameraDepth, this.pxPerMeter);
      if (sx >= -pad && sx <= maxX && sy >= -pad && sy <= maxY) {
        entries.push({
          key: this._getEntityTrailKey('prey', s.prey),
          sx,
          sy,
          radius: 72 * s.prey.data.size,
          payload: { kind: 'prey', data: s.prey.data },
        });
      }
    }

    for (const c of s.creatures) {
      const sx = c.x - s.cameraX;
      const sy = this.renderer.depthToY(c.depth, s.cameraDepth, this.pxPerMeter);
      if (sx >= -pad && sx <= maxX && sy >= -pad && sy <= maxY) {
        entries.push({
          key: this._getEntityTrailKey('creature', c),
          sx,
          sy,
          radius: Math.max(40, c.data.size + 14),
          payload: { kind: 'creature', data: c.data, instance: c },
        });
      }
    }

    this.clickTrail.recordFrame(nowMs, entries);
  }

  /** Opens the Fact Card for `preyData`, logs it as discovered in the Field Guide, and plays a chime. */
  private _openPreyFact(preyData: PreyItem): void {
    const s = this.state;
    this._showFactPopup({
      entityKind: 'prey',
      entityId: preyData.id,
      emoji: preyData.emoji,
      name: preyData.name,
      depthLabel: `Target Prey • ${preyData.minDepth}–${preyData.maxDepth}m`,
      desc: preyData.description,
      interaction: getDiverInteraction(preyData, s.diver),
      huntFact: preyData.huntFact,
      portraitTarget: { kind: 'prey', preyId: preyData.id },
    });
    this.discoveredPrey.add(preyData.id);
    this._updateSpottedBadge();
    this.audio.playChime();
  }

  /** Opens the Fact Card for `creature`, flashes sparkles, logs the sighting, and plays a discovery chime. */
  private _openCreatureFact(creature: CreatureInstance, clickWorldX?: number): void {
    const s = this.state;
    creature.flashTimer = 1.0;
    this.discoveredWildlife.add(creature.data.id);
    s.spottedThisTrip.add(creature.data.id);
    this._updateSpottedBadge();

    const sx = creature.x - s.cameraX;
    const onScreen = sx >= -120 && sx <= this.renderer.width + 120;
    const sparkleX = onScreen || clickWorldX === undefined ? creature.x : clickWorldX;
    this._emitSparkles(sparkleX, creature.depth, '#5bf5c8', 12);

    this._showFactPopup({
      entityKind: 'creature',
      entityId: creature.data.id,
      emoji: creature.data.emoji,
      name: creature.data.name,
      depthLabel: creature.data.zoneLabel,
      desc: creature.data.description,
      interaction: getDiverInteraction(creature.data, s.diver),
      portraitTarget: { kind: 'creature', creatureId: creature.data.id },
    });
    this.audio.playChime();
  }

  /** Resolves a canvas click via live hit-testing, falling back to the 1-second `ClickTrailBuffer` before dismissing popups. */
  private _handleCanvasClick(cx: number, cy: number): void {
    const s = this.state;
    const hit = this._hitTestCanvas(cx, cy);
    if (!hit) {
      const drawerOpen = !this.dom.geminiDrawer.classList.contains('hidden');
      const popupOpen = !this.dom.factPopup.classList.contains('hidden');
      if (drawerOpen || popupOpen) {
        if (drawerOpen) {
          this._closeGeminiDrawer(true);
        }
        if (popupOpen) {
          this._closeFactPopup();
        }
        return;
      }

      const trailHit = this.clickTrail.findRecentHit(cx, cy, performance.now());
      if (!trailHit) return;
      if (trailHit.payload.kind === 'prey') {
        this._openPreyFact(trailHit.payload.data);
        return;
      }
      this._openCreatureFact(trailHit.payload.instance, cx + s.cameraX);
      return;
    }

    if (hit.kind === 'prey' && s.prey && s.prey.visible) {
      this._openPreyFact(s.prey.data);
      return;
    }

    if (hit.kind === 'creature') {
      const worldX = cx + s.cameraX;
      let bestCreature: CreatureInstance | null = null;
      let bestDist = Infinity;
      for (const c of s.creatures) {
        if (c.data.id !== hit.creatureId) continue;
        const sy = this.renderer.depthToY(c.depth, s.cameraDepth, this.pxPerMeter);
        const dist = Math.hypot(worldX - c.x, cy - sy);
        if (dist < bestDist) {
          bestDist = dist;
          bestCreature = c;
        }
      }
      if (bestCreature) {
        this._openCreatureFact(bestCreature);
        return;
      }
    }

    if (hit.kind === 'episode_feature' && s.episode) {
      const feat = EPISODE_CATALOG[s.episode.kind].featureFact;
      this._showFactPopup({
        entityKind: 'episode_feature',
        entityId: hit.featureId,
        emoji: feat.emoji,
        name: feat.name,
        depthLabel: feat.depthLabel,
        desc: feat.desc,
        interaction: feat.interaction,
        portraitTarget: { kind: 'episode_feature', featureId: hit.featureId },
      });
      this.audio.playChime();
      return;
    }

    const bio = HERO_BIO_CARDS[s.diver];
    const currentDepth = Math.max(0, Math.round(s.whale.depth));
    this._showFactPopup({
      entityKind: 'diver',
      entityId: s.diver,
      emoji: bio.emoji,
      name: bio.name,
      depthLabel: `${bio.subtitle} • Currently ${currentDepth} m`,
      desc: bio.description,
      interaction: bio.interaction,
      portraitTarget: { kind: 'diver', diver: s.diver },
    });
    this.audio.playChime();
  }

  /** Populates and reveals the interactive Fact Card (pausing the dive while reading) and renders its mini-portrait. */
  private _showFactPopup(data: FactPopupData): void {
    this.hasInspectedCreature = true;
    this.activeFactData = data;
    if (!this.dom.geminiDrawer.classList.contains('hidden')) {
      const wasPausedByDrawer = this.pausedByGeminiDrawer;
      this._closeGeminiDrawer(false);
      if (wasPausedByDrawer) {
        this.pausedByFactPopup = true;
      }
    }
    this.dom.discoverHint.classList.add('hidden');
    const lowerDepth = data.depthLabel.toLowerCase();
    const zoneColor = lowerDepth.includes('midnight')
      ? '#a78bfa'
      : lowerDepth.includes('twilight')
        ? '#4d8cff'
        : '#38e8ff';
    this.dom.factZoneBar.style.background = `linear-gradient(90deg, ${zoneColor}, transparent)`;
    this.dom.factDiverIcon.innerHTML = diverSilhouetteSvg(this.state.diver, 'diver-svg-xs');
    this.dom.factEmoji.textContent = data.emoji;
    this.dom.factName.textContent = data.name;
    this.dom.factDepth.textContent = data.depthLabel;
    this.dom.factDesc.textContent = data.desc;
    this.dom.factInteractionText.textContent = data.interaction;
    this.dom.factAskInput.value = '';
    this.dom.factAskBar.classList.toggle('hidden', !this.geminiEnabled);
    if (!this.geminiEnabled) {
      this._refreshGeminiAvailability();
    }
    this.dom.factPopup.classList.remove('hidden');
    if (this.pausedByHeroHover) {
      this.pausedByFactPopup = true;
      this.pausedByHeroHover = false;
    } else if (this.started && !this.paused) {
      this._setPaused(true);
      this.pausedByFactPopup = true;
    }
    const prevLatched = this.heroInspectLatched;
    if (data.entityKind === 'diver' && this.state.xrayMode) {
      this.heroInspectLatched = true;
    } else if (data.entityKind !== 'diver') {
      this.heroInspectLatched = false;
    }
    if (prevLatched !== this.heroInspectLatched) {
      this._markDirty(false);
    }
  }

  /** Hides the Fact Card and resumes the simulation if it was paused solely for reading. */
  private _closeFactPopup(): void {
    this.dom.factPopup.classList.add('hidden');
    if (this.pausedByFactPopup) {
      this.pausedByFactPopup = false;
      this._setPaused(false);
    }
  }

  // ==================== GEMINI SIDEKICK DRAWER & READ ALOUD ====================

  /** Captures the clicked entity’s lore plus live dive depth, pressure, temp, and episode state for Gemini grounding. */
  private _buildChatSnapshot(data: FactPopupData): ChatEntitySnapshot {
    const s = this.state;
    const rawDepth = s.episode?.kind === 'whalefall' ? s.episode.carcassDepth : s.whale.depth;
    const depth = Math.max(0, Math.round(rawDepth));
    const temp = s.episode ? s.episode.localTempC : computeOceanTemperature(depth);
    const episodeChapter = s.episode
      ? EPISODE_CATALOG[s.episode.kind].chapters[s.episode.chapter] ?? null
      : null;

    return {
      entityKind: data.entityKind,
      entityId: data.entityId,
      name: data.name,
      depthLabel: data.depthLabel,
      description: data.desc,
      interaction: data.interaction,
      huntFact: data.huntFact,
      activeDiver: s.diver,
      phase: s.phase,
      episodeKind: s.episode?.kind ?? null,
      episodeChapter,
      currentDepthMeters: depth,
      pressureAtm: computeHydrostaticPressure(depth),
      tempC: temp,
      xrayMode: s.xrayMode,
      glideActive: !s.episode && (s.whale.glideFactor ?? 0) >= 0.5,
      flukeEffortPct: s.whale.flukeEffortPct ?? 100,
    };
  }

  /** Opens the Gemini Sidekick drawer for the active subject, populates starter chips, and optionally sends `initialQuestion`. */
  private _openGeminiDrawer(initialQuestion?: string): void {
    if (!this.geminiEnabled || !this.activeFactData) return;

    const data = this.activeFactData;
    const snapshot = this._buildChatSnapshot(data);
    this.activeChatSnapshot = snapshot;
    this.activeInteractionId = null;
    this.chatAbortController?.abort();
    this.chatAbortController = null;
    this._stopGeminiSpeech();
    this._setChatStreaming(false);

    // Transfer pause ownership smoothly from fact popup / hover inspect to drawer
    this.pausedByGeminiDrawer =
      this.pausedByFactPopup || this.pausedByHeroHover || (this.started && !this.paused);
    this.pausedByFactPopup = false;
    this.pausedByHeroHover = false;
    if (this.started && !this.paused) {
      this._setPaused(true);
    }

    this.dom.factPopup.classList.add('hidden');
    this.dom.appRoot.classList.add('gemini-open');
    this.dom.geminiDrawer.classList.remove('hidden');

    const lowerDepth = data.depthLabel.toLowerCase();
    const zoneColor = lowerDepth.includes('midnight')
      ? '#a78bfa'
      : lowerDepth.includes('twilight')
        ? '#4d8cff'
        : '#38e8ff';
    this.dom.geminiZoneBar.style.background = `linear-gradient(90deg, ${zoneColor}, transparent)`;

    this.renderer.renderEntityPortrait(this.dom.geminiPortrait, data.portraitTarget);
    this.dom.geminiEntityName.textContent = data.name;
    this.dom.geminiEntityMeta.textContent = `${snapshot.currentDepthMeters.toLocaleString()} m • ${snapshot.pressureAtm} atm • ${snapshot.tempC.toFixed(1)}°C`;
    this.dom.geminiFactSummary.textContent = data.desc;

    // Render 3 tailored kid starter chips
    const chips = getStarterChips(snapshot);
    this.dom.geminiStarterChips.innerHTML = '';
    for (const chipText of chips) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'gemini-chip';
      btn.textContent = chipText;
      btn.addEventListener('click', () => {
        if (!this.chatStreaming) {
          void this._sendGeminiQuestion(chipText);
        }
      });
      this.dom.geminiStarterChips.appendChild(btn);
    }

    this.dom.geminiMessages.innerHTML = '';
    this.dom.geminiChatInput.value = '';
    this.dom.factAskInput.value = '';

    if (initialQuestion && initialQuestion.trim().length > 0) {
      void this._sendGeminiQuestion(initialQuestion.trim());
    } else {
      const hint = document.createElement('div');
      hint.className = 'gemini-empty-hint';
      hint.textContent =
        'Tap one of the quick questions above, or ask anything about what is happening in the ocean right now!';
      this.dom.geminiMessages.appendChild(hint);
      this.dom.geminiChatInput.focus();
    }
  }

  /** Restores the user’s preferred Gemini drawer text size (`11pt` or `12pt`) from `localStorage`. */
  private _initGeminiFontSize(): void {
    let saved: string | null = null;
    try {
      saved = window.localStorage.getItem('deepforagers.geminiFontSize');
    } catch {
      saved = null;
    }
    this._setGeminiFontSize(normalizeGeminiFontSize(saved), false);
  }

  /** Applies `11pt` or `12pt` typography to the Gemini drawer and optionally persists the choice. */
  private _setGeminiFontSize(size: GeminiChatFontSize, persist = true): void {
    if (
      this.geminiFontSize === size &&
      this.dom.geminiDrawer.dataset.fontSize === String(size)
    ) {
      return;
    }
    this.geminiFontSize = size;
    this.dom.geminiDrawer.dataset.fontSize = String(size);
    this.dom.btnGeminiFont11.setAttribute('aria-pressed', String(size === 11));
    this.dom.btnGeminiFont12.setAttribute('aria-pressed', String(size === 12));
    if (persist) {
      try {
        window.localStorage.setItem('deepforagers.geminiFontSize', String(size));
      } catch {
        // Ignore storage restrictions in private browsing modes
      }
    }
  }

  /** Toggles the expanded reading-window layout for the Gemini Sidekick drawer. */
  private _setGeminiExpanded(expanded: boolean): void {
    this.geminiExpanded = expanded;
    this.dom.geminiDrawer.classList.toggle('is-expanded', expanded);
    this.dom.btnExpandGemini.innerHTML = iconHtml(expanded ? 'minimize2' : 'maximize2', 'icon-sm');
    this.dom.btnExpandGemini.setAttribute('aria-pressed', String(expanded));
    this.dom.btnExpandGemini.setAttribute(
      'aria-label',
      expanded ? 'Restore Gemini guide size' : 'Expand Gemini guide'
    );
    this.dom.btnExpandGemini.title = expanded ? 'Restore window size' : 'Expand window';
  }

  /** Aborts any in-flight stream, stops Read Aloud speech, hides the Gemini drawer, and optionally resumes the dive. */
  private _closeGeminiDrawer(resumeIfPaused: boolean): void {
    this.chatAbortController?.abort();
    this.chatAbortController = null;
    this._stopGeminiSpeech();
    this._setChatStreaming(false);
    this._setGeminiExpanded(false);
    this.dom.geminiDrawer.classList.add('hidden');
    this.dom.appRoot.classList.remove('gemini-open');
    if (resumeIfPaused && this.pausedByGeminiDrawer) {
      this.pausedByGeminiDrawer = false;
      this._setPaused(false);
    } else if (!resumeIfPaused) {
      this.pausedByGeminiDrawer = false;
    }
    if (this.pendingAppReload) {
      this._scheduleAppReload();
    }
  }

  /** Updates input/send/stop button states while a Gemini SSE stream is actively arriving. */
  private _setChatStreaming(streaming: boolean): void {
    this.chatStreaming = streaming;
    this.dom.geminiChatInput.disabled = streaming;
    this.dom.btnGeminiSend.disabled = streaming;
    this.dom.btnGeminiSend.textContent = streaming ? '…' : 'Send';
    this.dom.geminiStarterChips
      .querySelectorAll<HTMLButtonElement>('.gemini-chip')
      .forEach((chip) => {
        chip.disabled = streaming;
      });
    this.dom.geminiMessages
      .querySelectorAll<HTMLButtonElement>('.gemini-msg-action-btn[data-action="replay"]')
      .forEach((btn) => {
        btn.disabled = streaming;
      });
  }

  /** Copies a user question or Gemini reply to the clipboard using Clipboard API with a textarea fallback. */
  private async _copyTextToClipboard(text: string): Promise<boolean> {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // Fallback to hidden textarea copy below
      }
    }

    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', 'true');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      return document.execCommand('copy');
    } catch {
      return false;
    } finally {
      ta.remove();
    }
  }

  /** Builds a user question bubble with inline Copy and Replay action buttons inside `#gemini-messages`. */
  private _createUserQuestionTurn(questionText: string): HTMLElement {
    const turn = document.createElement('div');
    turn.className = 'gemini-user-turn';

    const userBubble = document.createElement('div');
    userBubble.className = 'gemini-msg gemini-msg-user';
    userBubble.textContent = questionText;
    turn.appendChild(userBubble);

    const actions = document.createElement('div');
    actions.className = 'gemini-msg-actions';

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'gemini-msg-action-btn';
    copyBtn.dataset.action = 'copy';
    copyBtn.title = 'Copy question';
    copyBtn.setAttribute('aria-label', 'Copy question');
    copyBtn.innerHTML = iconHtml('copy', 'icon-2xs');
    let copyTimer: number | null = null;
    copyBtn.addEventListener('click', () => {
      void this._copyTextToClipboard(questionText).then((copied) => {
        if (!copied) return;
        if (copyTimer !== null) window.clearTimeout(copyTimer);
        copyBtn.classList.add('is-copied');
        copyBtn.title = 'Copied!';
        copyBtn.innerHTML = iconHtml('check', 'icon-2xs');
        copyTimer = window.setTimeout(() => {
          copyBtn.classList.remove('is-copied');
          copyBtn.title = 'Copy question';
          copyBtn.innerHTML = iconHtml('copy', 'icon-2xs');
          copyTimer = null;
        }, 1400);
      });
    });

    const replayBtn = document.createElement('button');
    replayBtn.type = 'button';
    replayBtn.className = 'gemini-msg-action-btn';
    replayBtn.dataset.action = 'replay';
    replayBtn.title = 'Replay question';
    replayBtn.setAttribute('aria-label', 'Replay question');
    replayBtn.innerHTML = iconHtml('rotateCcw', 'icon-2xs');
    replayBtn.disabled = this.chatStreaming;
    replayBtn.addEventListener('click', () => {
      if (this.chatStreaming) return;
      this.dom.geminiChatInput.value = questionText;
      this.dom.geminiChatInput.focus();
      void this._sendGeminiQuestion(questionText, turn);
    });

    actions.appendChild(copyBtn);
    actions.appendChild(replayBtn);
    turn.appendChild(actions);
    return turn;
  }

  /** Returns true if the browser exposes `window.speechSynthesis` and `SpeechSynthesisUtterance`. */
  private _isBrowserSpeechSupported(): boolean {
    return (
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      typeof SpeechSynthesisUtterance !== 'undefined'
    );
  }

  /** Cancels active browser Read Aloud playback and restores ocean SFX ducking. */
  private _stopGeminiSpeech(): void {
    this.chatSpeechToken++;
    if (this.activeSpeakBtn) {
      const btn = this.activeSpeakBtn;
      this.activeSpeakBtn = null;
      btn.classList.remove('is-speaking');
      btn.setAttribute('aria-pressed', 'false');
      btn.setAttribute('aria-label', 'Read response aloud');
      btn.title = 'Read aloud';
      btn.innerHTML = iconHtml('volume2', 'icon-2xs');
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore browser speech cancellation errors
      }
    }

    if (!this.narrator.isSpeaking) {
      this.audio.setDucking(false);
    }
  }

  /** Starts or stops chunked Web Speech Read Aloud for a specific Gemini reply bubble. */
  private _toggleSpeakGeminiReply(btn: HTMLButtonElement, rawText: string): void {
    if (!this._isBrowserSpeechSupported()) return;

    if (this.activeSpeakBtn === btn) {
      this._stopGeminiSpeech();
      return;
    }

    this.narrator.stop();
    this._stopGeminiSpeech();

    const chunks = splitSpeechChunks(rawText);
    if (chunks.length === 0) return;

    const token = ++this.chatSpeechToken;
    this.activeSpeakBtn = btn;
    btn.classList.add('is-speaking');
    btn.setAttribute('aria-pressed', 'true');
    btn.setAttribute('aria-label', 'Stop reading aloud');
    btn.title = 'Stop reading';
    btn.innerHTML = iconHtml('square', 'icon-2xs');
    this.audio.setDucking(true);

    const synth = window.speechSynthesis;
    const chosen = pickNaturalistVoice(synth.getVoices());

    try {
      chunks.forEach((chunk, index) => {
        const utterance = new SpeechSynthesisUtterance(chunk);
        if (chosen) {
          utterance.voice = chosen;
          utterance.lang = chosen.lang;
        } else {
          utterance.lang = 'en-GB';
        }
        utterance.rate = 0.96;
        utterance.pitch = 0.96;
        utterance.volume = 1.0;

        if (index === chunks.length - 1) {
          utterance.onend = () => {
            if (token !== this.chatSpeechToken) return;
            this._stopGeminiSpeech();
          };
        }
        utterance.onerror = () => {
          if (token !== this.chatSpeechToken) return;
          this._stopGeminiSpeech();
        };

        synth.speak(utterance);
      });
    } catch {
      if (token === this.chatSpeechToken) {
        this._stopGeminiSpeech();
      }
    }
  }

  /** Streams a question to `/api/chat`, renders incremental markdown deltas, and attaches Read Aloud when done. */
  private async _sendGeminiQuestion(question: string, replayTurn?: HTMLElement): Promise<void> {
    if (!this.activeChatSnapshot || this.chatStreaming) return;

    const cleanQ = question.trim();
    if (!cleanQ) return;

    const emptyHint = this.dom.geminiMessages.querySelector('.gemini-empty-hint');
    if (emptyHint) {
      emptyHint.remove();
    }

    let replaceInPlace = false;
    if (replayTurn && replayTurn.isConnected) {
      const next = replayTurn.nextElementSibling;
      if (next?.classList.contains('gemini-msg-error')) {
        next.remove();
        replaceInPlace = true;
      } else if (
        (next?.classList.contains('gemini-model-turn') ||
          next?.classList.contains('gemini-msg-model')) &&
        next.nextElementSibling?.classList.contains('gemini-msg-error')
      ) {
        if (this.activeSpeakBtn && next.contains(this.activeSpeakBtn)) {
          this._stopGeminiSpeech();
        }
        next.nextElementSibling.remove();
        next.remove();
        replaceInPlace = true;
      }
    }

    const activeUserTurn =
      replaceInPlace && replayTurn ? replayTurn : this._createUserQuestionTurn(cleanQ);
    if (!replaceInPlace) {
      this.dom.geminiMessages.appendChild(activeUserTurn);
    }

    const modelTurn = document.createElement('div');
    modelTurn.className = 'gemini-model-turn';

    const modelBubble = document.createElement('div');
    modelBubble.className = 'gemini-msg gemini-msg-model is-streaming';

    const speakBtn = document.createElement('button');
    speakBtn.type = 'button';
    speakBtn.className = 'gemini-msg-action-btn gemini-speak-btn hidden';
    speakBtn.dataset.action = 'speak';
    speakBtn.setAttribute('aria-pressed', 'false');
    speakBtn.setAttribute('aria-label', 'Read response aloud');
    speakBtn.title = 'Read aloud';
    speakBtn.innerHTML = iconHtml('volume2', 'icon-2xs');

    modelTurn.appendChild(modelBubble);
    modelTurn.appendChild(speakBtn);

    if (replaceInPlace) {
      activeUserTurn.insertAdjacentElement('afterend', modelTurn);
    } else {
      this.dom.geminiMessages.appendChild(modelTurn);
    }
    this.dom.geminiMessages.scrollTop = this.dom.geminiMessages.scrollHeight;

    const controller = new AbortController();
    this.chatAbortController = controller;
    this._setChatStreaming(true);

    let fullText = '';
    let hadError = false;
    let speechWired = false;
    const enableSpeakButton = (spokenText: string): void => {
      if (speechWired || !spokenText.trim() || !this._isBrowserSpeechSupported()) return;
      speechWired = true;
      speakBtn.classList.remove('hidden');
      speakBtn.addEventListener('click', () => {
        this._toggleSpeakGeminiReply(speakBtn, spokenText);
      });
    };

    try {
      await streamChatQuestion({
        question: cleanQ,
        snapshot: this.activeChatSnapshot,
        previousInteractionId: this.activeInteractionId ?? undefined,
        signal: controller.signal,
        onDelta: (delta) => {
          fullText += delta;
          appendFormattedChatText(modelBubble, fullText);
          this.dom.geminiMessages.scrollTop = this.dom.geminiMessages.scrollHeight;
        },
        onDone: (interactionId) => {
          modelBubble.classList.remove('is-streaming');
          if (interactionId) {
            this.activeInteractionId = interactionId;
          }
          if (!fullText && !hadError) {
            const quietMsg =
              'Hmm, the deep sea stayed quiet on that one—try asking another way!';
            modelBubble.textContent = quietMsg;
            enableSpeakButton(quietMsg);
          } else {
            enableSpeakButton(fullText);
          }
        },
        onError: (errMsg) => {
          hadError = true;
          modelBubble.classList.remove('is-streaming');
          if (!fullText) {
            const errBubble = document.createElement('div');
            errBubble.className = 'gemini-msg gemini-msg-error';
            errBubble.textContent = errMsg;
            modelTurn.replaceWith(errBubble);
          } else {
            const errNote = document.createElement('div');
            errNote.className = 'gemini-msg gemini-msg-error';
            errNote.textContent = errMsg;
            modelTurn.insertAdjacentElement('afterend', errNote);
            enableSpeakButton(fullText);
          }
          this.dom.geminiMessages.scrollTop = this.dom.geminiMessages.scrollHeight;
        },
      });
    } finally {
      if (this.chatAbortController === controller) {
        this.chatAbortController = null;
      }
      if (replayTurn) {
        this.dom.geminiChatInput.value = '';
      }
      this._setChatStreaming(false);
      if (!controller.signal.aborted && !this.dom.geminiDrawer.classList.contains('hidden')) {
        this.dom.geminiChatInput.focus();
      }
    }
  }

  // ==================== POLAR FIELD GUIDE MODAL ====================

  /** Updates the top-bar Field Guide badge with total unique prey + wildlife species discovered. */
  private _updateSpottedBadge(): void {
    this.dom.spottedCount.textContent = String(
      this.discoveredPrey.size + this.discoveredWildlife.size
    );
  }

  /** Renders the filter chips (All / Discovered / Depth Zone / Diver) for the active Field Guide tab. */
  private _renderGuideFilters(tab: GuideTab): void {
    const filterSets: Record<GuideTab, ReadonlyArray<{ id: string; label: string }>> = {
      prey: [
        { id: 'all', label: 'All' },
        { id: 'discovered', label: 'Caught' },
        { id: 'pelagic', label: 'Midwater' },
        { id: 'benthic', label: 'Seafloor' },
      ],
      neighbors: [
        { id: 'all', label: 'All' },
        { id: 'discovered', label: 'Spotted' },
        { id: 'sunlight', label: 'Sunlight' },
        { id: 'twilight', label: 'Twilight' },
        { id: 'midnight', label: 'Midnight' },
      ],
      adaptations: [
        { id: 'all', label: 'All Divers' },
        { id: 'whale', label: 'Sperm Whale' },
        { id: 'seal', label: 'Elephant Seal' },
        { id: 'weddell', label: 'Weddell Seal' },
        { id: 'narwhal', label: 'Narwhal' },
      ],
    };

    const filters = filterSets[tab];
    this.dom.guideFilters.innerHTML = '';
    for (const f of filters) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `filter-chip ${this.activeGuideFilter === f.id ? 'active' : ''}`;
      btn.textContent = f.label;
      btn.addEventListener('click', () => {
        this.activeGuideFilter = f.id;
        this._renderFieldGuide(this.activeGuideTab);
      });
      this.dom.guideFilters.appendChild(btn);
    }
  }

  /** Renders the filtered species or physiological superpower cards and overall discovery progress bar. */
  private _renderFieldGuide(tab: GuideTab): void {
    const totalPrey = PREY_CATALOG.length;
    const totalWildlife = WILDLIFE_CATALOG.length;
    const totalSpecies = totalPrey + totalWildlife;
    const foundSpecies = this.discoveredPrey.size + this.discoveredWildlife.size;
    const pct = totalSpecies > 0 ? Math.round((foundSpecies / totalSpecies) * 100) : 0;

    this.dom.guideProgressText.textContent = `${foundSpecies} / ${totalSpecies} Discovered`;
    this.dom.guideProgressFill.style.width = `${pct}%`;
    this.dom.tabCountPrey.textContent = `${this.discoveredPrey.size}/${totalPrey}`;
    this.dom.tabCountNeighbors.textContent = `${this.discoveredWildlife.size}/${totalWildlife}`;

    this._renderGuideFilters(tab);

    const container = this.dom.guideContent;
    container.innerHTML = '';
    const filter = this.activeGuideFilter;

    if (tab === 'prey') {
      const activePrey = getPreyCatalogForDiver(this.state.diver);
      const items = PREY_CATALOG.filter((p) => {
        if (filter === 'discovered') return this.discoveredPrey.has(p.id);
        if (filter === 'pelagic' || filter === 'benthic') return p.habitat === filter;
        return true;
      });

      if (items.length === 0) {
        container.innerHTML =
          '<div class="guide-empty">No prey match this filter yet — keep diving to build your specimen archive!</div>';
        return;
      }

      for (const p of items) {
        const found = this.discoveredPrey.has(p.id);
        const isAvailableForActive = activePrey.some((item) => item.id === p.id);
        const habitatLabel = p.habitat === 'benthic' ? 'Seafloor' : 'Midwater';
        const zoneColor = p.maxDepth > 1000 ? '#a78bfa' : '#4d8cff';
        const exclusiveTag = isAvailableForActive
          ? ''
          : '<span class="specimen-tag">Whale Only</span>';
        const el = document.createElement('div');
        el.className = `guide-item ${found ? 'discovered' : 'undiscovered'}`;
        el.innerHTML = `
          <div class="guide-item-top">
            <span class="specimen-medallion" style="--medallion-accent:${zoneColor}">${p.emoji}</span>
            <span class="guide-status">${found ? 'Caught' : 'Undiscovered'}</span>
          </div>
          <h4>${p.name}</h4>
          <div class="guide-depth">
            <span class="specimen-zone-dot" style="background:${zoneColor}"></span>
            <span>${p.minDepth.toLocaleString()}–${p.maxDepth.toLocaleString()} m</span>
            <span class="specimen-tag">${habitatLabel}</span>
            ${exclusiveTag}
          </div>
          <p>${p.description}</p>
        `;
        container.appendChild(el);
      }
    } else if (tab === 'neighbors') {
      const items = WILDLIFE_CATALOG.filter((w) => {
        if (filter === 'discovered') return this.discoveredWildlife.has(w.id);
        if (filter === 'sunlight') return w.zoneLabel.toLowerCase().includes('sunlight') || w.zoneLabel.toLowerCase().includes('surface');
        if (filter === 'twilight') return w.zoneLabel.toLowerCase().includes('twilight');
        if (filter === 'midnight') return w.zoneLabel.toLowerCase().includes('midnight');
        return true;
      });

      if (items.length === 0) {
        container.innerHTML =
          '<div class="guide-empty">No polar neighbors spotted for this filter yet — explore more depths!</div>';
        return;
      }

      for (const w of items) {
        const found = this.discoveredWildlife.has(w.id);
        const lowerZone = w.zoneLabel.toLowerCase();
        const zoneColor = lowerZone.includes('midnight')
          ? '#a78bfa'
          : lowerZone.includes('twilight')
            ? '#4d8cff'
            : '#38e8ff';
        const el = document.createElement('div');
        el.className = `guide-item ${found ? 'discovered' : 'undiscovered'}`;
        el.innerHTML = `
          <div class="guide-item-top">
            <span class="specimen-medallion" style="--medallion-accent:${zoneColor}">${w.emoji}</span>
            <span class="guide-status">${found ? 'Spotted' : 'Undiscovered'}</span>
          </div>
          <h4>${w.name}</h4>
          <div class="guide-depth">
            <span class="specimen-zone-dot" style="background:${zoneColor}"></span>
            <span>${w.zoneLabel}</span>
          </div>
          <p>${w.description}</p>
        `;
        container.appendChild(el);
      }
    } else {
      const comparison = document.createElement('div');
      comparison.className = 'comparison-banner';
      comparison.innerHTML = `
        <h4>Polar Champions — Antarctic &amp; Arctic Deep-Diving Comparison</h4>
        <div class="comparison-grid">
          <div class="comparison-col">
            <strong class="comparison-head">${diverSilhouetteSvg('whale', 'diver-svg-sm')} Bull Sperm Whale (Antarctic • 2,150 m)</strong>
            230 dB echolocation sonar • Full breath &amp; collapsible lungs • Spermaceti buoyancy control • Vertical logging sleep (~15m) • Hunts colossal squid.
          </div>
          <div class="comparison-col">
            <strong class="comparison-head">${diverSilhouetteSvg('seal', 'diver-svg-sm')} Bull Elephant Seal (Antarctic • 2,388 m)</strong>
            Exhales before diving • 6–8 bpm bradycardia &amp; core-only blood flow • Hydro-whiskers • Upside-down REM Sleep Spiral (~300m).
          </div>
          <div class="comparison-col">
            <strong class="comparison-head">${diverSilhouetteSvg('weddell', 'diver-svg-sm')} Weddell Seal (Antarctic Fast Ice • 723 m)</strong>
            Saws breathing holes with upper canines • Contracting Spleen Turbo injects O₂-rich blood cells • Bubble-flush hunts &amp; sci-fi underwater trills.
          </div>
          <div class="comparison-col">
            <strong class="comparison-head">${diverSilhouetteSvg('narwhal', 'diver-svg-sm')} Arctic Narwhal (Baffin Bay • 1,800 m)</strong>
            3 m sensory tusk (10M nerves) &amp; Tusk-Tap Stun • Narrowest 5° laser-beam sonar • No dorsal fin • Half-brain unihemispheric ice-lead sleep.
          </div>
        </div>
      `;
      container.appendChild(comparison);

      const filtered = WHALE_ADAPTATIONS.filter((a) =>
        filter === 'whale' || filter === 'seal' || filter === 'weddell' || filter === 'narwhal'
          ? a.diver === filter
          : true
      );
      const sorted = [...filtered].sort((a, b) => {
        if (a.diver === this.state.diver && b.diver !== this.state.diver) return -1;
        if (a.diver !== this.state.diver && b.diver === this.state.diver) return 1;
        return 0;
      });
      for (const a of sorted) {
        const el = document.createElement('div');
        el.className = 'guide-item discovered';
        const diverIcon = diverSilhouetteSvg(a.diver, 'diver-svg-xs');
        const diverLabel =
          a.diver === 'narwhal'
            ? 'Narwhal'
            : a.diver === 'weddell'
              ? 'Weddell'
              : a.diver === 'seal'
                ? 'Elephant'
                : 'Whale';
        el.innerHTML = `
          <div class="guide-item-top">
            <span class="specimen-medallion" style="--medallion-accent:#38e8ff">${a.emoji}</span>
            <span class="guide-status guide-status-diver">${diverIcon} ${diverLabel} • ${a.depth}</span>
          </div>
          <h4>${a.title}</h4>
          <p>${a.text}</p>
        `;
        container.appendChild(el);
      }
    }
  }

  // ==================== MAIN ANIMATION LOOP & PHASE STATE MACHINE ====================

  /** `requestAnimationFrame` driver that advances physics when unpaused and sleeps when paused and settled. */
  private _loop(now: number): void {
    const rawDt = Math.min(0.05, (now - this.lastFrame) / 1000);
    this.lastFrame = now;

    if (!this.paused) {
      const dt = rawDt * (this.started ? this.speedMultiplier : 1);
      this._update(dt);
      this._recordClickTrail(now);
      this._markDirty(true);
    }

    const targetInspectZoom = computeHeroInspectTargetZoom(
      this.paused,
      this.state.xrayMode,
      this.state.hoveredTarget?.kind ?? null,
      this.heroInspectLatched
    );
    const prevInspectZoom = this.state.heroInspectZoom ?? 1;
    const nextInspectZoom = stepHeroInspectZoom(prevInspectZoom, targetInspectZoom, rawDt);
    this.state.heroInspectZoom = nextInspectZoom;
    if (Math.abs(nextInspectZoom - prevInspectZoom) > 1e-4) {
      this.renderDirty = true;
    }

    if (this.renderer.isTransitioning(this.state)) {
      this.renderDirty = true;
    }

    if (this.renderDirty) {
      this.renderer.render(this.state);
      this.renderDirty = false;
    }

    if (this.hudDirty) {
      this._updateHUD();
      this.hudDirty = false;
    }

    requestAnimationFrame((t) => this._loop(t));
  }

  /** Advances simulation time, bathymetry floor sync, active dive phase, camera tracking, wildlife, and particles. */
  private _update(dt: number): void {
    const s = this.state;
    const w = s.whale;
    s.time += dt;
    s.phaseTimer += dt;

    w.heartPhase = (w.heartPhase || 0) + dt * (w.bpm / 60) * Math.PI * 2;
    w.sonarFlash = Math.max(0, (w.sonarFlash || 0) - dt * 5.5);
    w.trillGlow = Math.max(0, (w.trillGlow || 0) - dt * 2.2);
    if (s.phase !== 'SLEEPING' && w.swimFreq > 0) {
      w.swimPhase = (w.swimPhase ?? 0) + dt * w.swimFreq;
    }

    if (s.diver === 'narwhal') {
      const targetLungVol = computeTargetLungVolume(w.depth);
      w.lungVolume += (targetLungVol - w.lungVolume) * Math.min(1, dt * 4);
      const baseSense = computeNarwhalTuskSensitivity(w.depth);
      const curPulse = w.tuskPulse ?? baseSense;
      w.tuskPulse =
        curPulse > baseSense
          ? Math.max(baseSense, curPulse - dt * 1.8)
          : curPulse + (baseSense - curPulse) * Math.min(1, dt * 2.4);
    } else if (s.diver === 'weddell') {
      const exhaled = !['IDLE', 'BREACHING'].includes(s.phase) &&
        !(s.phase === 'BREATHING' && s.phaseTimer < 3.4) &&
        s.phase !== 'SURFACING';
      const targetLungVol = computeWeddellLungVolume(w.depth, exhaled);
      w.lungVolume += (targetLungVol - w.lungVolume) * Math.min(1, dt * 4);
      const targetSpleen = computeWeddellSpleenContraction(w.depth);
      w.spleenContraction = (w.spleenContraction ?? 0) + (targetSpleen - (w.spleenContraction ?? 0)) * Math.min(1, dt * 1.8);
    } else if (s.diver === 'seal') {
      const exhaled = !['IDLE', 'BREACHING'].includes(s.phase) &&
        !(s.phase === 'BREATHING' && s.phaseTimer < 3.6) &&
        s.phase !== 'SURFACING';
      const targetLungVol = computeSealLungVolume(w.depth, exhaled);
      w.lungVolume += (targetLungVol - w.lungVolume) * Math.min(1, dt * 4);
      const targetVaso = computeSealVasoconstriction(w.depth);
      w.vasoconstriction += (targetVaso - w.vasoconstriction) * Math.min(1, dt * 2.4);
    } else {
      const targetLungVol = computeTargetLungVolume(w.depth);
      w.lungVolume += (targetLungVol - w.lungVolume) * Math.min(1, dt * 4);
    }

    if (s.phase === 'IDLE') {
      w.x = this.renderer.width * 0.5 + Math.sin(s.time * 0.5) * 30;
      w.depth = 3 + Math.sin(s.time * 1.4) * 1.8;
      w.angle = Math.cos(s.time * 1.4) * 0.05;
      s.cameraDepth = 0;
      this.heroVx = 0;
      this.heroVDepth = 0;
      return;
    }

    if (s.episode && s.phase !== 'COMPLETE') {
      s.diveElapsedMinutes += dt * 0.85;
    } else if (['DESCENDING', 'HUNTING', 'REPOSITIONING', 'ASCENDING'].includes(s.phase)) {
      s.diveElapsedMinutes += dt * (s.diver === 'whale' ? 1.05 : 0.62);
    } else if (s.phase === 'SLEEPING') {
      s.diveElapsedMinutes += dt * (s.diver === 'seal' ? 5.2 : 2.1);
    }
    s.maxDepthReached = Math.max(s.maxDepthReached, Math.round(w.depth));

    if (s.phase !== 'COMPLETE') {
      this.traceSampleTimer += dt;
      if (this.traceSampleTimer >= 0.35) {
        this.traceSampleTimer = 0;
        if (s.diveTraceDepths.length >= 240) {
          const decimated: number[] = [];
          for (let i = 0; i < s.diveTraceDepths.length; i += 2) {
            decimated.push(s.diveTraceDepths[i]!);
          }
          s.diveTraceDepths = decimated;
        }
        s.diveTraceDepths.push(Math.max(0, Math.round(w.depth)));
      }
    }

    const centerX = this.renderer.width * 0.5;
    const prevWhaleX = w.x;
    const prevWhaleDepth = w.depth;

    if (!s.episode && s.bathymetry && s.bathymetry.length > 0) {
      const localBaseFloor = computeBathymetryBaseDepthAtX(
        s.bathymetry,
        OPEN_OCEAN_TRENCH_DEPTH,
        w.x
      );
      s.seafloorDepth = localBaseFloor < OPEN_OCEAN_TRENCH_DEPTH - 50 ? localBaseFloor : null;
    }

    if (s.episode && s.phase !== 'COMPLETE') {
      this._updateEpisode(dt);
    } else if (s.phase === 'BREACHING') {
      this._updateBreaching(dt, centerX);
    } else if (s.phase === 'BREATHING') {
      this._updateBreathing(dt, centerX);
    } else if (s.phase === 'FLUKING') {
      this._updateFluking();
    } else if (s.phase === 'DESCENDING') {
      this._updateDescending(dt, centerX);
    } else if (s.phase === 'SLEEPING') {
      this._updateSleeping(dt, centerX);
    } else if (s.phase === 'HUNTING') {
      this._updateHunting(dt, centerX);
    } else if (s.phase === 'REPOSITIONING') {
      this._updateRepositioning(dt, centerX);
    } else if (s.phase === 'ASCENDING') {
      this._updateAscending(dt, centerX);
    } else if (s.phase === 'SURFACING') {
      this._updateSurfacing(dt);
    }

    if (s.episode !== null || (s.phase !== 'DESCENDING' && s.phase !== 'REPOSITIONING')) {
      const nextGlide = Math.max(0, (w.glideFactor ?? 0) - dt * 3.2);
      w.glideFactor = nextGlide < 0.008 ? 0 : nextGlide;
      w.flukeEffortPct = s.phase === 'SLEEPING' ? 0 : Math.round((1 - w.glideFactor) * 100);
    }

    if (dt > 0.0001) {
      const rawVx = Math.max(-400, Math.min(400, (w.x - prevWhaleX) / dt));
      const rawVDepth = Math.max(-160, Math.min(160, (w.depth - prevWhaleDepth) / dt));
      const velLerp = Math.min(1, dt * 10);
      this.heroVx += (rawVx - this.heroVx) * velLerp;
      this.heroVDepth += (rawVDepth - this.heroVDepth) * velLerp;
    }

    const targetCam = s.episode
      ? s.episode.kind === 'brinicle'
        ? 38
        : s.episode.kind === 'whalefall'
          ? s.episode.chapter === 0
            ? Math.max(12, s.episode.carcassDepth)
            : s.episode.seafloorDepth - 38
          : Math.min(2360, Math.max(2280, w.depth + 14))
      : Math.max(0, w.depth);
    s.cameraDepth += (targetCam - s.cameraDepth) * Math.min(1, dt * 4.5);

    this._updateWildlife(dt);
    this._tickCodaEvents(dt);
    this._updateEffects(dt);
  }

  /** Steps the active Rare Ocean Episode (`whalefall`, `brinicle`, or `hydrothermal`) and moves the observer diver. */
  private _updateEpisode(dt: number): void {
    const s = this.state;
    const ep = s.episode;
    const w = s.whale;
    if (!ep) return;

    w.facing = 1;
    w.upsideDown = false;

    if (ep.kind === 'whalefall') {
      const res = stepWhaleFallEpisode(ep, dt);

      if (ep.chapter === 0 && ep.elapsed < 11) {
        // Chapter 0 Surface Vigil: stay calmly beside the pod near the surface
        const goalX = ep.anchorX - 255 + Math.sin(s.time * 0.35) * 22;
        const goalDepth = 18 + Math.sin(s.time * 0.5) * 2;
        const goalAngle = Math.cos(s.time * 0.5) * 0.04;
        w.x += (goalX - w.x) * Math.min(1, dt * 1.4);
        w.depth += (goalDepth - w.depth) * Math.min(1, dt * 2.0);
        w.angle += (goalAngle - w.angle) * Math.min(1, dt * 2.2);
      } else if (ep.chapter === 0) {
        // Pod parts gently after final breath: Mr. Bull Sperm Whale banks away near surface
        const goalX = ep.anchorX - 270 - ep.podSeparation * 380;
        const goalDepth = 16;
        w.x += (goalX - w.x) * Math.min(1, dt * 1.6);
        w.depth += (goalDepth - w.depth) * Math.min(1, dt * 2.0);
        w.angle += (-0.08 - w.angle) * Math.min(1, dt * 2.2);
      } else if (ep.chapter < 3 || ep.elapsed < 76) {
        // Chapters 1–2 & early Ch 3: keep Hero diver off-frame near surface so abyssal life shines
        w.x = ep.anchorX - 660;
        w.depth = 16;
        w.angle = 0;
      } else {
        // Year 5+ Reef cameo: one serene passing Sperm Whale glides smoothly across upper water
        const cameoT = Math.min(1, (ep.elapsed - 76) / 19);
        const cameoX = ep.anchorX - 660 + cameoT * 1340;
        const cameoDepth = ep.seafloorDepth - 86 + Math.sin(s.time * 0.4) * 5;
        if (w.depth < ep.seafloorDepth - 200) {
          w.x = cameoX;
          w.depth = cameoDepth;
          w.angle = 0.02;
        } else {
          w.x += (cameoX - w.x) * Math.min(1, dt * 4);
          w.depth += (cameoDepth - w.depth) * Math.min(1, dt * 3);
          w.angle += (Math.cos(s.time * 0.4) * 0.04 - w.angle) * Math.min(1, dt * 3);
        }
      }

      w.swimFreq = ep.chapter === 0 ? 2.1 : 2.5;
      const targetBpm = computeTargetBpm(w.depth);
      w.bpm += (targetBpm - w.bpm) * Math.min(1, dt * 2);
      w.lungVolume += (Math.max(0.14, 1 - w.depth / 120) - w.lungVolume) * Math.min(1, dt * 2);
      w.oxygen = ep.chapter < 3 ? 96 : Math.max(42, w.oxygen - dt * 0.22);
      s.sonarLabel = ep.chapter === 0 ? 'Pod Vigil' : ep.timeLapseLabel;

      this.episodeAudioTimer += dt;
      if (ep.chapter >= 1 && this.episodeAudioTimer >= 11) {
        this.episodeAudioTimer = 0;
        this.audio.playMineralShimmer();
      }

      if (res.settledNow) {
        this._emitSparkles(ep.anchorX, ep.seafloorDepth - 4, '#cbd5e1', 20);
      }
      if (res.chapterChanged) {
        this._announceEpisodeChapter(ep.chapter);
      }
      this._syncMissionHUD();
      if (res.justCompleted) {
        this._markExperienceComplete();
      }
      return;
    }

    if (ep.kind === 'brinicle') {
      const res = stepBrinicleEpisode(ep, dt);
      const goalX = ep.anchorX - 185 + Math.sin(s.time * 0.45) * 42;
      const goalDepth = 30 + Math.sin(s.time * 0.65) * 16;
      const goalAngle = Math.cos(s.time * 0.65) * 0.16;
      w.x += (goalX - w.x) * Math.min(1, dt * 1.4);
      w.depth += (goalDepth - w.depth) * Math.min(1, dt * 1.6);
      w.angle += (goalAngle - w.angle) * Math.min(1, dt * 2.5);
      w.swimFreq = 3.2;

      const targetBpm = computeWeddellTargetBpm(w.depth, false, false);
      w.bpm += (targetBpm - w.bpm) * Math.min(1, dt * 2);
      w.oxygen = Math.max(35, w.oxygen - dt * 0.25);
      s.sonarLabel =
        computeBrineDensityExcess(ep.brineSalinityPsu, ep.brineTempC) > 20
          ? 'Dense Plume'
          : 'Ice Vision';

      if (ep.touchedDown) {
        for (const c of s.creatures) {
          if (c.data.kind === 'sea_star' || c.data.kind === 'sea_urchin') {
            if (Math.abs(c.x - ep.anchorX) <= ep.webRadiusPx) {
              c.frozenProgress = Math.min(1, (c.frozenProgress ?? 0) + dt * 0.48);
            }
          }
        }
      }

      if (res.chapterChanged || res.touchedDownNow) {
        this._announceEpisodeChapter(ep.chapter);
      }
      this._syncMissionHUD();
      if (res.justCompleted) {
        this._markExperienceComplete();
      }
      return;
    }

    const res = stepHydrothermalEpisode(ep, dt);
    const goalX = ep.anchorX - 215 + Math.sin(s.time * 0.4) * 52;
    const goalDepth =
      ep.chapter === 0
        ? 2245 + Math.min(1, ep.elapsed / 16) * 95
        : 2350 + Math.sin(s.time * 0.5) * 10;
    const goalAngle = ep.chapter === 0 ? 0.36 : Math.cos(s.time * 0.5) * 0.12;
    w.x += (goalX - w.x) * Math.min(1, dt * 1.4);
    w.depth += (goalDepth - w.depth) * Math.min(1, dt * 1.6);
    w.angle += (goalAngle - w.angle) * Math.min(1, dt * 2.4);
    w.swimFreq = s.diver === 'seal' ? 3.4 : 2.8;

    const targetBpm =
      s.diver === 'seal' ? computeSealTargetBpm(w.depth) : computeTargetBpm(w.depth);
    w.bpm += (targetBpm - w.bpm) * Math.min(1, dt * 2);
    w.oxygen = Math.max(25, w.oxygen - dt * 0.25);

    const boil = computeWaterBoilingPoint(ep.pressureAtm);
    s.sonarLabel = boil.isSupercritical ? 'No Boil (241 atm)' : 'Vent Scan';

    this.episodeAudioTimer += dt;
    if (this.episodeAudioTimer >= 9.5) {
      this.episodeAudioTimer = 0;
      this.audio.playVentRumble();
    }

    if (res.chapterChanged) {
      this._announceEpisodeChapter(ep.chapter);
    }
    this._syncMissionHUD();
    if (res.justCompleted) {
      this._markExperienceComplete();
    }
  }

  /** Animates the dramatic surface breach leap and splashdown before transitioning to `BREATHING`. */
  private _updateBreaching(_dt: number, centerX: number): void {
    const s = this.state;
    const w = s.whale;
    const isSeal = s.diver === 'seal';
    const dur = isSeal ? 2.2 : 3.8;
    const p = Math.min(1, s.phaseTimer / dur);
    const arc = Math.sin(p * Math.PI);
    if (isSeal) {
      // Realistic shallow surface porpoising (0–2m clear of choppy waves, never an 18m whale leap)
      w.depth = 3.5 - arc * 5.2 + p * 0.5;
      w.x = centerX - 75 + p * 110;
      w.angle = -0.35 + p * 0.7;
      w.swimFreq = 6.2;
    } else {
      w.depth = 10 - arc * 26 + p * 2;
      w.x = centerX - 90 + p * 120;
      w.angle = -0.7 + p * 1.3;
      w.swimFreq = 6.5;
    }

    if (p > 0.78 && !s.breachSplashed) {
      s.breachSplashed = true;
      this._emitSplash(w.x, 0, isSeal ? 18 : 32);
      this.audio.playSplash();
      this._addPopup(w.x, -4, isSeal ? 'Porpoise Splash! 🦭' : 'SPLASH! 🌊', '#74f2ff');
    }

    if (p >= 1) {
      s.breachSplashed = false;
      s.phase = 'BREATHING';
      s.phaseTimer = 0;
      s.breathCount = 0;
      if (isSeal) {
        this._setStory(
          '💨',
          'SURFACE BREATHING & EXHALE • 0M',
          'Charging Super-Blood — Then Exhaling!',
          'His heart beats ~100 bpm as he packs oxygen into his huge blood volume (20% of his weight!) and dark muscles. Right before diving, watch him EXHALE through his snout!'
        );
      } else {
        this._setStory(
          '💨',
          'OXYGEN RECHARGE • 0M',
          'Filling Up with Super-Oxygen!',
          'He rests at the surface ("logging") and blows a tall 45° forward spout from his left-front blowhole! Instead of keeping air in his lungs, he packs oxygen into his dark-red muscles (myoglobin) for a 60-minute dive!'
        );
      }
    }
  }

  /** Animates surface recovery breaths, oxygen recharge, blowhole spouts, and pre-dive exhalation for seals. */
  private _updateBreathing(dt: number, centerX: number): void {
    const s = this.state;
    const w = s.whale;
    const isSeal = s.diver === 'seal';
    const isWeddell = s.diver === 'weddell';
    const isNarwhal = s.diver === 'narwhal';
    const isWhaleSleep = s.isSleepDive && s.diver === 'whale';
    const isCalmSleep = s.isSleepDive && (s.diver === 'whale' || isWeddell || isNarwhal);
    const dur = isSeal || isWeddell ? 4.4 : (isCalmSleep ? 3.4 : 5.2);
    w.depth += (1.4 - w.depth) * Math.min(1, dt * 4);
    w.angle += (0 - w.angle) * Math.min(1, dt * 4);
    w.x += (centerX - w.x) * Math.min(1, dt * 1.2);
    w.swimFreq = isSeal || isWeddell ? 2.6 : (isCalmSleep ? 1.4 : 2.2);
    w.oxygen = Math.min(100, w.oxygen + dt * 8.5);
    const targetSurfBpm = isSeal ? 100 : isWeddell ? 75 : 60;
    w.bpm += (targetSurfBpm - w.bpm) * Math.min(1, dt * 2.5);

    if (isSeal || isWeddell) {
      if (s.breathCount === 0 && s.phaseTimer >= 1.1) {
        s.breathCount = 1;
        this._addPopup(w.x + 60, -12, isWeddell ? 'Charging Spleen O₂! 🩸' : 'Loading Blood O₂! 🩸', '#fb7185');
      } else if (s.breathCount === 1 && s.phaseTimer >= 3.2) {
        s.breathCount = 2;
        this._emitSealBreath(w);
        this._addPopup(w.x + 65, -14, 'EXHALE Before Diving! 💨', '#5bf5c8');
      }
    } else {
      const maxSpouts = isCalmSleep ? 2 : 3;
      const nextSpoutAt = 0.7 + s.breathCount * 1.4;
      if (s.breathCount < maxSpouts && s.phaseTimer >= nextSpoutAt) {
        s.breathCount += 1;
        this._emitSpout(w);
        this._addPopup(
          w.x + 85,
          -14,
          s.breathCount === maxSpouts
            ? '100% Oxygen! Ready! 💨'
            : isNarwhal
              ? 'Crisp Arctic Breath! 💨'
              : 'WHOOSH! 45° Spout! 💨',
          '#5bf5c8'
        );
      }
    }

    if (s.phaseTimer >= dur) {
      w.oxygen = 100;
      if (isWhaleSleep) {
        s.phase = 'DESCENDING';
        s.phaseTimer = 0;
        this._setStory(
          '🐋',
          'SINKING INTO VERTICAL DRIFT SLEEP',
          'Tilting Tails-Down Beneath the Waves...',
          'Instead of diving nose-first, his heavy hind body sinks quietly beneath the waves while warm, buoyant spermaceti oil in his huge head floats him nose-up into silent vertical rest!'
        );
      } else if (isNarwhal && s.isSleepDive) {
        s.phase = 'DESCENDING';
        s.phaseTimer = 0;
        this._setStory(
          '🦄',
          'SETTLING BENEATH THE ICE LEAD',
          'Drifting Quietly Under the Arctic Pack Ice...',
          'Our Narwhal slips gently beneath the open Baffin Bay ice lead, preparing to rest one hemisphere of his brain while keeping the other alert for shifting sea ice!'
        );
      } else if (isWeddell && s.isSleepDive) {
        s.phase = 'DESCENDING';
        s.phaseTimer = 0;
        this._setStory(
          '❄️',
          'SETTLING BENEATH THE BREATHING HOLE',
          'Floating Calmly Below the Fast Ice...',
          'Our Weddell seal settles gently beneath his glowing turquoise breathing hole for a peaceful under-ice float nap!'
        );
      } else {
        s.phase = 'FLUKING';
        s.phaseTimer = 0;
        if (isNarwhal) {
          this._setStory(
            '🦄',
            'ARCTIC PACK-ICE DIVE • DIVING!',
            'Into the Freezing Baffin Bay Deep!',
            'Lungs full and 3-meter sensory tusk leading the way! Our dorsal-finless Narwhal pitches steeply downward beneath the Northern Lights toward deep Arctic trenches!'
          );
        } else if (isWeddell) {
          this._setStory(
            '❄️',
            'BREATHING-HOLE PLUNGE • DIVING!',
            'Slipping Beneath the Antarctic Fast Ice!',
            'Exhaled and spleen charged with red blood cells! Our Weddell seal glides straight down through his glowing ice hole to hunt Antarctic silverfish and toothfish!'
          );
        } else if (isSeal) {
          this._setStory(
            '🦭',
            'FLIPPER PLUNGE • DIVING!',
            s.isSleepDive ? 'Exhaled & Sinking to Drift-Sleep!' : 'Exhaled & Sinking Into the Deep!',
            s.isSleepDive
              ? 'With empty lungs, our bull elephant seal glides calmly down toward quiet ~300m drift-sleep waters!'
              : 'With empty lungs and oxygen locked inside his super-rich blood, our bull elephant seal pitches nose-down and glides straight toward his hunting ground!'
          );
        } else {
          this._setStory(
            '🐋',
            'FLUKING UP • DIVING!',
            'Tail Flukes High — Into the Deep!',
            'Lungs full, muscles charged! Our bull arches his back, lifts his giant triangular tail flukes high into the Antarctic air, and plunges straight down into the icy blue!'
          );
        }
      }
    }
  }

  /** Animates the Sperm Whale’s steep fluke-up dive initiation before entering `DESCENDING`. */
  private _updateFluking(): void {
    const s = this.state;
    const w = s.whale;
    const isSeal = s.diver === 'seal';
    const dur = isSeal ? 2.1 : 2.5;
    const p = Math.min(1, s.phaseTimer / dur);
    w.angle = p * 1.16;
    w.depth = 1.2 + p * p * 26;
    w.swimFreq = isSeal ? 5.2 : 4.6;
    if (p > 0.35 && Math.random() < 0.32) {
      this._emitSplash(w.x - (isSeal ? 52 : 75), 0, 2);
    }
    if (p >= 1) {
      s.phase = 'DESCENDING';
      s.phaseTimer = 0;
    }
  }

  /** Drives deep descent physics (bradycardia, lung collapse, stroke-and-glide buoyancy, milestones, and sonar). */
  private _updateDescending(dt: number, centerX: number): void {
    const s = this.state;
    const w = s.whale;
    const isSeal = s.diver === 'seal';
    const isWeddell = s.diver === 'weddell';
    const isNarwhal = s.diver === 'narwhal';
    const isWhaleSleep = s.isSleepDive && s.diver === 'whale';
    const isWeddellSleep = s.isSleepDive && isWeddell;
    const isNarwhalSleep = s.isSleepDive && isNarwhal;
    const isDeep = !s.isSleepDive && s.targetDepth > 1000;
    const descentRate = isWhaleSleep || isWeddellSleep || isNarwhalSleep
      ? 4.6
      : (s.isSleepDive ? 36 : (isNarwhal ? (isDeep ? 54 : 38) : isWeddell ? 30 : isSeal ? (isDeep ? 54 : 38) : (isDeep ? 58 : 42)));
    w.depth += descentRate * dt;

    if (isWhaleSleep) {
      // Smoothly settle tails-down into vertical ~85° head-up drift posture while quieting flukes
      const sinkT = Math.min(1, Math.max(0, (w.depth - 1.6) / Math.max(1, s.sleepDepth - 1.6)));
      const smoothSink = sinkT * sinkT * (3 - 2 * sinkT);
      w.x += (centerX - w.x) * Math.min(1, dt * 1.6);
      const targetSleepAngle = -1.48 * smoothSink;
      w.angle += (targetSleepAngle - w.angle) * Math.min(1, dt * 3.5);
      w.swimFreq = Math.max(0, 1.4 * (1 - sinkT));
    } else if (isWeddellSleep || isNarwhalSleep) {
      w.x += (centerX - w.x) * Math.min(1, dt * 2.0);
      w.angle += ((isNarwhalSleep ? -0.06 : -0.22) - w.angle) * Math.min(1, dt * 2.8);
      w.swimFreq = 1.2;
    } else {
      w.x = centerX + Math.sin(s.time * 0.7) * (s.isSleepDive ? 28 : 48);
      let targetDescPitch = 1.02;
      if (!s.isSleepDive && s.seafloorDepth !== null && w.depth >= s.seafloorDepth - 55) {
        const distAboveFloor = Math.max(0, s.seafloorDepth - w.depth);
        const flareT = Math.max(0, Math.min(1, 1 - (distAboveFloor - 16) / 39));
        targetDescPitch = 1.02 * (1 - flareT) + 0.16 * flareT;
      }
      w.angle += (targetDescPitch - w.angle) * Math.min(1, dt * 3);
      if (!s.isSleepDive && s.seafloorDepth !== null) {
        const floorGuard = computeBenthicDiverTarget(
          s.diver,
          w.scale,
          w.x,
          s.targetDepth,
          0,
          s.phaseTimer,
          s.seafloorDepth,
          this.pxPerMeter
        );
        w.depth = applySafeFloorClearance(w.depth, floorGuard.maxSafeDepth, dt);
      }
      w.swimFreq = isNarwhal ? 3.2 : isWeddell ? 2.8 : isSeal ? 2.4 : 3.0;
    }

    const nearSeafloorFlare =
      !s.isSleepDive && s.seafloorDepth !== null && w.depth >= s.seafloorDepth - 55;
    const glide = computeStrokeAndGlideState({
      diver: s.diver,
      depthMeters: w.depth,
      lungVolume: w.lungVolume,
      phase: s.phase,
      isGoingDown: true,
      isSleepDive: s.isSleepDive,
      nearSeafloorFlare,
      inEpisode: false,
    });
    const rawGlide = (w.glideFactor ?? 0) + (glide.glideFactor - (w.glideFactor ?? 0)) * Math.min(1, dt * 2.4);
    w.glideFactor = rawGlide > 0.992 ? 1 : rawGlide < 0.008 ? 0 : rawGlide;
    w.flukeEffortPct = Math.round((1 - w.glideFactor) * 100);
    if (w.glideFactor >= 0.72 && !s.triggeredMilestones.has('glide_mode_engaged')) {
      s.triggeredMilestones.add('glide_mode_engaged');
      this._addPopup(w.x + 76, w.depth - 14, 'Gliding (Freefall) • -50% O₂ 🌊', '#4cffdc');
      this.audio.playGlideEngage();
    }

    const targetBpm = isNarwhal
      ? computeNarwhalTargetBpm(w.depth, isNarwhalSleep, false)
      : isWeddell
        ? computeWeddellTargetBpm(w.depth, isWeddellSleep, false)
        : isSeal
          ? computeSealTargetBpm(w.depth)
          : (isWhaleSleep ? 22 : computeTargetBpm(w.depth));
    w.bpm += (targetBpm - w.bpm) * Math.min(1, dt * 2.2);
    w.oxygen = Math.max(
      15,
      w.oxygen - dt * computeOxygenDrainPerSec(w.bpm, s.diver, false, false, w.glideFactor)
    );

    if (s.isSleepDive && w.depth >= s.sleepDepth) {
      s.phase = 'SLEEPING';
      s.phaseTimer = 0;
      this._narrate(
        isNarwhal
          ? 'sleep_narwhal'
          : isWeddell
            ? 'sleep_weddell'
            : isSeal
              ? 'sleep_seal'
              : 'sleep_whale'
      );
      if (isNarwhal) {
        this._addPopup(w.x, w.depth - 24, 'Half-Brain Ice-Lead Sleep 🧠💤', '#a5b4fc');
        this._setStory(
          '🧠',
          `HALF-BRAIN ICE-LEAD SLEEP • ${Math.round(w.depth)}M`,
          'One Hemisphere Sleeps While the Other Watches the Ice!',
          'Because Arctic pack ice shifts constantly, our Narwhal drifts gently beneath the ice lead while shutting down one brain hemisphere at a time—swapping sides so he never loses his breathing crack!'
        );
      } else if (isWeddell) {
        this._addPopup(w.x, w.depth - 10, 'Zzz... Under-Ice Float Nap! 💤', '#a5f3fc');
        this._setStory(
          '💤',
          `BREATHING-HOLE FLOAT NAP • ${Math.round(w.depth)}M`,
          'Peaceful Rest Beneath the Fast Ice!',
          'Hanging weightlessly just meters beneath the glowing turquoise breathing hole, our Weddell seal slows to ~12 bpm—completely safe from open-ocean killer whales and leopard seals!'
        );
      } else if (isSeal) {
        this._addPopup(w.x, w.depth - 10, 'Zzz... Drift-Dive Sleep Spiral! 💤', '#a5f3fc');
        this._setStory(
          '💤',
          `SLEEP SPIRAL DRIFT DIVE • ${Math.round(w.depth)}M`,
          'Dedicated 30-Minute Drift Nap — No Hunting!',
          'Unlike hunting dives, elephant seals take dedicated ~30-minute drift-sleep dives around ~300 m! Safely below surface predators, he flips upside down in full-brain REM sleep and spirals downward like a falling leaf (~6 bpm)!'
        );
      } else {
        this._addPopup(w.x - 130, w.depth + 10, 'Silent Pod Drift Sleep 💤', '#a5f3fc');
        this._setStory(
          '💤',
          `VERTICAL DRIFT SLEEP • ${Math.round(w.depth)}M`,
          'Motionless Pod Suspended Just Beneath the Waves!',
          'Buoyed head-up by warm spermaceti oil in his massive forehead, he stops kicking completely! The silent pod hangs vertically 10–20 m completely underwater for ~12 minutes (~7% of their day)—often almost unresponsive while resting!'
        );
      }
      return;
    }

    if (isNarwhal) {
      const laser = computeNarwhalLaserSonar(w.depth, s.targetDepth, null, false);
      s.sonarLabel = isNarwhalSleep ? 'Half-Brain Rest' : laser.label;
      if (!isNarwhalSleep && laser.active) {
        s.sonarTimer -= dt;
        if (s.sonarTimer <= 0) {
          s.sonarTimer = laser.clickInterval;
          w.sonarFlash = 1;
          this.audio.playNarwhalClick(laser.isBuzz);
          if (Math.random() < 0.32) {
            this._addPopup(w.x + 115, w.depth - 8, '5° Laser Sonar 🎯', '#38e8ff');
          }
        }
      }
      for (const m of NARWHAL_DESCENT_MILESTONES) {
        if (w.depth >= m.depth && !s.triggeredMilestones.has(m.depth)) {
          s.triggeredMilestones.add(m.depth);
          this._setStory(m.icon, m.phase, m.title, m.text);
          const cue = getDescentMilestoneCueId('narwhal', m.depth);
          if (cue) this._narrate(cue);
        }
      }
    } else if (isWeddell) {
      const trill = computeWeddellTrillStatus(w.depth, false, false);
      s.sonarLabel = isWeddellSleep ? 'Silent Rest' : trill.label;
      if (!isWeddellSleep && trill.active) {
        s.sonarTimer -= dt;
        if (s.sonarTimer <= 0) {
          s.sonarTimer = 2.8 + Math.random() * 1.6;
          w.trillGlow = 1;
          this.audio.playWeddellTrill();
          if (Math.random() < 0.55) {
            this._addPopup(w.x + 68, w.depth - 6, 'Sci-Fi Laser Trill! 🛸', '#c4b5fd');
          }
        }
      }
      for (const m of WEDDELL_DESCENT_MILESTONES) {
        if (w.depth >= m.depth && !s.triggeredMilestones.has(m.depth)) {
          s.triggeredMilestones.add(m.depth);
          this._setStory(m.icon, m.phase, m.title, m.text);
          const cue = getDescentMilestoneCueId('weddell', m.depth);
          if (cue) this._narrate(cue);
        }
      }
    } else if (isSeal) {
      const sense = computeWhiskerTracking(w.depth, s.targetDepth, null, false);
      s.sonarLabel = sense.label;
      w.whiskerGlow = sense.active ? 0.55 + sense.proximity * 0.45 : 0;

      for (const m of SEAL_DESCENT_MILESTONES) {
        if (w.depth >= m.depth && !s.triggeredMilestones.has(m.depth)) {
          s.triggeredMilestones.add(m.depth);
          this._setStory(m.icon, m.phase, m.title, m.text);
          const cue = getDescentMilestoneCueId('seal', m.depth);
          if (cue) this._narrate(cue);
        }
      }
    } else {
      const targetCool = !s.isSleepDive && w.depth > 150 ? 1 : 0;
      w.spermacetiCool += (targetCool - w.spermacetiCool) * Math.min(1, dt * 1.4);

      if (isWhaleSleep) {
        s.sonarLabel = 'Silent Rest';
      } else {
        const echo = computeDescentEcholocation(w.depth, s.targetDepth);
        s.sonarLabel = echo.label;
        if (echo.active) {
          s.sonarTimer -= dt;
          if (s.sonarTimer <= 0) {
            s.sonarTimer = echo.clickInterval;
            this._emitSonar(w, echo.isBuzz, echo.proximity);
            if (Math.random() < (echo.proximity > 0.6 ? 0.35 : 0.28)) {
              this._addPopup(
                w.x + 80,
                w.depth + 8,
                echo.proximity > 0.65 ? `Closing in! ${echo.freqKhz} kHz 📡` : 'CLICK... 230 dB 📡',
                echo.proximity > 0.65 ? '#ffd166' : '#38e8ff'
              );
            }
          }
        }
      }

      for (const m of DESCENT_MILESTONES) {
        if (w.depth >= m.depth && !s.triggeredMilestones.has(m.depth)) {
          s.triggeredMilestones.add(m.depth);
          this._setStory(m.icon, m.phase, m.title, m.text);
          const cue = getDescentMilestoneCueId('whale', m.depth);
          if (cue) this._narrate(cue);
        }
      }
    }

    if (!s.isSleepDive && w.depth >= s.targetDepth - 14 && s.prey) {
      this._beginHuntingCurrentStop();
    }
  }

  /** Enters `HUNTING` for the current foraging stop, positioning prey ahead of the diver and triggering hunt narration. */
  private _beginHuntingCurrentStop(): void {
    const s = this.state;
    const w = s.whale;
    if (!s.prey) return;

    const isSeal = s.diver === 'seal';
    const total = Math.max(1, s.foragingStops.length);
    const stepNum = Math.min(total, s.currentStopIndex + 1);
    const pData = s.targetPreyData;

    s.phase = 'HUNTING';
    s.phaseTimer = 0;
    s.huntDir = 1;
    const huntCue = getHuntCueId(s.diver, pData.id, pData.habitat);
    this._narrate(huntCue);
    w.facing = 1;
    w.upsideDown = false;
    s.prey.data = pData;
    s.prey.visible = true;
    s.prey.caught = false;
    s.prey.inked = false;
    s.prey.lastJetBurst = false;
    s.prey.x = w.x + 265;
    s.prey.facing = 1;
    s.prey.angle = 0;
    s.prey.hopJetting = false;
    if (pData.habitat === 'benthic' && s.seafloorDepth !== null) {
      const preyBaseFloor =
        s.bathymetry && s.bathymetry.length > 0
          ? computeBathymetryBaseDepthAtX(s.bathymetry, s.seafloorDepth, s.prey.x)
          : s.seafloorDepth;
      const startMotion = computeBenthicPreyMotion(
        pData.id,
        s.prey.x,
        0,
        preyBaseFloor,
        this.pxPerMeter
      );
      s.prey.depth = startMotion.depth;
      s.prey.angle = startMotion.pitchRad;
      s.prey.mantleExpand = startMotion.mantleExpand;
      s.prey.hopJetting = startMotion.isBursting;
    } else {
      s.prey.depth = s.targetDepth;
    }

    const isDeepHunt = s.targetDepth > 1000;
    if (s.diver === 'narwhal') {
      this._setStory(
        pData.emoji,
        `ARCTIC HUNT ${stepNum}/${total} • ${s.targetDepth}M`,
        `Tusk-Tap Ambush #${stepNum}: ${pData.name}!`,
        `Locking on with his 5° laser-beam sonar, our Narwhal closes in to deliver a quick lateral Tusk-Tap Stun before vacuum-suctioning the ${pData.name} whole!`
      );
    } else if (s.diver === 'weddell') {
      this._setStory(
        pData.emoji,
        `UNDER-ICE HUNT ${stepNum}/${total} • ${s.targetDepth}M`,
        `Bubble-Flush Ambush #${stepNum}: ${pData.name}!`,
        `Our Weddell seal blows crisp bursts of air bubbles to startle the ${pData.name} into open water, then darts forward with Spleen-Turbo oxygen!`
      );
    } else if (isSeal) {
      this._setStory(
        pData.emoji,
        `HUNT ${stepNum}/${total} • ${isDeepHunt ? `RECORD ${s.targetDepth}M!` : `${s.targetDepth}M CHASE`}`,
        `Whisker Lock #${stepNum}: ${pData.name}!`,
        `Feeling the water ripples with his super-sensitive whiskers and spotting faint glows with huge eyes, our elephant seal charges after the ${pData.name}!`
      );
    } else {
      this._setStory(
        pData.emoji,
        `HUNT ${stepNum}/${total} • ${isDeepHunt ? `MIDNIGHT ${s.targetDepth}M!` : `${s.targetDepth}M CHASE`}`,
        `Catch #${stepNum}: Hunting ${pData.name}!`,
        `${pData.huntFact} Our whale levels out horizontally, chasing the fleeing prey as slow clicks ramp into a rapid 10–30 kHz terminal buzz!`
      );
    }
  }

  /** Swims the diver smoothly between consecutive foraging stops (respecting shallow waypoints and seafloor clearance). */
  private _updateRepositioning(dt: number, centerX: number): void {
    const s = this.state;
    const w = s.whale;
    const isSeal = s.diver === 'seal';
    const goalDepth = s.repositionWaypoint !== null ? s.repositionWaypoint : s.targetDepth;
    const goingUp = goalDepth < w.depth;

    const delta = Math.abs(goalDepth - w.depth);
    const travelRate = computeRepositionVerticalRate(s.diver, delta, goingUp, s.phaseTimer);
    w.depth = goingUp
      ? Math.max(goalDepth, w.depth - travelRate * dt)
      : Math.min(goalDepth, w.depth + travelRate * dt);

    const approachingShelf =
      s.repositionWaypoint === null &&
      s.targetPreyData.habitat === 'benthic' &&
      s.bathymetry !== null &&
      s.bathymetry !== undefined &&
      s.bathymetry.length > 0;
    const shelfCrestX = approachingShelf
      ? s.bathymetry![s.bathymetry!.length - 1]!.x
      : -Infinity;
    const horizSpeed = approachingShelf && w.x < shelfCrestX - 100 ? SHELF_APPROACH_SPEED_PX : 68;
    w.x += horizSpeed * dt;
    const targetCamX = Math.max(0, w.x - centerX);
    s.cameraX += (targetCamX - s.cameraX) * Math.min(1, dt * 4);
    w.facing = 1;
    let targetPitch = goingUp ? -0.58 : 0.72;
    if (s.seafloorDepth !== null) {
      if (!goingUp && w.depth >= s.seafloorDepth - 55) {
        const distAboveFloor = Math.max(0, s.seafloorDepth - w.depth);
        const flareT = Math.max(0, Math.min(1, 1 - (distAboveFloor - 16) / 39));
        targetPitch = 0.72 * (1 - flareT) + 0.16 * flareT;
      }
      const floorGuard = computeBenthicDiverTarget(
        s.diver,
        w.scale,
        w.x,
        goalDepth,
        0,
        s.phaseTimer,
        s.seafloorDepth,
        this.pxPerMeter
      );
      w.depth = applySafeFloorClearance(w.depth, floorGuard.maxSafeDepth, dt);
    }
    w.angle += (targetPitch - w.angle) * Math.min(1, dt * 3.5);
    w.swimFreq = isSeal ? 4.4 : 3.4;

    const nearSeafloorFlare =
      !goingUp && s.seafloorDepth !== null && w.depth >= s.seafloorDepth - 55;
    const glide = computeStrokeAndGlideState({
      diver: s.diver,
      depthMeters: w.depth,
      lungVolume: w.lungVolume,
      phase: s.phase,
      isGoingDown: !goingUp,
      isSleepDive: s.isSleepDive,
      nearSeafloorFlare,
      inEpisode: false,
    });
    const rawGlide = (w.glideFactor ?? 0) + (glide.glideFactor - (w.glideFactor ?? 0)) * Math.min(1, dt * 2.4);
    w.glideFactor = rawGlide > 0.992 ? 1 : rawGlide < 0.008 ? 0 : rawGlide;
    w.flukeEffortPct = Math.round((1 - w.glideFactor) * 100);
    if (w.glideFactor >= 0.72 && !s.triggeredMilestones.has('glide_mode_engaged')) {
      s.triggeredMilestones.add('glide_mode_engaged');
      this._addPopup(w.x + 76, w.depth - 14, 'Gliding (Freefall) • -50% O₂ 🌊', '#4cffdc');
      this.audio.playGlideEngage();
    }

    const targetBpm =
      s.diver === 'narwhal'
        ? computeNarwhalTargetBpm(w.depth, false, false)
        : s.diver === 'weddell'
          ? computeWeddellTargetBpm(w.depth, false, false)
          : isSeal
            ? computeSealTargetBpm(w.depth)
            : computeTargetBpm(w.depth);
    w.bpm += (targetBpm - w.bpm) * Math.min(1, dt * 2.2);
    w.oxygen = Math.max(
      14,
      w.oxygen - dt * computeOxygenDrainPerSec(w.bpm, s.diver, false, false, w.glideFactor)
    );

    if (s.diver === 'narwhal') {
      const laser = computeNarwhalLaserSonar(w.depth, goalDepth, null, false);
      s.sonarLabel = goingUp ? 'Ice Lead Scan' : laser.label;
    } else if (s.diver === 'weddell') {
      const trill = computeWeddellTrillStatus(w.depth, false, false);
      s.sonarLabel = goingUp ? 'Ice Recon' : trill.label;
    } else if (isSeal) {
      const sense = computeWhiskerTracking(w.depth, goalDepth, null, false);
      s.sonarLabel = goingUp ? 'Shallow Recon 👁️' : sense.label;
      w.whiskerGlow = sense.active ? 0.5 : 0;
    } else {
      const targetCool = w.depth > 150 ? 1 : 0;
      w.spermacetiCool += (targetCool - w.spermacetiCool) * Math.min(1, dt * 1.4);
      const echo = computeDescentEcholocation(w.depth, Math.max(w.depth + 80, goalDepth));
      s.sonarLabel = echo.active ? echo.label : 'Searching';
      if (echo.active) {
        s.sonarTimer -= dt;
        if (s.sonarTimer <= 0) {
          s.sonarTimer = Math.max(0.45, echo.clickInterval);
          this._emitSonar(w, false, echo.proximity * 0.6);
        }
      }
    }

    if (s.repositionWaypoint !== null && Math.abs(w.depth - s.repositionWaypoint) <= 10) {
      s.repositionWaypoint = null;
      s.phaseTimer = 0;
      this._syncMissionHUD();
      const stepNum = Math.min(s.foragingStops.length, s.currentStopIndex + 1);
      this._addPopup(w.x + 65, w.depth - 8, 'Diving Back Down! ⬇️', '#38e8ff');
      const art = /^[aeiou]/i.test(s.targetPreyData.name) ? 'an' : 'a';
      this._setStory(
        '⬇️',
        `DIVING TO NEXT PREY • HUNT ${stepNum}/${s.foragingStops.length}`,
        `Heading Back Down for ${s.targetPreyData.name}!`,
        `After coming up closer toward bright sunlit waters, our ${isSeal ? 'elephant seal' : 'sperm whale'} dives smoothly down toward ${s.targetDepth} m to track ${art} ${s.targetPreyData.name}!`
      );
      return;
    }

    const preyFloorAhead =
      approachingShelf && s.bathymetry
        ? computeBathymetryBaseDepthAtX(
            s.bathymetry,
            s.seafloorDepth ?? OPEN_OCEAN_TRENCH_DEPTH,
            w.x + 265
          )
        : s.targetDepth + 14;
    const shelfReady =
      !approachingShelf ||
      (w.x >= shelfCrestX - 160 && Math.abs(preyFloorAhead - (s.targetDepth + 14)) <= 30) ||
      s.phaseTimer >= 12;
    if (s.repositionWaypoint === null && Math.abs(w.depth - s.targetDepth) <= 14 && s.prey && shelfReady) {
      this._beginHuntingCurrentStop();
    }
  }

  /** Animates species-unique sleep dives (Elephant Seal spiral, Sperm Whale logging, Weddell float, Narwhal half-brain). */
  private _updateSleeping(dt: number, centerX: number): void {
    const s = this.state;
    const w = s.whale;
    const isSeal = s.diver === 'seal';
    const isWeddell = s.diver === 'weddell';
    const isNarwhal = s.diver === 'narwhal';
    const dur = isNarwhal ? 5.6 : isWeddell ? 5.2 : isSeal ? 5.5 : 6.5;
    const p = Math.min(1, s.phaseTimer / dur);

    if (isNarwhal) {
      // Unihemispheric "Half-Brain" Ice-Lead Drift Sleep (6–14m, alternating hemispheres!)
      w.upsideDown = false;
      w.facing = 1;
      w.x += (centerX - w.x) * Math.min(1, dt * 1.6);
      const bob = s.sleepDepth + Math.sin(s.time * 0.55) * 0.5;
      w.depth += (bob - w.depth) * Math.min(1, dt * 2.0);
      w.angle += (Math.sin(s.time * 0.4) * 0.04 - w.angle) * Math.min(1, dt * 2.5);
      w.swimFreq = 0.8;
      w.sleepHemisphere = Math.floor(s.phaseTimer / 2.2) % 2 === 0 ? 'left' : 'right';
      w.bpm += (computeNarwhalTargetBpm(w.depth, true, false) - w.bpm) * Math.min(1, dt * 2.5);
      w.oxygen = Math.max(20, w.oxygen - dt * computeOxygenDrainPerSec(w.bpm, 'narwhal', true, false));
      s.sonarLabel = `Half-Brain (${w.sleepHemisphere === 'left' ? 'L' : 'R'} Sleep)`;

      if (Math.random() < 0.06) {
        this._addPopup(w.x + 40, w.depth - 8, '🧠💤', '#a5b4fc');
      }

      if (p >= 1) {
        s.phase = 'ASCENDING';
        s.phaseTimer = 0;
        this._addPopup(w.x, w.depth - 8, 'Both Hemispheres Awake — Surfacing! 🦄', '#5bf5c8');
        this._setStory(
          '🦄',
          'WAKING UNDER THE ARCTIC ICE LEAD',
          'Returning to the Open Ice Crack!',
          'After resting both halves of his brain in turn while tracking the shifting Arctic pack ice, our Narwhal glides up to the ice lead for fresh polar air!'
        );
      }
    } else if (isWeddell) {
      // Peaceful Under-Ice Breathing-Hole Float Nap (~4–10m)
      w.upsideDown = false;
      w.facing = 1;
      w.x += (centerX - w.x) * Math.min(1, dt * 1.8);
      const bob = s.sleepDepth + Math.sin(s.time * 0.7) * 0.45;
      w.depth += (bob - w.depth) * Math.min(1, dt * 2.2);
      w.angle += (-0.28 + Math.sin(s.time * 0.5) * 0.05 - w.angle) * Math.min(1, dt * 2.8);
      w.swimFreq = 0;
      w.bpm += (computeWeddellTargetBpm(w.depth, true, false) - w.bpm) * Math.min(1, dt * 2.5);
      w.oxygen = Math.max(20, w.oxygen - dt * computeOxygenDrainPerSec(w.bpm, 'weddell', true, false));
      s.sonarLabel = 'Under-Ice Nap';

      if (Math.random() < 0.06) {
        this._addPopup(w.x + (Math.random() - 0.5) * 35, w.depth - 7, '💤', '#a5f3fc');
      }

      if (p >= 1) {
        s.phase = 'ASCENDING';
        s.phaseTimer = 0;
        this._addPopup(w.x, w.depth - 8, 'Refreshed — Returning to Breathing Hole! ❄️', '#5bf5c8');
        this._setStory(
          '❄️',
          'WAKING UP BENEATH THE ICE',
          'Returning to the Glowing Breathing Hole!',
          'After a peaceful ~15-minute float nap at ~12 bpm right beneath the fast ice, our Weddell seal glides upward into his turquoise breathing hole for fresh Antarctic air!'
        );
      }
    } else if (isSeal) {
      // Dedicated Drift-Dive REM "Sleep Spiral" (~30 min simulated)
      w.upsideDown = p > 0.14 && p < 0.90;
      w.depth += 10 * dt;
      w.x = centerX + Math.sin(p * Math.PI * 3.5) * 62;
      w.angle = -0.35 + Math.cos(p * Math.PI * 3.5) * 0.22;
      w.swimFreq = 0;
      w.bpm += (computeSealTargetBpm(w.depth, true) - w.bpm) * Math.min(1, dt * 3);
      w.oxygen = Math.max(18, w.oxygen - dt * computeOxygenDrainPerSec(w.bpm, 'seal', true, false));
      s.sonarLabel = '💤 REM Drift Sleep';

      if (Math.random() < 0.08) {
        this._addPopup(w.x + (Math.random() - 0.5) * 40, w.depth - 8, '💤', '#a5f3fc');
      }

      if (p >= 1) {
        w.upsideDown = false;
        s.phase = 'ASCENDING';
        s.phaseTimer = 0;
        this._addPopup(w.x, w.depth - 10, 'Nap Complete — Swimming Up! 🦭', '#5bf5c8');
        this._setStory(
          '🦭',
          `WAKING UP FROM DRIFT SLEEP • ${Math.round(w.depth)}M`,
          'Restored & Heading Back to the Surface!',
          'After ~30 minutes of deep drift sleep at ~6 bpm, our bull elephant seal flips upright and kicks his rear flippers toward the sea ice for fresh oxygen!'
        );
      }
    } else {
      // Sperm Whale passive motionless vertical drift-sleep pod (Miller et al. 2008: ~10–15 min, ~10–20m, snout submerged)
      w.upsideDown = false;
      w.facing = 1;
      w.x += (centerX - w.x) * Math.min(1, dt * 1.5);
      const swellBob = s.sleepDepth + Math.sin(s.time * 0.5) * 0.55;
      w.depth += (swellBob - w.depth) * Math.min(1, dt * 2.0);
      const naturalRestTilt = -1.48 + Math.sin(s.time * 0.42) * 0.055;
      w.angle += (naturalRestTilt - w.angle) * Math.min(1, dt * 3.0);
      w.swimFreq = 0;
      w.bpm += (16 - w.bpm) * Math.min(1, dt * 2.2);
      w.oxygen = Math.max(18, w.oxygen - dt * computeOxygenDrainPerSec(w.bpm, 'whale', true, false));
      s.sonarLabel = '💤 Passive Drift Sleep';

      if (Math.random() < 0.055) {
        this._addPopup(w.x + (Math.random() < 0.5 ? -85 : 85), w.depth - 6, '💤', '#a5f3fc');
      }

      if (p >= 1) {
        s.phase = 'ASCENDING';
        s.phaseTimer = 0;
        this._addPopup(w.x - 140, w.depth + 14, 'Gently Waking Up! 🐋', '#5bf5c8');
        this._setStory(
          '🐋',
          'DRIFT SLEEP COMPLETE • RISING CALMLY',
          'Waking Up & Leveling Out Toward Air!',
          'After ~12 minutes of still vertical rest with the pod, our bull sperm whale wakes gently, sweeps his tail flukes, and glides back to the sunlit surface!'
        );
      }
    }
  }

  /** Runs the multi-stage chase, struggle/tug, suction capture, benthic skimming, and stop-to-stop bathymetry transition. */
  private _updateHunting(dt: number, centerX: number): void {
    const s = this.state;
    const w = s.whale;
    const prey = s.prey;
    if (!prey) return;

    const isSeal = s.diver === 'seal';
    const isWeddell = s.diver === 'weddell';
    const isNarwhal = s.diver === 'narwhal';
    const struggleLevel = s.targetPreyData.struggleLevel;
    const isEpic = struggleLevel === 'epic';
    const isSquid = s.targetPreyData.id.includes('squid');
    const huntDur = s.huntDuration || 7.5;
    const p = Math.min(1, s.phaseTimer / huntDur);

    w.oxygen = Math.max(14, w.oxygen - dt * computeOxygenDrainPerSec(w.bpm, s.diver, false, true));
    const huntBpm = isNarwhal
      ? computeNarwhalTargetBpm(w.depth, false, true)
      : isWeddell
        ? computeWeddellTargetBpm(w.depth, false, true)
        : (isSeal ? 14 : 18);
    w.bpm += (huntBpm - w.bpm) * Math.min(1, dt * 2);
    w.swimFreq = isNarwhal ? 6.6 : isWeddell ? 7.0 : isSeal ? 7.2 : 6.2;
    w.facing = 1;

    const noseX = w.x + (isNarwhal ? 145 : isWeddell ? 68 : isSeal ? 74 : 95);
    if (isNarwhal) {
      const distPx = Math.hypot(prey.x - noseX, (prey.depth - w.depth) * this.pxPerMeter);
      const laser = computeNarwhalLaserSonar(w.depth, s.targetDepth, distPx, prey.caught);
      s.sonarLabel = laser.label;
      if (!prey.caught) {
        s.sonarTimer -= dt;
        if (s.sonarTimer <= 0) {
          s.sonarTimer = laser.clickInterval;
          w.sonarFlash = 1;
          this.audio.playNarwhalClick(laser.isBuzz);
        }
        // Tusk-Tap Stun! right as the tusk reaches the fleeing Arctic prey
        if (p > 0.56 && p < 0.70 && !prey.inked) {
          prey.inked = true;
          w.tuskPulse = 1.0;
          this.audio.playTuskTap();
          this._emitSparkles(prey.x, prey.depth, '#f5b942', 14);
          this._addPopup(prey.x, prey.depth - 12, 'Tusk-Tap Stun! ⚡', '#f5b942');
        }
      }
    } else if (isWeddell) {
      const trill = computeWeddellTrillStatus(w.depth, true, prey.caught);
      s.sonarLabel = trill.label;
      if (!prey.caught) {
        s.sonarTimer -= dt;
        if (s.sonarTimer <= 0) {
          s.sonarTimer = 1.65;
          this.audio.playBubbleFlush();
          this._emitSplash(noseX + 12, w.depth, 7);
          if (Math.random() < 0.65) {
            this._addPopup(noseX + 26, w.depth - 8, 'Bubble Flush! 🫧', '#7dd3fc');
          }
        }
      }
    } else if (isSeal) {
      const distPx = Math.hypot(prey.x - noseX, (prey.depth - w.depth) * this.pxPerMeter);
      const sense = computeWhiskerTracking(w.depth, s.targetDepth, distPx, prey.caught);
      s.sonarLabel = sense.label;
      w.whiskerGlow = sense.active ? 0.6 + sense.proximity * 0.4 : 0;
    } else {
      const buzz = computeHuntingBuzz(
        prey.x,
        prey.depth,
        noseX,
        w.depth,
        this.pxPerMeter,
        prey.caught
      );
      s.sonarLabel = buzz.label;
      s.sonarTimer -= dt;
      if (s.sonarTimer <= 0 && !prey.caught) {
        s.sonarTimer = buzz.buzzInterval;
        this._emitSonar(w, true, 0.75 + buzz.proximity * 0.25);
      }
    }

    const mouthOffset = getDiverMouthOffset(s.diver);
    const stage2Start = struggleLevel === 'none' ? 0.76 : 0.72;
    const stage3At = struggleLevel === 'none' ? 0.88 : 0.90;

    if (p < stage2Start) {
      // STAGE 1: Forward horizontal pursuit! Prey ALWAYS flees away; diver ALWAYS swims forward.
      const chaseT = p / stage2Start;
      prey.facing = 1;

      if (isSquid) {
        const jet = computeSquidJetCycle(s.phaseTimer, 1.05);
        prey.mantleExpand = jet.mantleExpand;
        const baseSpeed = isEpic ? 96 : 82;
        prey.x += baseSpeed * jet.speedMultiplier * dt;
        prey.depth = s.targetDepth + Math.sin(s.phaseTimer * 3.8) * (jet.isJetting ? 8 : 3.5);

        if (jet.isJetting && !prey.lastJetBurst) {
          prey.lastJetBurst = true;
          this._emitSplash(prey.x - 16, prey.depth, 4);
        } else if (!jet.isJetting) {
          prey.lastJetBurst = false;
        }
      } else if (s.targetPreyData.habitat === 'benthic' && s.seafloorDepth !== null) {
        const preyBaseFloor =
          s.bathymetry && s.bathymetry.length > 0
            ? computeBathymetryBaseDepthAtX(s.bathymetry, s.seafloorDepth, prey.x)
            : s.seafloorDepth;
        const motion = computeBenthicPreyMotion(
          s.targetPreyData.id,
          prey.x,
          s.phaseTimer,
          preyBaseFloor,
          this.pxPerMeter
        );
        prey.x += motion.speedPxPerSec * dt;
        prey.depth = motion.depth;
        prey.angle = motion.pitchRad;
        prey.mantleExpand = motion.mantleExpand;
        prey.hopJetting = motion.isBursting;
        if (motion.kickSilt && Math.random() < 0.25) {
          this._emitSiltCloud(prey.x - 10, preyBaseFloor, 2);
        }
      } else {
        prey.x += 90 * dt;
        prey.depth = s.targetDepth + Math.sin(s.phaseTimer * 2.6) * 7;
        prey.angle = 0;
        prey.hopJetting = false;
      }

      const targetGap = 265 * (1 - chaseT) + mouthOffset * chaseT;
      const desiredX = prey.x - targetGap;
      w.x = Math.max(w.x + 48 * dt, w.x + (desiredX - w.x) * Math.min(1, dt * 4.5));

      if (s.targetPreyData.habitat === 'benthic' && s.seafloorDepth !== null) {
        const benthic = computeBenthicDiverTarget(
          s.diver,
          w.scale,
          w.x,
          prey.depth,
          chaseT,
          s.phaseTimer,
          s.seafloorDepth,
          this.pxPerMeter
        );
        const prevDepth = w.depth;
        const maxHuntStep = 55 * dt;
        const rawStep = (benthic.targetDepth - w.depth) * Math.min(1, dt * 3.8);
        w.depth += Math.max(-maxHuntStep, Math.min(maxHuntStep, rawStep));
        w.depth = applySafeFloorClearance(w.depth, benthic.maxSafeDepth, dt);

        const verticalRate = (w.depth - prevDepth) / Math.max(0.001, dt);
        const targetAngle = Math.max(
          -0.18,
          Math.min(0.22, benthic.targetPitchRad + verticalRate * 0.006)
        );
        w.angle += (targetAngle - w.angle) * Math.min(1, dt * 4.5);

        if (benthic.isLunging && Math.random() < 0.26) {
          this._emitSiltCloud(w.x + mouthOffset * 0.5, s.seafloorDepth, 3);
        }
      } else {
        const undulation = Math.sin(s.phaseTimer * 2.0) * 5 * (1 - chaseT);
        const targetDepth = prey.depth + undulation;
        const prevDepth = w.depth;
        const maxHuntStep = 55 * dt;
        const rawStep = (targetDepth - w.depth) * Math.min(1, dt * 3.2);
        w.depth += Math.max(-maxHuntStep, Math.min(maxHuntStep, rawStep));
        if (s.seafloorDepth !== null) {
          const pelagicFloorGuard = computeBenthicDiverTarget(
            s.diver,
            w.scale,
            w.x,
            prey.depth,
            0,
            s.phaseTimer,
            s.seafloorDepth,
            this.pxPerMeter
          );
          w.depth = applySafeFloorClearance(w.depth, pelagicFloorGuard.maxSafeDepth, dt);
        }

        const verticalRate = (w.depth - prevDepth) / Math.max(0.001, dt);
        const targetAngle = Math.max(-0.2, Math.min(0.2, verticalRate * 0.014));
        w.angle += (targetAngle - w.angle) * Math.min(1, dt * 5);
      }

      w.jawOpen = p > 0.52 ? Math.min(1, (p - 0.52) / 0.18) : 0;

      const targetCamX = Math.max(0, (w.x + prey.x) * 0.5 - centerX);
      s.cameraX += (targetCamX - s.cameraX) * Math.min(1, dt * 4.5);
    } else if (p < stage3At) {
      // STAGE 2: Prey-scaled catch & fight-back ('none' = instant suction slurp; 'medium' = twist/dodge; 'epic' = full thrash)
      if (!prey.inked) {
        prey.inked = true;
        this._emitSparkles(
          prey.x,
          prey.depth,
          isEpic ? '#ff3864' : '#38e8ff',
          isEpic ? 32 : (struggleLevel === 'none' ? 12 : 20)
        );
        if ((prey.data.id === 'glass_squid' || prey.data.id === 'warty_squid') && prey.depth > 220) {
          this._emitSparkles(prey.x, prey.depth, '#22d3ee', 14);
        }
        if (struggleLevel === 'none') {
          this._addPopup(prey.x, prey.depth - 12, 'Instant Suction Slurp! 😮', '#5bf5c8');
        } else {
          this._addPopup(
            prey.x,
            prey.depth - 14,
            isEpic ? 'Caught! Colossal Squid Fights Back! ⚡' : 'Caught! Prey Twists in Jaws! ⚡',
            '#ffd166'
          );
        }
        if (isEpic) {
          this._setStory(
            '⚡',
            'MOUTH CATCH & FIGHT-BACK!',
            'Caught in Jaws — Thrashing in the Dark!',
            getDiverInteraction(s.targetPreyData, s.diver)
          );
        }
      }

      const struggleIntensity = struggleLevel === 'epic' ? 1.0 : (struggleLevel === 'medium' ? 0.45 : 0.08);
      w.x += (68 + Math.sin(s.time * 11.3) * 42 * struggleIntensity + Math.cos(s.time * 17.7) * 20 * struggleIntensity) * dt;
      const vertScale = s.seafloorDepth !== null ? 0.45 : 1;
      w.depth += (Math.sin(s.time * 9.4) * 18 + Math.cos(s.time * 15.1) * 11) * struggleIntensity * vertScale * dt;
      const targetAngle =
        (Math.sin(s.time * 13.2) * 0.24 + Math.cos(s.time * 18.7) * 0.12) * struggleIntensity;
      w.angle += (targetAngle - w.angle) * Math.min(1, dt * 8);
      w.jawOpen = struggleLevel === 'none' ? 0.85 : 0.72 + Math.sin(s.time * 22) * 0.22;

      prey.facing = struggleLevel === 'none' ? 1 : (Math.sin(s.time * 14) > 0 ? 1 : -1);
      prey.mantleExpand = 0.5 + Math.sin(s.time * 18) * 0.4 * struggleIntensity;
      prey.x = w.x + mouthOffset + Math.sin(s.time * 21) * 7 * struggleIntensity;
      prey.depth = w.depth + 2 + Math.cos(s.time * 19) * 4.5 * struggleIntensity;

      if (s.seafloorDepth !== null) {
        const benthicGuard = computeBenthicDiverTarget(
          s.diver,
          w.scale,
          w.x,
          prey.depth,
          1.0,
          s.phaseTimer,
          s.seafloorDepth,
          this.pxPerMeter
        );
        w.depth = applySafeFloorClearance(w.depth, benthicGuard.maxSafeDepth, dt);
        w.angle = Math.max(-0.18, Math.min(0.22, w.angle));
        prey.depth = Math.min(
          prey.depth,
          computeSeafloorDepthAtX(s.seafloorDepth, prey.x, this.pxPerMeter) - 3.2
        );
        prey.angle = 0;
        prey.hopJetting = false;
      }

      if (struggleLevel !== 'none' && Math.random() < 0.28) {
        this._emitSparkles(prey.x, prey.depth, isEpic ? '#ff3864' : '#7ef9ff', 3);
      }
      if (s.seafloorDepth !== null && Math.random() < 0.26) {
        this._emitSiltCloud(prey.x, s.seafloorDepth, 3);
      }

      const targetCamX = Math.max(0, w.x + 40 - centerX);
      s.cameraX += (targetCamX - s.cameraX) * Math.min(1, dt * 4.5);
    } else if (!prey.caught) {
      // STAGE 3: Overpowered — swallow & move on!
      prey.caught = true;
      prey.visible = false;
      w.jawOpen = 0;
      w.upsideDown = false;
      w.angle = 0;
      w.whiskerGlow = 0;
      this.discoveredPrey.add(s.targetPreyData.id);
      s.caughtPreyThisTrip.push(s.targetPreyData);
      this._syncMissionHUD();
      this._updateSpottedBadge();
      this._emitSparkles(w.x + mouthOffset, w.depth, '#ffd166', 32);
      this.audio.playVictory();
      const caughtSoFar = s.caughtPreyThisTrip.length;
      const totalStops = Math.max(1, s.foragingStops.length);
      this._addPopup(
        w.x + 70,
        w.depth - 12,
        `Caught ${s.targetPreyData.name} (${caughtSoFar}/${totalStops})! 🎉`,
        '#5bf5c8'
      );
      const hasMoreStops = s.currentStopIndex + 1 < s.foragingStops.length;
      this._setStory(
        '🎉',
        hasMoreStops ? `CATCH ${caughtSoFar} OF ${totalStops} COMPLETE!` : 'FINAL CATCH COMPLETE!',
        `Got the ${s.targetPreyData.name}!`,
        getCatchCompleteStoryText(s.diver, hasMoreStops)
      );
    } else {
      if (s.targetPreyData.habitat === 'benthic' && s.seafloorDepth !== null) {
        const cruiseGuard = computeBenthicDiverTarget(
          s.diver,
          w.scale,
          w.x,
          s.targetDepth,
          0,
          s.phaseTimer,
          s.seafloorDepth,
          this.pxPerMeter
        );
        w.depth += (cruiseGuard.maxSafeDepth - w.depth) * Math.min(1, dt * 3.0);
        w.depth = applySafeFloorClearance(w.depth, cruiseGuard.maxSafeDepth, dt);
        w.angle += (cruiseGuard.targetPitchRad - w.angle) * Math.min(1, dt * 4);
      } else {
        w.angle += (0 - w.angle) * Math.min(1, dt * 4);
      }
      w.x += 75 * dt;
      const targetCamX = Math.max(0, w.x - centerX);
      s.cameraX += (targetCamX - s.cameraX) * Math.min(1, dt * 4);
    }

    if (p >= 1) {
      w.facing = 1;
      w.upsideDown = false;
      w.jawOpen = 0;
      w.whiskerGlow = 0;

      if (s.currentStopIndex + 1 < s.foragingStops.length) {
        const prevDepth = Math.round(w.depth);
        s.currentStopIndex += 1;
        const nextStop = s.foragingStops[s.currentStopIndex];
        s.targetPreyData = nextStop.preyData;
        s.targetDepth = nextStop.depth;
        s.huntDuration = nextStop.huntDuration;
        const nextGoal = nextStop.climbCloserDepth ?? nextStop.depth;
        const estTravelRate = computeRepositionVerticalRate(
          s.diver,
          Math.abs(nextGoal - w.depth),
          nextGoal < w.depth,
          1
        );
        s.bathymetry = appendBathymetryTransition(
          s.bathymetry,
          w.x,
          w.depth,
          s.seafloorDepth,
          nextStop.depth,
          nextStop.preyData.habitat === 'benthic',
          nextStop.climbCloserDepth,
          estTravelRate,
          nextStop.preyData.habitat === 'benthic' ? SHELF_APPROACH_SPEED_PX : 68,
          this.pxPerMeter
        );
        if (s.bathymetry && s.bathymetry.length > 0) {
          const localFloor = computeBathymetryBaseDepthAtX(
            s.bathymetry,
            OPEN_OCEAN_TRENCH_DEPTH,
            w.x
          );
          s.seafloorDepth = localFloor < OPEN_OCEAN_TRENCH_DEPTH - 50 ? localFloor : null;
        } else {
          s.seafloorDepth = null;
        }
        s.repositionWaypoint = nextStop.climbCloserDepth;
        s.phase = 'REPOSITIONING';
        s.phaseTimer = 0;
        this._syncMissionHUD();

        const stepNum = s.currentStopIndex + 1;
        const total = s.foragingStops.length;
        const nextArt = /^[aeiou]/i.test(nextStop.preyData.name) ? 'an' : 'a';
        if (s.repositionWaypoint !== null) {
          this._addPopup(w.x + 65, w.depth - 10, 'Climbing Closer to Surface! ⬆️', '#38e8ff');
          this._setStory(
            '⬆️',
            `SHALLOW EXCURSION • NEXT CATCH ${stepNum}/${total}`,
            'Swimming Up Closer to the Sunlit Surface!',
            `Between catches, our ${isSeal ? 'elephant seal' : 'sperm whale'} climbs back up toward ~${s.repositionWaypoint} m closer to bright ocean waters before diving after ${nextArt} ${nextStop.preyData.name} at ${nextStop.depth} m!`
          );
        } else if (nextStop.depth < prevDepth) {
          this._addPopup(w.x + 65, w.depth - 10, `Rising to ${nextStop.depth}m! ⬆️`, '#38e8ff');
          this._setStory(
            '⬆️',
            `CLIMBING SHALLOWER • CATCH ${stepNum}/${total}`,
            `Rising to ${nextStop.depth} m for ${nextStop.preyData.name}!`,
            `Climbing upward from ${prevDepth} m closer toward the surface, our ${isSeal ? 'bull elephant seal' : 'bull sperm whale'} scans shallower waters for ${nextArt} ${nextStop.preyData.name}!`
          );
        } else {
          this._addPopup(w.x + 65, w.depth + 10, `Diving to ${nextStop.depth}m! ⬇️`, '#ffd166');
          this._setStory(
            '⬇️',
            `DIVING TO NEW LAYER • CATCH ${stepNum}/${total}`,
            `Diving Deeper to ${nextStop.depth} m!`,
            `Following echoes and water wakes deeper from ${prevDepth} m down to ${nextStop.depth} m to stalk ${nextArt} ${nextStop.preyData.name}!`
          );
        }
        return;
      }

      s.phase = 'ASCENDING';
      s.phaseTimer = 0;
      // Preserve s.bathymetry / s.seafloorDepth so the seabed scrolls smoothly off the bottom as the diver ascends!
      const isWeddell = s.diver === 'weddell';
      const isNarwhal = s.diver === 'narwhal';
      this._setStory(
        '⬆️',
        isNarwhal
          ? 'RETURNING TO ARCTIC ICE LEAD'
          : isWeddell
            ? 'RETURNING TO BREATHING HOLE'
            : 'ASCENDING TO THE SURFACE',
        isNarwhal
          ? 'Gliding Up Toward the Northern Lights!'
          : isWeddell
            ? 'Gliding Up Toward the Glowing Ice Hole!'
            : isSeal
              ? 'Kicking Upward & Re-Warming!'
              : 'Warming Up & Floating Home!',
        isNarwhal
          ? 'Scanning ahead with his 5° laser sonar to thread the narrow gap in the Arctic pack ice, our Narwhal glides smoothly upward toward the open ice lead!'
          : isWeddell
            ? 'Guided by the glowing turquoise shaft of sunlight pouring through his fast-ice breathing hole, our Weddell seal kicks upward as his spleen relaxes!'
            : isSeal
              ? 'Because elephant seals are slightly heavier than water, he actively kicks his rear flippers upward while warm blood slowly returns to his skin and flippers!'
              : 'Our whale pumps warm blood to his head to melt his waxy spermaceti oil—making him lighter and buoyant so he glides smoothly upward through the dark ocean!'
      );
    }
  }

  /** Climbs the diver back to `0 m` while gradually warming spermaceti, relaxing vasoconstriction, and preserving seafloor continuity. */
  private _updateAscending(dt: number, centerX: number): void {
    const s = this.state;
    const w = s.whale;
    const isSeal = s.diver === 'seal';
    const isWeddell = s.diver === 'weddell';
    const isNarwhal = s.diver === 'narwhal';
    const isWhaleSleep = s.isSleepDive && s.diver === 'whale';
    const isWeddellSleep = s.isSleepDive && isWeddell;
    const isNarwhalSleep = s.isSleepDive && isNarwhal;
    const isDeep = !s.isSleepDive && s.targetDepth > 1000;
    const ascentRate = isWhaleSleep || isWeddellSleep || isNarwhalSleep
      ? 5.5
      : (s.isSleepDive ? 38 : (isNarwhal ? (isDeep ? 86 : 62) : isWeddell ? 46 : isSeal ? (isDeep ? 84 : 62) : (isDeep ? 92 : 66)));
    w.depth = Math.max(0, w.depth - ascentRate * dt);
    const targetAscentX = s.cameraX + centerX + Math.sin(s.time * 0.8) * (s.isSleepDive ? 18 : 50);
    w.x += (targetAscentX - w.x) * Math.min(1, dt * 1.8);

    if (isWhaleSleep) {
      // Level out gently from vertical sleep posture toward horizontal as blowhole reaches the surface
      const climbFrac = Math.min(1, Math.max(0, 1 - (w.depth - 2) / Math.max(1, s.sleepDepth - 2)));
      const targetAngle = -1.48 * (1 - climbFrac) - 0.14 * climbFrac;
      w.angle += (targetAngle - w.angle) * Math.min(1, dt * 4);
      w.swimFreq = 2.4;
    } else {
      w.angle += (-0.95 - w.angle) * Math.min(1, dt * 3);
      w.swimFreq = isNarwhal ? 4.6 : isWeddell ? 5.2 : isSeal ? 5.8 : 3.5;
    }

    w.spermacetiCool += (0 - w.spermacetiCool) * Math.min(1, dt * 1.4);
    s.sonarLabel = isNarwhal ? 'Ice Lead Scan' : isWeddell ? 'Ice Vision' : isSeal ? 'Eyes & Whiskers' : 'Quiet';

    const targetBpm = isNarwhal
      ? computeNarwhalTargetBpm(w.depth, false, false)
      : isWeddell
        ? computeWeddellTargetBpm(w.depth, false, false)
        : isSeal
          ? computeSealTargetBpm(w.depth)
          : computeTargetBpm(w.depth);
    w.bpm += (targetBpm - w.bpm) * Math.min(1, dt * 2.5);
    w.oxygen = Math.max(12, w.oxygen - dt * computeOxygenDrainPerSec(w.bpm, s.diver, false, false));

    if (!s.isSleepDive && w.depth <= 160 && !s.triggeredMilestones.has('ascent_light')) {
      s.triggeredMilestones.add('ascent_light');
      this._setStory(
        '🌤️',
        'RETURNING TO SUNLIGHT • 150M',
        isNarwhal
          ? 'Arctic Ice Lead Ahead!'
          : isWeddell
            ? 'Turquoise Breathing Hole Ahead!'
            : 'Sunlight & Icebergs Ahead!',
        isNarwhal
          ? 'Pressure drops rapidly, his collapsed lungs re-expand, and the emerald glow of the Aurora Borealis shines through the open Arctic ice lead above!'
          : isWeddell
            ? 'Pressure drops rapidly, his collapsed lungs re-expand, and the glowing turquoise light of his fast-ice breathing hole guides him home!'
            : 'Pressure drops rapidly, his collapsed lungs safely re-expand, and bright Antarctic turquoise light shines down from the icy surface above!'
      );
    }

    if (w.depth <= 2) {
      s.phase = 'SURFACING';
      s.phaseTimer = 0;
      w.spermacetiCool = 0;
      if (!isWhaleSleep && !isWeddellSleep && !isNarwhalSleep) {
        this._emitSplash(w.x, 0, isSeal || isWeddell ? 18 : 28);
        this.audio.playSplash();
      }
      if (isSeal || isWeddell) {
        this._emitSealBreath(w);
      } else {
        this._emitSpout(w);
      }
      this._addPopup(
        w.x + 70,
        -14,
        s.isSleepDive ? 'Calm Surface Breath! 💨' : 'BIG RECOVERY BREATH! 💨',
        '#5bf5c8'
      );
      const caughtNames =
        s.caughtPreyThisTrip.length > 0
          ? s.caughtPreyThisTrip.map((item) => item.name).join(', ')
          : s.targetPreyData.name;
      const diverTitle = isNarwhal
        ? 'Arctic Narwhal'
        : isWeddell
          ? 'Weddell seal'
          : isSeal
            ? 'bull elephant seal'
            : 'bull sperm whale';
      this._setStory(
        isWhaleSleep || isWeddellSleep || isNarwhalSleep ? '💨' : isNarwhal ? '🌌' : isWeddell ? '❄️' : '🌈',
        isNarwhal
          ? 'BACK AT THE ARCTIC ICE LEAD • 0M'
          : isWeddell
            ? 'BACK AT THE BREATHING HOLE • 0M'
            : 'BACK AT THE SURFACE • 0M',
        isNarwhalSleep
          ? 'Refreshed After Half-Brain Ice-Lead Rest!'
          : isWeddellSleep
            ? 'Refreshed After an Under-Ice Nap!'
            : isWhaleSleep
              ? 'Refreshed After a Pod Drift Nap!'
              : isNarwhal
                ? 'Ahhhhhhhh! Crisp Arctic Air!'
                : 'Ahhhhhhhh! Fresh Antarctic Air!',
        s.isSleepDive
          ? `Our rested ${diverTitle} glides quietly back to the ${isNarwhal ? 'Arctic ice lead' : isWeddell ? 'breathing hole' : 'surface'} after a ${s.sleepDepth}m sleep dive!`
          : `Our agile ${diverTitle} returns to the ${isNarwhal ? 'open Arctic ice lead' : isWeddell ? 'glowing fast-ice breathing hole' : 'surface'} for fresh air after catching ${Math.max(1, s.caughtPreyThisTrip.length)} prey (${caughtNames}) down to ${s.maxDepthReached.toLocaleString()} meters!`
      );
      this._narrate(getReturnCueId(s.diver, s.isSleepDive));
    }
  }

  /** Animates triumphant surface recovery breaths and heart-rate rebound before displaying the Trip Complete modal. */
  private _updateSurfacing(dt: number): void {
    const s = this.state;
    const w = s.whale;
    const isSeal = s.diver === 'seal';
    const isWeddell = s.diver === 'weddell';
    const dur = s.isSleepDive ? 2.6 : 3.8;
    const secondSpoutAt = s.isSleepDive ? 1.1 : 1.8;
    w.depth += (1.2 - w.depth) * Math.min(1, dt * 4);
    w.angle += (0 - w.angle) * Math.min(1, dt * 3.5);
    w.oxygen = Math.min(100, w.oxygen + dt * 26);
    w.bpm += ((isWeddell ? 75 : isSeal ? 100 : 60) - w.bpm) * Math.min(1, dt * 3);
    w.swimFreq = s.isSleepDive ? 1.6 : 2.4;

    if (s.phaseTimer > secondSpoutAt && !s.secondRecoverySpout) {
      s.secondRecoverySpout = true;
      if (isSeal) {
        this._emitSealBreath(w);
      } else {
        this._emitSpout(w);
      }
    }

    if (s.phaseTimer >= dur) {
      s.secondRecoverySpout = false;
      this._markExperienceComplete();
    }
  }

  // ==================== WILDLIFE, EFFECTS & HUD SYNCHRONIZATION ====================

  /** Advances expanding sonar/coda rings, particles (spouts, bubbles, sparkles), and floating callout popups. */
  private _updateEffects(dt: number): void {
    const s = this.state;
    for (let i = s.sonarWaves.length - 1; i >= 0; i--) {
      const wave = s.sonarWaves[i];
      wave.radius += wave.speed * dt;
      if (wave.radius >= wave.maxRadius) {
        s.sonarWaves.splice(i, 1);
      }
    }

    for (let i = s.particles.length - 1; i >= 0; i--) {
      const p = s.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.depth += p.vDepth * dt;
      if (p.gravity) {
        p.vDepth += (p.gravity / this.pxPerMeter) * dt;
      }
      if (p.life <= 0) {
        s.particles.splice(i, 1);
      }
    }

    for (let i = s.popups.length - 1; i >= 0; i--) {
      const pop = s.popups[i];
      pop.life -= dt;
      pop.depth -= 5.5 * dt;
      if (pop.life <= 0) {
        s.popups.splice(i, 1);
      }
    }
  }

  /** Updates all nearby polar neighbors with collision avoidance, startle burglar-alarms, and Sperm Whale coda exchanges. */
  private _updateWildlife(dt: number): void {
    const s = this.state;
    const w = s.whale;
    const width = this.renderer.width;

    const avoidanceCtx = {
      dt,
      pxPerMeter: this.pxPerMeter,
      diver: s.diver,
      whale: w,
      prey: s.prey,
      seafloorDepth: s.seafloorDepth,
      bathymetry: s.episode ? null : s.bathymetry,
      cameraX: s.cameraX,
      viewportWidth: width,
      heroVx: this.heroVx,
      heroVDepth: this.heroVDepth,
      episodeHazard: s.episode ? getEpisodeHazard(s.episode) : null,
    };

    applyMarineCollisionAvoidance(s.creatures, avoidanceCtx);

    for (const c of s.creatures) {
      if (c.flashTimer > 0) c.flashTimer = Math.max(0, c.flashTimer - dt * 1.4);
      if (c.alarmTimer && c.alarmTimer > 0) c.alarmTimer = Math.max(0, c.alarmTimer - dt);
      if (c.codaGlow && c.codaGlow > 0) c.codaGlow = Math.max(0, c.codaGlow - dt * 2.4);

      const k = c.data.kind;
      const dyMeters = Math.abs(c.depth - w.depth);
      const dxPx = Math.abs(c.x - w.x);
      const maxDy = k === 'sperm_whale' ? 38 : k === 'jellyfish' || k === 'comb_jelly' ? 28 : 24;
      const maxDx = k === 'sperm_whale' ? 320 : k === 'jellyfish' || k === 'comb_jelly' ? 220 : 195;

      if (!c.interacted && dyMeters < maxDy && dxPx < maxDx) {
        c.interacted = true;
        c.flashTimer = 1.0;
        this.discoveredWildlife.add(c.data.id);
        s.spottedThisTrip.add(c.data.id);
        this._updateSpottedBadge();

        applyOrthogonalStartleImpulse(c, avoidanceCtx);

        if (k === 'penguin') {
          this._emitSparkles(c.x, c.depth, '#d8f6ff', 10);
          this._addPopup(c.x, c.depth - 8, 'Penguins zip past! 🐧', '#74f2ff');
        } else if (k === 'orca') {
          if (s.diver === 'whale') {
            this._emitSonar(w, false);
            this._addPopup(c.x, c.depth - 10, 'Bull whale clicks — Orca steers clear! 🐋', '#ffd166');
          } else {
            this._addPopup(c.x, c.depth - 10, 'DANGER! Seal dives away from Orcas! 🦭', '#fb7185');
          }
        } else if (k === 'leopard_seal') {
          this._addPopup(
            c.x,
            c.depth - 10,
            s.diver === 'whale' ? 'Leopard seal steers clear of giant bull! 🐆' : 'Patrolling Leopard Seal nearby! 🐆',
            '#ffd166'
          );
        } else if (k === 'crabeater_seal') {
          this._addPopup(c.x, c.depth - 8, 'Crabeater Seals hunting krill! 🦭', '#93c5fd');
        } else if (k === 'bottlenose_whale') {
          this._emitSonar(w, false);
          this._addPopup(c.x, c.depth - 10, 'Fellow deep-diving Bottlenose Whale! 🐳', '#38e8ff');
        } else if (k === 'elephant_seal') {
          this._addPopup(c.x, c.depth - 10, 'Fellow deep-diver! Sleeping Seal 💤', '#a5f3fc');
        } else if (k === 'sperm_whale') {
          const pattern = getSpermWhaleCodaPattern(this.tripNumber + Math.round(c.depth));
          if (s.diver === 'whale') {
            pattern.beatsSec.forEach((beat, idx) => {
              this.pendingCodaEvents.push({ delay: beat, source: 'hero', creature: c, beatIndex: idx });
              this.pendingCodaEvents.push({
                delay: 1.65 + beat,
                source: 'neighbor',
                creature: c,
                beatIndex: idx,
              });
            });
            s.sonarLabel = `Clan Coda (${pattern.label})`;
            this._addPopup(
              c.x,
              c.depth - 12,
              `${pattern.name} Coda! ${pattern.label} 🐋`,
              '#fbbf24'
            );
          } else {
            pattern.beatsSec.forEach((beat, idx) => {
              this.pendingCodaEvents.push({ delay: beat, source: 'neighbor', creature: c, beatIndex: idx });
            });
            this._addPopup(c.x, c.depth - 12, `Sperm Whale Coda: ${pattern.label} 🐋`, '#fbbf24');
          }
        } else if (k === 'krill') {
          this._addPopup(c.x, c.depth - 8, 'Krill swarm (too tiny!) 🦐', '#ff9aa2');
        } else if (k === 'lanternfish') {
          this._emitSparkles(c.x, c.depth, '#7ef9ff', 14);
          this._addPopup(c.x, c.depth - 8, 'Lanternfish flash cyan! ✨', '#38e8ff');
        } else if (k === 'icefish') {
          this._emitSparkles(c.x, c.depth, '#bae6fd', 12);
          this._addPopup(
            c.x,
            c.depth - 10,
            s.xrayMode
              ? 'Icefish X-Ray: 0% Hemoglobin Clear Blood! 🧊'
              : 'Antarctic Icefish — toggle X-Ray for Clear Blood! 🧊',
            '#bae6fd'
          );
        } else if (k === 'shark') {
          this._addPopup(
            c.x,
            c.depth - 10,
            s.diver === 'whale' ? 'Sleeper shark gives space! 🦈' : 'Seal stays alert near Sleeper Shark! 🦈',
            '#cbd5e1'
          );
        } else if (k === 'dragonfish') {
          this._emitSparkles(c.x, c.depth, '#fb7185', 16);
          this._addPopup(c.x, c.depth - 10, 'Red sniper-beam Dragonfish! 🔴', '#fb7185');
        } else if (k === 'sea_spider') {
          this._addPopup(c.x, c.depth - 10, 'Giant Sea Spider on the shelf! 🕷️', '#fecdd3');
        } else if (k === 'jellyfish' || k === 'comb_jelly') {
          c.alarmTimer = 4.2;
          this.audio.playBiolumPulse();
          this._emitSparkles(c.x, c.depth, '#22d3ee', 10);
          this._emitSparkles(c.x, c.depth, '#c084fc', 8);
          this._addPopup(
            c.x,
            c.depth - 10,
            k === 'jellyfish'
              ? 'Burglar Alarm! Spinning bioluminescent ring! 🪼'
              : 'Comb Jelly rainbow alarm wave! ✨',
            k === 'jellyfish' ? '#38e8ff' : '#e879f9'
          );
        } else {
          this._addPopup(c.x, c.depth - 8, `Spotted ${c.data.name}! ${c.data.emoji}`, '#5bf5c8');
        }
      }
    }
  }

  /** Synchronizes `#btn-brand` `aria-expanded` with whether an experience chooser or completion modal is visible. */
  private _syncBrandToggleState(): void {
    const isModalOpen =
      !this.dom.welcomeOverlay.classList.contains('hidden') ||
      !this.dom.completeOverlay.classList.contains('hidden');
    this.dom.btnBrand.setAttribute('aria-expanded', String(isModalOpen));
  }

  /** Hides any open experience modal (`welcome` or `complete`), dropping back cleanly to the live scene underneath. */
  private _closeExperienceModals(): void {
    this.dom.welcomeOverlay.classList.add('hidden');
    this.dom.completeOverlay.classList.add('hidden');
    this.dom.appRoot.classList.remove('is-onboarding');
    this._syncBrandToggleState();
  }

  /** Clears the top-left brand pill completion highlight when a new dive or episode starts. */
  private _clearBrandCompleteGlow(): void {
    this.dom.btnBrand.classList.remove('is-complete-ready');
    this.dom.btnBrand.setAttribute('aria-label', 'Choose ocean experience');
    this.dom.btnBrand.title = 'Choose ocean experience';
  }

  /** Transitions to `COMPLETE` without blocking the scene, lighting up `#btn-brand` to invite the next choice. */
  private _markExperienceComplete(): void {
    this.state.phase = 'COMPLETE';
    this.dom.btnBrand.classList.add('is-complete-ready');
    this.dom.btnBrand.setAttribute(
      'aria-label',
      'Expedition complete — click to open summary and choose your next experience'
    );
    this.dom.btnBrand.title = 'Expedition complete — click for summary & next experience';
    this._markDirty(true);
  }

  /** Populates and reveals the Expedition Complete summary modal with max depth, catches, and species met. */
  private _showCompleteModal(): void {
    const s = this.state;
    const isSeal = s.diver === 'seal';
    const isWeddell = s.diver === 'weddell';
    const isNarwhal = s.diver === 'narwhal';
    const maxDepth = s.isSleepDive ? s.sleepDepth : s.maxDepthReached;
    const isDeep = !s.isSleepDive && (isWeddell ? maxDepth >= 500 : maxDepth > 1000);
    const caught = s.caughtPreyThisTrip.length > 0 ? s.caughtPreyThisTrip : [s.targetPreyData];
    const caughtListText = caught.map((item) => item.name).join(', ');
    const caughtEmojis = caught.map((item) => item.emoji).join(' ');

    const pressureAtTarget = computeHydrostaticPressure(maxDepth);
    if (s.episode) {
      const ep = s.episode;
      const meta = EPISODE_CATALOG[ep.kind];
      this.dom.completeHero.innerHTML = `${diverSilhouetteSvg(s.diver, 'welcome-svg')} ${iconHtml('sparkles', 'complete-badge-icon')}`;
      this.dom.completeTitle.textContent = `${meta.title} — Episode Complete!`;
      this.dom.completeSummary.textContent = meta.scienceHook;
      this.dom.sumDepth.textContent = ep.kind === 'brinicle' ? `${ep.shelfDepth} m` : `${ep.seafloorDepth.toLocaleString()} m`;
      this.dom.sumPrey.textContent =
        ep.kind === 'brinicle'
          ? '-6.2°C Brine Icicle'
          : ep.kind === 'whalefall'
            ? '5-Year Abyssal Reef'
            : '380°C • 241 atm';
      this.dom.sumSpotted.textContent = `${s.spottedThisTrip.size} species`;
      this.dom.completeOverlay.classList.remove('hidden');
      this._syncBrandToggleState();
      return;
    }

    if (s.isSleepDive) {
      this.dom.completeHero.innerHTML = `${diverSilhouetteSvg(s.diver, 'welcome-svg')} ${iconHtml('moon', 'complete-badge-icon')}`;
      this.dom.completeTitle.textContent = isNarwhal
        ? `Half-Brain Ice-Lead Rest Complete (${Math.round(s.diveElapsedMinutes)} min)`
        : isWeddell
          ? `Under-Ice Float Nap Complete (${Math.round(s.diveElapsedMinutes)} min)`
          : isSeal
            ? `Restorative Drift Sleep Complete (${Math.round(s.diveElapsedMinutes)} min)`
            : `Pod Vertical Logging Nap Complete (${Math.round(s.diveElapsedMinutes)} min)`;
      this.dom.completeSummary.textContent = isNarwhal
        ? `Peaceful Arctic rest! Drifting gently at ${s.sleepDepth} m beneath the Baffin Bay ice lead, your Narwhal slept one brain hemisphere at a time while monitoring the shifting winter pack ice!`
        : isWeddell
          ? `Peaceful under-ice rest! Hanging safely beneath his glowing turquoise breathing hole at ${s.sleepDepth} m, your Weddell seal slowed to ~12 bpm and woke refreshed without hunting!`
          : isSeal
            ? `Peaceful ~${Math.round(s.diveElapsedMinutes)}-minute drift dive! Safe from surface predators at ${s.sleepDepth} m (${pressureAtTarget} atm), your bull elephant seal slowed to ~6 bpm, flipped upside down in REM Sleep Spiral, and returned refreshed without hunting!`
            : `Quiet rest! Alongside his pod ~${s.sleepDepth} m beneath the waves, your bull sperm whale drifted nose-up completely motionless in passive vertical sleep (~7% of his day) for ~${Math.round(s.diveElapsedMinutes)} minutes before waking calmly to breathe!`;
      this.dom.sumDepth.textContent = `${s.sleepDepth} m`;
      this.dom.sumPrey.textContent = isNarwhal
        ? 'Half-Brain Sleep'
        : isWeddell
          ? 'Breathing-Hole Nap'
          : isSeal
            ? 'REM Sleep Spiral'
            : 'Logging Sleep';
    } else {
      this.dom.completeHero.innerHTML = `${diverSilhouetteSvg(s.diver, 'welcome-svg')} ${iconHtml(isDeep ? 'trophy' : 'sparkles', 'complete-badge-icon')}`;
      this.dom.completeTitle.textContent = isDeep
        ? `LEGENDARY ${maxDepth.toLocaleString()}m ${isNarwhal ? 'Arctic ' : isWeddell ? 'Under-Ice ' : isSeal ? 'Seal ' : ''}Bout Complete!`
        : `${caught.length}-Prey ${isNarwhal ? 'Arctic ' : isWeddell ? 'Under-Ice ' : ''}Foraging Dive Complete!`;

      if (isNarwhal) {
        this.dom.completeSummary.textContent = `Extraordinary Arctic winter expedition! Beneath the Northern Lights, your Narwhal dove to ${maxDepth.toLocaleString()} meters (${pressureAtTarget} atm), scanned pitch-black trenches with 5° laser-beam sonar, stunned ${caught.length} distinct prey (${caughtListText}) with Tusk-Taps, and surfaced safely through the pack-ice lead!`;
      } else if (isWeddell) {
        this.dom.completeSummary.textContent = `Incredible under-ice expedition! Your Weddell seal slipped through the fast-ice breathing hole, fired his Spleen Oxygen Turbo down to ${maxDepth.toLocaleString()} meters (${pressureAtTarget} atm), flushed out ${caught.length} distinct prey (${caughtListText}) with bubbles, and returned safely beneath the ice!`;
      } else if (isSeal) {
        this.dom.completeSummary.textContent = `Awesome ~${Math.round(s.diveElapsedMinutes)}-minute multi-prey foraging dive! Your bull Southern Elephant Seal exhaled, reached ${maxDepth.toLocaleString()} meters (${pressureAtTarget} atm), dropped to ~8 bpm with core-only blood flow, and caught ${caught.length} different prey (${caughtListText}) before surfacing safely!`;
      } else {
        this.dom.completeSummary.textContent = isDeep
          ? `Incredible ~${Math.round(s.diveElapsedMinutes)}-minute dive! Your bull sperm whale braved ${pressureAtTarget} atmospheres in the Midnight Zone and hunted across multiple depth layers—catching ${caught.length} distinct prey (${caughtListText}) before surfacing safely!`
          : `Awesome ~${Math.round(s.diveElapsedMinutes)}-minute multi-prey dive! Your bull sperm whale reached ${maxDepth.toLocaleString()} meters, tracked down ${caught.length} distinct prey (${caughtListText}) with echolocation, and surfaced safely!`;
      }

      this.dom.sumDepth.textContent = `${maxDepth.toLocaleString()} m`;
      this.dom.sumPrey.innerHTML = `${caughtEmojis}<br><span style="font-size:0.78rem;opacity:0.9">${caught.length} caught</span>`;
    }
    this.dom.sumSpotted.textContent = `${s.spottedThisTrip.size} species`;

    this.dom.completeOverlay.classList.remove('hidden');
    this._syncBrandToggleState();
  }

  /** Flags the canvas and optionally HUD DOM for refresh on the next animation frame. */
  private _markDirty(hud = true): void {
    this.renderDirty = true;
    if (hud) this.hudDirty = true;
  }

  /** Writes `el.textContent` only when the formatted value changed since the previous HUD pass. */
  private _setTextIfChanged(key: string, el: Element, value: string): void {
    if (this.hudCache.get(key) === value) return;
    this.hudCache.set(key, value);
    el.textContent = value;
  }

  /** Writes an inline style property only when its serialized value changed since the previous HUD pass. */
  private _setStyleIfChanged(
    key: string,
    el: HTMLElement,
    prop: 'background' | 'boxShadow' | 'borderColor' | 'top' | 'width' | 'left',
    value: string
  ): void {
    if (this.hudCache.get(key) === value) return;
    this.hudCache.set(key, value);
    el.style[prop] = value;
  }

  /** Writes an attribute only when its string value changed since the previous HUD pass. */
  private _setAttrIfChanged(key: string, el: Element, attr: string, value: string): void {
    if (this.hudCache.get(key) === value) return;
    this.hudCache.set(key, value);
    el.setAttribute(attr, value);
  }

  /** Sets or deletes a `dataset` attribute only when its value changed since the previous HUD pass. */
  private _setDataIfChanged(key: string, el: HTMLElement, prop: string, value: string | null): void {
    const sentinel = value ?? '__DELETED__';
    if (this.hudCache.get(key) === sentinel) return;
    this.hudCache.set(key, sentinel);
    if (value === null) {
      delete el.dataset[prop];
    } else {
      el.dataset[prop] = value;
    }
  }

  /** Toggles a CSS class only when its boolean state changed since the previous HUD pass. */
  private _toggleClassIfChanged(key: string, el: Element, cls: string, force: boolean): void {
    const sentinel = force ? '1' : '0';
    if (this.hudCache.get(key) === sentinel) return;
    this.hudCache.set(key, sentinel);
    el.classList.toggle(cls, force);
  }

  /** Returns cached SVG polyline points for `depths`, recomputing only when the trace mutates. */
  private _getCachedDiveProfilePoints(depths: readonly number[]): string {
    const len = depths.length;
    const last = len > 0 ? depths[len - 1]! : Number.NaN;
    if (
      depths !== this.cachedTraceRef ||
      len !== this.cachedTraceLen ||
      last !== this.cachedTraceLast
    ) {
      this.cachedTraceRef = depths;
      this.cachedTraceLen = len;
      this.cachedTraceLast = last;
      this.cachedTracePoints = buildDiveProfilePoints(depths);
    }
    return this.cachedTracePoints;
  }

  /** Synchronizes the live telemetry HUD (depth ruler, sparkline, O₂, HR, lungs, pressure, temp, glide mode, and mobile bar). */
  private _updateHUD(): void {
    const s = this.state;
    const w = s.whale;
    const isSeal = s.diver === 'seal';
    const rawDepth = s.episode?.kind === 'whalefall' ? s.episode.carcassDepth : w.depth;
    const depth = Math.max(0, Math.round(rawDepth));

    this._setTextIfChanged('depthValue', this.dom.depthValue, depth.toLocaleString());
    const zone = getZoneForDepth(depth);
    const zoneName =
      zone.id === 'surface'
        ? s.diver === 'narwhal'
          ? 'Arctic Ice Lead'
          : s.diver === 'weddell'
            ? 'Fast-Ice Breathing Hole'
            : 'Polar Surface'
        : zone.name;
    this._setTextIfChanged('zoneName', this.dom.zoneName, zoneName);
    this._setTextIfChanged('zoneRange', this.dom.zoneRange, zone.range);
    this._setTextIfChanged(
      'zoneLightLabel',
      this.dom.zoneLightLabel,
      zone.lightLabel.replace(/^[^\p{L}\p{N}]+/u, '').trim()
    );
    this._setStyleIfChanged('zoneDotBg', this.dom.zoneDot, 'background', zone.dotColor);
    this._setStyleIfChanged('zoneDotShadow', this.dom.zoneDot, 'boxShadow', `0 0 10px ${zone.dotColor}`);
    this._setStyleIfChanged('zonePillBorder', this.dom.zonePill, 'borderColor', `${zone.dotColor}55`);

    const pct = Math.min(100, Math.max(0, (depth / 2400) * 100));
    this._setStyleIfChanged('whaleMarkerTop', this.dom.whaleMarker, 'top', `${pct}%`);
    this._setAttrIfChanged(
      'sparklinePoints',
      this.dom.depthSparklineLine,
      'points',
      this._getCachedDiveProfilePoints(s.diveTraceDepths)
    );

    const oxy = Math.round(w.oxygen);
    this._setTextIfChanged('valOxygen', this.dom.valOxygen, `${oxy}%`);
    this._setStyleIfChanged('barOxygenWidth', this.dom.barOxygen, 'width', `${oxy}%`);

    const bpm = Math.round(w.bpm);
    this._setTextIfChanged('valBpm', this.dom.valBpm, `${bpm} bpm`);
    const maxBpm = s.diver === 'weddell' ? 80 : isSeal ? 105 : 65;
    this._setStyleIfChanged('barBpmWidth', this.dom.barBpm, 'width', `${Math.min(100, (bpm / maxBpm) * 100)}%`);

    const lungPct = Math.round((w.lungVolume ?? 1) * 100);
    const lungText =
      lungPct <= 22
        ? `${lungPct}% Flat`
        : ((isSeal || s.diver === 'weddell') && lungPct <= 48 ? `${lungPct}% Exhaled` : `${lungPct}% Full`);
    this._setTextIfChanged('valLungs', this.dom.valLungs, lungText);
    this._setStyleIfChanged('barLungsWidth', this.dom.barLungs, 'width', `${lungPct}%`);

    const isEpisode = Boolean(s.episode);
    const isGliding = !isEpisode && (w.glideFactor ?? 0) >= 0.5;
    const isResting = !isEpisode && !isGliding && s.phase === 'SLEEPING';
    const isStroking = !isEpisode && !isGliding && !isResting;

    this._toggleClassIfChanged('glideHidden', this.dom.glideIndicator, 'hidden', isEpisode);
    this._toggleClassIfChanged('glideGliding', this.dom.glideIndicator, 'is-gliding', isGliding);
    this._toggleClassIfChanged('glideResting', this.dom.glideIndicator, 'is-resting', isResting);
    this._toggleClassIfChanged('glideStroking', this.dom.glideIndicator, 'is-stroking', isStroking);
    this._toggleClassIfChanged('barOxygenGliding', this.dom.barOxygen, 'is-gliding', isGliding);

    if (!isEpisode) {
      const thresholdM = getNegativeBuoyancyThreshold(s.diver);
      if (isGliding) {
        const effortPct = w.flukeEffortPct ?? 0;
        this._setTextIfChanged('glideEffortText', this.dom.glideEffortText, 'Gliding (Freefall)');
        this._setTextIfChanged(
          'glideTooltipTitle',
          this.dom.glideTooltipTitle,
          `Negative Buoyancy • ${effortPct}% Fluke Effort • -50% O₂`
        );
        this._setTextIfChanged(
          'glideTooltipBody',
          this.dom.glideTooltipBody,
          `Past ${thresholdM} m, water pressure folds the lungs flat so the diver becomes denser than seawater—coasting motionless in controlled freefall to cut oxygen burn in half!`
        );
      } else if (isResting) {
        this._setTextIfChanged('glideEffortText', this.dom.glideEffortText, 'Resting');
        this._setTextIfChanged(
          'glideTooltipTitle',
          this.dom.glideTooltipTitle,
          'Sleep Dive • 0% Fluke Effort'
        );
        this._setTextIfChanged(
          'glideTooltipBody',
          this.dom.glideTooltipBody,
          'Minimal heart rate and stillness stretch oxygen reserves during deep ocean rest.'
        );
      } else {
        this._setTextIfChanged('glideEffortText', this.dom.glideEffortText, 'Stroking');
        this._setTextIfChanged(
          'glideTooltipTitle',
          this.dom.glideTooltipTitle,
          `Active Swimming • ${w.flukeEffortPct ?? 100}% Fluke Effort`
        );
        this._setTextIfChanged(
          'glideTooltipBody',
          this.dom.glideTooltipBody,
          `Above ${thresholdM} m (or while hunting and ascending), the diver actively strokes flukes or flippers against buoyancy and gravity.`
        );
      }
    }

    const pressure = computeHydrostaticPressure(depth);
    this._setTextIfChanged('valPressure', this.dom.valPressure, `${pressure} atm`);
    this._setStyleIfChanged('barPressureWidth', this.dom.barPressure, 'width', `${Math.min(100, (pressure / 240) * 100)}%`);

    const temp = s.episode
      ? s.episode.localTempC.toFixed(1)
      : computeOceanTemperature(depth).toFixed(1);
    this._setTextIfChanged('valTemp', this.dom.valTemp, `${temp}°C`);

    this._setTextIfChanged('valSonar', this.dom.valSonar, s.sonarLabel || 'Quiet');
    this._setTextIfChanged('valDiveTime', this.dom.valDiveTime, `${Math.round(s.diveElapsedMinutes)} min`);

    // Sync compact mobile/tablet telemetry strip
    this._setTextIfChanged('mobDepth', this.dom.mobDepth, `${depth.toLocaleString()} m`);
    this._setTextIfChanged('mobOxygen', this.dom.mobOxygen, `${oxy}%`);
    this._setTextIfChanged('mobBpm', this.dom.mobBpm, `${bpm} bpm`);
    const shortZone =
      zone.id === 'surface'
        ? 'Surface'
        : zone.id === 'sunlight'
          ? 'Sunlight'
          : zone.id === 'twilight'
            ? 'Twilight'
            : 'Midnight';
    this._setTextIfChanged('mobZone', this.dom.mobZone, shortZone);

    this._syncPhaseStepper();
    this._syncEpisodeProgressBar();
  }

  /** Updates the 4-chapter progress stepper and active chapter highlights during Rare Ocean Episodes. */
  private _syncEpisodeProgressBar(): void {
    const s = this.state;
    const ep = s.episode;
    const rail = this.dom.episodeProgressRail;
    if (!this.started || (!ep && s.phase === 'IDLE')) {
      this._toggleClassIfChanged('epRailHidden', rail, 'hidden', true);
      this._setStyleIfChanged('epFillWidth', this.dom.episodeProgressFill, 'width', '0%');
      this._setAttrIfChanged('epAriaVal', rail, 'aria-valuenow', '0');
      this._setDataIfChanged('epDataZero', rail, 'progressZero', 'true');
      this._setDataIfChanged('epDataTheme', rail, 'theme', null);
      return;
    }

    let progress: { percent: number; chapterTicksPct: readonly [number, number, number] };
    let theme: string;
    if (ep) {
      progress = computeEpisodeProgress(ep);
      theme = ep.kind;
    } else {
      const activeStop = s.foragingStops[s.currentStopIndex];
      const huntDur = activeStop ? activeStop.huntDuration : s.huntDuration || 5.5;
      const raw = computeDiveProgress({
        diver: s.diver,
        phase: s.phase,
        phaseTimer: s.phaseTimer,
        depth: s.whale.depth,
        targetDepth: s.targetDepth,
        maxDepthReached: s.maxDepthReached,
        sleepDepth: s.sleepDepth,
        isSleepDive: s.isSleepDive,
        huntDuration: huntDur,
        currentStopIndex: s.currentStopIndex,
        totalStops: s.foragingStops.length,
      });
      this.tripMaxProgressPct = Math.max(this.tripMaxProgressPct, raw.percent);
      progress = {
        percent: this.tripMaxProgressPct,
        chapterTicksPct: raw.chapterTicksPct,
      };
      theme = s.diver;
    }

    this._toggleClassIfChanged('epRailHidden', rail, 'hidden', false);
    this._setDataIfChanged('epDataTheme', rail, 'theme', theme);
    this._setDataIfChanged('epDataZero', rail, 'progressZero', String(progress.percent <= 0.1));
    this._setStyleIfChanged('epFillWidth', this.dom.episodeProgressFill, 'width', `${progress.percent}%`);
    this._setAttrIfChanged('epAriaVal', rail, 'aria-valuenow', String(Math.round(progress.percent)));
    this._setStyleIfChanged('epTick1', this.dom.epTick1, 'left', `${progress.chapterTicksPct[0]}%`);
    this._setStyleIfChanged('epTick2', this.dom.epTick2, 'left', `${progress.chapterTicksPct[1]}%`);
    this._setStyleIfChanged('epTick3', this.dom.epTick3, 'left', `${progress.chapterTicksPct[2]}%`);
  }

  /** Updates the 4-step dive phase indicator (`Surface -> Descent -> Hunt/Sleep -> Ascent`) in the Story Dock. */
  private _syncPhaseStepper(): void {
    const s = this.state;
    const ep = s.episode;

    if (ep) {
      const labels = EPISODE_CATALOG[ep.kind].chapters;
      this.dom.stepNames.forEach((el, idx) => {
        if (labels[idx]) this._setTextIfChanged(`stepName:${idx}`, el, labels[idx]);
      });
      const activeIdx = ep.chapter;
      const allDone = s.phase === 'COMPLETE';
      this.dom.phaseSteps.forEach((stepEl, i) => {
        this._toggleClassIfChanged(`phaseStep:${i}:done`, stepEl, 'done', allDone || i < activeIdx);
        this._toggleClassIfChanged(`phaseStep:${i}:active`, stepEl, 'active', !allDone && i === activeIdx);
      });
      this.dom.stepLines.forEach((lineEl, i) => {
        this._toggleClassIfChanged(`stepLine:${i}:done`, lineEl, 'done', allDone || i < activeIdx);
      });
      return;
    }

    const defaultLabels = ['Surface', 'Descent', s.isSleepDive ? 'Sleep' : 'Hunt', 'Ascent'];
    this.dom.stepNames.forEach((el, idx) => {
      if (defaultLabels[idx]) this._setTextIfChanged(`stepName:${idx}`, el, defaultLabels[idx]);
    });
    this._setTextIfChanged('stepActionLabel', this.dom.stepActionLabel, s.isSleepDive ? 'Sleep' : 'Hunt');

    let activeIdx = 0;
    const allDone = s.phase === 'COMPLETE';
    switch (s.phase) {
      case 'IDLE':
      case 'BREACHING':
      case 'BREATHING':
      case 'FLUKING':
        activeIdx = 0;
        break;
      case 'DESCENDING':
        activeIdx = 1;
        break;
      case 'HUNTING':
      case 'REPOSITIONING':
      case 'SLEEPING':
        activeIdx = 2;
        break;
      case 'ASCENDING':
      case 'SURFACING':
      case 'COMPLETE':
        activeIdx = 3;
        break;
    }

    this.dom.phaseSteps.forEach((stepEl, i) => {
      this._toggleClassIfChanged(`phaseStep:${i}:done`, stepEl, 'done', allDone || i < activeIdx);
      this._toggleClassIfChanged(`phaseStep:${i}:active`, stepEl, 'active', !allDone && i === activeIdx);
    });
    this.dom.stepLines.forEach((lineEl, i) => {
      this._toggleClassIfChanged(`stepLine:${i}:done`, lineEl, 'done', allDone || i < activeIdx);
    });
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new SpermWhaleApp();
});
