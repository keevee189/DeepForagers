/**
 * @fileoverview Main browser controller and simulation loop for Living Ocean Atlas.
 * Owns the central `SimulationState`, DOM/HUD bindings, interactive click-trail hit testing,
 * Polar Field Guide, Gemini Sidekick streaming drawer, Rare Ocean Episodes, and the dive phase
 * state machine:
 *   IDLE -> BREACHING -> BREATHING -> FLUKING -> DESCENDING -> (FORAGING -> HUNTING <-> REPOSITIONING | SLEEPING) -> ASCENDING -> SURFACING -> COMPLETE.
 */

import {
  PREY_CATALOG,
  WILDLIFE_CATALOG,
  computeForagingDuration,
  computeHeroInspectTargetZoom,
  isInspectHeroTarget,
  sameInspectHeroGroup,
  shouldHoldInspectAfterCard,
  computeHuntDuration,
  computeHydrostaticPressure,
  stepHeroInspectZoom,
  getDiverInteraction,
  isWildlifeInDiverRegion,
  pickRandomTrip,
} from './data.js';
import { DIVER_ORDER, DIVER_SPECS, getDiverSpec } from './divers.js';
import { OceanAudio } from './audio.js';
import {
  DocumentaryNarrator,
  clampEpisodeDtForNarration,
  stepCompleteChimeWait,
  type NarrationCueId,
} from './narrator.js';
import {
  EPISODE_CATALOG,
  getEpisodeFeatureFact,
  LARVACEAN_FLOOR_DEPTH_TEXT,
  larvaceanOnFloor,
  resolveReplayMode,
} from './episodes.js';
import {
  createGeoGlobeState,
  flyGeoGlobeTo,
  formatGeoCoordinates,
  formatGeoScaleSummary,
  isGeoGlobeSettled,
  renderGeoGlobe,
  replayGeoGlobeFromHome,
  resetGeoGlobeToNeutralHome,
  stepGeoGlobeTransition,
  toggleGeoGlobeZoom,
  type GeoGlobeState,
} from './geoMap.js';
import { diverSilhouetteSvg, iconHtml, kameIconSvg } from './icons.js';
import { OceanRenderer, hitTestScene } from './renderer.js';
import { fetchChatHealth } from './chatClient.js';
import {
  USER_SETTINGS_STORAGE_KEY,
  buildSystemInstruction,
  parseUserSettings,
  type ChatScreenshot,
} from './chatContext.js';
import { shouldReloadForBuildVersion } from './pwa.js';
import { buildBrandText } from './ui/hudText.js';
import { buildChatSnapshot, buildLiveSceneFactData, type FactPopupData } from './ui/sceneText.js';
import { VoiceDockController } from './voiceDock.js';
import {
  coerceHeroRouteMode,
  isSameRouteExperience,
  parseAppRoute,
  resolveAppliedXray,
  serializeAppRoute,
  type AppRoute,
  type HeroRouteMode,
} from './routing.js';
import { isLandscapePhone } from './render/hudLayout.js';
import { ensureEpisodeChunk } from './render/episodes.js';
import {
  SCREENSAVER_CLIPS,
  SCREENSAVER_DIVER_CLIPS,
  SCREENSAVER_IDLE_TIMEOUT_MS,
  SCREENSAVER_PILL_VISIBLE_MS,
  SCREENSAVER_TOUCH_PROMPT_ARM_MS,
  SCREENSAVER_TOUCH_PROMPT_MS,
  classifyReelTap,
  createScreensaverBag,
  isScreensaverDiver,
  type ScreensaverClipId,
} from './screensaver.js';
import {
  addPopup,
  createDiveTripState,
  createEpisodeTripState,
  createSimRuntime,
  emitSparkles,
  getDiverPhaseStepIndex,
  resetSimRuntime,
  seekDiverToStep,
  seekEpisodeToChapter,
  seekEpisodeToSec,
  stepSimulation,
  stepSpotlight,
  type SimEvent,
  type SimRuntime,
} from './simEngine.js';
import {
  SOUND_CUES,
  diverHabitat,
  episodeChapterCues,
  episodeHabitat,
  episodeOpeningCue,
} from './soundscape.js';
import {
  findClearSpawnPosition,
  getHeroEnvelope,
} from './steering.js';
import { resolveAtlasEscAction } from './atlasMap.js';
import { ClickTrailBuffer, type ClickTrailEntry } from './hitHistory.js';
import {
  ExpeditionAtlasController,
  HudController,
  HudLayoutObserver,
  OverlaysController,
  type DomRefs,
} from './ui/controllers.js';
import type {
  CreatureInstance,
  DiveMode,
  EpisodeFeatureId,
  DiverSpecies,
  GuideTab,
  HoveredTarget,
  PreyItem,
  RareEpisodeId,
  SimulationState,
  WildlifeItem,
} from './types.js';

type ClickTrailPayload =
  | { kind: 'prey'; data: PreyItem }
  | { kind: 'creature'; data: WildlifeItem; instance: CreatureInstance };

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

// ==================== DOM HELPERS ====================

/** Looks up a required DOM element by ID and throws early at startup if missing. */
function requireElement<T extends Element>(id: string): T {
  const el = document.getElementById(id);
  if (!el) {
    throw new Error(`Required DOM element #${id} not found.`);
  }
  return el as unknown as T;
}

/** Inspect Zoom pivot for a hero hit: the point plus the hero feature, so two-hero episodes zoom the right one. */
function heroInspectPoint(
  x: number,
  y: number,
  hit: HoveredTarget | null
): { x: number; y: number; featureId?: EpisodeFeatureId } {
  return hit?.kind === 'episode_feature' ? { x, y, featureId: hit.featureId } : { x, y };
}

/** Returns true when two optional canvas hover targets refer to the same entity. */
function sameHoveredTarget(a: HoveredTarget | null, b: HoveredTarget | null): boolean {
  if (a === b) return true;
  if (!a || !b || a.kind !== b.kind) return false;
  if (a.kind === 'creature' && b.kind === 'creature') return a.creatureId === b.creatureId;
  if (a.kind === 'episode_feature' && b.kind === 'episode_feature') {
    return a.featureId === b.featureId && a.groupMember === b.groupMember;
  }
  return true;
}

export class DeepForagersApp {
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: OceanRenderer;
  private readonly audio: OceanAudio;
  private readonly narrator: DocumentaryNarrator;
  private readonly dom: DomRefs;

  private readonly discoveredPrey = new Set<string>();
  private readonly discoveredWildlife = new Set<string>();
  private tripNumber = 0;
  private selectedDiver: DiverSpecies = 'whale';
  private selectedMode: DiveMode = 'typical';

  private started = false;
  private paused = false;
  private cinemaMode = false;
  private pausedByHeroHover = false;
  private deferredInstallPrompt: BeforeInstallPromptEvent | null = null;
  private geminiEnabled = false;
  private knownBuildVersion: string | null = null;
  private swRegistration: ServiceWorkerRegistration | null = null;
  private pendingAppReload = false;
  private reloadingApp = false;
  private lastUpdateCheckMs = 0;
  private readonly clickTrail = new ClickTrailBuffer<ClickTrailPayload>(1000, 50);
  private readonly entityTrailKeys = new WeakMap<object, string>();
  private nextEntityTrailId = 1;
  private nextCreatureUid = 1;
  private readonly simRuntime: SimRuntime = createSimRuntime(0);
  private lastMainStory: { icon: string; phase: string; title: string; text: string } | null = null;
  private screensaverActive = false;
  private screensaverOwnsFullscreen = false;
  private screensaverBag: ScreensaverClipId[] = [];
  private screensaverCurrentClip: ScreensaverClipId | null = null;
  private screensaverLastBagClip: ScreensaverClipId | null = null;
  private screensaverClipElapsedSec = 0;
  private screensaverClipDurationSec = 8;
  private screensaverFadePhase: 'none' | 'out' | 'in' = 'none';
  private screensaverFadeSec = 0;
  private screensaverPillTimer: number | null = null;
  private screensaverIdleTimer: number | null = null;
  private screensaverSavedAtlasView: 'atlas' | 'list' = 'atlas';
  private screensaverSavedSpeed: 0.5 | 1 | 1.5 | 2 = 1;
  private screensaverSavedXray = true;
  private idleReelEnabled = true;
  private screensaverPillRect: { x: number; y: number; w: number; h: number } | null = null;
  private screensaverStartToken = 0;
  private screensaverIdleStarted = false;
  /** Touch "Leave the Ocean Reel?" prompt: open flag, the clip it froze on, its arm time and auto-resume timer. */
  private reelPromptOpen = false;
  private reelPromptClip: ScreensaverClipId | null = null;
  private reelPromptOpenedMs = 0;
  private reelPromptTimer: number | null = null;
  private storyRevertTimer = 0;
  private completeChimePending = false;
  private completeChimeQuietSec = 0;
  private episodeBoundaryHoldSec = 0;
  /** Countdown to the next habitat-bed sync (≤ 10 Hz). */
  private soundscapeSyncSec = 0;
  private heroInspectLatched = false;
  private lastHeroHoverMs = -Infinity;
  /** Last screen point over the inspectable hero; becomes the 2× Inspect Zoom pivot when the zoom starts. */
  private lastHeroHoverPt: { x: number; y: number; featureId?: EpisodeFeatureId } | null = null;
  /** Touch-only: the hero stays paused at 2× after its card closed, until the next canvas tap or Play. */
  private inspectHeldAfterCard = false;
  private renderDirty = true;
  private hudDirty = true;
  private speedMultiplier = 1;
  private readonly speeds: readonly number[] = [0.5, 1, 1.5, 2];
  private speedIdx = 1;
  private readonly pxPerMeter = 4.5;
  private lastFrame: number;

  private readonly state: SimulationState;
  private readonly hud: HudController;
  private readonly overlays: OverlaysController;
  private readonly atlas: ExpeditionAtlasController;
  private readonly voiceDock: VoiceDockController;
  private readonly geoGlobe: GeoGlobeState = createGeoGlobeState();
  private readonly globeCtx: CanvasRenderingContext2D | null;
  private readonly reducedMotionQuery: MediaQueryList;
  private lastGlobePlace = '';
  private lastGlobeCoords = '';
  private lastGlobeZoomText = '';
  private lastGlobeLanded: boolean | null = null;
  /** Timestamp (`performance.now()`) until which subsequent `Escape` events are ignored while a prior dismiss settles. */
  private escLockUntilMs = 0;
  /** Guards against re-entrant `pushState`/`replaceState` calls while applying a URL route. */
  private isApplyingRoute = false;
  private readonly carouselSnapshotCache = new Map<string, HTMLCanvasElement>();
  private carouselOffscreenRenderer: OceanRenderer | null = null;
  private carouselOffscreenCanvas: HTMLCanvasElement | null = null;
  private activeCarouselKey: string | null = null;

  /** Initializes the renderer, audio, narrator, default simulation state, and DOM bindings. */
  constructor() {
    this.canvas = requireElement<HTMLCanvasElement>('ocean-canvas');
    this.renderer = new OceanRenderer(this.canvas);
    this.renderer.setOnEpisodeChunkLoaded(() => this._markDirty(false));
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
      activeSpotlight: null,
    };

    this.dom = this._cacheDOM();
    this.globeCtx = this.dom.expeditionGlobeCanvas.getContext('2d');
    this.reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (typeof this.reducedMotionQuery.addEventListener === 'function') {
      this.reducedMotionQuery.addEventListener('change', (e) => {
        this.renderer.setPrefersReducedMotion(e.matches);
        this._markDirty(false);
      });
    }
    this.hud = new HudController(
      this.dom,
      () => this._buildStoryBeatMeta(),
      () => this.voiceDock.syncVisibility()
    );
    this.overlays = new OverlaysController(this.dom, {
      getState: () => this.state,
      renderEntityPortrait: (canvas, target) => this.renderer.renderEntityPortrait(canvas, target),
      isStarted: () => this.started,
      isPaused: () => this.paused,
      setPaused: (flag) => this._setPaused(flag),
      isPausedByHeroHover: () => this.pausedByHeroHover,
      setPausedByHeroHover: (flag) => {
        this.pausedByHeroHover = flag;
      },
      isGeminiEnabled: () => this.geminiEnabled,
      refreshGeminiAvailability: () => this._refreshGeminiAvailability(),
      captureSceneScreenshot: () => this._captureCanvasScreenshot(),
      getDiscoveredPrey: () => this.discoveredPrey,
      getDiscoveredWildlife: () => this.discoveredWildlife,
      isHeroInspectLatched: () => this.heroInspectLatched,
      setHeroInspectLatched: (latched) => {
        this.heroInspectLatched = latched;
      },
      holdHeroInspectAfterCard: () => {
        const touchOnly =
          typeof window.matchMedia === 'function' && window.matchMedia('(hover: none)').matches;
        if (!shouldHoldInspectAfterCard(touchOnly, this.heroInspectLatched, this.state.xrayMode, this.paused)) {
          return false;
        }
        this.inspectHeldAfterCard = true;
        return true;
      },
      markDirty: (hud) => this._markDirty(hud),
      stopNarrator: () => this.narrator.stop(),
      playMeetKameName: () => this.narrator.playOnce('meet_kame_name'),
      isNarratorSpeaking: () => this.narrator.isSpeaking,
      setAudioDucking: (ducking) => this.audio.setDucking(ducking),
      isPendingAppReload: () => this.pendingAppReload,
      scheduleAppReload: () => this._scheduleAppReload(),
      getKameStage: () => this.hud.getKameStage(),
      onSyncVoiceButtons: () => this.voiceDock.syncActionButtons(),
    });
    this.atlas = new ExpeditionAtlasController(this.dom, {
      onLaunchDiver: (diver) => {
        this._launchExperience({
          kind: 'diver',
          diver,
          mode: coerceHeroRouteMode(this.selectedMode),
        });
      },
      onLaunchEpisode: (ep) => {
        this._launchExperience({ kind: 'episode', episode: ep });
      },
      onClusterChange: () => {
        this._syncUrl('push');
      },
      isReducedMotion: () => this.reducedMotionQuery.matches,
      renderCarouselVisual: (canvas, item) => this._renderCarouselSnapshot(canvas, item),
    });
    this.voiceDock = new VoiceDockController(
      {
        storyCard: this.dom.storyCard,
        storyIcon: this.dom.storyIcon,
        storyBody: this.dom.storyBody,
        kameBtn: this.dom.btnStoryArchive,
        kameHoldRingArc: requireElement<SVGCircleElement>('kame-hold-ring-arc'),
        kameMicBadge: requireElement('kame-mic-badge'),
        kameVoiceCount: requireElement('kame-voice-count'),
        kameHoldHint: requireElement('kame-hold-hint'),
        qaPanel: requireElement('voice-qa-panel'),
        qaBadge: requireElement('voice-qa-badge'),
        qaQuestion: requireElement('voice-qa-question'),
        qaAnswer: requireElement('voice-qa-answer'),
        qaStatus: requireElement('voice-qa-status'),
        qaBars: requireElement('voice-qa-bars'),
        btnTypeInstead: requireElement<HTMLButtonElement>('btn-voice-type-instead'),
        geminiChatInput: this.dom.geminiChatInput,
        btnGeminiSend: this.dom.btnGeminiSend,
        geminiVoiceStatus: this.dom.geminiVoiceStatus,
        geminiVoiceQuestion: requireElement('gemini-voice-question'),
        geminiVoiceAnswer: requireElement('gemini-voice-answer'),
        factAskInput: this.dom.factAskInput,
        btnFactAskSend: this.dom.btnFactAskSend,
        btnSettingsVoice: requireElement<HTMLButtonElement>('btn-settings-voice'),
        settingsVoiceGate: requireElement('settings-voice-gate'),
        settingsVoiceChallenge: requireElement('settings-voice-challenge'),
        settingsVoiceAnswer: requireElement<HTMLInputElement>('settings-voice-answer'),
        settingsVoiceConsent: requireElement<HTMLInputElement>('settings-voice-consent'),
        btnUnlockVoice: requireElement<HTMLButtonElement>('btn-unlock-voice'),
        settingsVoiceError: requireElement('settings-voice-error'),
        settingsVoiceLimitRow: requireElement('settings-voice-limit-row'),
        settingsVoiceLimitSelect: requireElement<HTMLSelectElement>('settings-voice-limit-select'),
      },
      {
        getSystemInstruction: (mode) => {
          const factData =
            mode === 'fact' || mode === 'chat'
              ? (this.overlays.getActiveFactData() ?? this._buildLiveSceneFactData())
              : this._buildLiveSceneFactData();
          const snapshot = buildChatSnapshot(this.state, factData);
          return buildSystemInstruction(snapshot, this.hud.getFullStoryLog());
        },
        getChapterKey: () => {
          const ep = this.state.episode;
          return ep ? `episode:${ep.kind}` : `diver:${this.state.diver}`;
        },
        isDiveStarted: () => this.started && this.dom.welcomeOverlay.classList.contains('hidden'),
        isScreensaverActive: () => this.screensaverActive,
        isGeminiEnabled: () => this.geminiEnabled,
        isGeminiDrawerOpen: () => this.overlays.isGeminiOpen(),
        isChatStreaming: () => this.overlays.isChatStreaming(),
        onSuspendStory: () => {
          this.narrator.suspend('pause');
          this._markDirty(true);
        },
        onResumeStory: () => {
          if (!this.paused) {
            this.narrator.resumeInterrupted(false, this.speedMultiplier);
          }
          this._markDirty(true);
        },
        onRecordQa: (question, answer) => {
          this.hud.appendVoiceQaToStoryLog(question, answer);
        },
        onRecordChatQa: (mode, question, answer) => {
          if (mode === 'fact' && !this.overlays.isGeminiOpen()) {
            this.overlays.openGeminiDrawer(undefined);
          }
          this.overlays.appendVoiceTurnToDrawer(question, answer);
          this.hud.appendVoiceQaToStoryLog(question, answer);
        },
        onTapKame: () => {
          if (this.overlays.isGeminiOpen()) {
            this.overlays.closeGeminiDrawer(true);
          } else if (!this.dom.btnStoryArchive.disabled) {
            this.dom.btnStoryArchive.click();
          }
        },
        onOpenTypeInstead: () => {
          this.overlays.openGeminiDrawer(undefined, this._buildLiveSceneFactData());
        },
        onOpenFactDrawerForVoice: () => {
          if (!this.overlays.isGeminiOpen()) {
            this.overlays.openGeminiDrawer(undefined);
          }
        },
        onKameVoiceIdle: () => {
          this.hud.flushPendingKameStage();
        },
      }
    );
    this._initControlIcons();
    this._initSavedSettings();
    this._syncXrayButton();
    this._syncSettingsBadge();
    this.overlays.initGeminiFontSize();
    this._bindEvents();
    // Live HUD clearance for X-Ray pills (fix spec plans/fixed/pill-clamp-hud-clearance).
    new HudLayoutObserver(this.dom.appRoot, (layout) => {
      if (this.screensaverActive) {
        this._measureScreensaverPillRect();
        this.renderer.setHudLayout({
          topInset: 12,
          bottomInset: 12,
          obstacles: this.screensaverPillRect ? [this.screensaverPillRect] : [],
          viewportW: layout.viewportW,
          viewportH: layout.viewportH,
        });
      } else {
        this.renderer.setHudLayout(layout);
      }
      this._markDirty(false);
    }).connect();
    // Canvas text never triggers a webfont download on its own: load Nunito for X-Ray pills up front
    // so `measureText` widths and glyphs match the standard from the first X-Ray frame.
    if (typeof document.fonts?.load === 'function') {
      void Promise.all([document.fonts.load('700 10.5px Nunito'), document.fonts.load('800 11px Nunito')])
        .then(() => this._markDirty(false))
        .catch(() => undefined);
    }
    if (document.fonts?.ready) {
      void document.fonts.ready
        .then(() => this._markDirty(false))
        .catch(() => undefined);
    }
    this._applyDiverUI('whale');
    this._syncProfileLabels();
    this.overlays.renderFieldGuide('prey');
    this.atlas.syncLayout(true);

    const initialRoute = parseAppRoute(window.location.search);
    if (
      initialRoute.kind !== 'landing' ||
      initialRoute.atlas !== null ||
      initialRoute.guideTab !== null
    ) {
      this._applyRoute(initialRoute, true);
    }
    if (!this.started) {
      this.audio.setBedMuted(true);
    }
    this._syncUrl('replace');
    this._resetScreensaverIdleTimer();

    this._initPwa();
    this._refreshGeminiAvailability();

    this.lastFrame = performance.now();
    requestAnimationFrame((t) => this._loop(t));
  }

  /** Renders & caches a crisp 2.5D offscreen production snapshot for a Spotlight Expedition Carousel slide. */
  private _renderCarouselSnapshot(
    targetCanvas: HTMLCanvasElement,
    item: { kind: 'diver'; diverId: DiverSpecies } | { kind: 'episode'; episodeId: RareEpisodeId }
  ): void {
    const key = item.kind === 'diver' ? `diver:${item.diverId}` : `episode:${item.episodeId}`;
    this.activeCarouselKey = key;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const dstW = Math.round(320 * dpr);
    const dstH = Math.round(196 * dpr);
    if (targetCanvas.width !== dstW || targetCanvas.height !== dstH) {
      targetCanvas.width = dstW;
      targetCanvas.height = dstH;
    }

    if (
      item.kind === 'episode' &&
      !this.carouselSnapshotCache.has(key) &&
      !ensureEpisodeChunk(item.episodeId, () => {
        if (this.activeCarouselKey === key) {
          this._renderCarouselSnapshot(targetCanvas, item);
        }
      })
    ) {
      const dstCtx = targetCanvas.getContext('2d');
      dstCtx?.clearRect(0, 0, dstW, dstH);
      return;
    }

    let cached = this.carouselSnapshotCache.get(key);
    if (!cached) {
      if (!this.carouselOffscreenCanvas) {
        this.carouselOffscreenCanvas = document.createElement('canvas');
        this.carouselOffscreenRenderer = new OceanRenderer(this.carouselOffscreenCanvas);
        this.carouselOffscreenRenderer.setExplicitSize(960, 588, 1);
      }
      const offscreenRenderer = this.carouselOffscreenRenderer!;
      const offscreenCanvas = this.carouselOffscreenCanvas;

      // Deterministic PRNG seeded by key so each card snapshot is stable
      let seed = 2166136261;
      for (let i = 0; i < key.length; i++) {
        seed = Math.imul(seed ^ key.charCodeAt(i), 16777619);
      }
      const rng = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
      };

      const env = { viewportWidth: 960, pxPerMeter: 4.5, rng };
      const runtime = createSimRuntime(0, rng);

      if (item.kind === 'episode') {
        const clip = SCREENSAVER_CLIPS[item.episodeId];
        const snapState = createEpisodeTripState(item.episodeId, 'whale', {
          viewportWidth: 960,
          pxPerMeter: 4.5,
          xrayMode: clip.xray,
          rng,
        });
        seekEpisodeToSec(
          snapState,
          item.episodeId,
          clip.startSec + Math.min(2.5, clip.durationSec * 0.35),
          env,
          runtime,
          { xray: clip.xray }
        );
        snapState.activeSpotlight = null;
        offscreenRenderer.render(snapState);
      } else {
        const clip = SCREENSAVER_DIVER_CLIPS[item.diverId];
        const snapState = createDiveTripState(item.diverId, clip.mode, {
          viewportWidth: 960,
          pxPerMeter: 4.5,
          xrayMode: clip.xray,
        });
        seekDiverToStep(snapState, clip.stepIndex, env, runtime);
        for (let i = 0; i < 24; i++) {
          stepSimulation(snapState, 0.05, env, runtime);
        }
        snapState.activeSpotlight = null;
        offscreenRenderer.render(snapState);
      }

      cached = document.createElement('canvas');
      cached.width = dstW;
      cached.height = dstH;
      const cacheCtx = cached.getContext('2d');
      if (cacheCtx) {
        cacheCtx.imageSmoothingEnabled = true;
        cacheCtx.imageSmoothingQuality = 'high';
        cacheCtx.drawImage(offscreenCanvas, 0, 0, dstW, dstH);
      }
      this.carouselSnapshotCache.set(key, cached);
    }

    const dstCtx = targetCanvas.getContext('2d');
    if (dstCtx) {
      dstCtx.clearRect(0, 0, dstW, dstH);
      dstCtx.drawImage(cached, 0, 0, dstW, dstH);
    }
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
      missionEnvStrip: requireElement('mission-env-strip'),
      missionEnvDepth: requireElement('mission-env-depth'),
      missionEnvPressure: requireElement('mission-env-pressure'),
      missionEnvTemp: requireElement('mission-env-temp'),
      missionTipText: requireElement('mission-tip-text'),
      missionCaughtRow: requireElement('mission-caught-row'),
      missionCaughtBadges: requireElement('mission-caught-badges'),
      expeditionGlobeCard: requireElement('expedition-globe-card'),
      globeCanvasBtn: requireElement<HTMLButtonElement>('globe-canvas-btn'),
      expeditionGlobeCanvas: requireElement<HTMLCanvasElement>('expedition-globe-canvas'),
      globePlace: requireElement('globe-place'),
      globeCoords: requireElement('globe-coords'),
      globeZoomPill: requireElement<HTMLButtonElement>('globe-zoom-pill'),
      btnGlobeReplay: requireElement<HTMLButtonElement>('btn-globe-replay'),
      globeTooltipRegion: requireElement('globe-tooltip-region'),
      globeTooltipTitle: requireElement('globe-tooltip-title'),
      globeTooltipScale: requireElement('globe-tooltip-scale'),
      globeTooltipWhy: requireElement('globe-tooltip-why'),
      storyCard: requireElement('story-card'),
      storySpotlightBar: requireElement('story-spotlight-bar'),
      storySpotlightFill: requireElement('story-spotlight-fill'),
      storyIcon: requireElement('story-icon'),
      storyBody: requireElement('story-body'),
      storyPhase: requireElement('story-phase'),
      storyTitle: requireElement('story-title'),
      storyText: requireElement('story-text'),
      btnStoryArchive: requireElement<HTMLButtonElement>('btn-story-archive'),
      storyArchiveIcon: requireElement('story-archive-icon'),
      storyArchiveCount: requireElement('story-archive-count'),
      chapterToast: requireElement<HTMLButtonElement>('chapter-toast'),
      spottedCount: requireElement('spotted-count'),
      welcomeOverlay: requireElement('welcome-overlay'),
      completeOverlay: requireElement('complete-overlay'),
      completeHero: requireElement('complete-hero'),
      completeTitle: requireElement('complete-title'),
      completeSummary: requireElement('complete-summary'),
      sumLabel1: requireElement('sum-label-1'),
      sumLabel2: requireElement('sum-label-2'),
      sumLabel3: requireElement('sum-label-3'),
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
      factKameIcon: requireElement('fact-kame-icon'),
      factAskForm: requireElement<HTMLFormElement>('fact-ask-form'),
      factAskInput: requireElement<HTMLInputElement>('fact-ask-input'),
      btnFactOpenDrawer: requireElement<HTMLButtonElement>('btn-fact-open-drawer'),
      btnFactAskSend: requireElement<HTMLButtonElement>('btn-fact-ask-send'),
      geminiDrawer: requireElement('gemini-drawer'),
      geminiZoneBar: requireElement('gemini-zone-bar'),
      geminiPortrait: requireElement<HTMLCanvasElement>('gemini-portrait'),
      geminiEyebrowIcon: requireElement('gemini-eyebrow-icon'),
      geminiEyebrowText: requireElement('gemini-eyebrow-text'),
      geminiEntityName: requireElement('gemini-entity-name'),
      geminiEntityMeta: requireElement('gemini-entity-meta'),
      geminiStoryProgress: requireElement('gemini-story-progress'),
      geminiProgressLabel: requireElement('gemini-progress-label'),
      geminiProgressFill: requireElement('gemini-progress-fill'),
      geminiProgressTelemetry: requireElement('gemini-progress-telemetry'),
      geminiFactSummary: requireElement('gemini-fact-summary'),
      geminiStarterChips: requireElement('gemini-starter-chips'),
      geminiMessages: requireElement('gemini-messages'),
      geminiVoiceStatus: requireElement('gemini-voice-status'),
      geminiChatForm: requireElement<HTMLFormElement>('gemini-chat-form'),
      geminiChatInput: requireElement<HTMLInputElement>('gemini-chat-input'),
      geminiFooter: requireElement('gemini-footer'),
      btnMeetKame: requireElement<HTMLButtonElement>('btn-meet-kame'),
      meetKameCard: requireElement('meet-kame-card'),
      meetKameAvatar: requireElement('meet-kame-avatar'),
      btnMeetKamePronounce: requireElement<HTMLButtonElement>('btn-meet-kame-pronounce'),
      btnCloseMeetKame: requireElement<HTMLButtonElement>('btn-close-meet-kame'),
      btnGeminiFontToggle: requireElement<HTMLButtonElement>('btn-gemini-font-toggle'),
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
      xrayIcon: requireElement('xray-icon'),
      settingsIcon: requireElement('settings-icon'),
      settingsDot: requireElement('settings-dot'),
      soundIcon: requireElement('sound-icon'),
      narratorIcon: requireElement('narrator-icon'),
      narratorWave: requireElement('narrator-wave'),
      cinemaIcon: requireElement('cinema-icon'),
      shortcutsIcon: requireElement('shortcuts-icon'),
      installIcon: requireElement('install-icon'),
      guideIcon: requireElement('guide-icon'),
      settingsPopover: requireElement('settings-popover'),
      shortcutsPopover: requireElement('shortcuts-popover'),
      shortcutsTitle: requireElement('shortcuts-title'),
      shortcutsGridAtlas: requireElement('shortcuts-grid-atlas'),
      shortcutsGridExpedition: requireElement('shortcuts-grid-expedition'),
      stepActionLabel: requireElement('step-action-label'),
      stepNames: document.querySelectorAll<HTMLElement>('#phase-stepper .step-name'),
      phaseSteps: document.querySelectorAll<HTMLElement>('#phase-stepper .phase-step'),
      stepLines: document.querySelectorAll<HTMLElement>('#phase-stepper .step-line'),
      mobLabel1: requireElement('mob-label-1'),
      mobDepth: requireElement('mob-depth'),
      mobLabel2: requireElement('mob-label-2'),
      mobOxygen: requireElement('mob-oxygen'),
      mobLabel3: requireElement('mob-label-3'),
      mobBpm: requireElement('mob-bpm'),
      mobLabel4: requireElement('mob-label-4'),
      mobZone: requireElement('mob-zone'),
      btnPlayPause: requireElement<HTMLButtonElement>('btn-play-pause'),
      btnXray: requireElement<HTMLButtonElement>('btn-xray'),
      btnSettings: requireElement<HTMLButtonElement>('btn-settings'),
      btnCloseSettings: requireElement<HTMLButtonElement>('btn-close-settings'),
      speedSegBtns: document.querySelectorAll<HTMLButtonElement>('.speed-seg-btn'),
      btnSound: requireElement<HTMLButtonElement>('btn-sound'),
      btnNarrator: requireElement<HTMLButtonElement>('btn-narrator'),
      btnCinema: requireElement<HTMLButtonElement>('btn-cinema'),
      btnExitCinema: requireElement<HTMLButtonElement>('btn-exit-cinema'),
      btnShortcuts: requireElement<HTMLButtonElement>('btn-shortcuts'),
      btnCloseShortcuts: requireElement<HTMLButtonElement>('btn-close-shortcuts'),
      btnAtlasShortcuts: requireElement<HTMLButtonElement>('btn-atlas-shortcuts'),
      btnInstall: requireElement<HTMLButtonElement>('btn-install'),
      btnGuide: requireElement<HTMLButtonElement>('btn-guide'),
      btnCloseGuide: requireElement<HTMLButtonElement>('btn-close-guide'),
      btnCloseComplete: requireElement<HTMLButtonElement>('btn-close-complete'),
      btnCloseFact: requireElement<HTMLButtonElement>('btn-close-fact'),
      btnLiveProfileChip: requireElement<HTMLButtonElement>('btn-live-profile-chip'),
      liveProfileChipLabel: requireElement<HTMLElement>('live-profile-chip-label'),
      liveProfileSwitcher: requireElement('live-profile-switcher'),
      liveProfileBtns: document.querySelectorAll<HTMLButtonElement>('.live-profile-btn'),
      btnLiveReplay: requireElement<HTMLButtonElement>('btn-live-replay'),
      liveReplayIcon: requireElement('live-replay-icon'),
      atlasStage: requireElement('atlas-stage'),
      atlasMapWrap: requireElement('atlas-map-wrap'),
      atlasCanvas: requireElement<HTMLCanvasElement>('atlas-canvas'),
      atlasMarkerLayer: requireElement('atlas-marker-layer'),
      atlasPreviewCard: requireElement('atlas-preview-card'),
      atlasListView: requireElement('atlas-list-view'),
      btnAtlasBack: requireElement<HTMLButtonElement>('btn-atlas-back'),
      atlasSectorLabel: requireElement('atlas-sector-label'),
      atlasMapFooter: requireElement('atlas-map-footer'),
      atlasSearchInput: requireElement<HTMLInputElement>('atlas-search-input'),
      atlasSearchCount: requireElement('atlas-search-count'),
      btnAtlasSearchClear: requireElement<HTMLButtonElement>('btn-atlas-search-clear'),
      atlasCarousel: requireElement('atlas-carousel'),
      atlasCarouselCard: requireElement('atlas-carousel-card'),
      atlasCarouselCanvas: requireElement<HTMLCanvasElement>('atlas-carousel-canvas'),
      atlasCarouselKind: requireElement('atlas-carousel-kind'),
      atlasCarouselMeta: requireElement('atlas-carousel-meta'),
      atlasCarouselTitle: requireElement('atlas-carousel-title'),
      atlasCarouselDesc: requireElement('atlas-carousel-desc'),
      atlasCarouselTag: requireElement('atlas-carousel-tag'),
      atlasCarouselCta: requireElement('atlas-carousel-cta'),
      atlasCarouselCounter: requireElement('atlas-carousel-counter'),
      atlasCarouselProgressFill: requireElement('atlas-carousel-progress-fill'),
      btnCarouselPrev: requireElement<HTMLButtonElement>('btn-carousel-prev'),
      btnCarouselNext: requireElement<HTMLButtonElement>('btn-carousel-next'),
      btnViewAtlas: requireElement<HTMLButtonElement>('btn-view-atlas'),
      btnViewList: requireElement<HTMLButtonElement>('btn-view-list'),
      btnScreensaver: requireElement<HTMLButtonElement>('btn-screensaver'),
      screensaverCrossfade: requireElement('screensaver-crossfade'),
      screensaverPill: requireElement('screensaver-pill'),
      screensaverPillTitle: requireElement('screensaver-pill-title'),
      btnScreensaverOpen: requireElement<HTMLButtonElement>('btn-screensaver-open'),
      screensaverIdleRow: requireElement('screensaver-idle-row'),
      btnScreensaverIdle: requireElement<HTMLButtonElement>('btn-screensaver-idle'),
      reelPrompt: requireElement('reel-prompt'),
      reelPromptBackdrop: requireElement('reel-prompt-backdrop'),
      reelPromptClip: requireElement('reel-prompt-clip'),
      reelPromptDiveName: requireElement('reel-prompt-dive-name'),
      btnReelDive: requireElement<HTMLButtonElement>('btn-reel-dive'),
      btnReelKeep: requireElement<HTMLButtonElement>('btn-reel-keep'),
      btnReelExit: requireElement<HTMLButtonElement>('btn-reel-exit'),
      reelPromptIdle: requireElement('reel-prompt-idle'),
      btnReelPromptIdle: requireElement<HTMLButtonElement>('btn-reel-prompt-idle'),
    };
  }

  /** Injects inline SVG icons into the top-bar and settings control buttons at startup. */
  private _initControlIcons(): void {
    this.dom.playPauseIcon.innerHTML = iconHtml('pause');
    this.dom.xrayIcon.innerHTML = iconHtml('xray');
    this.dom.settingsIcon.innerHTML = iconHtml('settings');
    this.dom.storyArchiveIcon.innerHTML = kameIconSvg('kame-icon-svg', { stage: 'hatchling' });
    this.dom.liveReplayIcon.innerHTML = iconHtml('rotateCcw', 'icon-2xs');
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

  /** Syncs the merged Kame / Story Log button appearance with Gemini availability. */
  private _syncKameStoryButton(): void {
    const btn = this.dom.btnStoryArchive;
    btn.classList.toggle('is-offline', !this.geminiEnabled);
    if (this.geminiEnabled) {
      this.dom.storyArchiveIcon.innerHTML = kameIconSvg('kame-icon-svg', {
        stage: this.hud.getKameStage(),
      });
    } else {
      this.dom.storyArchiveIcon.innerHTML = iconHtml('archive', 'icon-sm');
      const tip = 'Open Dive Story Log (K)';
      btn.setAttribute('data-tooltip', tip);
      btn.title = tip;
    }
    this.voiceDock.syncVisibility();
  }

  /** Queries `/api/health` to enable or hide Gemini Sidekick controls and detect server build updates. */
  private _refreshGeminiAvailability(): void {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      this.geminiEnabled = false;
      this._syncKameStoryButton();
      if (this.overlays.isFactOpen()) {
        this.dom.factAskBar.classList.add('hidden');
      }
      this.voiceDock.syncVisibility();
      return;
    }

    void fetchChatHealth().then((health) => {
      this.geminiEnabled = health.ok && health.geminiEnabled;
      this._syncKameStoryButton();
      if (this.overlays.isFactOpen()) {
        this.dom.factAskBar.classList.toggle('hidden', !this.geminiEnabled);
      }
      this.voiceDock.syncVisibility();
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
      this._setSettingsOpen(false);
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
      this._syncGlobeCanvasSize();
      if (!this.dom.welcomeOverlay.classList.contains('hidden')) {
        this.atlas.syncLayout(false);
      }
      this._markDirty(false);
    });

    const handleGlobeZoomToggle = (): void => {
      if (toggleGeoGlobeZoom(this.geoGlobe, { reducedMotion: this.reducedMotionQuery.matches })) {
        this._syncGlobeDom(isGeoGlobeSettled(this.geoGlobe));
      }
    };
    const handleGlobeReplay = (): void => {
      if (replayGeoGlobeFromHome(this.geoGlobe, { reducedMotion: this.reducedMotionQuery.matches })) {
        this._syncGlobeDom(isGeoGlobeSettled(this.geoGlobe));
      }
    };
    this.dom.globeCanvasBtn.addEventListener('click', handleGlobeZoomToggle);
    this.dom.globeZoomPill.addEventListener('click', handleGlobeZoomToggle);
    this.dom.globeCanvasBtn.addEventListener('dblclick', handleGlobeReplay);
    this.dom.btnGlobeReplay.addEventListener('click', (e: MouseEvent) => {
      e.stopPropagation();
      this.dom.btnGlobeReplay.blur();
      handleGlobeReplay();
    });

    this.dom.btnLiveProfileChip?.addEventListener('click', (e: MouseEvent) => {
      e.stopPropagation();
      const next = !this.dom.liveProfileSwitcher.classList.contains('is-open');
      this._setProfileDropdownOpen(next);
    });

    document.addEventListener('pointerdown', (e: PointerEvent) => {
      if (!this.dom.liveProfileSwitcher.classList.contains('is-open')) return;
      const target = e.target as Node | null;
      if (
        target &&
        !this.dom.liveProfileSwitcher.contains(target) &&
        !this.dom.btnLiveProfileChip?.contains(target)
      ) {
        this._setProfileDropdownOpen(false);
      }
    });

    if (typeof window.matchMedia === 'function') {
      const mql = window.matchMedia('(orientation: landscape) and (max-height: 500px)');
      const onLandscapeChange = (matches: boolean): void => {
        if (!matches) {
          this._setProfileDropdownOpen(false);
          this.hud.hideChapterToast();
          return;
        }
        const active = document.activeElement;
        if (
          active instanceof HTMLElement &&
          this.dom.storyBody.contains(active)
        ) {
          if (!this.dom.btnStoryArchive.disabled) {
            this.dom.btnStoryArchive.focus();
          } else {
            active.blur();
          }
        }
      };
      mql.addEventListener('change', (ev) => onLandscapeChange(ev.matches));
    }

    this.dom.liveProfileBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = (btn.dataset.mode as DiveMode | undefined) ?? 'typical';
        this.audio.init();
        this.selectedMode = mode;
        this._syncProfileLabels();
        this._setProfileDropdownOpen(false);
        if (this.started && this.state.episode === null) {
          this.startNewTrip(mode);
        }
      });
    });

    this.dom.chapterToast?.addEventListener('click', () => {
      this.hud.hideChapterToast();
      if (!this.dom.btnStoryArchive.disabled) {
        this.dom.btnStoryArchive.click();
      }
    });

    this.dom.btnLiveReplay.addEventListener('click', (e: MouseEvent) => {
      e.stopPropagation();
      this.dom.btnLiveReplay.blur();
      this._replayCurrentExperience();
    });

    this.dom.btnStoryArchive.addEventListener('click', () => {
      const log = this.hud.getFullStoryLog();
      if (log.length === 0) return;
      this.overlays.openStoryLogDrawer(log, this._buildStoryLogFactData());
    });

    this.dom.btnBrand.addEventListener('click', () => {
      this.audio.init();
      this._setSettingsOpen(false);
      this._setShortcutsOpen(false);
      this._returnToLandingHome();
    });

    this.dom.btnCloseComplete.addEventListener('click', () => this._closeExperienceModals());
    this.dom.completeOverlay.addEventListener('click', (e: MouseEvent) => {
      if (e.target === this.dom.completeOverlay) this._closeExperienceModals();
    });

    this.dom.btnPlayPause.addEventListener('click', () => {
      this.overlays.clearPauseOwnership();
      this.pausedByHeroHover = false;
      this._setPaused(!this.paused);
    });

    this.dom.settingsPopover.addEventListener('toggle', (e: Event) => {
      const open = (e as ToggleEvent).newState === 'open';
      this.dom.btnSettings.classList.toggle('active-toggle', open);
      this.dom.btnSettings.setAttribute('aria-expanded', String(open));
      this.dom.appRoot.classList.toggle('settings-open', open);
      if (!open) {
        this.escLockUntilMs = performance.now() + 380;
      }
    });

    this.dom.btnCloseSettings.addEventListener('click', () => {
      this._setSettingsOpen(false);
    });

    this.dom.speedSegBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextSpeed = Number(btn.dataset.speed);
        if (Number.isFinite(nextSpeed)) {
          this._setSpeed(nextSpeed);
        }
      });
    });

    this.dom.btnXray.addEventListener('click', () => {
      this.state.xrayMode = !this.state.xrayMode;
      if (!this.state.xrayMode) {
        this.heroInspectLatched = false;
        if (this.pausedByHeroHover && !this.overlays.hasPauseOwnership()) {
          this.pausedByHeroHover = false;
          this._setPaused(false);
        }
      }
      this._syncXrayButton();
      this._persistUserSettings();
      this._markDirty(false);
    });

    this.dom.btnSound.addEventListener('click', () => {
      this.audio.init();
      this._applySoundEnabled(!this.audio.enabled, true);
    });

    this.dom.btnNarrator.addEventListener('click', () => {
      this.audio.init();
      this._applyNarratorEnabled(!this.narrator.enabled, true);
    });

    this.dom.btnCinema.addEventListener('click', () => {
      this._setSettingsOpen(false);
      this._setShortcutsOpen(false);
      this._setCinemaMode(!this.cinemaMode);
    });

    this.dom.btnExitCinema.addEventListener('click', () => {
      this._setCinemaMode(false);
    });

    this.dom.shortcutsPopover.addEventListener('beforetoggle', (e: Event) => {
      if ((e as ToggleEvent).newState === 'open') {
        this._syncShortcutsContext();
      }
    });

    this.dom.shortcutsPopover.addEventListener('toggle', (e: Event) => {
      const open = (e as ToggleEvent).newState === 'open';
      if (open) {
        this._syncShortcutsContext();
      }
      this.dom.btnShortcuts.classList.toggle('active-toggle', open);
      this.dom.btnShortcuts.setAttribute('aria-expanded', String(open));
      this.dom.btnAtlasShortcuts.classList.toggle('active-toggle', open);
      this.dom.btnAtlasShortcuts.setAttribute('aria-expanded', String(open));
      if (!open) {
        this.escLockUntilMs = performance.now() + 380;
      }
    });

    this.dom.btnAtlasShortcuts.addEventListener('click', () => {
      this._setShortcutsOpen(!this._isShortcutsOpen());
    });

    this.dom.btnCloseShortcuts.addEventListener('click', () => {
      this._setShortcutsOpen(false);
    });

    this.dom.phaseSteps.forEach((stepEl, idx) => {
      const stepIdx = idx as 0 | 1 | 2 | 3;
      stepEl.addEventListener('click', () => {
        if (!this.started) return;
        this._seekExperienceStep(stepIdx);
      });
      stepEl.addEventListener('keydown', (e: KeyboardEvent) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        if (!this.started) return;
        e.preventDefault();
        this._seekExperienceStep(stepIdx);
      });
    });

    this.dom.btnGuide.addEventListener('click', () => {
      this._setSettingsOpen(false);
      this.pausedByHeroHover = false;
      this._setPaused(true);
      this.overlays.openFieldGuide();
      this._syncUrl('replace');
    });

    this.dom.btnCloseGuide.addEventListener('click', () => {
      this.overlays.closeFieldGuide();
      this._setPaused(false);
      this._syncUrl('replace');
    });

    const tabButtons = document.querySelectorAll<HTMLButtonElement>('.tab-btn');
    tabButtons.forEach((tab) => {
      tab.addEventListener('click', () => {
        tabButtons.forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');
        this.overlays.selectGuideTab((tab.dataset.tab as GuideTab | undefined) ?? 'prey');
        this._syncUrl('replace');
      });
    });

    window.addEventListener('popstate', () => {
      const wasScreensaver = this.screensaverActive;
      if (wasScreensaver) {
        this._stopScreensaver('popstate');
      }
      this._applyRoute(parseAppRoute(window.location.search), false);
      if (wasScreensaver && this.screensaverSavedAtlasView === 'list') {
        this.atlas.setViewMode('list');
      }
    });

    this.dom.btnScreensaver.addEventListener('click', () => {
      this._startScreensaver(false);
    });

    this.dom.btnScreensaverOpen.addEventListener('click', (e: MouseEvent) => {
      e.stopPropagation();
      // During the fade-out the next clip is about to replace the one on screen; ignore rather than open the wrong one.
      if (this.screensaverFadePhase === 'out') return;
      this._openActiveScreensaverEpisode();
    });

    const toggleIdleReel = (): void => {
      this.idleReelEnabled = !this.idleReelEnabled;
      this._syncScreensaverIdleSwitch();
      this._persistUserSettings();
    };
    this.dom.btnScreensaverIdle.addEventListener('click', (e: MouseEvent) => {
      e.stopPropagation();
      toggleIdleReel();
      this._revealScreensaverPill();
    });

    // Touch "Leave the Ocean Reel?" prompt (fix ocean-reel-exit-fixes, F1–F5).
    window.addEventListener('pointerup', (e: PointerEvent) => {
      if (!this.screensaverActive) return;
      const target = e.target instanceof Element ? e.target : null;
      const action = classifyReelTap({
        pointerType: e.pointerType,
        onPillControl: target?.closest('#screensaver-pill button') != null,
        promptOpen: this.reelPromptOpen,
      });
      if (action === 'open_prompt') {
        this._openReelPrompt();
      }
    });
    const promptArmed = (): boolean =>
      this.reelPromptOpen && performance.now() - this.reelPromptOpenedMs >= SCREENSAVER_TOUCH_PROMPT_ARM_MS;
    this.dom.btnReelDive.addEventListener('click', () => {
      if (!promptArmed()) return;
      const clipId = this.reelPromptClip;
      this._closeReelPrompt(false);
      this._openActiveScreensaverEpisode(clipId);
    });
    this.dom.btnReelKeep.addEventListener('click', () => {
      if (promptArmed()) this._closeReelPrompt();
    });
    this.dom.reelPromptBackdrop.addEventListener('click', () => {
      if (promptArmed()) this._closeReelPrompt();
    });
    this.dom.btnReelExit.addEventListener('click', () => {
      if (!promptArmed()) return;
      this._closeReelPrompt(false);
      this._exitScreensaverViaHistory();
    });
    this.dom.btnReelPromptIdle.addEventListener('click', () => {
      if (!promptArmed()) return;
      toggleIdleReel();
      this._restartReelPromptTimer();
    });

    this.dom.screensaverPill.addEventListener('focusin', () => {
      if (this.screensaverActive) {
        this._clearScreensaverPillTimer();
        this.dom.screensaverPill.classList.remove('is-faded');
      }
    });

    this.dom.screensaverPill.addEventListener('focusout', () => {
      if (this.screensaverActive) {
        this._scheduleScreensaverPillHide();
      }
    });

    const onScreensaverActivity = (): void => {
      if (this.screensaverActive) {
        this._revealScreensaverPill();
      } else {
        this._resetScreensaverIdleTimer();
      }
    };
    for (const evtName of ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll'] as const) {
      window.addEventListener(evtName, onScreensaverActivity, { passive: true });
    }
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        this._resetScreensaverIdleTimer();
      } else {
        this._clearScreensaverIdleTimer();
      }
    });
    document.addEventListener('fullscreenchange', () => {
      if (this.screensaverActive && this.screensaverOwnsFullscreen && !document.fullscreenElement) {
        this.screensaverOwnsFullscreen = false;
        this._exitScreensaverViaHistory();
      }
    });

    this.dom.btnCloseFact.addEventListener('click', () => {
      this.overlays.closeFactPopup(true);
    });

    this.dom.factAskForm.addEventListener('submit', (e: SubmitEvent) => {
      e.preventDefault();
      const q = this.dom.factAskInput.value.trim();
      this.overlays.openGeminiDrawer(q.length > 0 ? q : undefined);
    });

    this.dom.btnFactOpenDrawer.addEventListener('click', () => {
      const q = this.dom.factAskInput.value.trim();
      this.overlays.openGeminiDrawer(q.length > 0 ? q : undefined);
    });

    this.dom.btnGeminiFontToggle.addEventListener('click', () => {
      this.overlays.toggleGeminiFontSize();
    });

    this.dom.btnExpandGemini.addEventListener('click', () => {
      this.overlays.setGeminiExpanded(!this.overlays.isGeminiExpanded());
    });

    this.dom.btnCloseGemini.addEventListener('click', () => {
      this.overlays.closeGeminiDrawer(true);
    });

    this.dom.btnMeetKame.addEventListener('click', () => {
      if (this.overlays.isMeetKameOpen()) {
        this.overlays.closeMeetKameCard({ restoreFocus: true });
      } else {
        this.overlays.openMeetKameCard();
      }
    });

    this.dom.btnCloseMeetKame.addEventListener('click', () => {
      this.overlays.closeMeetKameCard({ restoreFocus: true });
    });

    this.dom.btnMeetKamePronounce.addEventListener('click', () => {
      this.overlays.playMeetKamePronunciation();
    });

    this.dom.geminiChatForm.addEventListener('submit', (e: SubmitEvent) => {
      e.preventDefault();
      const q = this.dom.geminiChatInput.value.trim();
      if (q.length > 0) {
        this.dom.geminiChatInput.value = '';
        this.voiceDock.syncActionButtons();
        void this.overlays.submitGeminiQuestion(q);
      }
    });

    this.canvas.addEventListener('mousemove', (e: MouseEvent) => {
      if (this.screensaverActive) {
        this._revealScreensaverPill();
        return;
      }
      const rect = this.canvas.getBoundingClientRect();
      const hx = e.clientX - rect.left;
      const hy = e.clientY - rect.top;
      const hit = this._hitTestCanvas(hx, hy);
      const prevHover = this.state.hoveredTarget;
      const prevLatched = this.heroInspectLatched;
      this.state.hoveredTarget = hit;
      if (isInspectHeroTarget(this.state.episode?.kind ?? null, hit)) {
        this.lastHeroHoverMs = performance.now();
        this.lastHeroHoverPt = heroInspectPoint(hx, hy, hit);
        const canHoverInspect =
          this.started &&
          this.state.xrayMode &&
          this.state.phase !== 'IDLE' &&
          this.state.phase !== 'COMPLETE' &&
          !this.overlays.isGuideOpen();
        if (canHoverInspect) {
          if (!this.paused) {
            this.pausedByHeroHover = true;
            this._setPaused(true);
          }
          this.heroInspectLatched = true;
        }
      } else {
        if (this.pausedByHeroHover && !this.overlays.hasPauseOwnership()) {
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
      if (this.pausedByHeroHover && !this.overlays.hasPauseOwnership()) {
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
      if (this.screensaverActive) {
        this._revealScreensaverPill();
        return;
      }
      const rect = this.canvas.getBoundingClientRect();
      this._handleCanvasClick(e.clientX - rect.left, e.clientY - rect.top);
    });

    window.addEventListener('keydown', (e: KeyboardEvent) => {
      if (this.screensaverActive) {
        if (this.reelPromptOpen) {
          if (e.key === 'Escape') {
            if (e.repeat || performance.now() < this.escLockUntilMs) return;
            this.escLockUntilMs = performance.now() + 380;
            e.preventDefault();
            this._closeReelPrompt();
          } else if (e.key === 'Tab') {
            e.preventDefault();
            this._cycleReelPromptFocus(e.shiftKey);
          }
          return;
        }
        if (e.key === 'Escape') {
          if (e.repeat || performance.now() < this.escLockUntilMs) return;
          this.escLockUntilMs = performance.now() + 380;
          e.preventDefault();
          this._exitScreensaverViaHistory();
          return;
        }
        this._revealScreensaverPill();
        // Swallow only the app's own hotkeys (letters, digits, Space, arrows); let F5, F11 and Ctrl/Meta combos through.
        const isAppHotkey = !e.ctrlKey && !e.metaKey && !e.altKey && (e.key.length === 1 || e.key.startsWith('Arrow'));
        if (isAppHotkey) {
          e.preventDefault();
        }
        return;
      }
      if (!this.dom.welcomeOverlay.classList.contains('hidden')) {
        if (e.key === 'Escape') {
          if (e.repeat || performance.now() < this.escLockUntilMs) return;
          const escAction = resolveAtlasEscAction({
            shortcutsOpen: this._isShortcutsOpen(),
            guideOpen: this.overlays.isGuideOpen(),
            previewOpen: !this.dom.atlasPreviewCard.classList.contains('hidden') && this.atlas.getViewMode() === 'atlas',
            zoomedIn: this.atlas.isZoomedIn(),
            hasSearchQuery: this.atlas.hasActiveSearch(),
            searchFocused: this.atlas.isSearchInputFocused(),
          });
          if (escAction !== 'none') {
            e.preventDefault();
          }
          if (escAction === 'close-shortcuts') {
            this.escLockUntilMs = performance.now() + 380;
            this._setShortcutsOpen(false);
          } else if (escAction === 'close-guide') {
            this.escLockUntilMs = performance.now() + 380;
            this.dom.btnCloseGuide.click();
          } else if (escAction === 'dismiss-preview') {
            this.escLockUntilMs = performance.now() + 380;
            this.atlas.dismissPreview();
          } else if (escAction === 'step-out-cluster') {
            this.escLockUntilMs = performance.now() + 380;
            this.atlas.stepOutCluster();
          } else if (escAction === 'clear-search') {
            this.escLockUntilMs = performance.now() + 380;
            this.atlas.clearSearch(true);
          } else if (escAction === 'blur-search') {
            this.atlas.blurSearch();
          }
        } else if (
          !e.ctrlKey &&
          !e.metaKey &&
          !e.altKey &&
          !this.overlays.isGuideOpen() &&
          !this.overlays.isGeminiOpen() &&
          !this._isSettingsOpen()
        ) {
          const target = e.target as HTMLElement | null;
          const inInput = target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
          if (e.key === '?' && !inInput) {
            e.preventDefault();
            this._setShortcutsOpen(!this._isShortcutsOpen());
          } else if (!this._isShortcutsOpen()) {
            if (e.key === 'Enter' && target === this.dom.atlasSearchInput) {
              if (this.atlas.handleSearchEnter()) {
                e.preventDefault();
              }
            } else if (!inInput) {
              if (
                e.key === 'ArrowLeft' ||
                e.key === 'ArrowRight' ||
                e.key === 'ArrowUp' ||
                e.key === 'ArrowDown'
              ) {
                if (this.atlas.handleAtlasKey(e.key)) {
                  e.preventDefault();
                }
              } else if (e.key === 'Enter') {
                const activeEl = document.activeElement as HTMLElement | null;
                const canActivateMap =
                  !activeEl ||
                  activeEl === document.body ||
                  this.dom.atlasMarkerLayer.contains(activeEl);
                if (canActivateMap && this.atlas.handleAtlasKey('Enter')) {
                  e.preventDefault();
                }
              } else if (e.key === '/') {
                e.preventDefault();
                this.atlas.focusSearch();
              } else if (e.key.toLowerCase() === 'v') {
                e.preventDefault();
                this._startScreensaver(false);
              }
            }
          }
        }
        return;
      }
      if (e.key === 'Escape') {
        if (e.repeat || performance.now() < this.escLockUntilMs) return;
        this.escLockUntilMs = performance.now() + 380;
        if (this.dom.liveProfileSwitcher.classList.contains('is-open')) {
          e.preventDefault();
          this._setProfileDropdownOpen(false);
          this.dom.btnLiveProfileChip?.focus();
        } else if (this._isSettingsOpen()) {
          this._setSettingsOpen(false, { restoreFocus: true });
        } else if (this._isShortcutsOpen()) {
          this._setShortcutsOpen(false);
        } else if (this.overlays.isGuideOpen()) {
          this.dom.btnCloseGuide.click();
        } else if (this._isCompleteOpen()) {
          this._closeExperienceModals();
        } else if (this.overlays.isMeetKameOpen()) {
          this.overlays.closeMeetKameCard({ restoreFocus: true });
        } else if (this.overlays.isGeminiOpen()) {
          this.overlays.closeGeminiDrawer(true);
        } else if (this.overlays.isFactOpen()) {
          this.overlays.closeFactPopup(true);
        } else if (this.voiceDock.isActive()) {
          this.voiceDock.cancelActiveTurn();
        } else if (this.cinemaMode) {
          this._setCinemaMode(false);
        } else if (this.started) {
          this._returnToLandingHome();
        }
        return;
      }

      if (
        e.key === 'Tab' &&
        !e.shiftKey &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        this.overlays.isGeminiOpen() &&
        !this._isSettingsOpen() &&
        !this._isShortcutsOpen() &&
        !this.overlays.isGuideOpen() &&
        !this._isCompleteOpen() &&
        !this.dom.geminiChatForm.classList.contains('hidden') &&
        !this.dom.geminiChatInput.disabled
      ) {
        const activeEl = document.activeElement;
        if (activeEl === this.dom.btnGeminiSend) {
          e.preventDefault();
          this.dom.geminiChatInput.focus();
          return;
        }
      }

      if (
        this._isSettingsOpen() &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey
      ) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          this._moveSettingsRowFocus(e.key === 'ArrowDown' ? 1 : -1);
          return;
        }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          const activeEl = document.activeElement as HTMLElement | null;
          if (activeEl && activeEl.classList.contains('speed-seg-btn')) {
            const speedBtns = Array.from(this.dom.speedSegBtns);
            const idx = speedBtns.indexOf(activeEl as HTMLButtonElement);
            if (idx >= 0) {
              e.preventDefault();
              const nextIdx =
                (idx + (e.key === 'ArrowRight' ? 1 : -1) + speedBtns.length) %
                speedBtns.length;
              speedBtns[nextIdx]?.focus();
              return;
            }
          }
        }
      }

      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (
        !this._isSettingsOpen() &&
        !this._isShortcutsOpen() &&
        !this.overlays.isGuideOpen() &&
        !this._isCompleteOpen() &&
        this.voiceDock.handleKeyDown(e)
      ) {
        return;
      }
      const key = e.key.toLowerCase();

      if (e.code === 'Space') {
        if (this._isSettingsOpen() && target && this.dom.settingsPopover.contains(target)) {
          return;
        }
        if (!this.started) return;
        e.preventDefault();
        this.dom.btnPlayPause.click();
      } else if (key === 's') {
        const nextIdx = (this.speedIdx + 1) % this.speeds.length;
        this._setSpeed(this.speeds[nextIdx]!);
      } else if (key === 'x') {
        this.dom.btnXray.click();
      } else if (key === 'm') {
        this.dom.btnSound.click();
      } else if (key === 'n') {
        this.dom.btnNarrator.click();
      } else if (key === 'f' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (this.dom.guideOverlay.classList.contains('hidden')) {
          this.dom.btnGuide.click();
        } else {
          this.dom.btnCloseGuide.click();
        }
      } else if (key === 't' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (
          !this._isSettingsOpen() &&
          !this._isShortcutsOpen() &&
          !this.overlays.isGuideOpen() &&
          !this._isCompleteOpen()
        ) {
          if (this.overlays.isGeminiOpen()) {
            e.preventDefault();
            this.overlays.setGeminiExpanded(!this.overlays.isGeminiExpanded());
          } else if (this.overlays.isFactOpen() && this.geminiEnabled) {
            e.preventDefault();
            const q = this.dom.factAskInput.value.trim();
            this.overlays.openGeminiDrawer(q.length > 0 ? q : undefined);
            this.overlays.setGeminiExpanded(true);
          }
        }
      } else if (key === 'r') {
        this._replayCurrentExperience();
      } else if (key === 'h') {
        if (!this.started) return;
        this._setSettingsOpen(false);
        this._setShortcutsOpen(false);
        this._setCinemaMode(!this.cinemaMode);
      } else if (e.key === ',' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (!this.started || this.cinemaMode) return;
        e.preventDefault();
        const nextOpen = !this._isSettingsOpen();
        this._setSettingsOpen(nextOpen, { focusFirst: nextOpen, restoreFocus: !nextOpen });
      } else if (e.key === '?') {
        this._setShortcutsOpen(!this._isShortcutsOpen());
      } else if (this.started && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const currentIdx = this.state.episode
          ? this.state.episode.chapter
          : getDiverPhaseStepIndex(this.state.phase);
        if (e.key >= '1' && e.key <= '4') {
          this._seekExperienceStep((Number(e.key) - 1) as 0 | 1 | 2 | 3);
        } else if (e.key === '[') {
          this._seekExperienceStep(Math.max(0, currentIdx - 1) as 0 | 1 | 2 | 3);
        } else if (e.key === ']') {
          this._seekExperienceStep(Math.min(3, currentIdx + 1) as 0 | 1 | 2 | 3);
        } else if (
          (e.key === 'ArrowLeft' || e.key === 'ArrowRight') &&
          this.started &&
          !e.ctrlKey &&
          !e.metaKey &&
          !e.altKey &&
          !e.shiftKey &&
          !this._isSettingsOpen() &&
          !this._isShortcutsOpen() &&
          !this.overlays.isGuideOpen() &&
          !this._isCompleteOpen() &&
          !this.overlays.isGeminiOpen() &&
          !this.overlays.isFactOpen()
        ) {
          e.preventDefault();
          const delta = e.key === 'ArrowRight' ? 1 : -1;
          if (this.state.episode !== null) {
            this._cycleEpisode(delta);
          } else {
            this._cycleDiver(delta);
          }
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      this.voiceDock.handleKeyUp(e);
    });
  }

  /** Hidden testing shortcut: cycles to the previous (-1) or next (+1) Hero Diver. */
  private _cycleDiver(delta: 1 | -1): void {
    const idx = DIVER_ORDER.indexOf(this.selectedDiver);
    if (idx < 0 || DIVER_ORDER.length === 0) return;
    const nextDiver = DIVER_ORDER[(idx + delta + DIVER_ORDER.length) % DIVER_ORDER.length]!;
    this.audio.init();
    this.voiceDock.cancelActiveTurn();
    this.narrator.stop();
    this.selectedDiver = nextDiver;
    this.startNewTrip(this.selectedMode);
    this._syncUrl('replace');
  }

  /** Hidden testing shortcut: cycles to the previous (-1) or next (+1) Rare Ocean Episode. */
  private _cycleEpisode(delta: 1 | -1): void {
    const current = this.state.episode?.kind;
    if (!current) return;
    const ids = Object.keys(EPISODE_CATALOG) as RareEpisodeId[];
    const idx = ids.indexOf(current);
    if (idx < 0 || ids.length === 0) return;
    const nextId = ids[(idx + delta + ids.length) % ids.length]!;
    this.audio.init();
    this.voiceDock.cancelActiveTurn();
    this.narrator.stop();
    this.startNewTrip(nextId);
    ensureEpisodeChunk(nextId, () => this._markDirty(false));
    this._syncUrl('replace');
  }

  /**
   * Deterministically seeks the active Rare Ocean Episode (Ch 1–4) or Hero Diver expedition
   * (`Surface` / `Descent` / `Hunt|Sleep` / `Ascent`) to `stepIndex` (`0`..`3`).
   */
  private _seekExperienceStep(stepIndex: 0 | 1 | 2 | 3): void {
    this.audio.init();
    this.voiceDock.cancelActiveTurn();
    this.narrator.stop();
    this.narrator.resetTrip();
    this.episodeBoundaryHoldSec = 0;
    this.storyRevertTimer = 0;
    this._clearBrandCompleteGlow();
    this.hud.resetTripProgress();
    if (this.overlays.isFactOpen()) {
      this.overlays.closeFactPopup();
    }
    // The hero moves to a new chapter pose: drop any 2× Inspect Zoom rather than magnify a stale pivot.
    this.heroInspectLatched = false;
    this.state.heroInspectZoom = 1;
    this.state.heroInspectPivot = null;
    this.lastHeroHoverPt = null;

    const ep = this.state.episode;
    let events: SimEvent[];
    if (ep) {
      const anchorX = Math.max(260, this.renderer.width * 0.56);
      const creatures = this._spawnEpisodeWildlife(ep.kind, anchorX);
      events = seekEpisodeToChapter(
        this.state,
        stepIndex,
        { viewportWidth: this.renderer.width, pxPerMeter: this.pxPerMeter },
        this.simRuntime,
        { creatures }
      );
    } else {
      const s = this.state;
      const maxWildlifeDepth = s.isSleepDive
        ? Math.max(s.sleepDepth + 80, 400)
        : Math.max(s.targetDepth, ...s.foragingStops.map((st) => st.depth));
      const anyBenthicStop = s.foragingStops.find((st) => st.preyData.habitat === 'benthic');
      const wildlifeSeafloor =
        s.seafloorDepth ?? (anyBenthicStop ? anyBenthicStop.depth + 14 : null);
      const creatures = this._spawnWildlife(maxWildlifeDepth, wildlifeSeafloor);
      events = seekDiverToStep(
        s,
        stepIndex,
        { viewportWidth: this.renderer.width, pxPerMeter: this.pxPerMeter },
        this.simRuntime,
        { creatures }
      );
    }

    this._handleSimEvents(events);
    this.hud.syncMissionHUD(this.state, this.tripNumber);
    this.hud.updateHUD(this.state, this.started);
    this._markDirty(true);
  }

  /** Replays the active rare episode from the start, or launches a fresh dive with the active diver. */
  private _replayCurrentExperience(): void {
    this.audio.init();
    this._closeExperienceModals();
    this.started = true;
    const diveProfile = coerceHeroRouteMode(this.selectedMode);
    const { mode } = resolveReplayMode(this.state.episode?.kind ?? null, diveProfile);
    this.startNewTrip(mode);
  }

  private _isPopoverOpen(el: HTMLElement): boolean {
    if (typeof el.matches === 'function') {
      try {
        return el.matches(':popover-open');
      } catch {
        // Fallback when `:popover-open` selector is unsupported
      }
    }
    return !el.classList.contains('hidden');
  }

  private _isSettingsOpen(): boolean {
    return this._isPopoverOpen(this.dom.settingsPopover);
  }

  private _isShortcutsOpen(): boolean {
    return this._isPopoverOpen(this.dom.shortcutsPopover);
  }

  private _isCompleteOpen(): boolean {
    return this.dom.completeOverlay.open === true;
  }

  private _setCompleteOpen(open: boolean): void {
    const dlg = this.dom.completeOverlay;
    if (open) {
      if (!dlg.open) {
        if (typeof dlg.show === 'function') dlg.show();
        else dlg.setAttribute('open', '');
      }
    } else if (dlg.open) {
      if (typeof dlg.close === 'function') dlg.close();
      else dlg.removeAttribute('open');
    }
  }

  private _setPopoverOpen(el: HTMLElement, open: boolean): void {
    const currentlyOpen = this._isPopoverOpen(el);
    if (open === currentlyOpen) return;
    if (open && typeof el.showPopover === 'function') {
      el.showPopover();
    } else if (!open && typeof el.hidePopover === 'function') {
      el.hidePopover();
    } else {
      el.classList.toggle('hidden', !open);
    }
  }

  /** Returns the ordered vertical navigation targets inside `#settings-popover`. */
  private _getSettingsRowTargets(): HTMLButtonElement[] {
    const targets: HTMLButtonElement[] = [];
    const speedBtns = Array.from(this.dom.speedSegBtns);
    const activeSpeedBtn =
      speedBtns.find((btn) => btn.classList.contains('active')) ?? speedBtns[0];
    if (activeSpeedBtn && !activeSpeedBtn.disabled) {
      targets.push(activeSpeedBtn);
    }
    const rowBtns = Array.from(
      this.dom.settingsPopover.querySelectorAll<HTMLButtonElement>('.settings-row-btn')
    );
    for (const btn of rowBtns) {
      if (!btn.classList.contains('hidden') && !btn.disabled) {
        targets.push(btn);
      }
    }
    return targets;
  }

  /** Moves keyboard focus vertically between setting rows inside `#settings-popover`. */
  private _moveSettingsRowFocus(delta: 1 | -1): void {
    const rows = this._getSettingsRowTargets();
    if (rows.length === 0) return;
    const activeEl = document.activeElement as HTMLElement | null;
    let currentIdx = -1;
    if (activeEl && this.dom.settingsPopover.contains(activeEl)) {
      if (activeEl.closest('.speed-segmented')) {
        currentIdx = 0;
      } else {
        currentIdx = rows.indexOf(activeEl as HTMLButtonElement);
      }
    }
    const nextIdx =
      currentIdx === -1
        ? delta > 0
          ? 0
          : rows.length - 1
        : (currentIdx + delta + rows.length) % rows.length;
    rows[nextIdx]?.focus();
  }

  /** Toggles the Settings & Controls popover (mutually exclusive with `#shortcuts-popover`). */
  private _setSettingsOpen(
    open: boolean,
    options?: { focusFirst?: boolean; restoreFocus?: boolean }
  ): void {
    if (open) {
      this._setShortcutsOpen(false);
    }
    const activeBefore = document.activeElement as HTMLElement | null;
    const hadInnerFocus = Boolean(activeBefore && this.dom.settingsPopover.contains(activeBefore));
    this._setPopoverOpen(this.dom.settingsPopover, open);
    this.dom.btnSettings.classList.toggle('active-toggle', open);
    this.dom.btnSettings.setAttribute('aria-expanded', String(open));
    this.dom.appRoot.classList.toggle('settings-open', open);
    if (open && options?.focusFirst) {
      this._getSettingsRowTargets()[0]?.focus();
    } else if (!open && (options?.restoreFocus || hadInnerFocus)) {
      if (!this.cinemaMode) {
        this.dom.btnSettings.focus();
      } else if (activeBefore && typeof activeBefore.blur === 'function') {
        activeBefore.blur();
      }
    }
  }

  /** Restores saved playback speed, audio, narrator, and X-Ray preferences from `localStorage`. */
  private _initSavedSettings(): void {
    let raw: string | null = null;
    try {
      raw = window.localStorage.getItem(USER_SETTINGS_STORAGE_KEY);
    } catch {
      raw = null;
    }
    const saved = parseUserSettings(raw);
    this._setSpeed(saved.speed, false);
    this._applySoundEnabled(saved.sound, false);
    this._applyNarratorEnabled(saved.narrator, false);
    this.state.xrayMode = saved.xray;
    this.idleReelEnabled = saved.idleReel;
    this._syncScreensaverIdleSwitch();
  }

  /** Persists current playback speed, audio, narrator, and X-Ray preferences to `localStorage`. */
  private _persistUserSettings(): void {
    try {
      window.localStorage.setItem(
        USER_SETTINGS_STORAGE_KEY,
        JSON.stringify({
          speed: this.speedMultiplier,
          sound: this.audio.enabled,
          narrator: this.narrator.enabled,
          xray: this.state.xrayMode,
          idleReel: this.idleReelEnabled,
        })
      );
    } catch {
      // Ignore storage restrictions in private browsing modes
    }
  }

  /** Updates Ocean & Sonar Audio state, switch visuals, badge, and optional `localStorage` persistence. */
  private _applySoundEnabled(enabled: boolean, persist: boolean): void {
    this.audio.setEnabled(enabled);
    this.dom.soundIcon.innerHTML = iconHtml(enabled ? 'volume2' : 'volumeX');
    this.dom.btnSound.classList.toggle('is-on', enabled);
    this.dom.btnSound.classList.toggle('muted-toggle', !enabled);
    this.dom.btnSound.setAttribute('aria-checked', String(enabled));
    this._syncSettingsBadge();
    if (persist) {
      this._persistUserSettings();
    }
  }

  /** Updates Documentary Voiceover state, switch visuals, badge, and optional `localStorage` persistence. */
  private _applyNarratorEnabled(enabled: boolean, persist: boolean): void {
    this.narrator.setEnabled(enabled);
    this.dom.narratorIcon.innerHTML = iconHtml(enabled ? 'mic' : 'micOff');
    this.dom.btnNarrator.classList.toggle('is-on', enabled);
    this.dom.btnNarrator.classList.toggle('muted-toggle', !enabled);
    this.dom.btnNarrator.setAttribute('aria-checked', String(enabled));
    this._syncSettingsBadge();
    if (persist) {
      this._persistUserSettings();
    }
  }

  /** Lights up the status dot on the Settings gear when speed, audio, or narrator differs from defaults. */
  private _syncSettingsBadge(): void {
    const isCustom =
      this.speedMultiplier !== 1 || !this.audio.enabled || !this.narrator.enabled;
    this.dom.btnSettings.classList.toggle('has-custom-state', isCustom);
  }

  /** Applies a playback speed (`0.5`, `1`, `1.5`, or `2`) and synchronizes the segmented selector and badge. */
  private _setSpeed(speed: number, persist = true): void {
    const idx = this.speeds.indexOf(speed);
    const prevSpeed = this.speedMultiplier;
    this.speedIdx = idx >= 0 ? idx : 1;
    this.speedMultiplier = this.speeds[this.speedIdx]!;
    this.dom.speedSegBtns.forEach((btn) => {
      const isSelected = Number(btn.dataset.speed) === this.speedMultiplier;
      btn.classList.toggle('active', isSelected);
      btn.setAttribute('aria-pressed', String(isSelected));
    });
    // Narration is muted at 2×: remember the interrupted line and replay it once the user slows down again
    if (this.speedMultiplier >= 2 && prevSpeed < 2) {
      this.narrator.suspend('fast_forward');
    } else if (this.speedMultiplier < 2 && prevSpeed >= 2) {
      this.narrator.resumeInterrupted(this.paused, this.speedMultiplier);
    }
    this._syncSettingsBadge();
    if (persist) {
      this._persistUserSettings();
    }
  }

  /** Syncs the shortcuts popover heading and rows to either Atlas View or Expedition View. */
  private _syncShortcutsContext(): void {
    const isAtlas = !this.dom.welcomeOverlay.classList.contains('hidden');
    this.dom.shortcutsTitle.textContent = isAtlas ? 'Atlas Shortcuts' : 'Expedition Shortcuts';
    this.dom.shortcutsPopover.setAttribute(
      'aria-label',
      isAtlas ? 'Atlas Keyboard Shortcuts' : 'Expedition Keyboard Shortcuts'
    );
    this.dom.shortcutsGridAtlas.classList.toggle('hidden', !isAtlas);
    this.dom.shortcutsGridExpedition.classList.toggle('hidden', isAtlas);
  }

  /** Toggles the keyboard shortcuts popover and synchronizes its `aria-expanded` attribute. */
  private _setShortcutsOpen(open: boolean): void {
    if (open) {
      this._setSettingsOpen(false);
      this._syncShortcutsContext();
    }
    this._setPopoverOpen(this.dom.shortcutsPopover, open);
    this.dom.btnShortcuts.classList.toggle('active-toggle', open);
    this.dom.btnShortcuts.setAttribute('aria-expanded', String(open));
    this.dom.btnAtlasShortcuts.classList.toggle('active-toggle', open);
    this.dom.btnAtlasShortcuts.setAttribute('aria-expanded', String(open));
  }

  /** Toggles distraction-free Cinema Mode (hiding HUD panels while leaving the live canvas interactive). */
  private _setCinemaMode(enabled: boolean): void {
    this.cinemaMode = enabled;
    this.renderer.setCinemaMode(enabled);
    this.dom.appRoot.classList.toggle('cinema-mode', enabled);
    this.dom.btnCinema.classList.toggle('active-toggle', enabled);
    this.dom.btnCinema.setAttribute('aria-pressed', String(enabled));
    this._markDirty(false);
  }

  /** Opens or closes the compact landscape-phone dive-profile dropdown. */
  private _setProfileDropdownOpen(open: boolean): void {
    const canOpen = open && isLandscapePhone(window.innerWidth, window.innerHeight) && this.state.episode === null;
    this.dom.liveProfileSwitcher.classList.toggle('is-open', canOpen);
    this.dom.btnLiveProfileChip?.setAttribute('aria-expanded', String(canOpen));
  }

  /** Synchronizes the compact live top-bar Dive Profile strip (`Typical | Deep | Sleep 💤`) and species tooltips. */
  private _syncProfileLabels(): void {
    const mode = coerceHeroRouteMode(this.selectedMode);
    const labels = getDiverSpec(this.selectedDiver).modeLabels;
    const chipNames: Record<'typical' | 'deep' | 'sleep', string> = {
      typical: 'Typical',
      deep: 'Deep',
      sleep: 'Sleep 💤',
    };
    if (this.dom.liveProfileChipLabel) {
      this.dom.liveProfileChipLabel.textContent = chipNames[mode];
    }
    if (this.dom.btnLiveProfileChip) {
      this.dom.btnLiveProfileChip.title = labels[mode];
    }
    this.dom.liveProfileBtns.forEach((btn) => {
      const btnMode = (btn.dataset.mode as 'typical' | 'deep' | 'sleep' | undefined) ?? 'typical';
      const isActive = btnMode === mode;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
      btn.title = labels[btnMode];
    });
  }

  /** Synchronizes the X-Ray button active glow, `aria-pressed`, `aria-label`, and hover tooltip. */
  private _syncXrayButton(): void {
    const on = this.state.xrayMode;
    this.dom.btnXray.classList.toggle('active-toggle', on);
    this.dom.btnXray.setAttribute('aria-pressed', String(on));
    this.dom.btnXray.setAttribute('aria-label', on ? 'X-Ray Physiology: On' : 'X-Ray Physiology: Off');
    this.dom.btnXray.setAttribute('data-tooltip', on ? 'X-Ray: On · X' : 'X-Ray: Off · X');
  }

  /** Updates top-bar mode chrome: shows the Dive Profile strip only for Hero Divers and updates Replay aria-label. */
  private _syncTopSwitcher(episodeKind: RareEpisodeId | null): void {
    const inEpisode = episodeKind !== null;
    this.dom.appRoot.classList.toggle('is-rare-episode', inEpisode);
    this.dom.liveProfileSwitcher.classList.toggle('hidden', inEpisode);
    this.dom.btnLiveProfileChip?.classList.toggle('hidden', inEpisode);
    if (inEpisode) {
      this._setProfileDropdownOpen(false);
    }
    if (episodeKind) {
      this.dom.btnLiveReplay.setAttribute(
        'aria-label',
        `Replay ${EPISODE_CATALOG[episodeKind].shortTitle} episode (R)`
      );
      this.dom.btnLiveReplay.title = `Replay ${EPISODE_CATALOG[episodeKind].shortTitle} (R)`;
    } else {
      const spec = getDiverSpec(this.selectedDiver);
      this.dom.btnLiveReplay.setAttribute('aria-label', `Start a new ${spec.shortLabel} dive (R)`);
      this.dom.btnLiveReplay.title = `Start a fresh ${spec.shortLabel} dive (R)`;
    }
  }

  /** Synchronizes brand subtitle, depth ruler marker, profile tooltips, and sense labels for `diver`. */
  private _applyDiverUI(diver: DiverSpecies, episodeId?: RareEpisodeId): void {
    const spec = getDiverSpec(diver);
    this.dom.btnLiveReplay.setAttribute('aria-label', `Start a new ${spec.shortLabel} dive (R)`);
    this.dom.btnLiveReplay.title = `Start a fresh ${spec.shortLabel} dive (R)`;

    this.dom.brandIcon.innerHTML = diverSilhouetteSvg(diver, 'diver-svg-brand');
    const brand = buildBrandText(diver, episodeId);
    this.dom.brandTitle.textContent = brand.title;
    this.dom.brandSubtitle.textContent = brand.subtitle;
    this.dom.whaleMarker.innerHTML = diverSilhouetteSvg(diver, 'diver-svg-marker');
    this.dom.labelSense.innerHTML = `${iconHtml(spec.senseLabel.icon, 'icon-2xs')} ${brand.senseLabel}`;
    this._syncProfileLabels();
    this._syncXrayButton();
  }

  /** Pauses or resumes the simulation loop; narration is suspended on pause and picks up again on resume. */
  private _setPaused(flag: boolean): void {
    const wasPaused = this.paused;
    this.paused = flag;
    if (flag && !wasPaused) {
      this.narrator.suspend('pause');
    } else if (!flag && wasPaused) {
      this.narrator.resumeInterrupted(false, this.speedMultiplier);
    }
    if (flag) {
      if (
        this.state.xrayMode &&
        (isInspectHeroTarget(this.state.episode?.kind ?? null, this.state.hoveredTarget) ||
          // The 2.5 s grace is for Hero Divers only: an episode hero keeps moving, so a stale hover
          // point would lock the inspect pivot onto empty water.
          (this.state.episode === null && performance.now() - this.lastHeroHoverMs <= 2500))
      ) {
        this.heroInspectLatched = true;
      }
    } else {
      this.heroInspectLatched = false;
      this.pausedByHeroHover = false;
      this.inspectHeldAfterCard = false;
    }
    this.dom.playPauseIcon.innerHTML = iconHtml(flag ? 'play' : 'pause');
    this.dom.btnPlayPause.setAttribute('aria-label', flag ? 'Play simulation' : 'Pause simulation');
    this.dom.btnPlayPause.setAttribute('data-tooltip', flag ? 'Play · Space' : 'Pause · Space');
    this._markDirty(true);
  }

  /** Dispatches a documentary voiceover cue through `DocumentaryNarrator` respecting pause and speed gates. */
  private _narrate(cueId: NarrationCueId): void {
    if (this.screensaverActive) return;
    this.narrator.speak(cueId, this.paused, this.speedMultiplier, { deferIfBusy: true });
  }

  // ==================== TRIP & RARE EPISODE LIFECYCLE ====================

  /** Resets simulation state, plans a multi-stop foraging bout, sleep dive, or rare episode, and launches the trip. */
  public startNewTrip(mode: DiveMode = 'typical'): void {
    this._clearBrandCompleteGlow();
    this.tripNumber += 1;
    this.clickTrail.clear();
    resetSimRuntime(this.simRuntime, this.tripNumber, Math.random);
    this.heroInspectLatched = false;
    this.state.heroInspectZoom = 1;
    this.state.heroInspectPivot = null;
    this.lastHeroHoverPt = null;
    this.lastHeroHoverMs = -Infinity;
    this.overlays.clearPauseOwnership();
    this.pausedByHeroHover = false;
    this.overlays.closeGeminiDrawer(false);
    this.narrator.resetTrip();
    this._setPaused(false);
    this.episodeBoundaryHoldSec = 0;
    this.dom.factPopup.classList.add('hidden');

    const effectiveMode: DiveMode = mode;
    if (
      effectiveMode === 'brinicle' ||
      effectiveMode === 'hydrothermal' ||
      effectiveMode === 'whalefall' ||
      effectiveMode === 'dvm' ||
      effectiveMode === 'bubble_net' ||
      effectiveMode === 'orca_wave_wash' ||
      effectiveMode === 'brine_pool' ||
      effectiveMode === 'barreleye_thief' ||
      effectiveMode === 'thresher_whip' ||
      effectiveMode === 'blue_whale_gulp' ||
      effectiveMode === 'iguana_cold_dive' ||
      effectiveMode === 'swordfish_bullet_time' ||
      effectiveMode === 'gannet_plunge_dive' ||
      effectiveMode === 'cuttlefish_hypnosis' ||
      effectiveMode === 'mantis_shrimp_strike' ||
      effectiveMode === 'manta_ricochet' ||
      effectiveMode === 'electric_ray_battery' ||
      effectiveMode === 'hammerhead_breath_hold' ||
      effectiveMode === 'sailfish_invisible_sword' ||
      effectiveMode === 'octopus_long_watch' ||
      effectiveMode === 'humboldt_squid_double_life' ||
      effectiveMode === 'larvacean_mucus_palace' ||
      effectiveMode === 'coral_spawning' ||
      effectiveMode === 'dolphin_mud_ring'
    ) {
      this._startEpisodeTrip(effectiveMode, false);
      return;
    }

    const diver = this.selectedDiver;
    const spec = getDiverSpec(diver);
    const { preyData, depth, stops, isSleepDive, sleepDepth } = pickRandomTrip(effectiveMode, diver);
    const s = this.state;

    this.hud.resetTripProgress();
    this.hud.resetStoryArchive();
    this.voiceDock.resetTrip();
    this.voiceDock.syncVisibility();
    this.episodeBoundaryHoldSec = 0;
    s.episode = null;
    this._syncTopSwitcher(null);
    s.diver = diver;
    this._applyDiverUI(diver);
    this._syncGlobeCanvasSize();
    flyGeoGlobeTo(this.geoGlobe, `diver:${diver}`, spec.location, {
      reducedMotion: this.reducedMotionQuery.matches,
    });
    this._syncGlobeDom(isGeoGlobeSettled(this.geoGlobe));

    const firstStop = stops[0];
    const activePrey = firstStop ? firstStop.preyData : preyData;
    const activeDepth = firstStop ? firstStop.depth : depth;
    const activeHuntDuration = firstStop ? firstStop.huntDuration : computeHuntDuration(undefined, activePrey);
    const activeForagingDuration = firstStop?.foragingDuration ?? computeForagingDuration(0);

    s.foragingStops = stops;
    s.currentStopIndex = 0;
    s.caughtPreyThisTrip = [];
    s.diveTraceDepths = [0];
    s.hoveredTarget = null;
    this.canvas.classList.remove('can-click');
    s.repositionWaypoint = null;
    s.targetPreyData = activePrey;
    s.targetDepth = activeDepth;
    s.maxDepthReached = isSleepDive ? sleepDepth : Math.max(depth, ...stops.map((st) => st.depth));
    s.seafloorDepth = !isSleepDive && activePrey.habitat === 'benthic' ? activeDepth + 14 : null;
    s.bathymetry = s.seafloorDepth !== null ? [{ x: 0, depth: s.seafloorDepth }] : null;
    s.huntDuration = activeHuntDuration;
    s.foragingDuration = activeForagingDuration;
    s.huntDir = 1;
    s.diveElapsedMinutes = 0;
    const calmSleepOverride = isSleepDive ? spec.kinematics.calmSleepInitialState : undefined;
    const skipsBreaching = !spec.breachesAtStart || Boolean(calmSleepOverride);
    const init = spec.kinematics.initialState;
    s.isSleepDive = isSleepDive;
    s.sleepDepth = sleepDepth;
    s.phase = skipsBreaching ? 'BREATHING' : 'BREACHING';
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
    s.activeSpotlight = null;

    s.whale = {
      x:
        diver === 'penguin'
          ? this.renderer.width * 0.5 + (isSleepDive ? 120 : -106)
          : skipsBreaching
            ? this.renderer.width * 0.5
            : this.renderer.width * 0.45,
      depth: calmSleepOverride?.depth ?? init.depth,
      angle: calmSleepOverride?.angle ?? init.angle,
      facing: 1,
      scale: spec.baseScale,
      swimFreq: calmSleepOverride?.swimFreq ?? init.swimFreq,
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
      plumageAirCoat: diver === 'penguin' ? 1 : undefined,
      microBubbleBoost: diver === 'penguin' ? 0 : undefined,
      penguinPose: diver === 'penguin' ? 'stand' : undefined,
      penguinAirLiftPx: diver === 'penguin' ? 0 : undefined,
      penguinEyesClosed: false,
      lungVolume: init.lungVolume,
      heartPhase: 0,
      sonarFlash: 0,
      oxygen: calmSleepOverride?.oxygen ?? init.oxygen,
      bpm: init.bpm,
    };
    s.penguinLeopardDodge =
      diver === 'penguin'
        ? {
            active: true,
            triggered: false,
            mode: 'patrol',
            x: this.renderer.width * 0.5 + 165,
            depth: 26,
            vx: -72,
            vDepth: 0,
            angle: Math.PI,
            jawOpen: 0,
            timer: 0,
          }
        : null;
    s.sonarLabel = init.defaultSonarLabel;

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

    this.hud.syncMissionHUD(this.state, this.tripNumber);
    this._syncUrl('push');

    const launchBanner =
      isSleepDive && spec.story.calmSleepLaunch ? spec.story.calmSleepLaunch : spec.story.launch;
    this.storyRevertTimer = 0;
    this.lastMainStory = {
      icon: launchBanner.icon,
      phase: launchBanner.phase,
      title: launchBanner.title,
      text: launchBanner.text,
    };
    this.hud.setStory(launchBanner.icon, launchBanner.phase, launchBanner.title, launchBanner.text);
    this.hud.syncSpotlightUI(this.state);
    if (!calmSleepOverride && diver !== 'penguin') {
      this.audio.playSplash();
    }
    this._narrate(spec.narration.launchCue);
    this.hud.resetTripProgress();
    this.hud.updateHUD(this.state, this.started);
    this._syncUrl('push');
    this._markDirty(true);
  }

  /** Initializes a dedicated 4-chapter Rare Ocean Episode using the shared `createEpisodeTripState` factory. */
  private _startEpisodeTrip(episodeId: RareEpisodeId, isSurprise = false): void {
    this._clearBrandCompleteGlow();
    this.clickTrail.clear();
    resetSimRuntime(this.simRuntime, this.tripNumber);
    this.heroInspectLatched = false;
    this.pausedByHeroHover = false;

    const anchorX = Math.max(260, this.renderer.width * 0.56);
    const creatures = this._spawnEpisodeWildlife(episodeId, anchorX);
    const fresh = createEpisodeTripState(episodeId, this.selectedDiver, {
      viewportWidth: this.renderer.width,
      pxPerMeter: this.state.pxPerMeter,
      xrayMode: this.state.xrayMode,
      creatures,
      rng: Math.random,
    });
    Object.assign(this.state, fresh);

    this.selectedDiver = this.state.diver;
    this._applyDiverUI(this.state.diver, episodeId);
    this._syncTopSwitcher(episodeId);
    this._syncGlobeCanvasSize();
    flyGeoGlobeTo(this.geoGlobe, `episode:${episodeId}`, EPISODE_CATALOG[episodeId].location, {
      reducedMotion: this.reducedMotionQuery.matches,
    });
    this._syncGlobeDom(isGeoGlobeSettled(this.geoGlobe));

    this.hud.resetTripProgress();
    this.hud.resetStoryArchive();
    this.voiceDock.resetTrip();
    this.voiceDock.syncVisibility();
    this.episodeBoundaryHoldSec = 0;
    this.canvas.classList.remove('can-click');

    this.audio.playCue(SOUND_CUES[episodeOpeningCue(episodeId)].audioMethod);

    if (isSurprise) {
      this._addPopup(
        anchorX,
        episodeId === 'brinicle'
          ? 28
          : episodeId === 'whalefall'
            ? 16
            : episodeId === 'dvm'
              ? 530
              : episodeId === 'bubble_net'
                ? 18
                : 2310,
        '✨ RARE OCEAN DISCOVERY!',
        '#ffd166'
      );
    }

    this.hud.syncMissionHUD(this.state, this.tripNumber);
    this._syncUrl('push');
    this.hud.updateHUD(this.state, this.started);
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
        uid: this.nextCreatureUid++,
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
    } else if (episodeId === 'dvm') {
      // Stratified migrating cast that rides the 540 m vertical isolume elevator
      pushItem('krill', anchorX - 180, 520, 38);
      pushItem('krill', anchorX + 150, 528, -34);
      pushItem('lanternfish', anchorX - 240, 542, 54);
      pushItem('lanternfish', anchorX - 45, 548, -48);
      pushItem('lanternfish', anchorX + 135, 538, 52);
      pushItem('lanternfish', anchorX + 260, 552, -56);
      pushItem('comb_jelly', anchorX - 135, 570, 24);
      pushItem('comb_jelly', anchorX + 195, 576, -22);
      pushItem('jellyfish', anchorX + 40, 584, 18);
    } else if (episodeId === 'bubble_net') {
      // Dense shallow Antarctic krill swarm + passing surface seabirds/fish
      for (const [dx, depth, vx] of [
        [-72, 16, 22],
        [-28, 19, -24],
        [18, 15, 26],
        [68, 21, -20],
        [4, 24, 18],
      ] as const) {
        pushItem('krill', anchorX + dx, depth, vx);
      }
      pushItem('penguin', anchorX - 235, 9, 44);
      pushItem('penguin', anchorX + 245, 11, -46);
    } else if (
      episodeId === 'orca_wave_wash' ||
      episodeId === 'brine_pool' ||
      episodeId === 'barreleye_thief' ||
      episodeId === 'thresher_whip' ||
      episodeId === 'blue_whale_gulp' ||
      episodeId === 'iguana_cold_dive' ||
      episodeId === 'swordfish_bullet_time' ||
      episodeId === 'gannet_plunge_dive' ||
      episodeId === 'cuttlefish_hypnosis' ||
      episodeId === 'mantis_shrimp_strike' ||
      episodeId === 'manta_ricochet' ||
      episodeId === 'electric_ray_battery' ||
      episodeId === 'hammerhead_breath_hold' ||
      episodeId === 'sailfish_invisible_sword' ||
      episodeId === 'octopus_long_watch' ||
      episodeId === 'humboldt_squid_double_life' ||
      episodeId === 'larvacean_mucus_palace' ||
      episodeId === 'coral_spawning' ||
      episodeId === 'dolphin_mud_ring'
    ) {
      return [];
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

    const epCue: NarrationCueId =
      ep.kind === 'orca_wave_wash' && chapter === 3 && ep.outcome === 'capture'
        ? 'orca_wave_wash_ch3_capture'
        : (`${ep.kind}_ch${chapter}` as NarrationCueId);
    this._narrate(epCue);
    for (const cue of episodeChapterCues(ep, chapter)) {
      this.audio.playCue(SOUND_CUES[cue].audioMethod);
    }

    if (ep.kind === 'brinicle') {
      if (chapter === 0) {
        this.hud.setStory(
          '🧊',
          'BRINICLE CH 1/4 • SALTY BRINE REJECTION',
          'Super-Cold -6.2°C Brine Squeezes Out of Freezing Ice!',
          'When polar air at -22°C freezes the sea surface, pure ice crystals push out all salt! The concentrated salty water stays liquid past -6°C—just like salt melting winter roads—and sinks heavily downward.'
        );
      } else if (chapter === 1) {
        this.hud.setStory(
          '❄️',
          'BRINICLE CH 2/4 • HOLLOW ICE CHIMNEY GROWS',
          'Flash-Freezing a Crystal Icicle Under the Sea!',
          'As dense -6.2°C liquid brine plunges down the water column, it freezes surrounding -1.9°C seawater around its edges into a fragile hollow ice chimney—while agile icefish peel sideways out of its path!'
        );
      } else if (chapter === 2) {
        this._emitSparkles(ep.anchorX, ep.shelfDepth - 2, '#74f2ff', 24);
        this._addPopup(ep.anchorX, ep.shelfDepth - 14, 'SEABED TOUCHDOWN! 🧊', '#74f2ff');
        this.hud.setStory(
          '⚡',
          'BRINICLE CH 3/4 • SEABED FROST RIVER!',
          'The Icicle Hits the Seafloor at 85 Meters!',
          'Because sinking brine is denser than seawater, it hugs the rocky bottom and spreads outward like an icy fog—creating an underwater "icicle of death" frost web across the shelf!'
        );
      } else {
        this.hud.setStory(
          '⭐',
          'BRINICLE CH 4/4 • FROST WEB & SCIENCE HOOK',
          'Freezing-Point Depression in Real Polar Oceans!',
          'Slow benthic sea stars and urchins caught inside the frost web become coated in crystalline ice halos, while our swift Weddell Seal and swimming fish glide cleanly above it!'
        );
      }
    } else if (ep.kind === 'whalefall') {
      if (chapter === 0) {
        this.hud.setStory(
          '🐋',
          'WHALE FALL CH 1/4 • SURFACE POD VIGIL (DAY 1)',
          'Caring Pod Mates Prop Up a Weakened Elder for a Final Breath',
          'In real polar oceans, Sperm Whales—alongside Orcas and Pilot Whales—exhibit epimeletic ("caregiving") behavior—gently supporting a failing pod member at the surface before letting it slip peacefully toward the abyss.'
        );
      } else if (chapter === 1) {
        this._addPopup(ep.anchorX, ep.seafloorDepth - 28, 'WEEKS 1–6 • 2,000 YEARS OF FOOD! 🦈', '#fbcfe8');
        this.hud.setStory(
          '🦈',
          'WHALE FALL CH 2/4 • MOBILE SCAVENGERS (WEEKS 1–6)',
          'One Giant Delivers 2,000 Years of Food to the Barren Abyss!',
          'Resting at 2,200 m (221 atm), scent ribbons drift down-current—drawing Sleeper Sharks, knot-tying Hagfish, Rattail Fish, and Giant Deep-Sea Isopods across miles of pitch-black seabed!'
        );
      } else if (chapter === 2) {
        this._emitSparkles(ep.anchorX, ep.seafloorDepth - 10, '#f43f5e', 20);
        this._addPopup(ep.anchorX, ep.seafloorDepth - 30, 'MONTHS 2–12 • OSEDAX BONE-EATERS! 🌺', '#fda4af');
        this.hud.setStory(
          '🌺',
          'WHALE FALL CH 3/4 • BONE-EATER BLOOM (MONTHS 2–12)',
          'Crimson "Zombie Worms" Eat Solid Bone Without a Mouth!',
          'Once the articulated ivory skeleton is bare, feathery red Osedax worms sprout across the ribs and spine—sending acid-secreting green roots and symbiotic bacteria deep into bone lipids!'
        );
      } else {
        this._emitSparkles(ep.anchorX, ep.seafloorDepth - 12, '#fde047', 22);
        this._addPopup(ep.anchorX, ep.seafloorDepth - 32, 'YEAR 5+ • SULFOPHILIC REEF! ✨', '#fef08a');
        this.hud.setStory(
          '✨',
          'WHALE FALL CH 4/4 • SULFOPHILIC REEF (YEARS 2–5+)',
          'A Glowing Chemosynthetic Deep-Sea City for 50+ Years!',
          'Five years later, anaerobic bacteria convert deep bone marrow into hydrogen sulfide—powering glowing golden-white mats, deep-sea clams, crabs, and octopuses with zero sunlight!'
        );
      }
    } else if (ep.kind === 'dvm') {
      if (chapter === 0) {
        this.hud.setStory(
          '🌅',
          'MIGRATION CH 1/4 • POLAR DUSK (20:30)',
          'Daytime Hunters Settle In—The Hidden City Wakes Up!',
          'As the polar equinox sun dips behind the ice, visual daytime predators like penguins and leopard seals settle in to snooze. Down at 580 m, the dim comfort-light band (isolume) starts climbing!'
        );
      } else if (chapter === 1) {
        this._addPopup(ep.anchorX, ep.isolumeDepthM - 16, '540 m LIVING ELEVATOR RISING! 🌌', '#818cf8');
        this.hud.setStory(
          '🌌',
          'MIGRATION CH 2/4 • THE RISING WAVE (22:10)',
          'Earth’s Largest Daily Migration Climbs Toward the Stars!',
          'Billions of krill, lanternfish, glass squids, and comb jellies ride the rising twilight contour together—hundreds of meters upward to feast under the cover of darkness!'
        );
      } else if (chapter === 2) {
        this._addPopup(ep.anchorX, ep.isolumeDepthM - 14, 'PHANTOM SEAFLOOR • WWII SONAR MYSTERY! 📡', '#38e8ff');
        this.hud.setStory(
          '📡',
          'MIGRATION CH 3/4 • PHANTOM SEAFLOOR (00:30)',
          'Glowing Belly Lights & a Moving "False Ocean Floor"!',
          'Under starlight, lanternfish match the sky with glowing belly photophores while penguins, leopard seals, and vertical-bobbing Sperm Whales snooze above! Their packed swim bladders bounce sonar back like solid rock!'
        );
      } else {
        this._addPopup(ep.anchorX, ep.isolumeDepthM - 12, 'POLAR DAWN • BACK TO THE DARK! ☀️', '#fde047');
        this.hud.setStory(
          '🌅',
          'MIGRATION CH 4/4 • PRE-DAWN RETREAT (04:15)',
          'First Light Wakes the Predators—Dive Back to 580 Meters!',
          'As pale polar dawn breaks and surface hunters stir awake, the entire living city flips downward and races back into the protective dark of the Twilight Zone until tomorrow night!'
        );
      }
    } else if (ep.kind === 'bubble_net') {
      if (chapter === 0) {
        this.hud.setStory(
          '🫧',
          'BUBBLE NET CH 1/4 • SPIRAL DIVE',
          'Three Cooperating Humpbacks Corral the Krill Swarm!',
          'Off the Antarctic Peninsula, a three-whale pod dives in a tightening downward spiral around scattered krill—setting up a three-dimensional acoustic trap in open water.'
        );
      } else if (chapter === 1) {
        this._addPopup(ep.anchorX, ep.baitballDepthM - 6, 'BOYLE’S LAW • 6× VOLUME EXPANSION! 🫧', '#38bdf8');
        this.hud.setStory(
          '🌀',
          'BUBBLE NET CH 2/4 • BUBBLE CURTAIN',
          'Fifty Meters Down, Boyle’s Law Turns Air Into Walls!',
          'The lead whale exhales a rising ring of air at 52 m. As falling pressure lifts every bubble skyward, it expands roughly 6× in volume—forming a glittering wall krill refuse to cross!'
        );
      } else if (chapter === 2) {
        this._addPopup(ep.anchorX, 24, '120 dB TRUMPET CALL + 80° SCOOP LUNGE! 🎺', '#7dd3fc');
        this.hud.setStory(
          '🎺',
          'BUBBLE NET CH 3/4 • VERTICAL LUNGE',
          'Pod Mates Seal the Floor as the Lead Giant Scoops the Swarm!',
          'A 120-decibel blast pins the krill inside the net floor guarded by pod mates—while the lead humpback rockets upward with an 80° gaping jaw and accordion pleats to engulf the entire swarm!'
        );
      } else {
        this._addPopup(ep.anchorX, 18, 'SUBMERGED FILTER • 15,000 GAL OUT, KRILL TRAPPED! 🐋', '#fef08a');
        this.hud.setStory(
          '🧬',
          'BUBBLE NET CH 4/4 • BALEEN FILTER',
          'Submerged Underwater: Water Out, Krill Trapped on Baleen!',
          'Clamping its jaws around 15,000 gallons of krill-rich water, the whale submerges beneath the waves and presses its tongue upward—straining water out while trapping krill on keratin baleen!'
        );
      }
    } else if (ep.kind === 'orca_wave_wash') {
      if (chapter === 0) {
        this.hud.setStory(
          '👁️',
          'WAVE WASH CH 1/4 • PACK-ICE SCOUT',
          'Type B1 Orca Spy-Hops Beside the Pack-Ice Floe!',
          'Viewed from above, a Type B1 killer whale rises vertically to spot a Weddell seal resting on a turquoise-rimmed ice floe, pulsing underwater calls to align its pod!'
        );
      } else if (chapter === 1) {
        this._addPopup(ep.anchorX - 110, 0, '4-ABREAST CONSTRUCTIVE WAVE! 🌊', '#22d3ee');
        this.hud.setStory(
          '🌊',
          'WAVE WASH CH 2/4 • FORMATION SURGE',
          'Four Bow Wakes Merge Into One Giant Wave Crest!',
          `Swimming side-by-side at matching speed, the pod merges 4 V-shaped Kelvin wakes into one tall wave crest—cracking the floe smaller across ${ep.totalPasses} coordinated passes!`
        );
      } else if (chapter === 2) {
        this._addPopup(ep.anchorX + ep.floeX, 0, 'FLOE SHRINKING • SEAL WASHED OFF! 🧊', '#7dd3fc');
        this.hud.setStory(
          '🧊',
          'WAVE WASH CH 3/4 • WASH & FRACTURE',
          'Sub-Ice Dive & Wave Stress Break the Floe Smaller!',
          'The orcas dive straight underneath the ice while their wave rolls across the snow, fracturing chunks away until the shrunken floe tilts and washes the seal into the lead!'
        );
      } else if (ep.outcome === 'capture') {
        this._addPopup(ep.anchorX + ep.floeX + ep.floeHalfW + 86, 0, 'POD CAPTURE • SHARED FEAST! 🐋', '#f87171');
        this.hud.setStory(
          '🐋',
          'WAVE WASH CH 4/4 • POD CAPTURE & FEAST',
          'Bubble Pincer Cuts Off Escape — Dinner Time for the Pod!',
          'Underwater fluke-slap bubble rings disorient the Weddell seal before it can reach the coast. The four Type B1 orcas close in together, turning the lead crimson as the family circles to share their catch!'
        );
      } else {
        this._addPopup(ep.anchorX + ep.fastIceEdgeX, 0, 'BUBBLE BURSTS • FAST-ICE ESCAPE! 🦭', '#5bf5c8');
        this.hud.setStory(
          '🦭',
          'WAVE WASH CH 4/4 • BUBBLE-BURST ESCAPE',
          'Agile S-Turns Past Bubble Bursts to Solid Fast Ice!',
          'Underwater fluke-slap bubble rings boil up behind the Weddell seal—but the agile swimmer weaves through drifting ice chunks and hauls out safely onto unbreakable fast ice!'
        );
      }
    } else if (ep.kind === 'brine_pool') {
      if (chapter === 0) {
        this.hud.setStory(
          '🪞',
          'BRINE POOL CH 1/4 • THE UNDERWATER SHORE',
          'A Mirror-Smooth Lake at the Bottom of the Ocean!',
          'At 1,800 m (181 atm), dissolved ancient salt beds form a hypersaline lake with slow-motion ripples and a razor-sharp frontier where two completely different liquids meet.'
        );
      } else if (chapter === 1) {
        this._addPopup(ep.anchorX, ep.haloclineDepthM - 2, '165 PSU • SALT BEATS HEAT! 🧪', '#34d399');
        this.hud.setStory(
          '🧪',
          'BRINE POOL CH 2/4 • SALT BEATS HEAT',
          'Warm 12°C Brine Sinks Beneath Cold 2.2°C Seawater!',
          'Nearly 5× saltier than seawater (1,137 vs. 1,036 kg/m³), dense brine stays trapped on the seafloor—so sinking carcasses physically bounce and float right on the invisible halocline!'
        );
      } else if (chapter === 2) {
        this._addPopup(ep.anchorX - 18, ep.haloclineDepthM + 1, 'ANOXIC BRINE • TOXIC RECOIL! 🐍', '#f87171');
        this.hud.setStory(
          '🐍',
          'BRINE POOL CH 3/4 • THE TOXIC PLUNGE',
          'Cutthroat Eels Gamble Across the Anoxic Frontier!',
          'Darting into the oxygen-free, sulfide-rich brine for pickled food triggers instant osmotic shock—twisting the eel into a tight spasm before it violently recoils into breathable ocean water!'
        );
      } else {
        this._addPopup(ep.anchorX - ep.poolHalfWidthPx - 44, ep.haloclineDepthM - 3, 'METHANE MUSSEL OASIS! 🦪', '#6ee7b7');
        this.hud.setStory(
          '🦪',
          'BRINE POOL CH 4/4 • METHANE OASIS',
          'Sunless Life Thrives Millimeters Above the Lethal Rim!',
          'Golden Bathymodiolus mussels farm methane-eating bacteria in their gills, while pale squat lobsters and white shrimp graze Beggiatoa mats—stepping back whenever slow brine waves lap high!'
        );
      }
    } else if (ep.kind === 'barreleye_thief') {
      if (chapter === 0) {
        this.hud.setStory(
          '🔮',
          'BARRELEYE CH 1/4 • GHOST OF THE TWILIGHT',
          'Wait—Those Dark Dots Above Its Mouth Are Nostrils!',
          'Hovering motionless at 700 m (71 atm), Macropinna’s real glowing emerald eyes sit sealed inside a crystal-clear fluid dome—spotted intact only after MBARI ROVs filmed it beneath drifting 10 m siphonophores!'
        );
      } else if (chapter === 1) {
        this._addPopup(ep.preyX, ep.preyDepthM - 4, 'GREEN-LENS 475 nm FILTER! 🟢', '#34d399');
        this.hud.setStory(
          '🟢',
          'BARRELEYE CH 2/4 • GREEN-LENS SILHOUETTE',
          'Emerald Lenses Strip Out Blue Twilight Haze!',
          'A copepod blunders into a ghostly filament, firing a violet snare ripple. Looking straight up at 90°, the barreleye’s green-tinted lenses block dim 475 nm blue glare so trapped prey snaps into sharp contrast!'
        );
      } else if (chapter === 2) {
        this._addPopup(ep.fishX + 26, ep.fishDepthM - 8, 'GIMBAL LOCK 90° → 0°! 👁️', '#38e8ff');
        this.hud.setStory(
          '⚡',
          'BARRELEYE CH 3/4 • THE TENTACLE HEIST',
          'Eyes Swivel Forward 90° → 0° Behind a Glass Blast Shield!',
          'Pitching nose-up, the barreleye rotates its tubular eyes like a camera gimbal, slips between parting filaments to snatch the copepod, and deflects stinging nematocyst sparks harmlessly off its fluid dome!'
        );
      } else {
        this.hud.setStory(
          '🌌',
          'BARRELEYE CH 4/4 • LIVING OPTICAL INSTRUMENT',
          'Clean Getaway as Eyes Reset to 90° Upward Scan!',
          'With its stolen meal secured, the tiny thief backs out of the stinging curtain and levels horizontal—swiveling its emerald lenses back upward as the giant siphonophore drifts into the twilight.'
        );
      }
    } else if (ep.kind === 'thresher_whip') {
      if (chapter === 0) {
        this.hud.setStory(
          '🦈',
          'THRESHER CH 1/4 • CIRCLING THE BAITBALL',
          'A Scythe Tail as Long as the Rest of Its Body!',
          'At 22 m (3.2 atm), in the 10–25 m water column where Oliver et al. (2013) filmed them, a pelagic thresher circles a dense ball of finger-length sardines, lining up for a strike.'
        );
      } else if (chapter === 1) {
        this.hud.setStory(
          '🛑',
          'THRESHER CH 2/4 • THE PECTORAL BRAKE',
          'Lunge Stalled, Nose Pitched Down, Spine Coiled!',
          'Lunging straight at the baitball flank, the shark swings its broad pectoral fins to stall like air-brakes and pitches nose-down—loading elastic tension along its dorsal spine like a catapult!'
        );
      } else if (chapter === 2) {
        this.hud.setStory(
          '⚡',
          'THRESHER CH 3/4 • SONIC WHIP & SLOW-MO REPLAY',
          '~80 km/h Full-Speed Snap — Then 0.25× Instant Replay!',
          'First watch the blinding ~0.4 s overhead whip-crack at 1.0× real speed, then watch the 0.25× slow-mo replay as bubbles burst from the tail tip and the blow leaves several sardines stunned!'
        );
      } else {
        this.hud.setStory(
          '🐟',
          'THRESHER CH 4/4 • CALM HARVEST',
          'Glittering Scales & Effortless Pelagic Feast!',
          'The panicked school flees into the sunlit blue while 6 stunned silver sardines tumble slowly amid drifting detached scales—letting the thresher loop back calmly to collect its prize.'
        );
      }
    } else if (ep.kind === 'blue_whale_gulp') {
      if (chapter === 0) {
        this.hud.setStory(
          '🐋',
          'BLUE WHALE CH 1/4 • A GIANT MEETS A SWARM',
          'The Largest Animal Ever Lives on 2 cm Krill!',
          'In the Santa Barbara Channel, a 25 m blue whale—longer than two school buses—glides down to a crimson krill swarm 140 m below the surface. Its heart slows as it dives to save oxygen.'
        );
      } else if (chapter === 1) {
        this.hud.setStory(
          '💨',
          'BLUE WHALE CH 2/4 • THE LUNGE',
          'Flukes Pump, Body Rolls, Jaw Drops ~80°!',
          'The whale speeds up to about 4 m/s, rolls onto its side, and throws its jaw open. Every lunge is a gamble: it only pays off inside a dense swarm.'
        );
      } else if (chapter === 2) {
        this.hud.setStory(
          '🎈',
          'BLUE WHALE CH 3/4 • THE BIGGEST GULP ON EARTH',
          'Its Throat Balloons with Its Own Body Weight of Water!',
          'No suction here: the whale rams its open mouth forward through the swarm, and the pressure of the water it overtakes balloons its pleated throat with ~80 tonnes of water and krill. The open mouth brakes it like a parachute—then it squeezes the water out through its baleen and keeps the krill.'
        );
      } else {
        this.hud.setStory(
          '❤️',
          'BLUE WHALE CH 4/4 • HEARTBEAT OF A GIANT',
          'A Car-Sized Heart Beating Just 2 Times a Minute!',
          'Rising to breathe, the whale’s heart slows to about 2 beats a minute. At the surface it blows a 9 m spout and its heart races to refill oxygen—fuel for ~16 tonnes of krill a day.'
        );
      }
    } else if (ep.kind === 'iguana_cold_dive') {
      if (chapter === 0) {
        this.hud.setStory(
          '🦎',
          'MARINE IGUANA CH 1/4 • CHARGING UP ON BLACK LAVA',
          'A Cold-Blooded Lizard Whose Food Grows in Cold Water!',
          'On Fernandina Island the only sea-going lizard on Earth lies flat on black lava. Its dark skin soaks up sunshine like a solar panel until its body reaches about 36°C. Watch the body-heat thermometer—it is this story’s clock.'
        );
      } else if (chapter === 1) {
        this.hud.setStory(
          '🌊',
          'MARINE IGUANA CH 2/4 • THE PLUNGE',
          'Into the 17°C Cromwell Current!',
          'Legs tucked flat against its body, the iguana sweeps its tall, flattened tail side to side and swims down to a red algae garden. Its heart slows underwater to save oxygen—and the cold water starts draining its heat.'
        );
      } else if (chapter === 2) {
        this.hud.setStory(
          '🥶',
          'MARINE IGUANA CH 3/4 • LUNCH AGAINST THE CLOCK',
          'Every Bite Costs Body Heat!',
          'Long curved claws hook the rock while the surge rocks it back and forth, and tiny three-pointed teeth crop the red algae. But a cold lizard is a slow swimmer—at about 27°C it has to let go and race for shore.'
        );
      } else {
        this.hud.setStory(
          '🤧',
          'MARINE IGUANA CH 4/4 • WARM-UP & SALT SNEEZE',
          'Warms Up 2× Faster—Then ACHOO!',
          'Back on the lava, blood vessels in its skin open wide and it warms up about twice as fast as it cooled. Salt glands in its nose have been collecting the extra salt from its seaweed lunch—so it sneezes the brine out, leaving a white “salt wig.”'
        );
      }
    } else if (ep.kind === 'swordfish_bullet_time') {
      if (chapter === 0) {
        this.hud.setStory(
          '🌅',
          'SWORDFISH CH 1/4 • SUNRISE: DIVING INTO MIDNIGHT',
          'At Sunrise, the Swordfish Dives into the Dark!',
          'As the sun comes up over the Gulf Stream, the swordfish follows its food—a layer of tiny glowing fish and squid that sinks every morning—down to about 500 m. Down there it is as dark as midnight, and the water drops from 28°C to about 9°C.'
        );
      } else if (chapter === 1) {
        this.hud.setStory(
          '🔥',
          'SWORDFISH CH 2/4 • THE HEATER BEHIND THE EYES',
          'Cold Body… Warm Eyes!',
          'The cold water chills its body, but not its eyes. Behind each eye is a special muscle that makes heat instead of movement, keeping the eyes and brain about 12°C warmer than the sea. Press X to see the heater glow!'
        );
      } else if (chapter === 2) {
        this.hud.setStory(
          '⚡',
          'SWORDFISH CH 3/4 • BULLET-TIME',
          'Cold Eye vs. Warm Eye—Same Squid Chase!',
          'First, what a cold eye would see: a few jerky snapshots each second, too choppy to aim at. Then the swordfish’s warm eye: it catches fast motion up to about 10× better, so the darting squid seem to move in slow motion. Target locked!'
        );
      } else {
        this.hud.setStory(
          '🗡️',
          'SWORDFISH CH 4/4 • THE SWORD STRIKE',
          'A Flat Sword Swings Sideways!',
          'Burst! The flat bill sweeps sideways through the school, stunning squid. With no teeth at all, the swordfish swallows its prey whole. It hunts down here all day, then rises toward the surface at dusk.'
        );
      }
    } else if (ep.kind === 'gannet_plunge_dive') {
      if (chapter === 0) {
        this.hud.setStory(
          '🌊',
          'CAPE GANNET CH 1/4 • THE COLD CORRIDOR & BAITBALL',
          'Billions of Sardines Funnel Along South Africa’s Wild Coast!',
          'Every winter, a narrow 17°C coastal counter-current opens inside the warm Agulhas Current. Common dolphins herd shimmering sardines into dense baitballs—while Cape Gannets circle 30 meters above, locking binocular eyes on the boiling silver target.'
        );
      } else if (chapter === 1) {
        this.hud.setStory(
          '🎯',
          'CAPE GANNET CH 2/4 • REAL SPEED → 0.22× REPLAY',
          'Blink-Fast 98 km/h Splash — Then Rewind & Cushion 19 g!',
          'The gannet folds into an M to steer, snaps razor-straight, and slams the sea at 98 km/h! Rewinding into 0.22× slow motion reveals sealed nostrils, a braced neck, and inflatable chest airbags absorbing 19 g. Press X for X-Ray!'
        );
      } else if (chapter === 2) {
        this.hud.setStory(
          '🫧',
          'CAPE GANNET CH 3/4 • BUBBLE SPEAR & UNDERWATER FLIGHT',
          'From Ballistic Spear to Underwater Flippers!',
          'Momentum carries the gannet 6 meters deep inside a glowing silver bubble cone while squadron mates rain down around it. Then it unfolds its wings underwater—beating them like penguin flippers down to 12 meters to carve through the scattering sardines!'
        );
      } else {
        this.hud.setStory(
          '🐦',
          'CAPE GANNET CH 4/4 • UNDERWATER GULP & SKY LAUNCH',
          'Swallowed Whole Underwater—Then Rocket Launch!',
          'Got one! The gannet swallows its sardine whole beneath the waves so waiting gulls at the surface cannot steal it. Tucked wings and trapped air launch it buoyantly back through the surf and into the Wild Coast sky!'
        );
      }
    } else if (ep.kind === 'cuttlefish_hypnosis') {
      if (chapter === 0) {
        this.hud.setStory(
          '🪨',
          'GIANT CUTTLEFISH CH 1/4 • THE INVISIBLE ROCK',
          'A Spiky Limestone Boulder Blinks a W-Shaped Pupil!',
          'Every austral winter in South Australia’s Upper Spencer Gulf, meter-long Giant Australian Cuttlefish gather on 14°C kelp reefs. Watch that bumpy rock flatten its 3D skin papillae glass-smooth and lift effortlessly on an undulating ribbon skirt fin!'
        );
      } else if (chapter === 1) {
        this.hud.setStory(
          '🌈',
          'GIANT CUTTLEFISH CH 2/4 • THE PASSING CLOUD',
          'Color-Blind Master of 2.5 Hz Hypnotic Light Waves!',
          'Despite having only one visual pigment, cuttlefish read polarized light and wire their skin straight to the brain. Rolling dark chromatophore waves edged in cyan-emerald iridophores sweep forward—masking its glide until the crab freezes!'
        );
      } else if (chapter === 2) {
        this.hud.setStory(
          '🎯',
          'GIANT CUTTLEFISH CH 3/4 • REAL SPEED → 50× REPLAY',
          'Blink & You Missed It! Rewind & Study the 25 ms Harpoon!',
          'Eight outer arms flare open—and in 25 milliseconds the crab is already caught! Rewinding into 50× slow motion reveals twin coiled tentacles firing from cheek pouches while the chambered cuttlebone holds the hunter dead-level. Press X for X-Ray!'
        );
      } else {
        this.hud.setStory(
          '💨',
          'GIANT CUTTLEFISH CH 4/4 • INK DECOY & VANISHING ACT',
          'Sculpted Ink Pseudomorph Fools a Bottlenose Dolphin!',
          'A Spencer Gulf bottlenose dolphin dives through the kelp! The cuttlefish blasts backward on a siphon jet, leaving a cuttlefish-sized melanin-mucus decoy for the dolphin to strike—then drops onto the rock and vanishes in under a second!'
        );
      }
    } else if (ep.kind === 'mantis_shrimp_strike') {
      if (chapter === 0) {
        this.hud.setStory(
          '👁️',
          'PEACOCK MANTIS SHRIMP CH 1/4 • 16-CHANNEL SCANNER',
          '3 Stacked Pupils & Circular-Polarized Rangefinding!',
          'On a sunlit 26°C Great Barrier Reef rubble slope, a 15 cm Peacock Mantis Shrimp emerges from its burrow. Each stalked eye rotates independently, pairing a 12-band color barcode with circular-polarized sensors and 3 pseudopupils to lock onto a Turban Snail!'
        );
      } else if (chapter === 1) {
        this.hud.setStory(
          '🏹',
          'PEACOCK MANTIS SHRIMP CH 2/4 • BIOLOGICAL CROSSBOW',
          'Slow Extensor Muscles Load the Meral Saddle Spring!',
          'Muscle alone cannot accelerate a club underwater—so slow extensors bend a Pringle-shaped exoskeleton saddle spring behind a rigid sclerite latch until it locks at 100%! Press X to watch elastic strain build inside the glass arm.'
        );
      } else if (chapter === 2) {
        this.hud.setStory(
          '💥',
          'PEACOCK MANTIS SHRIMP CH 3/4 • REAL SPEED → 500× REPLAY',
          'Blink and You Missed It: 2.7 ms Punch Rewound in Slow-Mo!',
          'First watch at 1.0× real speed—50× faster than a human blink! Then we rewind 500× slower: Hit #1 slams at 23 m/s (1,500 N) with Bouligand spiral armor, and 0.5 ms later a vapor bubble implodes at 4,700°C with a flash of light!'
        );
      } else {
        this.hud.setStory(
          '🥊',
          'PEACOCK MANTIS SHRIMP CH 4/4 • BURROW VICTORY',
          'Bouligand Armor Intact & Polarized Meral Display!',
          'Hauling the shattered snail feast back to its coral burrow (press X to watch its dorsal tubular heart and blue hemocyanin!), the shrimp flares iridescent emerald, crimson, and circular-polarized meral spots to chase off a Picasso Triggerfish!'
        );
      }
    } else if (ep.kind === 'manta_ricochet') {
      if (chapter === 0) {
        this.hud.setStory(
          '🌊',
          'REEF MANTA RAY CH 1/4 • THE LUNAR TIDAL TRAP',
          'Spring Tides Trap a Plankton River in Hanifaru Bay!',
          'During the Maldives’ southwest monsoon, spring tides pour over a coral reef lip into Hanifaru Bay’s dead-end cul-de-sac—trapping a glowing ribbon of zooplankton. Our 4.2 m Reef Manta glides in and unfurls its rolled cephalic “devil horns” into a wide funnel!'
        );
      } else if (chapter === 1) {
        this.hud.setStory(
          '🌀',
          'REEF MANTA RAY CH 2/4 • BARREL-ROLL SOMERSAULTS',
          'Continuous 360° Backflips Inside the Richest Cloud!',
          'Instead of swimming past the bloom, the manta pitches backward into graceful vertical barrel-rolls—flashing its pearl-white belly and 5 ventral gill slits while keeping its open mouth locked inside the densest pocket of plankton!'
        );
      } else if (chapter === 2) {
        this.hud.setStory(
          '⚡',
          'REEF MANTA RAY CH 3/4 • ZERO-CLOG RICOCHET FILTER',
          'Pinball Physics Catches Plankton Smaller Than the Gaps!',
          'Watch the Micro Cross-Section (and press X for Cartilaginous X-Ray!): angled airfoil gill lobes bend water out the 5 gill slits via spinning micro-vortices, while denser 0.2 mm plankton particles bounce lobe-to-lobe straight into the throat at 0.0% clog!'
        );
      } else {
        this.hud.setStory(
          '✨',
          'REEF MANTA RAY CH 4/4 • THE LIVING FEEDING CYCLONE',
          'Six Companions Form Hanifaru Bay’s Spiral Herding Wall!',
          'Companion Reef Mantas link nose-to-tail in a drafting chain that curves into a living spiral wall—corralling the trapped plankton column so it cannot disperse laterally, before gliding gracefully back out to open blue as the tide slackens!'
        );
      }
    } else if (ep.kind === 'electric_ray_battery') {
      if (chapter === 0) {
        this.hud.setStory(
          '⚡',
          'MARBLED ELECTRIC RAY CH 1/4 • SAND CLOAK & 15 µV SENSE',
          'Snorkeling Under Sicilian Sand & Tracking a 15 µV Heartbeat!',
          'Along Sicily’s volcanic coast, a Marbled Electric Ray buries itself flat beneath golden sand while pumping clean water through twin dorsal spiracles. Gel-filled Ampullae of Lorenzini on its snout detect the faint 15 µV electrical pulse of an approaching red mullet!'
        );
      } else if (chapter === 1) {
        this.hud.setStory(
          '🔋',
          'MARBLED ELECTRIC RAY CH 2/4 • THE 500-CELL SERIES BATTERY',
          '400+ Stacked Electrocytes Wire in Series to Reach 200 Volts!',
          'As the mullet hovers overhead, paired kidney-shaped electric organs pack ~500 hexagonal columns of stacked electrocytes in series like biological batteries—charging to 100% while fatty connective tissue insulates the ray’s own brain! Press X to inspect the battery columns.'
        );
      } else if (chapter === 2) {
        this.hud.setStory(
          '💥',
          'MARBLED ELECTRIC RAY CH 3/4 • 200-VOLT AMBUSH & REPLAY',
          'Blink and You Missed It: 200 V Shock Rewound 25× Slower!',
          'First witness the 1.0× real-speed ambush burst! Then we rewind 25× slower: a synchronous electric-lobe command fires all four paired nerves together, unleashing a 200-volt, 200 Hz seawater dipole loop that freezes the mullet mid-swim!'
        );
      } else {
        this.hud.setStory(
          '🫧',
          'MARBLED ELECTRIC RAY CH 4/4 • SWALLOW, RECHARGE & VANISH',
          'Whole-Prey Capture, Ion-Pump Recharge & Fresh Sand Cloak!',
          'With its prey immobilized, the ray settles down and swallows the whole red mullet (press X to watch its spiral-valve stomach fill!). Ion pumps steadily recharge the electrocyte stacks back to 100% as a gentle fin flutter dusts a fresh sand cloak overhead.'
        );
      }
    } else if (ep.kind === 'hammerhead_breath_hold') {
      if (chapter === 0) {
        this.hud.setStory(
          '🦈',
          'SCALLOPED HAMMERHEAD CH 1/4 • SEAMOUNT SCHOOL',
          '26°C Oahu Seamounts — Cruising Before the Dusk Plunge!',
          'In sunlit 26°C surface water above Oahu’s volcanic seamounts, a scalloped hammerhead cruises with open gills and a full oxygen reserve—using its flattened cephalofoil wing for hydrodynamic lift before peeling away at dusk.'
        );
      } else if (chapter === 1) {
        this.hud.setStory(
          '🌡️',
          'SCALLOPED HAMMERHEAD CH 2/4 • THE LIVING THERMOS',
          'Clamping All 5 Gill Slits Shut to Hold Warmth at 800 m!',
          'Past 90 m, freezing 5°C water would chill a fish’s blood through its gills within minutes. So the shark clamps its 5 gill slits shut and slows its heart to 18 bpm—sealing ~25°C muscle warmth inside like a vacuum thermos!'
        );
      } else if (chapter === 2) {
        this.hud.setStory(
          '⚡',
          'SCALLOPED HAMMERHEAD CH 3/4 • MIDNIGHT ELECTRO-SWEEP',
          'Close-Range (< 1 m) Cephalofoil Lock on a Bioluminescent Squid!',
          'At 800 m in 4.8°C pitch-black water, a jewel squid pulses faint bioluminescence. Still holding its breath, the shark closes within 1 meter and sweeps its hammer side-to-side (watch the Top-Down Inset!) to lock onto the squid’s 5 nV/cm electric field.'
        );
      } else {
        this.hud.setStory(
          '❄️',
          'SCALLOPED HAMMERHEAD CH 4/4 • ASCENT CHILL & RECHARGE',
          'Coldest on the Way UP! Gills Reopen at 290 m (11.5°C)',
          'At ~290 m on the ascent, falling oxygen forces the shark to open its gills in 11.5°C water—chilling its core by 2.8°C on the way UP before reaching the 26°C sunlit shallows to warm back up!'
        );
      }
    } else if (ep.kind === 'humboldt_squid_double_life') {
      if (chapter === 0) {
        this.hud.setStory(
          '🦑',
          'HUMBOLDT SQUID CH 1/4 • THE BREATHLESS BASEMENT',
          '~300 m Low-Oxygen Refuge — Energy Turned Way Down!',
          'Daytime off Santa Rosalía in the Gulf of California. At ~300 m, oxygen runs very low so few big hunting fish stay. The Humboldt squid turns its energy use down, while tiny light organs under its skin may backlight patterns for nearby squid in the dark.'
        );
      } else if (chapter === 1) {
        this.hud.setStory(
          '🚀',
          'HUMBOLDT SQUID CH 2/4 • THE RISE',
          'Dusk Jet Ascent Alongside Rising Lanternfish!',
          'At sunset, the squid jets upward in pulses—squeezing water out through its funnel while its fins steer—as glowing lanternfish rise toward the surface at the same time.'
        );
      } else if (chapter === 2) {
        this.hud.setStory(
          '⚡',
          'HUMBOLDT SQUID CH 3/4 • FLASH & STRIKE',
          'Red-White-Red Flashing & Slow-Mo Tentacle Snap!',
          'Near the surface at night, it flashes red-white-red beside other squid—then shoots two long tentacles in a split second! Watch the rewind and slow-mo replay of its toothed suckerin rings and hard-to-soft beak.'
        );
      } else {
        this.hud.setStory(
          '🐋',
          'HUMBOLDT SQUID CH 4/4 • DAWN DIVE — THE ESCAPE',
          'Sperm Whale Ambush — Water Push, Ink & Giant-Nerve Jet!',
          'At dawn it sinks back into the low-oxygen dark—sheltered from tuna, but not from an air-breathing sperm whale. A last-second push of water warns the squid; ink cannot fool sonar, so it fires one huge jet and turns sharply. Missed!'
        );
      }
    } else if (ep.kind === 'coral_spawning') {
      if (chapter === 0) {
        this.hud.setStory(
          '🌙',
          'CORAL SPAWNING CH 1/4 • THE LUNAR CLOCK',
          'Warming Spring Waters (~27°C) & 475 nm Blue Moonlight!',
          'Across the 2,300-kilometre Great Barrier Reef, warming spring water paces coral maturation. Nights after the late-spring full moon, as currents ease, cryptochrome light-sensing proteins register the blue glow of moonlight.'
        );
      } else if (chapter === 1) {
        this.hud.setStory(
          '🫧',
          'CORAL SPAWNING CH 2/4 • THE SETTING',
          'Glowing Egg–Sperm Bundles Stage at Every Polyp Mouth!',
          'In most broadcast-spawning corals like Acropora, each polyp packs eggs and sperm into one ~1 mm lipid-rich bundle and holds it ready at its mouth for roughly 15 to 30 minutes before release.'
        );
      } else if (chapter === 2) {
        this.hud.setStory(
          '❄️',
          'CORAL SPAWNING CH 3/4 • THE INVERTED SNOWSTORM',
          'Billions of Buoyant Bundles Snow Upward at ~0.5 cm/s!',
          'Polyps across the reef contract together and erupt—sending billions of rose-gold bundles drifting upward like an inverted snowstorm, overwhelming hungry reef fish with sheer numbers.'
        );
      } else {
        this.hud.setStory(
          '🪸',
          'CORAL SPAWNING CH 4/4 • SURFACE SLICK & NEW REEF',
          'Cross-Fertilization at the Surface & Planula Settlement!',
          'Bundles break open at the calm surface into a shimmering pink slick for cross-fertilization. Days later, ciliated planula larvae follow chemical cues from coralline algae to settle and bud a new colony.'
        );
      }
    } else if (ep.kind === 'dolphin_mud_ring') {
      if (chapter === 0) {
        this.hud.setStory(
          '🐬',
          'MUD-RING CH 1/4 • THE CHALKY SHALLOWS',
          'Florida Bay Carbonate Mud Banks (< 1 m Deep)!',
          'In the knee-deep turquoise shallows of Florida Bay, coastal bottlenose dolphins glide over pale carbonate mud made from crushed shells and chalky algae, surfacing to breathe through sealed blowholes as they scout mullet.'
        );
      } else if (chapter === 1) {
        this.hud.setStory(
          '🌀',
          'MUD-RING CH 2/4 • WHIP UP THE WALL',
          'One Ring-Maker Whips an ~8 m Silt Curtain!',
          'The pod splits into roles: one ring-maker swims a tight circle, beating its tail against the mud to raise a circular curtain roughly 3 to 14 meters across, while podmates line up outside and scan with melon-focused clicks.'
        );
      } else if (chapter === 2) {
        this.hud.setStory(
          '⚡',
          'MUD-RING CH 3/4 • AIRBORNE LEAP!',
          'Trapped Mullet Leap Over the Wall — Slow-Mo Jaw Snap!',
          'The mud wall closes! Startled mullet leap into the air over the dense silt cloud—where some land right in reach of waiting catchers with open conical-toothed jaws.'
        );
      } else {
        this.hud.setStory(
          '🌊',
          'MUD-RING CH 4/4 • SHARE & SETTLE',
          'Pod Regroups as the Powdery Silt Settles!',
          'Two more mullet leap and get snatched as the powdery carbonate silt drifts back onto the turtle-grass bank. Mud-ring feeding is a rare local skill—seen mainly in Florida Bay and Belize—not something all bottlenose dolphins do.'
        );
      }
    } else if (ep.kind === 'sailfish_invisible_sword') {
      if (chapter === 0) {
        this.hud.setStory(
          '⛵',
          'SAILFISH CH 1/4 • RAISE THE SAILS',
          'Yucatán Surface Pack Herds Sardines to 0–5 m!',
          'In winter off Mexico’s Yucatán coast, a pack of 6 sailfish cuts a small group of sardines away from the big school and pins them against the sunlit surface—flaring their tall dorsal sails and pelvic fins.'
        );
      } else if (chapter === 1) {
        this.hud.setStory(
          '🗡️',
          'SAILFISH CH 2/4 • THE INVISIBLE SWORD',
          'Thin Bill Inside a Calm School — Zero Flinch!',
          'The needle-thin bill can slip into the school and wait ~0.28 s without a single sardine panicking. Scientists think the raised sail may steady the bill, while divers see sailfish flash darker before an attack.'
        );
      } else if (chapter === 2) {
        this.hud.setStory(
          '⚡',
          'SAILFISH CH 3/4 • BLINK — SLASH!',
          '1.0× Real Speed → ↺ Rewind → 70× Slow-Mo (~13 g Tip)!',
          'Blink and you missed it! Let’s rewind and watch from above too: the bill tip whips sideways at ~6 m/s and ~13 g, clipping at least two sardines and peeling off silver scales—wounding rather than killing.'
        );
      } else {
        this.hud.setStory(
          '🔄',
          'SAILFISH CH 4/4 • LEFTIES & RIGHTIES',
          'Turn-Taking Mixed Pack & the 110 km/h Myth-Bust!',
          'Sailfish mostly take turns, and many favor one side—lefties and righties (toggle X-Ray to see bill teeth worn on the hero’s left side!). Only ~1 in 4 attacks ends in a catch, but wounded sardines are slower, so scientists think teamwork helps everyone. And 110 km/h? Probably a fishing-reel myth—top speed is nearer 30 km/h.'
        );
      }
    } else if (ep.kind === 'octopus_long_watch') {
      // Story Dock text uses only DESIGN.md §4 claims marked Use / Hedge, with their approved wording.
      if (chapter === 0) {
        this.hud.setStory(
          '🐙',
          'OCTOPUS CH 1/4 • MASTER FORAGER',
          'Night Hunt on a Cold Puget Sound Reef',
          'One of the biggest octopuses on Earth hunts crabs, clams and more, often at night. She throws her arm web over a crab like a parachute, and she can drill a tiny hole right through a shell. She lives only a few years, and has babies just once.'
        );
      } else if (chapter === 1) {
        this.hud.setStory(
          '🥚',
          'OCTOPUS CH 2/4 • THE CHANDELIER',
          'Tens of Thousands of Rice-Grain Eggs',
          'She squeezes into a rocky den and lays tens of thousands of eggs — fifty thousand or more, each about the size of a grain of rice. She braids them into strings of a few hundred and hangs them from the ceiling. Then she stops hunting.'
        );
      } else if (chapter === 2) {
        this.hud.setStory(
          '🌙',
          'OCTOPUS CH 3/4 • THE LONG WATCH',
          'Months Pass: She Never Leaves, Never Eats',
          'For five to ten months she never leaves, and never eats. She blows fresh water over her eggs, strokes them clean, and chases away hungry egg thieves. She grows thinner and paler. In octopuses, scientists found two tiny glands behind the eyes that switch on this last stage (toggle X-Ray to see them).'
        );
      } else {
        this.hud.setStory(
          '✨',
          'OCTOPUS CH 4/4 • THE RELEASE',
          'Hatching Night: Babies Swim to the Light',
          'Tonight her babies hatch and swim up toward the light, to drift in the plankton for months. Only a few will grow up, so a mother makes many. Soon her long watch ends. Far below, one deep-sea mother guarded her eggs for more than four years.'
        );
      }
    } else if (ep.kind === 'larvacean_mucus_palace') {
      // Story Dock text uses only DESIGN.md §4 claims marked Use / Hedge, with their approved wording.
      if (chapter === 0) {
        this.hud.setStory(
          '🫧',
          'LARVACEAN CH 1/4 • PALACE IN THE BLUE',
          'A See-Through Palace Made of Mucus',
          'A hundred metres down in Monterey Bay, the light turns dim blue. A giant larvacean about the size of your finger has built a house of mucus that can grow more than a metre across, more than ten times its own length. Its tail glints blue as it beats.'
        );
      } else if (chapter === 1) {
        this.hud.setStory(
          '🌀',
          'LARVACEAN CH 2/4 • THE PUMP',
          'Its Tail Is a Pump',
          'Coarse screens keep big bits out; a finer inner filter sieves out bacteria and tiny specks of food and sends them to the mouth. A big one was measured filtering about 76 litres of water an hour, more than any other plankton filter-feeder on record.'
        );
      } else if (chapter === 2) {
        this.hud.setStory(
          '🌨️',
          'LARVACEAN CH 3/4 • CLOG & GETAWAY',
          'Clogged Screens: It Wriggles Out!',
          'Marine snow piles up and the filters clog. Scientists think each house lasts about a day. So the larvacean wriggles out and swims free. It already wears the start of a new house, and builds again.'
        );
      } else {
        this.hud.setStory(
          '⬇️',
          'LARVACEAN CH 4/4 • SINKING CARBON ELEVATOR',
          'The Empty House Sinks to Feed the Deep',
          'The empty house collapses and can sink about 800 metres a day (time-lapse: days). Many animals, in midwater and on the seafloor, feed on it. In this bay, falling houses may carry up to a third of the food that reaches the deep floor.'
        );
      }
    } else {
      if (chapter === 0) {
        this.hud.setStory(
          '🌋',
          'HYDROTHERMAL CH 1/4 • 2,400M RIFT DESCENT',
          'Plunging to Antarctica’s Volcanic East Scotia Ridge!',
          'In total pitch blackness at 2,400 m (241 atm weight!), deep-diving Elephant Seals and Sperm Whales pass superheated cracks in the Earth’s crust oozing mineral-rich warmth into 1.1°C water.'
        );
      } else if (chapter === 1) {
        this._addPopup(ep.anchorX, ep.seafloorDepth - 48, '380°C • Too High-Pressure to Boil! 🌋', '#f5b942');
        this.hud.setStory(
          '🔥',
          'HYDROTHERMAL CH 2/4 • 380°C NO-BOIL SMOKER!',
          'Water at 380°C That Never Boils Under 241 atm Pressure!',
          'Crushing 241-atmosphere ocean pressure raises water’s critical point so high that 380°C black mineral plumes blast out as dense supercritical water—cooling quickly as dark iron-sulfide smoke rises and flattens!'
        );
      } else if (chapter === 2) {
        this._addPopup(ep.anchorX - 95, ep.seafloorDepth - 14, 'Yeti Crabs Farming Bacteria! 🦀', '#fde68a');
        this.hud.setStory(
          '🦀',
          'HYDROTHERMAL CH 3/4 • FLUFFY YETI CRAB FARM',
          'Dancing Yeti ("Hoff") Crabs Grow Food Right on Their Chests!',
          'Hundreds of fluffy white Yeti Crabs crowd into the ~20°C Goldilocks zone around the chimneys—waving hairy claws in mineral streams to cultivate bacteria using chemical energy instead of sunlight!'
        );
      } else {
        this.hud.setStory(
          '🪐',
          'HYDROTHERMAL CH 4/4 • EARTH TO EUROPA & ENCELADUS',
          'Life Without Sunlight—A Blueprint for Alien Oceans!',
          'Because hydrothermal vents power thriving oases of Yeti Crabs, Ghost Octopuses, and Heat-Sensing Shrimp with ZERO sunlight, NASA scientists look for similar vents beneath the icy oceans of Europa and Enceladus!'
        );
      }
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
      if (data.kind === 'leopard_seal' && activeDiver === 'penguin') continue;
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
          uid: this.nextCreatureUid++,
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

  /** Spawns a short-lived floating world-space callout badge at `(x, depth)`. */
  private _addPopup(x: number, depth: number, text: string, color = '#38e8ff'): void {
    addPopup(this.state, x, depth, text, color);
  }

  /** Emits celebratory discovery sparkles when clicking a creature or reaching an episode milestone. */
  private _emitSparkles(x: number, depth: number, color = '#5bf5c8', count = 18): void {
    emitSparkles(this.state, this.pxPerMeter, x, depth, color, count);
  }

  // ==================== INTERACTIVE HIT-TESTING & FACT CARDS ====================

  /** Tests viewport pixel `(cx, cy)` against live prey, wildlife, episode features, and the rotated hero diver. */
  private _hitTestCanvas(cx: number, cy: number): HoveredTarget | null {
    return hitTestScene(this.state, cx, cy, this.renderer.width, this.renderer.height, this.renderer.hudLayout);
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

  /** Captures a downscaled JPEG snapshot of `#ocean-canvas` for Turn 1 Gemini visual context. */
  private _captureCanvasScreenshot(): ChatScreenshot | undefined {
    const src = this.canvas;
    if (!src || src.width <= 0 || src.height <= 0) return undefined;

    const maxW = 640;
    const scale = src.width > maxW ? maxW / src.width : 1;
    const targetW = Math.max(1, Math.round(src.width * scale));
    const targetH = Math.max(1, Math.round(src.height * scale));

    try {
      const offscreen = document.createElement('canvas');
      offscreen.width = targetW;
      offscreen.height = targetH;
      const ctx = offscreen.getContext('2d');
      if (!ctx) return undefined;
      ctx.drawImage(src, 0, 0, targetW, targetH);
      const dataUrl = offscreen.toDataURL('image/jpeg', 0.68);
      const prefix = 'data:image/jpeg;base64,';
      if (!dataUrl.startsWith(prefix)) return undefined;
      const base64 = dataUrl.slice(prefix.length);
      return base64.length > 0 && base64.length <= 160_000
        ? { data: base64, mimeType: 'image/jpeg' }
        : undefined;
    } catch {
      return undefined;
    }
  }

  /** Captures conditional start-time metadata for the current Story Dock beat (vitals only on diver trips). */
  private _buildStoryBeatMeta(): import('./ui/controllers.js').StoryBeatMeta {
    const s = this.state;
    if (s.episode) {
      const ep = s.episode;
      const chNum = ep.chapter + 1;
      const chapterCount = EPISODE_CATALOG[ep.kind].chapters.length;
      const withChapter = (
        base: Omit<import('./ui/controllers.js').StoryBeatMeta, 'chapter' | 'chapterCount'>
      ): import('./ui/controllers.js').StoryBeatMeta => ({
        ...base,
        chapter: chNum,
        chapterCount,
      });
      if (ep.kind === 'whalefall') {
        return withChapter({
          timeLabel: `Ch ${chNum}/4 · ${ep.timeLapseLabel}`,
          depthMeters: Math.max(0, Math.round(ep.carcassDepth)),
        });
      }
      if (ep.kind === 'dvm') {
        return withChapter({
          timeLabel: `Ch ${chNum}/4 · ${ep.timeOfDayLabel}`,
          depthMeters: Math.max(0, Math.round(ep.isolumeDepthM)),
        });
      }
      if (ep.kind === 'brinicle') {
        return withChapter({
          timeLabel: `Ch ${chNum}/4`,
          depthMeters: Math.max(0, Math.round(ep.shelfDepth)),
        });
      }
      if (ep.kind === 'bubble_net') {
        return withChapter({
          timeLabel: `Ch ${chNum}/4`,
          depthMeters: Math.max(0, Math.round(ep.leadWhaleDepthM)),
        });
      }
      if (ep.kind === 'orca_wave_wash') {
        return withChapter({
          timeLabel: `Ch ${chNum}/4 · Aerial`,
          depthMeters: Math.max(0, Math.round(-(ep.pod[0]?.z ?? 0))),
        });
      }
      if (ep.kind === 'brine_pool') {
        return withChapter({
          timeLabel: `Ch ${chNum}/4 · 165 PSU`,
          depthMeters: Math.max(0, Math.round(ep.haloclineDepthM)),
        });
      }
      if (ep.kind === 'barreleye_thief') {
        return withChapter({
          timeLabel: `Ch ${chNum}/4 · Eye ${ep.eyePitchDeg}°`,
          depthMeters: Math.max(0, Math.round(ep.fishDepthM)),
        });
      }
      if (ep.kind === 'thresher_whip') {
        return withChapter({
          timeLabel: ep.replayActive ? `Ch ${chNum}/4 · 0.25× Replay` : `Ch ${chNum}/4`,
          depthMeters: Math.max(0, Math.round(ep.sharkDepthM)),
        });
      }
      if (ep.kind === 'blue_whale_gulp') {
        return withChapter({
          timeLabel: `Ch ${chNum}/4 · ♥ ${ep.heartBpm} bpm`,
          depthMeters: Math.max(0, Math.round(ep.whaleDepthM)),
        });
      }
      if (ep.kind === 'iguana_cold_dive') {
        return withChapter({
          timeLabel: `Ch ${chNum}/4 · 🌡 ${ep.bodyTempC.toFixed(1)}°C`,
          depthMeters: Math.max(0, Math.round(ep.iguanaDepthM)),
        });
      }
      if (ep.kind === 'swordfish_bullet_time') {
        return withChapter({
          timeLabel: `Ch ${chNum}/4 · 👁 ${ep.eyeTempC.toFixed(1)}°C`,
          depthMeters: Math.max(0, Math.round(ep.fishDepthM)),
        });
      }
      if (ep.kind === 'gannet_plunge_dive') {
        return withChapter({
          timeLabel: `Ch ${chNum}/4 · ${Math.round(ep.speedKmh)} km/h`,
          depthMeters: Math.max(0, Math.round(Math.max(0, -ep.altM))),
        });
      }
      if (ep.kind === 'cuttlefish_hypnosis') {
        return withChapter({
          timeLabel: `Ch ${chNum}/4 · ${ep.cloudHz > 0.1 ? `${ep.cloudHz.toFixed(1)} Hz` : `${Math.round(ep.papillaeAmount * 100)}% 3D`}`,
          depthMeters: Math.max(0, Math.round(ep.depthM)),
        });
      }
      if (ep.kind === 'mantis_shrimp_strike') {
        return withChapter({
          timeLabel: `Ch ${chNum}/4 · ${ep.clubSpeedMps > 1 ? `${ep.clubSpeedMps.toFixed(0)} m/s` : `${Math.round(ep.saddleLoad * 100)}% Load`}`,
          depthMeters: Math.max(0, Math.round(ep.depthM)),
        });
      }
      if (ep.kind === 'manta_ricochet') {
        return withChapter({
          timeLabel: `Ch ${chNum}/4 · ${ep.capturePct}% Cap · 0% Clog`,
          depthMeters: Math.max(0, Math.round(ep.depthM)),
        });
      }
      if (ep.kind === 'electric_ray_battery') {
        return withChapter({
          timeLabel: `Ch ${chNum}/4 · ${ep.voltageV > 10 ? `${Math.round(ep.voltageV)} V` : `${Math.round(ep.chargePct)}% Chg`}`,
          depthMeters: Math.max(0, Math.round(ep.depthM)),
        });
      }
      if (ep.kind === 'hammerhead_breath_hold') {
        return withChapter({
          timeLabel: `Ch ${chNum}/4 · Core ${ep.coreTempC.toFixed(1)}°C`,
          depthMeters: Math.max(0, Math.round(ep.depthM)),
        });
      }
      if (ep.kind === 'sailfish_invisible_sword') {
        return withChapter({
          timeLabel: `Ch ${chNum}/4 · ${ep.chapter === 2 ? '~13 g Tip' : ep.chapter === 3 ? `${ep.catchesCount}/${Math.max(1, ep.attacksCount)} Catch` : '0–5 m'}`,
          depthMeters: Math.max(0, Math.round(ep.depthM)),
        });
      }
      if (ep.kind === 'octopus_long_watch') {
        // No depthMeters: the den depth is not sourced (C24), so the Story Log never prints metres.
        return withChapter({ timeLabel: `Ch ${chNum}/4 · ${ep.phaseLabel}` });
      }
      if (ep.kind === 'larvacean_mucus_palace') {
        // On the canyon floor (1,000–3,600 m, C13) the log names the floor instead of printing a bare depth.
        if (larvaceanOnFloor(ep)) {
          return withChapter({ timeLabel: `Ch ${chNum}/4 · ${ep.phaseLabel} (${LARVACEAN_FLOOR_DEPTH_TEXT})` });
        }
        return withChapter({
          timeLabel: `Ch ${chNum}/4 · ${ep.phaseLabel}`,
          depthMeters: Math.max(0, Math.round(ep.depthM)),
        });
      }
      if (ep.kind === 'humboldt_squid_double_life') {
        return withChapter({
          timeLabel: `Ch ${chNum}/4 · O₂ ${ep.oxygenLabel}`,
          depthMeters: Math.max(0, Math.round(ep.depthM)),
        });
      }
      if (ep.kind === 'coral_spawning') {
        return withChapter({
          timeLabel: `Ch ${chNum}/4 · ${ep.phaseLabel}`,
          depthMeters: Math.max(0, Math.round(ep.depthM)),
        });
      }
      if (ep.kind === 'dolphin_mud_ring') {
        return withChapter({
          timeLabel: `Ch ${chNum}/4 · ${ep.phaseLabel}`,
          depthMeters: Math.max(0, Math.round(ep.depthM * 10) / 10),
        });
      }
      return withChapter({
        timeLabel: `Ch ${chNum}/4`,
        depthMeters: Math.max(0, Math.round(ep.seafloorDepth)),
      });
    }

    return {
      timeLabel: `${Math.round(s.diveElapsedMinutes)} min`,
      depthMeters: Math.max(0, Math.round(s.whale.depth)),
      oxygenPct: Math.max(0, Math.min(100, Math.round(s.whale.oxygen))),
      bpm: Math.max(0, Math.round(s.whale.bpm)),
      kameStep: getDiverPhaseStepIndex(s.phase) + 1,
      kameStepCount: 4,
    };
  }

  /** Builds a `story_log` `FactPopupData` descriptor for opening the Dive Story Archive in the Gemini corner. */
  private _buildStoryLogFactData(): import('./ui/controllers.js').FactPopupData {
    const base = this._buildLiveSceneFactData();
    const s = this.state;
    if (s.episode) {
      const epMeta = EPISODE_CATALOG[s.episode.kind];
      return {
        ...base,
        entityKind: 'story_log',
        entityId: `story_log_${s.episode.kind}`,
        name: epMeta.title,
        depthLabel: epMeta.location.name,
      };
    }
    const spec = getDiverSpec(s.diver);
    return {
      ...base,
      entityKind: 'story_log',
      entityId: `story_log_${s.diver}`,
      name: spec.bioCard.name,
      depthLabel: `Trip #${this.tripNumber}`,
    };
  }

  /** Builds a live-scene `FactPopupData` snapshot for the bottom-right Gemini button. */
  private _buildLiveSceneFactData(): FactPopupData {
    return buildLiveSceneFactData(this.state);
  }

  /** Opens the Fact Card for `preyData`, logs it as discovered in the Field Guide, and plays a chime. */
  private _openPreyFact(preyData: PreyItem): void {
    const s = this.state;
    this.overlays.showFactPopup({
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
    this.overlays.updateSpottedBadge();
    this.audio.playChime();
  }

  /** Opens the Fact Card for `creature`, flashes sparkles, logs the sighting, and plays a discovery chime. */
  private _openCreatureFact(creature: CreatureInstance, clickWorldX?: number): void {
    const s = this.state;
    creature.flashTimer = 1.0;
    this.discoveredWildlife.add(creature.data.id);
    s.spottedThisTrip.add(creature.data.id);
    this.overlays.updateSpottedBadge();

    const sx = creature.x - s.cameraX;
    const onScreen = sx >= -120 && sx <= this.renderer.width + 120;
    const sparkleX = onScreen || clickWorldX === undefined ? creature.x : clickWorldX;
    this._emitSparkles(sparkleX, creature.depth, '#5bf5c8', 12);

    this.overlays.showFactPopup({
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
    if (this.inspectHeldAfterCard) {
      // The tap after a held 2× inspect just releases it: resume at 1×.
      this.inspectHeldAfterCard = false;
      this._setPaused(false);
      return;
    }
    const hit = this._hitTestCanvas(cx, cy);
    if (isInspectHeroTarget(s.episode?.kind ?? null, hit)) {
      // Taps never hover first: the tapped point becomes the Inspect Zoom pivot.
      this.lastHeroHoverPt = heroInspectPoint(cx, cy, hit);
      this.lastHeroHoverMs = performance.now();
    }
    if (!hit) {
      const drawerOpen = this.overlays.isGeminiOpen();
      const popupOpen = this.overlays.isFactOpen();
      if (drawerOpen || popupOpen) {
        if (drawerOpen) {
          this.overlays.closeGeminiDrawer(true);
        }
        if (popupOpen) {
          this.overlays.closeFactPopup(true);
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
      const feat = getEpisodeFeatureFact(s.episode.kind, hit.featureId);
      if (hit.featureId === 'orca_wave_seal') {
        this.discoveredWildlife.add('seal');
        s.spottedThisTrip.add('seal');
        this.overlays.updateSpottedBadge();
      }
      this.overlays.showFactPopup({
        entityKind: 'episode_feature',
        entityId: hit.featureId,
        emoji: feat.emoji,
        name: feat.name,
        depthLabel: feat.depthLabel,
        desc: feat.desc,
        interaction: feat.interaction,
        portraitTarget: { kind: 'episode_feature', featureId: hit.featureId },
        inspectHero: isInspectHeroTarget(s.episode.kind, hit),
      });
      this.audio.playChime();
      return;
    }

    const bio = DIVER_SPECS[s.diver].bioCard;
    const currentDepth = Math.max(0, Math.round(s.whale.depth));
    this.overlays.showFactPopup({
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

  // ==================== MAIN ANIMATION LOOP & PHASE STATE MACHINE ====================

  /** Glides the habitat bed (≤ 10 Hz) to the episode's habitat or the diver's dive preset at the hero's depth. */
  private _syncSoundscape(rawDt: number): void {
    this.soundscapeSyncSec -= rawDt;
    if (this.soundscapeSyncSec > 0) return;
    this.soundscapeSyncSec = 0.1;
    const depth = Math.max(0, this.state.whale.depth);
    const ep = this.state.episode;
    const calm = this.state.phase === 'COMPLETE' || this.screensaverActive || this.state.isSleepDive;
    if (ep) {
      this.audio.setSoundscape(episodeHabitat(ep, depth), depth, calm);
    } else {
      this.audio.setSoundscape(diverHabitat(this.state.diver), depth, calm);
    }
  }

  /** `requestAnimationFrame` driver that advances physics when unpaused and sleeps when paused and settled. */
  private _loop(now: number): void {
    const rawDt = Math.min(0.05, (now - this.lastFrame) / 1000);
    this.lastFrame = now;

    const voiceHoldingClock = this.voiceDock.isBlockingChapterClock();
    // The touch "Leave the Ocean Reel?" prompt freezes the reel without `_setPaused()` (no narrator resume).
    if (!this.paused && !this.reelPromptOpen && !voiceHoldingClock) {
      const dt = rawDt * (this.started && !this.screensaverActive ? this.speedMultiplier : 1);
      this._update(dt, rawDt);
      this._syncSoundscape(rawDt);
      if (this.screensaverActive) {
        this._stepScreensaver(rawDt);
      } else {
        const spEvents = stepSpotlight(this.state, rawDt, this.simRuntime, {
          viewportWidth: this.renderer.width,
          viewportHeight: this.renderer.height,
          pxPerMeter: this.pxPerMeter,
        });
        this._handleSimEvents(spEvents);
        if (this.completeChimePending) {
          const chimeStep = stepCompleteChimeWait({
            pending: this.completeChimePending,
            quietSec: this.completeChimeQuietSec,
            realDt: rawDt,
            isComplete: this.state.phase === 'COMPLETE',
            narratorBusy: this.narrator.isBusy,
            hasSpotlight: this.state.activeSpotlight !== null,
            hasPopups: this.state.popups.length > 0,
            hasSonarWaves: this.state.sonarWaves.length > 0,
          });
          this.completeChimePending = chimeStep.pending;
          this.completeChimeQuietSec = chimeStep.quietSec;
          if (chimeStep.shouldPlay) {
            this.audio.playCompleteTripleChime();
            this.simRuntime.chimePlayedAt = this.state.time;
            if (
              this.dom.welcomeOverlay.classList.contains('hidden') &&
              !this.overlays.isGuideOpen() &&
              !this.overlays.isGeminiOpen()
            ) {
              this._showCompleteModal();
            }
          }
        }
      }
      this._recordClickTrail(now);
      this._markDirty(true);
    } else if (voiceHoldingClock && !this.paused && !this.reelPromptOpen) {
      this.state.time += rawDt * 0.45;
      this.renderDirty = true;
    }

    const inspectKind = this.state.episode?.kind ?? null;
    const hovered = this.state.hoveredTarget;
    const inspectHovered = isInspectHeroTarget(inspectKind, hovered);
    // Moving to the other hero of a two-hero episode (orca pod ↔ Weddell seal) mid-zoom: ease the current one
    // back to 1× first; the pivot then releases and the newly inspected hero zooms in from its own point.
    const pivotFeature = this.state.heroInspectPivot?.featureId;
    const switchingHero =
      inspectHovered &&
      hovered?.kind === 'episode_feature' &&
      !sameInspectHeroGroup(inspectKind, pivotFeature, hovered.featureId);
    const targetInspectZoom = switchingHero
      ? 1
      : computeHeroInspectTargetZoom(
          this.paused,
          this.state.xrayMode,
          inspectHovered ? 'hero' : null,
          this.heroInspectLatched
        );
    const prevInspectZoom = this.state.heroInspectZoom ?? 1;
    const nextInspectZoom = stepHeroInspectZoom(prevInspectZoom, targetInspectZoom, rawDt);
    this.state.heroInspectZoom = nextInspectZoom;
    // Lock the pivot when a zoom starts from 1× (re-latching mid-ease keeps it, so the view never jumps);
    // release it once the zoom has fully settled back to 1×.
    if (targetInspectZoom > 1 && this.state.heroInspectPivot == null) {
      this.state.heroInspectPivot = this.lastHeroHoverPt ?? {
        x: this.renderer.width * 0.5,
        y: this.renderer.height * 0.5,
      };
    } else if (targetInspectZoom <= 1 && nextInspectZoom <= 1.001) {
      this.state.heroInspectPivot = null;
    }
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
      this.hud.updateHUD(this.state, this.started);
      this.hudDirty = false;
    }

    if (!this.dom.welcomeOverlay.classList.contains('hidden')) {
      this.atlas.step(rawDt);
    }

    if (this.started && this.geoGlobe.needsPaint && this.globeCtx) {
      this._syncGlobeCanvasSize();
      const step = stepGeoGlobeTransition(this.geoGlobe, rawDt, this.reducedMotionQuery.matches);
      if (step.shouldPaint) {
        renderGeoGlobe(
          this.globeCtx,
          this.dom.expeditionGlobeCanvas.width,
          this.dom.expeditionGlobeCanvas.height,
          this.geoGlobe,
          step.showCanvasBeacon
        );
        this._syncGlobeDom(step.settled);
      }
    }

    requestAnimationFrame((t) => this._loop(t));
  }

  /** Keeps the mini-globe backing store crisp on HiDPI screens and triggers repaint only on size change. */
  private _syncGlobeCanvasSize(): void {
    const dpr = Math.min(2.5, window.devicePixelRatio || 1);
    const rect = this.dom.globeCanvasBtn.getBoundingClientRect();
    const cssSize = rect.width > 0 ? rect.width : 84;
    const targetPx = Math.max(120, Math.round(cssSize * dpr));
    const canvas = this.dom.expeditionGlobeCanvas;
    if (canvas.width !== targetPx || canvas.height !== targetPx) {
      canvas.width = targetPx;
      canvas.height = targetPx;
      if (this.started) {
        this.geoGlobe.needsPaint = true;
      }
    }
  }

  /** Dirty-checked DOM updater for the Expedition Mini-Globe card and its CSS beacon overlay. */
  private _syncGlobeDom(settled: boolean): void {
    const loc = this.geoGlobe.location;
    if (loc) {
      if (loc.name !== this.lastGlobePlace) {
        this.dom.globePlace.textContent = loc.name;
        this.dom.globeTooltipRegion.textContent = loc.region;
        this.dom.globeTooltipTitle.textContent = loc.name;
        this.dom.globeTooltipScale.textContent = formatGeoScaleSummary(loc.lat, loc.lon);
        this.dom.globeTooltipWhy.textContent = loc.whyHere;
        this.lastGlobePlace = loc.name;
      }
      const coords = formatGeoCoordinates(loc.lat, loc.lon);
      if (coords !== this.lastGlobeCoords) {
        this.dom.globeCoords.textContent = coords;
        this.lastGlobeCoords = coords;
      }
      const zoomText = this.geoGlobe.manualFullEarth
        ? '1.00× Earth'
        : `${loc.targetZoom.toFixed(2)}× Region`;
      if (zoomText !== this.lastGlobeZoomText) {
        this.dom.globeZoomPill.textContent = zoomText;
        this.lastGlobeZoomText = zoomText;
      }
    }

    if (settled !== this.lastGlobeLanded) {
      this.dom.globeCanvasBtn.classList.toggle('is-landed', settled);
      this.lastGlobeLanded = settled;
    }
  }

  /** Advances simulation time, bathymetry floor sync, active dive phase, camera tracking, wildlife, and particles. */
  private _update(dt: number, realDt = dt): void {
    if (this.storyRevertTimer > 0) {
      this.storyRevertTimer -= dt;
      if (this.storyRevertTimer <= 0 && this.lastMainStory) {
        this.storyRevertTimer = 0;
        const main = this.lastMainStory;
        this.hud.setStory(main.icon, main.phase, main.title, main.text, { isRestore: true });
      }
    }

    let simDt = dt;
    const ep = this.state.episode;
    if (ep && !ep.completed) {
      const hold = clampEpisodeDtForNarration({
        elapsed: ep.elapsed,
        duration: ep.duration,
        dt,
        chapterBoundariesSec: EPISODE_CATALOG[ep.kind].chapterBoundariesSec,
        narratorBusy: this.narrator.isBusy,
        holdSec: this.episodeBoundaryHoldSec,
        realDt,
      });
      this.episodeBoundaryHoldSec = hold.nextHoldSec;
      simDt = hold.effectiveDt;
      if (hold.holding && dt > simDt) {
        // Keep ambient ocean life, sunbeams, and shimmering water flowing while waiting for the final word
        this.state.time += dt - simDt;
      }
    } else {
      this.episodeBoundaryHoldSec = 0;
    }

    const events = stepSimulation(
      this.state,
      simDt,
      { viewportWidth: this.renderer.width, pxPerMeter: this.pxPerMeter },
      this.simRuntime
    );
    if (this.screensaverActive) {
      this.state.popups = [];
      this.state.activeSpotlight = null;
      this.simRuntime.pendingSpotlight = null;
    }
    this._handleSimEvents(events);
  }

  /** Dispatches pure `stepSimulation()` side-effect events to DOM story banners, audio, narration, and Field Guide state. */
  private _handleSimEvents(events: readonly SimEvent[]): void {
    for (const ev of events) {
      if (this.screensaverActive) {
        switch (ev.kind) {
          case 'sound':
            this.audio.playCue(SOUND_CUES[ev.sound].audioMethod, ev.gain ?? 1, ev.incidental ?? false);
            break;
          case 'sound_narwhal_click':
            this.audio.playNarwhalClick(ev.isBuzz);
            break;
          case 'sound_sonar_click':
            this.audio.playSonarClick(ev.isBuzz, ev.proximity);
            break;
          case 'sound_coda_click':
            this.audio.playCodaClick(ev.isReply, ev.beatIndex);
            break;
        }
        continue;
      }
      switch (ev.kind) {
        case 'story':
          if (ev.spotlightAccent) {
            this.storyRevertTimer = 0;
            this.hud.setStory(ev.icon, ev.phase, ev.title, ev.text);
            this.hud.syncSpotlightUI(this.state);
          } else if (ev.temporaryDurationSec && ev.temporaryDurationSec > 0) {
            this.storyRevertTimer = ev.temporaryDurationSec;
            if (this.state.activeSpotlight?.storyMode !== 'override') {
              this.hud.setStory(ev.icon, ev.phase, ev.title, ev.text);
            }
          } else {
            this.storyRevertTimer = 0;
            this.lastMainStory = {
              icon: ev.icon,
              phase: ev.phase,
              title: ev.title,
              text: ev.text,
            };
            if (this.state.activeSpotlight?.storyMode !== 'override') {
              this.hud.setStory(ev.icon, ev.phase, ev.title, ev.text);
            }
          }
          break;
        case 'spotlight_sync':
          this.hud.syncSpotlightUI(this.state);
          break;
        case 'spotlight_expired':
          this.hud.syncSpotlightUI(this.state);
          if (ev.restoreMainStory && this.lastMainStory) {
            const main = this.lastMainStory;
            this.hud.setStory(main.icon, main.phase, main.title, main.text, { isRestore: true });
          }
          break;
        case 'narrate':
          this._narrate(ev.cueId);
          break;
        case 'sound':
          this.audio.playCue(SOUND_CUES[ev.sound].audioMethod, ev.gain ?? 1, ev.incidental ?? false);
          break;
        case 'sound_narwhal_click':
          this.audio.playNarwhalClick(ev.isBuzz);
          break;
        case 'sound_sonar_click':
          this.audio.playSonarClick(ev.isBuzz, ev.proximity);
          break;
        case 'sound_coda_click':
          this.audio.playCodaClick(ev.isReply, ev.beatIndex);
          break;
        case 'discover_prey':
          this.discoveredPrey.add(ev.preyId);
          this.overlays.updateSpottedBadge();
          break;
        case 'discover_wildlife':
          this.discoveredWildlife.add(ev.wildlifeId);
          this.overlays.updateSpottedBadge();
          break;
        case 'sync_mission_hud':
          this.hud.syncMissionHUD(this.state, this.tripNumber);
          break;
        case 'announce_episode_chapter':
          this._announceEpisodeChapter(ev.chapter);
          break;
        case 'experience_complete':
          this._markExperienceComplete();
          break;
      }
    }
  }

  /** Synchronizes `#btn-brand` `aria-expanded` with whether an experience chooser or completion modal is visible. */
  private _syncBrandToggleState(): void {
    const isModalOpen =
      !this.dom.welcomeOverlay.classList.contains('hidden') ||
      this._isCompleteOpen();
    this.dom.btnBrand.setAttribute('aria-expanded', String(isModalOpen));
  }

  /** Hides any open experience modal (`welcome` or `complete`), dropping back cleanly to the live scene underneath. */
  private _closeExperienceModals(): void {
    this.dom.welcomeOverlay.classList.add('hidden');
    this._setCompleteOpen(false);
    this.dom.appRoot.classList.remove('is-onboarding');
    this._syncBrandToggleState();
  }

  /** Clears the top-left brand pill completion highlight when a new dive or episode starts. */
  private _clearBrandCompleteGlow(): void {
    this.completeChimePending = false;
    this.completeChimeQuietSec = 0;
    this.dom.appRoot.classList.remove('is-experience-complete');
    this.dom.btnBrand.classList.remove('is-complete-ready');
    this.dom.btnBrand.setAttribute('aria-label', 'Return to Expedition Atlas');
    this.dom.btnBrand.title = 'Return to Expedition Atlas';
  }

  /** Stops active narration/overlays, resets simulation to the calm surface ocean, and opens Landing Home. */
  private _returnToLandingHome(): void {
    this._resetToLandingState();
    this.dom.welcomeOverlay.scrollTop = 0;
    this.atlas.clearSearch(true);
    this.atlas.resumeCarousel();
    this.atlas.zoomToWorld(true, false);
    this._syncUrl('push');
    this._markDirty(true);
  }

  /**
   * Shared Landing Home teardown. Leaves the Atlas view (cluster zoom, list mode, scroll) and browser history
   * untouched, so the Ocean Reel can hand back the landing page exactly as the visitor left it.
   */
  private _resetToLandingState(): void {
    this.narrator.stop();
    this.narrator.resetTrip();
    this.episodeBoundaryHoldSec = 0;
    this.audio.setDucking(false);
    this.audio.setBedMuted(true);

    this._setSettingsOpen(false);
    this._setShortcutsOpen(false);
    if (this.overlays.isGuideOpen()) {
      this.overlays.closeFieldGuide();
    }
    this.overlays.closeGeminiDrawer(false);
    this.overlays.closeFactPopup();
    this._setCompleteOpen(false);

    if (this.cinemaMode) {
      this._setCinemaMode(false);
    }

    this.overlays.clearPauseOwnership();
    this.heroInspectLatched = false;
    this.pausedByHeroHover = false;
    this._setPaused(false);
    this._clearBrandCompleteGlow();

    this.clickTrail.clear();
    this.storyRevertTimer = 0;
    this.lastMainStory = null;
    this.canvas.classList.remove('can-click');

    this.started = false;
    resetGeoGlobeToNeutralHome(this.geoGlobe);
    this.dom.globeCanvasBtn.classList.remove('is-landed');
    this.lastGlobeLanded = false;
    const s = this.state;
    const spec = getDiverSpec(s.diver);
    s.phase = 'IDLE';
    s.phaseTimer = 0;
    s.episode = null;
    s.cameraX = 0;
    s.cameraDepth = 0;
    s.seafloorDepth = null;
    s.bathymetry = null;
    s.foragingStops = [];
    s.currentStopIndex = 0;
    s.caughtPreyThisTrip = [];
    s.diveTraceDepths = [];
    s.repositionWaypoint = null;
    s.isSleepDive = false;
    s.sleepDepth = 0;
    s.prey = null;
    s.creatures = [];
    s.sonarWaves = [];
    s.particles = [];
    s.popups = [];
    s.activeSpotlight = null;
    s.hoveredTarget = null;
    s.heroInspectZoom = 1;
    s.heroInspectPivot = null;
    this.lastHeroHoverPt = null;
    this.lastHeroHoverMs = -Infinity;
    s.diveElapsedMinutes = 0;
    s.sonarTimer = 0;
    s.sonarLabel = 'Quiet';

    s.whale = {
      x: this.renderer.width * 0.5,
      depth: 4,
      angle: 0,
      facing: 1,
      scale: spec.baseScale,
      swimFreq: spec.kinematics.initialState.swimFreq,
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
      oxygen: 100,
      bpm: spec.kinematics.initialState.bpm,
    };

    resetSimRuntime(this.simRuntime, this.tripNumber, Math.random);
    this.hud.resetTripProgress();
    this.hud.resetStoryArchive();
    this.voiceDock.resetTrip();
    this.voiceDock.syncVisibility();
    this.episodeBoundaryHoldSec = 0;
    this._syncTopSwitcher(null);

    this.dom.appRoot.classList.add('is-onboarding');
    this.dom.welcomeOverlay.classList.remove('hidden');
    this._syncProfileLabels();
    this._syncBrandToggleState();
    this._markDirty(true);
  }

  /** Builds the canonical `AppRoute` representing the current UI & simulation state. */
  private _buildCurrentRoute(): AppRoute {
    const guideTab = this.overlays.isGuideOpen() ? this.overlays.getActiveGuideTab() : null;
    if (!this.started || !this.dom.welcomeOverlay.classList.contains('hidden')) {
      return {
        kind: 'landing',
        atlas: this.atlas.getActiveClusterId(),
        guideTab,
      };
    }
    if (this.state.episode) {
      return {
        kind: 'episode',
        episode: this.state.episode.kind,
        guideTab,
        xray: null,
        chapter: null,
      };
    }
    const mode = coerceHeroRouteMode(this.selectedMode);
    return {
      kind: 'diver',
      diver: this.selectedDiver,
      mode,
      guideTab,
      xray: null,
      chapter: null,
    };
  }

  /** Launches a Hero Diver or Rare Ocean Episode cleanly from the Atlas or URL router. */
  private _launchExperience(
    target:
      | { kind: 'diver'; diver: DiverSpecies; mode: HeroRouteMode }
      | { kind: 'episode'; episode: RareEpisodeId }
  ): void {
    this.audio.init();
    this.audio.setBedMuted(false);
    this._closeExperienceModals();
    this.started = true;
    if (target.kind === 'diver') {
      this.selectedDiver = target.diver;
      this.selectedMode = target.mode;
      this._applyDiverUI(target.diver);
      this.startNewTrip(target.mode);
    } else {
      this.startNewTrip(target.episode);
    }
  }

  /** Syncs `window.location` with the current route without causing a reload or feedback loop. */
  private _syncUrl(mode: 'push' | 'replace' = 'push'): void {
    if (this.isApplyingRoute || typeof window === 'undefined' || !window.history) return;
    const nextPath = serializeAppRoute(this._buildCurrentRoute());
    const currentPath = `${window.location.pathname}${window.location.search}`;
    if (nextPath === currentPath) return;
    if (mode === 'push') {
      window.history.pushState(null, '', nextPath);
    } else {
      window.history.replaceState(null, '', nextPath);
    }
  }

  /** Applies a parsed `AppRoute` (from initial load or `popstate`) cleanly in-place. */
  private _applyRoute(route: AppRoute, isInitial: boolean): void {
    this.isApplyingRoute = true;
    try {
      const activeEl = document.activeElement;
      if (activeEl instanceof HTMLElement && activeEl !== document.body) {
        activeEl.blur();
      }

      const sameExperience = isSameRouteExperience(this._buildCurrentRoute(), route);

      if (route.kind === 'landing') {
        if (this.started) {
          this._returnToLandingHome();
        }
        if (route.atlas) {
          this.atlas.zoomToCluster(route.atlas, isInitial, false);
        } else {
          this.atlas.zoomToWorld(true, false);
        }
      } else {
        if (!sameExperience) {
          this._launchExperience(
            route.kind === 'diver'
              ? { kind: 'diver', diver: route.diver, mode: route.mode }
              : { kind: 'episode', episode: route.episode }
          );
        }
        const targetXray = resolveAppliedXray(this.state.xrayMode, route.xray);
        if (targetXray !== this.state.xrayMode) {
          this.state.xrayMode = targetXray;
          this._syncXrayButton();
        }
        if (route.chapter !== null) {
          this._seekExperienceStep((route.chapter - 1) as 0 | 1 | 2 | 3);
        }
      }

      if (route.guideTab !== null) {
        const tabButtons = document.querySelectorAll<HTMLButtonElement>('.tab-btn');
        tabButtons.forEach((t) => {
          t.classList.toggle('active', t.dataset.tab === route.guideTab);
        });
        this.overlays.selectGuideTab(route.guideTab);
        if (this.started) {
          this.pausedByHeroHover = false;
          this._setPaused(true);
        }
        this.overlays.openFieldGuide();
      } else if (this.overlays.isGuideOpen()) {
        this.overlays.closeFieldGuide();
        if (this.started) {
          this._setPaused(false);
        }
      }
    } finally {
      this.isApplyingRoute = false;
    }
  }

  /** Transitions to `COMPLETE` without blocking the scene, lighting up `#btn-brand` to invite the next choice. */
  private _markExperienceComplete(): void {
    if (this.completeChimePending || this.dom.appRoot.classList.contains('is-experience-complete')) {
      return;
    }
    this.state.phase = 'COMPLETE';
    this.completeChimePending = true;
    this.completeChimeQuietSec = 0;
    this.dom.appRoot.classList.add('is-experience-complete');
    this.dom.btnBrand.classList.add('is-complete-ready');
    this.dom.btnBrand.setAttribute(
      'aria-label',
      'Expedition complete — click to return to Expedition Atlas'
    );
    this.dom.btnBrand.title = 'Expedition complete — click to return to Expedition Atlas';
    this._markDirty(true);
  }

  /** Populates and reveals the translucent Expedition Complete summary overlay tailored to episodes or dives. */
  private _showCompleteModal(): void {
    const s = this.state;
    const spec = getDiverSpec(s.diver);
    const maxDepth = s.isSleepDive ? s.sleepDepth : s.maxDepthReached;
    const isDeep = !s.isSleepDive && spec.isDeepBout(maxDepth);
    const caught = s.caughtPreyThisTrip.length > 0 ? s.caughtPreyThisTrip : [s.targetPreyData];
    const caughtListText = caught.map((item) => item.name).join(', ');
    const caughtEmojis = caught.map((item) => item.emoji).join(' ');

    const pressureAtTarget = computeHydrostaticPressure(maxDepth);
    if (s.episode) {
      const ep = s.episode;
      const meta = EPISODE_CATALOG[ep.kind];
      this.dom.completeHero.innerHTML = `<span class="complete-episode-emoji">${meta.emoji}</span> ${iconHtml('sparkles', 'complete-badge-icon')}`;
      this.dom.completeTitle.textContent = `${meta.title} — Episode Complete!`;
      this.dom.completeSummary.textContent =
        ep.kind === 'orca_wave_wash' && ep.outcome === 'capture'
          ? 'The coordinated Type B1 pod synced their bow wakes, fractured the ice floe across repeated passes, and closed a bubble pincer to share their Weddell seal catch.'
          : ep.kind === 'octopus_long_watch'
            ? `${meta.scienceHook} Her whole body was built for one great gift.`
            : meta.scienceHook;
      this.dom.sumLabel1.textContent = 'Depth';
      this.dom.sumLabel2.textContent = 'Key Phenomenon';
      this.dom.sumLabel3.textContent = 'Location';
      this.dom.sumDepth.textContent =
        ep.kind === 'brinicle'
          ? `${ep.shelfDepth} m`
          : ep.kind === 'dvm'
            ? '580 → 38 m'
            : ep.kind === 'bubble_net'
              ? '0–60 m'
              : ep.kind === 'orca_wave_wash'
                ? '0–40 m'
                : ep.kind === 'brine_pool'
                  ? `${ep.haloclineDepthM.toLocaleString()} m`
                  : ep.kind === 'barreleye_thief'
                    ? '600–800 m'
                    : ep.kind === 'thresher_whip'
                      ? '18–25 m'
                      : ep.kind === 'blue_whale_gulp'
                        ? '0–140 m'
                        : ep.kind === 'iguana_cold_dive'
                          ? '0–5 m'
                          : ep.kind === 'swordfish_bullet_time'
                            ? '0–500 m'
                            : ep.kind === 'gannet_plunge_dive'
                              ? '+30 m → 12 m'
                              : ep.kind === 'cuttlefish_hypnosis'
                                ? '2–8 m Reef'
                                : ep.kind === 'mantis_shrimp_strike'
                                  ? '5–15 m Reef'
                                  : ep.kind === 'manta_ricochet'
                                    ? '6–14 m Bay'
                                    : ep.kind === 'electric_ray_battery'
                                      ? '8–20 m Sand'
                                      : ep.kind === 'hammerhead_breath_hold'
                                        ? '18–800 m'
                                        : ep.kind === 'sailfish_invisible_sword'
                                          ? '0–5 m'
                                          : ep.kind === 'octopus_long_watch'
                                            ? 'Shallow rocky den'
                                          : ep.kind === 'humboldt_squid_double_life'
                                            ? '0–~400 m'
                                            : ep.kind === 'larvacean_mucus_palace'
                                              ? '~100 m → canyon floor'
                                              : ep.kind === 'coral_spawning'
                                                ? '0–12 m Reef'
                                                : ep.kind === 'dolphin_mud_ring'
                                                  ? '0.3–1.0 m Mud Bank'
                                                  : `${ep.seafloorDepth.toLocaleString()} m`;
      this.dom.sumPrey.textContent =
        ep.kind === 'brinicle'
          ? '-6.2°C Brine Icicle'
          : ep.kind === 'whalefall'
            ? '5-Year Abyssal Reef'
            : ep.kind === 'dvm'
              ? 'Phantom Seafloor'
              : ep.kind === 'bubble_net'
                ? '15,000 Gal • Baleen'
                : ep.kind === 'orca_wave_wash'
                  ? ep.outcome === 'capture'
                    ? `${ep.totalPasses} Passes • Pod Feast`
                    : `${ep.totalPasses} Passes • Seal Escaped`
                  : ep.kind === 'brine_pool'
                    ? '165 PSU • Methane Rim'
                    : ep.kind === 'barreleye_thief'
                      ? '475 nm Filter • Dome Shield'
                      : ep.kind === 'thresher_whip'
                        ? '~80 km/h Whip • Bubbles'
                        : ep.kind === 'blue_whale_gulp'
                          ? '~80 t Gulp • Krill Kept'
                          : ep.kind === 'iguana_cold_dive'
                            ? '2× Warm-Up • Salt Sneeze'
                            : ep.kind === 'swordfish_bullet_time'
                              ? '+12°C Eyes • Bullet-Time'
                              : ep.kind === 'gannet_plunge_dive'
                                ? '98 km/h • Chest Airbags'
                                : ep.kind === 'cuttlefish_hypnosis'
                                  ? '2.5 Hz Cloud • 3 Hearts'
                                  : ep.kind === 'mantis_shrimp_strike'
                                    ? '23 m/s • 4,700°C Flash'
                                    : ep.kind === 'manta_ricochet'
                                      ? '0% Clog • Ricochet Filter'
                                      : ep.kind === 'electric_ray_battery'
                                        ? '200 V • 500-Cell Battery'
                                        : ep.kind === 'hammerhead_breath_hold'
                                          ? '+20.5°C Thermos • 290 m Chill'
                                          : ep.kind === 'sailfish_invisible_sword'
                                            ? 'Round sardinella (sardines)'
                                            : ep.kind === 'octopus_long_watch'
                                              ? '1 crab — then nothing for months'
                                            : ep.kind === 'humboldt_squid_double_life'
                                              ? '1 lanternfish'
                                              : ep.kind === 'larvacean_mucus_palace'
                                                ? 'Bacteria & tiny food specks'
                                                : ep.kind === 'coral_spawning'
                                                  ? 'Buoyant Egg–Sperm Bundles'
                                                  : ep.kind === 'dolphin_mud_ring'
                                                    ? `${ep.mulletCaught} Leaping Mullet`
                                                    : '380°C • 241 atm';
      this.dom.sumSpotted.textContent = meta.location.region;
      this._setCompleteOpen(true);
      this._syncBrandToggleState();
      return;
    }

    if (s.isSleepDive) {
      this.dom.completeHero.innerHTML = `${diverSilhouetteSvg(s.diver, 'welcome-svg')} ${iconHtml('moon', 'complete-badge-icon')}`;
      this.dom.completeTitle.textContent = spec.story.complete.sleepTitle(s.diveElapsedMinutes);
      this.dom.completeSummary.textContent = spec.story.complete.sleepSummary({
        minutes: s.diveElapsedMinutes,
        sleepDepth: s.sleepDepth,
        pressureAtm: pressureAtTarget,
      });
      this.dom.sumLabel1.textContent = 'Sleep Depth';
      this.dom.sumLabel2.textContent = 'Rest Pattern';
      this.dom.sumLabel3.textContent = 'Creatures Met';
      this.dom.sumDepth.textContent = `${s.sleepDepth} m`;
      this.dom.sumPrey.textContent = spec.story.sleepMission.completePreyLabel;
    } else {
      this.dom.completeHero.innerHTML = `${diverSilhouetteSvg(s.diver, 'welcome-svg')} ${iconHtml(isDeep ? 'trophy' : 'sparkles', 'complete-badge-icon')}`;
      this.dom.completeTitle.textContent = spec.story.complete.huntTitle({
        isDeep,
        maxDepth,
        caughtCount: caught.length,
      });
      this.dom.completeSummary.textContent = spec.story.complete.huntSummary({
        isDeep,
        minutes: s.diveElapsedMinutes,
        maxDepth,
        pressureAtm: pressureAtTarget,
        caughtCount: caught.length,
        caughtListText,
      });
      this.dom.sumLabel1.textContent = 'Max Depth';
      this.dom.sumLabel2.textContent = 'Prey Caught';
      this.dom.sumLabel3.textContent = 'Creatures Met';
      this.dom.sumDepth.textContent = `${maxDepth.toLocaleString()} m`;
      this.dom.sumPrey.innerHTML = `${caughtEmojis}<br><span style="font-size:0.78rem;opacity:0.9">${caught.length} caught</span>`;
    }
    this.dom.sumSpotted.textContent = `${s.spottedThisTrip.size} species`;

    this._setCompleteOpen(true);
    this._syncBrandToggleState();
  }

  /** Flags the canvas and optionally HUD DOM for refresh on the next animation frame. */
  private _markDirty(hud = true): void {
    this.renderDirty = true;
    if (hud) this.hudDirty = true;
  }

  // ==================== OCEAN REEL SCREENSAVER ====================

  private _syncScreensaverIdleSwitch(): void {
    for (const btn of [this.dom.btnScreensaverIdle, this.dom.btnReelPromptIdle]) {
      btn.setAttribute('aria-checked', String(this.idleReelEnabled));
      btn.textContent = this.idleReelEnabled ? 'On' : 'Off';
    }
  }

  /** Touch tap on the running reel: freeze it and ask "Leave the Ocean Reel?" (fix ocean-reel-exit-fixes). */
  private _openReelPrompt(): void {
    if (!this.screensaverActive || this.reelPromptOpen) return;
    const clipId = this.screensaverCurrentClip;
    if (!clipId) return;
    this.reelPromptOpen = true;
    this.reelPromptClip = clipId;
    this.reelPromptOpenedMs = performance.now();

    const title = this.dom.screensaverPillTitle.textContent ?? '';
    this.dom.reelPromptClip.textContent = title;
    this.dom.reelPromptDiveName.textContent = title;
    this.dom.btnReelDive.setAttribute('aria-label', `Dive in: open ${title}`);
    this.dom.reelPromptIdle.classList.toggle('hidden', !this.screensaverIdleStarted);
    this._syncScreensaverIdleSwitch();

    this._clearScreensaverPillTimer();
    this.dom.screensaverPill.classList.add('is-faded');
    this.dom.screensaverPill.inert = true;
    this.canvas.inert = true;
    this.audio.setDucking(true);

    this.dom.reelPrompt.classList.remove('hidden');
    this._restartReelPromptTimer();
    this.dom.btnReelKeep.focus({ preventScroll: true });
  }

  /** Closes the touch prompt; `resume` (Keep watching / backdrop / Esc / timeout) un-freezes the reel and shows the pill. */
  private _closeReelPrompt(resume = true): void {
    if (!this.reelPromptOpen) return;
    this.reelPromptOpen = false;
    if (this.reelPromptTimer !== null) {
      window.clearTimeout(this.reelPromptTimer);
      this.reelPromptTimer = null;
    }
    this.dom.reelPrompt.classList.add('hidden');
    this.dom.screensaverPill.inert = false;
    this.canvas.inert = false;
    const activeEl = document.activeElement;
    if (activeEl instanceof HTMLElement && this.dom.reelPrompt.contains(activeEl)) {
      activeEl.blur();
    }
    if (resume && this.screensaverActive) {
      // Mid-crossfade the overlay is still dark; keep the sound ducked until the swap un-ducks it.
      if (this.screensaverFadePhase !== 'out') {
        this.audio.setDucking(false);
      }
      this._revealScreensaverPill();
    }
  }

  /** (Re)starts the 10 s auto-resume timer and its draining bar on Keep watching. */
  private _restartReelPromptTimer(): void {
    if (this.reelPromptTimer !== null) {
      window.clearTimeout(this.reelPromptTimer);
    }
    this.reelPromptTimer = window.setTimeout(() => {
      this.reelPromptTimer = null;
      this._closeReelPrompt();
    }, SCREENSAVER_TOUCH_PROMPT_MS);
    const bar = this.dom.btnReelKeep.querySelector<HTMLElement>('.reel-prompt-timer');
    if (bar) {
      bar.style.animation = 'none';
      void bar.offsetWidth;
      bar.style.animation = '';
    }
  }

  /** Keeps keyboard focus inside the prompt card (Tab / Shift+Tab). */
  private _cycleReelPromptFocus(backwards: boolean): void {
    const buttons = Array.from(this.dom.reelPrompt.querySelectorAll<HTMLButtonElement>('button')).filter(
      (b) => b.offsetParent !== null
    );
    if (buttons.length === 0) return;
    const idx = buttons.indexOf(document.activeElement as HTMLButtonElement);
    const next = idx < 0 ? 0 : (idx + (backwards ? buttons.length - 1 : 1)) % buttons.length;
    buttons[next]!.focus();
  }

  private _clearScreensaverIdleTimer(): void {
    if (this.screensaverIdleTimer !== null) {
      window.clearTimeout(this.screensaverIdleTimer);
      this.screensaverIdleTimer = null;
    }
  }

  private _resetScreensaverIdleTimer(): void {
    this._clearScreensaverIdleTimer();
    if (
      !this.idleReelEnabled ||
      this.screensaverActive ||
      this.started ||
      document.visibilityState !== 'visible'
    ) {
      return;
    }
    this.screensaverIdleTimer = window.setTimeout(() => {
      this.screensaverIdleTimer = null;
      if (
        this.idleReelEnabled &&
        !this.screensaverActive &&
        !this.started &&
        document.visibilityState === 'visible' &&
        !this.overlays.isGuideOpen() &&
        !this.overlays.isGeminiOpen() &&
        !this._isSettingsOpen() &&
        !this._isShortcutsOpen()
      ) {
        this._startScreensaver(true);
      }
    }, SCREENSAVER_IDLE_TIMEOUT_MS);
  }

  private _clearScreensaverPillTimer(): void {
    if (this.screensaverPillTimer !== null) {
      window.clearTimeout(this.screensaverPillTimer);
      this.screensaverPillTimer = null;
    }
  }

  private _scheduleScreensaverPillHide(): void {
    this._clearScreensaverPillTimer();
    this.screensaverPillTimer = window.setTimeout(() => {
      this.screensaverPillTimer = null;
      if (this.screensaverActive && !this.dom.screensaverPill.contains(document.activeElement)) {
        this.dom.screensaverPill.classList.add('is-faded');
      }
    }, SCREENSAVER_PILL_VISIBLE_MS);
  }

  private _revealScreensaverPill(): void {
    if (!this.screensaverActive || this.reelPromptOpen) return;
    this.dom.screensaverPill.classList.remove('is-faded');
    this._scheduleScreensaverPillHide();
  }

  private _measureScreensaverPillRect(): void {
    if (this.dom.screensaverPill.classList.contains('hidden')) {
      this.screensaverPillRect = null;
      return;
    }
    const r = this.dom.screensaverPill.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) {
      this.screensaverPillRect = {
        x: Math.floor(r.left),
        y: Math.floor(r.top),
        w: Math.ceil(r.width),
        h: Math.ceil(r.height),
      };
    }
  }

  private _startScreensaver(isIdle: boolean): void {
    if (this.screensaverActive || this.started) return;
    this._clearScreensaverIdleTimer();

    this.screensaverSavedAtlasView = this.atlas.getViewMode();
    this.screensaverSavedSpeed = this.speedMultiplier as 0.5 | 1 | 1.5 | 2;
    this.screensaverSavedXray = this.state.xrayMode;
    this.screensaverActive = true;
    this.voiceDock.cancelActiveTurn();
    this.voiceDock.syncVisibility();
    this.screensaverIdleStarted = isIdle;
    this.screensaverOwnsFullscreen = false;
    this.screensaverStartToken += 1;
    const token = this.screensaverStartToken;

    if (!isIdle) {
      this.audio.init();
      this.audio.setBedMuted(false);
    } else if (this.audio.getContext()?.state === 'running') {
      this.audio.setBedMuted(false);
    }

    let requestedFullscreen = false;
    if (!isIdle && typeof this.dom.appRoot.requestFullscreen === 'function') {
      requestedFullscreen = true;
      try {
        const p = this.dom.appRoot.requestFullscreen();
        if (p && typeof p.then === 'function') {
          void p
            .then(() => {
              if (this.screensaverActive && this.screensaverStartToken === token) {
                this.screensaverOwnsFullscreen = true;
              }
            })
            .catch(() => {
              this.screensaverOwnsFullscreen = false;
            });
        }
      } catch {
        requestedFullscreen = false;
      }
    }

    const reelUrl = new URL(window.location.href);
    reelUrl.searchParams.set('reel', '1');
    window.history.pushState(null, '', `${reelUrl.pathname}${reelUrl.search}`);

    this.narrator.stop();
    this._closeExperienceModals();
    this.dom.appRoot.classList.add('screensaver-active');
    this._setCinemaMode(true);
    this.started = true;
    this.paused = false;
    this.heroInspectLatched = false;
    this.state.heroInspectZoom = 1;
    this.state.heroInspectPivot = null;

    this.dom.screensaverPill.classList.remove('hidden', 'is-faded');
    this.dom.screensaverIdleRow.classList.toggle('hidden', !isIdle);
    this._syncScreensaverIdleSwitch();
    this.dom.screensaverCrossfade.classList.add('active');

    const beginFirstClip = (): void => {
      if (!this.screensaverActive || this.screensaverStartToken !== token) return;
      this._loadNextScreensaverClip();
      this.dom.screensaverCrossfade.classList.remove('active');
    };

    if (requestedFullscreen) {
      let settled = false;
      const finish = (): void => {
        if (settled) return;
        settled = true;
        document.removeEventListener('fullscreenchange', onFsChange);
        beginFirstClip();
      };
      const onFsChange = (): void => finish();
      document.addEventListener('fullscreenchange', onFsChange, { once: true });
      window.setTimeout(finish, 300);
    } else {
      beginFirstClip();
    }
  }

  private _loadNextScreensaverClip(): void {
    if (this.screensaverBag.length === 0) {
      this.screensaverBag = createScreensaverBag(Math.random, this.screensaverLastBagClip);
    }
    const clipId = this.screensaverBag.shift()!;
    this.screensaverLastBagClip = clipId;
    this.screensaverCurrentClip = clipId;
    this.screensaverClipElapsedSec = 0;
    this.screensaverFadePhase = 'none';
    this.screensaverFadeSec = 0;

    this.heroInspectLatched = false;
    this.state.heroInspectZoom = 1;
    this.state.heroInspectPivot = null;

    if (isScreensaverDiver(clipId)) {
      const spec = SCREENSAVER_DIVER_CLIPS[clipId];
      this.screensaverClipDurationSec = spec.durationSec;
      const fresh = createDiveTripState(clipId, spec.mode, {
        viewportWidth: this.renderer.width,
        pxPerMeter: this.pxPerMeter,
        xrayMode: spec.xray,
      });
      Object.assign(this.state, fresh);
      const s = this.state;
      const maxWildlifeDepth = s.isSleepDive
        ? Math.max(s.sleepDepth + 80, 400)
        : Math.max(s.targetDepth, ...s.foragingStops.map((st) => st.depth));
      const anyBenthicStop = s.foragingStops.find((st) => st.preyData.habitat === 'benthic');
      const wildlifeSeafloor =
        s.seafloorDepth ?? (anyBenthicStop ? anyBenthicStop.depth + 14 : null);
      const creatures = this._spawnWildlife(maxWildlifeDepth, wildlifeSeafloor);
      seekDiverToStep(
        s,
        spec.stepIndex,
        { viewportWidth: this.renderer.width, pxPerMeter: this.pxPerMeter, rng: Math.random },
        this.simRuntime,
        { creatures }
      );
      s.popups = [];
      s.activeSpotlight = null;
      this.simRuntime.pendingSpotlight = null;
      this.dom.screensaverPillTitle.textContent = getDiverSpec(clipId).shortLabel;
    } else {
      const spec = SCREENSAVER_CLIPS[clipId];
      this.screensaverClipDurationSec = spec.durationSec;
      const anchorX = Math.max(260, this.renderer.width * 0.56);
      const creatures = this._spawnEpisodeWildlife(clipId, anchorX);
      seekEpisodeToSec(
        this.state,
        clipId,
        spec.startSec,
        { viewportWidth: this.renderer.width, pxPerMeter: this.pxPerMeter, rng: Math.random },
        this.simRuntime,
        { xray: spec.xray, creatures }
      );
      this.dom.screensaverPillTitle.textContent = EPISODE_CATALOG[clipId].shortTitle;
    }

    this.dom.btnScreensaverOpen.setAttribute('aria-label', `Open ${this.dom.screensaverPillTitle.textContent ?? ''}`);
    this._measureScreensaverPillRect();
    this.renderer.setHudLayout({
      topInset: 12,
      bottomInset: 12,
      obstacles: this.screensaverPillRect ? [this.screensaverPillRect] : [],
      viewportW: this.renderer.width,
      viewportH: this.renderer.height,
    });
    this._revealScreensaverPill();
    this._markDirty(true);
  }

  private _stepScreensaver(rawDt: number): void {
    this.screensaverClipElapsedSec += rawDt;
    if (
      this.screensaverFadePhase === 'none' &&
      this.screensaverClipElapsedSec >= this.screensaverClipDurationSec - 0.3
    ) {
      this.screensaverFadePhase = 'out';
      this.screensaverFadeSec = 0;
      this.dom.screensaverCrossfade.classList.add('active');
      this.audio.setDucking(true);
    } else if (this.screensaverFadePhase === 'out') {
      this.screensaverFadeSec += rawDt;
      if (this.screensaverFadeSec >= 0.3) {
        this._loadNextScreensaverClip();
        this.screensaverFadePhase = 'in';
        this.screensaverFadeSec = 0;
        this.dom.screensaverCrossfade.classList.remove('active');
        this.audio.setDucking(false);
      }
    } else if (this.screensaverFadePhase === 'in') {
      this.screensaverFadeSec += rawDt;
      if (this.screensaverFadeSec >= 0.3) {
        this.screensaverFadePhase = 'none';
      }
    }
  }

  private _stopScreensaver(reason: 'popstate' | 'open_episode' | 'exit'): void {
    if (!this.screensaverActive) return;
    this._closeReelPrompt(false);
    this.screensaverActive = false;
    this.voiceDock.syncVisibility();
    // A later session must never show or open this session's clip before its own first clip loads.
    this.screensaverCurrentClip = null;
    this.screensaverStartToken += 1;
    this._clearScreensaverPillTimer();
    this.dom.screensaverCrossfade.classList.remove('active');
    this.dom.screensaverPill.classList.add('hidden');
    this.dom.screensaverPill.classList.remove('is-faded');
    this.dom.appRoot.classList.remove('screensaver-active');
    this.screensaverPillRect = null;
    this.audio.setDucking(false);
    this.audio.setBedMuted(true);

    this.state.xrayMode = this.screensaverSavedXray;
    this._syncXrayButton();
    this._setSpeed(this.screensaverSavedSpeed, false);

    if (this.screensaverOwnsFullscreen) {
      this.screensaverOwnsFullscreen = false;
      if (document.fullscreenElement && typeof document.exitFullscreen === 'function') {
        void document.exitFullscreen().catch(() => undefined);
      }
    }

    // Not `_returnToLandingHome()`: that zooms the Atlas to World View and pushes a history entry (D8, D15).
    this._resetToLandingState();
    if (reason === 'exit' && this.screensaverSavedAtlasView === 'list') {
      this.atlas.setViewMode('list');
    }
    this._resetScreensaverIdleTimer();
  }

  private _exitScreensaverViaHistory(): void {
    if (!this.screensaverActive) return;
    if (new URLSearchParams(window.location.search).has('reel')) {
      window.history.back();
    } else {
      this._stopScreensaver('exit');
    }
  }

  private _openActiveScreensaverEpisode(clipOverride: ScreensaverClipId | null = null): void {
    const clipId = clipOverride ?? this.screensaverCurrentClip;
    if (!clipId) {
      this._exitScreensaverViaHistory();
      return;
    }
    this._stopScreensaver('open_episode');
    this._closeExperienceModals();
    this.audio.init();
    this.audio.setBedMuted(false);
    this.started = true;
    if (isScreensaverDiver(clipId)) {
      const mode = SCREENSAVER_DIVER_CLIPS[clipId].mode;
      const diverUrl = serializeAppRoute({
        kind: 'diver',
        diver: clipId,
        mode,
        guideTab: null,
        xray: null,
        chapter: null,
      });
      window.history.replaceState(null, '', diverUrl);
      this.selectedDiver = clipId;
      this.selectedMode = mode;
      this._applyDiverUI(clipId);
      this.startNewTrip(mode);
    } else {
      const epUrl = serializeAppRoute({
        kind: 'episode',
        episode: clipId,
        guideTab: null,
        xray: null,
        chapter: null,
      });
      window.history.replaceState(null, '', epUrl);
      this._startEpisodeTrip(clipId, false);
    }
  }

}

window.addEventListener('DOMContentLoaded', () => {
  new DeepForagersApp();
});
