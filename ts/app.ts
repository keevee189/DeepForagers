/**
 * @fileoverview Main browser controller and simulation loop for Living Ocean Atlas.
 * Owns the central `SimulationState`, DOM/HUD bindings, interactive click-trail hit testing,
 * Polar Field Guide, Gemini Sidekick streaming drawer, Rare Ocean Episodes, and the dive phase
 * state machine:
 *   IDLE -> BREACHING -> BREATHING -> FLUKING -> DESCENDING -> (FORAGING -> HUNTING <-> REPOSITIONING | SLEEPING) -> ASCENDING -> SURFACING -> COMPLETE.
 */

import {
  PREY_CATALOG,
  adaptXrayHint,
  computeForagingDuration,
  computeHeroInspectTargetZoom,
  isInspectHeroTarget,
  isTouchOnlyScreen,
  sameInspectHeroGroup,
  shouldHoldInspectAfterCard,
  computeHuntDuration,
  stepHeroInspectZoom,
  pickRandomTrip,
} from './data.js';
import { DIVER_ORDER, DIVER_SPECS, getDiverSpec } from './divers.js';
import { ChatHistoryStore } from './chatHistoryStore.js';
import { KameChallengeHud } from './ui/kameChallengeHud.js';
import { initPassportAndQuizWiring, type PassportWiringHandle } from './ui/passportWiring.js';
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
  stepGeoGlobeTransition,
  type GeoGlobeState,
} from './geoMap.js';
import { iconHtml, kameIconSvg } from './icons.js';
import { OceanRenderer, hitTestScene } from './renderer.js';
import { fetchChatHealth } from './chatClient.js';
import {
  buildSystemInstruction,
  type ChatScreenshot,
} from './chatContext.js';
import { shouldReloadForBuildVersion } from './pwa.js';
import { announceEpisodeChapter, type ChapterStoryHost } from './ui/episodeChapterStory.js';
import {
  buildChatSnapshot, buildCreatureFactData, buildLiveSceneFactData, buildPreyFactData,
  buildStoryLogFactData, resolveSubjectFactData, type FactPopupData,
} from './ui/sceneText.js';
import { VoiceDockController } from './voiceDock.js';
import {
  coerceHeroRouteMode,
  parseAppRoute,
  type AppRoute,
  type HeroRouteMode,
} from './routing.js';
import { ensureEpisodeChunk } from './render/episodes.js';
import {
  SCREENSAVER_CLIPS,
  SCREENSAVER_DIVER_CLIPS,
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
  BASE_PX_PER_METER, episodeAnchorX, seekEpisodeToChapter,
  seekEpisodeToSec,
  stepSimulation,
  stepSpotlight,
  type SimEvent,
  type SimRuntime,
} from './simEngine.js';
import {
  SOUND_CUES,
  diverHabitat,
  episodeHabitat,
  episodeOpeningCue,
} from './soundscape.js';
import { ClickTrailBuffer, type ClickTrailEntry } from './hitHistory.js';
import {
  ExpeditionAtlasController,
  type AtlasViewMode,
  HudController,
  HudLayoutObserver,
  OverlaysController,
  type DomRefs,
} from './ui/controllers.js';
import { bindAppEvents, heroInspectPoint, type BindingsHost } from './app/bindings.js';
import { createHudPanelsState, engageHudPanel, isHudShrinkViewport, launchHudPanelsDom, resetHudPanelsOnAtlas, setHudPanelHover, stepHudPanelsDom, syncHudPanelClasses, toggleHudPanelDom } from './ui/hudPanels.js';
import { cacheDOM, requireElement } from './app/domCache.js';
import { ScenePanels } from './ui/scenePanels.js';
import { showCompleteModal, type CompleteModalHost } from './app/completeModal.js';
import { spawnEpisodeWildlife, spawnWildlife, type WildlifeHost } from './app/wildlife.js';
import {
  applyRoute,
  clearBrandCompleteGlow,
  closeExperienceModals,
  dismissAutoplayUnlockPill,
  launchExperience, showAppToast,
  resetToLandingState,
  returnToLandingHome,
  shareCurrentEpisode,
  showAutoplayUnlockPill,
  syncBrandToggleState,
  syncLiveRouteUrl,
  syncUrl,
  unlockAutoplayIfArmed,
  type RoutingHost,
} from './app/routing.js';
import {
  applyDiverUI, applyLiveCaptionsEnabled,
  applyNarratorEnabled,
  applyStoryPanel,
  applySoundEnabled,
  initSavedSettings, syncStoryPanelToScreen, applyKameChallengesEnabled,
  isCompleteOpen,
  isSettingsOpen,
  isShortcutsOpen,
  persistUserSettings,
  setCinemaMode,
  setCompleteOpen,
  setProfileDropdownOpen,
  setSettingsOpen,
  setShortcutsOpen,
  setSpeed,
  syncProfileLabels,
  syncSettingsBadge,
  syncShortcutsContext,
  syncTopSwitcher,
  syncXrayButton,
  type SettingsHost,
} from './app/settings.js';
import {
  closeReelPrompt,
  cycleReelPromptFocus,
  exitScreensaverViaHistory,
  openActiveScreensaverEpisode,
  openReelPrompt,
  restartReelPromptTimer,
  startScreensaver,
  stepScreensaver,
  stopScreensaver,
  type ScreensaverHost,
} from './app/screensaver.js';
import { createQuickTourModalController, type QuickTourModalController } from './ui/quickTourModal.js';
import type {
  CreatureInstance,
  DiveMode,
  EpisodeFeatureId,
  DiverSpecies,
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
  private screensaverSavedAtlasView: AtlasViewMode = 'atlas';
  private screensaverSavedSpeed: 0.5 | 1 | 1.5 | 2 = 1;
  private screensaverSavedXray = true;
  private screensaverStartToken = 0;
  private readonly quickTour: QuickTourModalController;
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
  private hudDirty = true; private readonly scenePanels: ScenePanels;
  private speedMultiplier = 1;
  private readonly speeds: readonly number[] = [0.5, 1, 1.5, 2];
  private speedIdx = 1;
  private readonly pxPerMeter = BASE_PX_PER_METER;
  private lastFrame: number;

  private readonly state: SimulationState;
  private readonly hud: HudController;
  private readonly overlays: OverlaysController;
  private readonly kameChallengeHud: KameChallengeHud;
  private readonly passportWiring: PassportWiringHandle;
  private readonly chatHistory = new ChatHistoryStore();
  private readonly atlas: ExpeditionAtlasController;
  private readonly voiceDock: VoiceDockController;
  private readonly geoGlobe: GeoGlobeState = createGeoGlobeState();
  private readonly globeCtx: CanvasRenderingContext2D | null;
  private readonly reducedMotionQuery: MediaQueryList;
  private lastGlobePlace = '';
  private lastGlobeCoords = '';
  private lastGlobeZoomText = '';
  private lastGlobeLanded: boolean | null = null;
  private hudPanels = createHudPanelsState();
  /** Timestamp (`performance.now()`) until which subsequent `Escape` events are ignored while a prior dismiss settles. */
  private escLockUntilMs = 0;
  private readonly preserveTestQuery =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('test') === 'true';
  private readonly preserveMockVoice =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('mockVoice') : null;
  private autoplayUnlockArmed = false;
  private testClockTick: ((nowMs: number) => void) | null = null;
  private rafWindowStartMs = 0;
  private rafLastPublishMs = 0;
  private rafTotalMs = 0;
  private rafSmoothMs = 0;
  private rafMaxMs = 0;
  private rafSamples = 0;

  /** Guards against re-entrant `pushState`/`replaceState` calls while applying a URL route. */
  private isApplyingRoute = false;
  private readonly carouselSnapshotCache = new Map<string, HTMLCanvasElement>();
  private carouselOffscreenRenderer: OceanRenderer | null = null;
  private carouselOffscreenCanvas: HTMLCanvasElement | null = null;
  private activeCarouselKey: string | null = null;
  private screensaverHostObj: ScreensaverHost | null = null;
  private settingsHostObj: SettingsHost | null = null;
  private routingHostObj: RoutingHost | null = null;
  private bindingsHostObj: BindingsHost | null = null;
  private wildlifeHostObj: WildlifeHost | null = null;
  private completeModalHostObj: CompleteModalHost | null = null;

  /** Initializes the renderer, audio, narrator, default simulation state, and DOM bindings. */
  constructor() {
    this.canvas = requireElement<HTMLCanvasElement>('ocean-canvas');
    this.renderer = new OceanRenderer(this.canvas);
    this.scenePanels = new ScenePanels(this.canvas, () => this._markDirty(true));
    this.renderer.setOnEpisodeChunkLoaded(() => this._markDirty(false));
    this.audio = new OceanAudio();
    this.narrator = new DocumentaryNarrator({
      getAudioContext: () => this.audio.getContext(),
      onSpeakingChange: (speaking) => {
        this.audio.setDucking(speaking);
        if (this.dom?.narratorWave) this.dom.narratorWave.classList.toggle('hidden', !speaking);
      },
      onCaptionChange: (caption) => { this.hud?.setNarrationCaption(caption, this.narrator.captionProgress); },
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
      popups: [], animalNames: [], highlightedSpecies: new Set(), animalNameCooldownSec: 0,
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
    this.kameChallengeHud = new KameChallengeHud({
      isEnabled: () => this._settingsHost().kameChallengesEnabled !== false,
      canAskKame: () => this.geminiEnabled && navigator.onLine,
      isPaused: () => this.paused,
      setPaused: (paused) => this._setPaused(paused),
      chime: () => this.audio.playChime(0.022),
      toast: (message) => showAppToast(this.dom, message),
    });
    this.dom.settingsPopover.querySelector('#btn-kame-challenges')!.addEventListener('click', () => {
      const settings = this._settingsHost();
      const enabled = settings.kameChallengesEnabled === false;
      applyKameChallengesEnabled(settings, enabled);
      if (!enabled) this.kameChallengeHud.clear();
    });
    this.overlays = new OverlaysController(this.dom, {
      getState: () => this.state,
      renderEntityPortrait: (canvas, target) => this.renderer.renderEntityPortrait(canvas, target),
      resolveSubjectFactData: (subjectName) => this._resolveSubjectFactData(subjectName),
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
        if (!shouldHoldInspectAfterCard(isTouchOnlyScreen(), this.heroInspectLatched, this.state.xrayMode, this.paused)) {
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
      getExperienceKey: () => (this.state.episode ? `episode:${this.state.episode.kind}` : `diver:${this.state.diver}`),
      chatHistory: this.chatHistory,
      onKameQuestionSent: () => this.kameChallengeHud.complete('question'),
      onGeminiDrawerClosed: () => this.passportWiring.quizModal.resumeFromKameDrawer(),
    });
    this.passportWiring = initPassportAndQuizWiring({
      overlays: this.overlays, getKameStage: () => this.hud.getKameStage(), isGeminiEnabled: () => this.geminiEnabled,
      isStarted: () => this.started, isPaused: () => this.paused, setPaused: (f) => this._setPaused(f),
      getActiveExperienceId: () => (this.state.episode ? this.state.episode.kind : this.state.diver),
      getExperienceKey: () => (this.state.episode ? `episode:${this.state.episode.kind}` : `diver:${this.state.diver}`),
      setCompleteOpen: (o) => this._setCompleteOpen(o), returnToLandingHome: () => this._returnToLandingHome(),
      launchExperience: (id, resumeChallenge) => (DIVER_ORDER as readonly string[]).includes(id) ? this._launchExperience({ kind: 'diver', diver: id as keyof typeof DIVER_SPECS, mode: 'typical' }, resumeChallenge) : this._launchExperience({ kind: 'episode', episode: id as keyof typeof EPISODE_CATALOG }, resumeChallenge),
      kameChallengesEnabled: () => this._settingsHost().kameChallengesEnabled !== false,
      saveQuizPair: async (p) => { await this.chatHistory.savePair({ ...p, mode: 'text' }); },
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
      onClusterChange: () => this._syncUrl('push'),
      isReducedMotion: () => this.reducedMotionQuery.matches,
      renderCarouselVisual: (canvas, item) => this._renderCarouselSnapshot(canvas, item),
    });
    this.voiceDock = new VoiceDockController(
      {
        storyCard: this.dom.storyCard,
        storyIcon: this.dom.storyIcon,
        storyBody: this.dom.storyBody,
        storyVoiceLimitMsg: requireElement<HTMLElement>('story-voice-limit-msg'),
        voiceOffCard: requireElement('voice-off-card'),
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
        geminiChatInput: this.dom.geminiChatInput,
        btnGeminiSend: this.dom.btnGeminiSend,
        geminiVoiceStatus: this.dom.geminiVoiceStatus,
        geminiVoiceBars: requireElement<HTMLElement>('gemini-voice-bars'),
        geminiVoiceQuestion: requireElement('gemini-voice-question'),
        geminiVoiceAnswer: requireElement('gemini-voice-answer'),
        geminiVoiceQuota: requireElement<HTMLElement>('gemini-voice-quota'),
        btnSettingsVoice: requireElement<HTMLButtonElement>('btn-settings-voice'),
        settingsVoiceGate: requireElement('settings-voice-gate'),
        settingsVoiceChallenge: requireElement('settings-voice-challenge'),
        settingsVoiceAnswer: requireElement<HTMLInputElement>('settings-voice-answer'),
        settingsVoiceConsent: requireElement<HTMLInputElement>('settings-voice-consent'),
        btnUnlockVoice: requireElement<HTMLButtonElement>('btn-unlock-voice'),
        settingsVoiceError: requireElement('settings-voice-error'),
        settingsVoiceLimitRow: requireElement('settings-voice-limit-row'),
        settingsVoiceLimitSelect: requireElement<HTMLSelectElement>('settings-voice-limit-select'),
        settingsVoiceLanguageRow: requireElement<HTMLElement>('settings-voice-language-row'),
        settingsVoiceLanguageSelect: requireElement<HTMLSelectElement>('settings-voice-language-select'),
      },
      {
        getSystemInstruction: (mode) => {
          const factData =
            mode === 'fact' || mode === 'chat'
              ? (this.overlays.getActiveFactData() ?? buildLiveSceneFactData(this.state))
              : buildLiveSceneFactData(this.state);
          const snapshot = buildChatSnapshot(this.state, factData);
          return buildSystemInstruction(snapshot, this.hud.getFullStoryLog());
        },
        getChapterKey: () => {
          const ep = this.state.episode;
          return ep ? `episode:${ep.kind}` : `diver:${this.state.diver}`;
        },
        isDiveStarted: () => this.started && this.dom.welcomeOverlay.classList.contains('hidden'),
        isScreensaverActive: () => this.screensaverActive,
        isStoryPanelOff: () => this.dom.appRoot.classList.contains('story-panel-off'),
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
          this.kameChallengeHud.complete('question');
          this.hud.appendVoiceQaToStoryLog(question, answer);
          const cleanQ = question.trim();
          const cleanA = answer.trim();
          if (cleanA) {
            const ep = this.state.episode;
            const experienceKey = ep ? `episode:${ep.kind}` : `diver:${this.state.diver}`;
            const subjectName = ep
              ? EPISODE_CATALOG[ep.kind].featureFact.name
              : getDiverSpec(this.state.diver).chatLabel;
            void this.chatHistory.savePair({
              experienceKey,
              question: cleanQ || 'Voice question',
              answer: cleanA,
              mode: 'voice',
              subjectName,
            });
          }
        },
        onRecordChatQa: (mode, question, answer) => {
          this.kameChallengeHud.complete('question');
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
        onOpenFactDrawerForVoice: () => {
          if (!this.overlays.isGeminiOpen()) {
            this.overlays.openGeminiDrawer(undefined);
          }
        },
        onLiveVoiceTurnUpdate: (state) => {
          this.overlays.updateLiveVoiceTurn(state);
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
        this.renderer.setHudLayout({
          topInset: 12,
          bottomInset: 12,
          obstacles: [],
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
    this.quickTour = createQuickTourModalController({
      root: this.dom.quickTourModal,
      onLaunchHighlights: () => {
        if (this.screensaverActive) return;
        if (this.started) this._resetToLandingState();
        startScreensaver(this._screensaverHost());
      },
    });
    this._syncUrl('replace');
    this.quickTour.scheduleAutoOpen(() => !this.started && !this.screensaverActive && !this.dom.welcomeOverlay.classList.contains('hidden'));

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

      const env = { viewportWidth: 960, viewportHeight: 588, pxPerMeter: 4.5, rng };
      const runtime = createSimRuntime(0, rng);

      if (item.kind === 'episode') {
        const clip = SCREENSAVER_CLIPS[item.episodeId];
        const snapState = createEpisodeTripState(item.episodeId, 'whale', {
          viewportWidth: 960, viewportHeight: 588,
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
    return cacheDOM();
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
    this.dom.quickTourIcon.innerHTML = iconHtml('compass');
    this.dom.atlasQuickTourIcon.innerHTML = iconHtml('compass');
    this.dom.shortcutsIcon.innerHTML = iconHtml('keyboard');
    this.dom.installIcon.innerHTML = iconHtml('download');
    this.dom.guideIcon.innerHTML = iconHtml('bookOpen');
    this.dom.shareEpisodeIcon.innerHTML = iconHtml('share2');
    this.dom.autoplayUnlockIcon.innerHTML = iconHtml('volume2');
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
        this.dom.btnFactKame.classList.add('hidden');
      }
      this.voiceDock.syncVisibility();
      return;
    }

    void fetchChatHealth().then((health) => {
      this.geminiEnabled = health.ok && health.geminiEnabled;
      this.kameChallengeHud.syncAvailability();
      this._syncKameStoryButton();
      if (this.overlays.isFactOpen() && !this.dom.geminiDrawer.classList.contains('hidden')) {
        // Keep Kame hidden while peeked from chat.
      } else if (this.overlays.isFactOpen()) {
        this.dom.btnFactKame.classList.toggle('hidden', !this.geminiEnabled);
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

  private _bindingsHost(): BindingsHost {
    if (this.bindingsHostObj) return this.bindingsHostObj;
    const self = this;
    const ss = this._screensaverHost();
    const st = this._settingsHost();
    this.bindingsHostObj = {
      dom: this.dom,
      canvas: this.canvas,
      renderer: this.renderer, simRuntime: this.simRuntime,
      audio: this.audio,
      narrator: this.narrator,
      hud: this.hud,
      overlays: this.overlays,
      atlas: this.atlas,
      passportWiring: this.passportWiring,
      voiceDock: this.voiceDock,
      geoGlobe: this.geoGlobe,
      reducedMotionQuery: this.reducedMotionQuery,
      clickTrail: this.clickTrail,
      speeds: this.speeds,
      get state() { return self.state; },
      get screensaverActive() { return self.screensaverActive; },
      get screensaverFadePhase() { return self.screensaverFadePhase; },
      get screensaverSavedAtlasView() { return self.screensaverSavedAtlasView; },
      get reelPromptOpen() { return self.reelPromptOpen; },
      get reelPromptOpenedMs() { return self.reelPromptOpenedMs; },
      get reelPromptClip() { return self.reelPromptClip; },
      get cinemaMode() { return self.cinemaMode; },
      get started() { return self.started; },
      get paused() { return self.paused; },
      get speedIdx() { return self.speedIdx; },
      get geminiEnabled() { return self.geminiEnabled; },
      get escLockUntilMs() { return self.escLockUntilMs; }, set escLockUntilMs(v) { self.escLockUntilMs = v; },
      get selectedMode() { return self.selectedMode; }, set selectedMode(v) { self.selectedMode = v; },
      get pausedByHeroHover() { return self.pausedByHeroHover; }, set pausedByHeroHover(v) { self.pausedByHeroHover = v; },
      get heroInspectLatched() { return self.heroInspectLatched; }, set heroInspectLatched(v) { self.heroInspectLatched = v; },
      get screensaverOwnsFullscreen() { return self.screensaverOwnsFullscreen; }, set screensaverOwnsFullscreen(v) { self.screensaverOwnsFullscreen = v; },
      get lastHeroHoverMs() { return self.lastHeroHoverMs; }, set lastHeroHoverMs(v) { self.lastHeroHoverMs = v; },
      get lastHeroHoverPt() { return self.lastHeroHoverPt; }, set lastHeroHoverPt(v) { self.lastHeroHoverPt = v; },
      syncGlobeCanvasSize: () => this._syncGlobeCanvasSize(),
      syncGlobeDom: (settled) => this._syncGlobeDom(settled),
      syncHudPanelsViewport: () => syncHudPanelClasses(this.dom.appRoot, this.hudPanels, isHudShrinkViewport(window.innerWidth, window.innerHeight)),
      shrinkScenePanel: () => this.scenePanels.shrink(), syncStoryPanelToScreen: () => syncStoryPanelToScreen(st),
      setHudPanelHover: (p, h) => { this.hudPanels = setHudPanelHover(this.hudPanels, p, h); },
      engageHudPanel: (p) => { this.hudPanels = engageHudPanel(this.hudPanels, p); },
      toggleHudPanel: (p) => { this.hudPanels = toggleHudPanelDom(this.dom.appRoot, this.hudPanels, p); },
      markDirty: (hud) => this._markDirty(hud),
      setProfileDropdownOpen: (open) => setProfileDropdownOpen(st, open),
      syncProfileLabels: () => this._syncProfileLabels(),
      startNewTrip: (mode) => this.startNewTrip(mode),
      replayCurrentExperience: () => this._replayCurrentExperience(),
      buildStoryLogFactData: () => buildStoryLogFactData(this.state, this.tripNumber),
      onStoryLogOpened: () => this.kameChallengeHud.complete('story'),
      onXrayToggled: () => this.kameChallengeHud.complete('xray'),
      isSettingsOpen: () => this._isSettingsOpen(),
      setSettingsOpen: (open, opts) => this._setSettingsOpen(open, opts),
      isShortcutsOpen: () => this._isShortcutsOpen(),
      setShortcutsOpen: (open) => this._setShortcutsOpen(open),
      returnToLandingHome: () => this._returnToLandingHome(),
      isCompleteOpen: () => this._isCompleteOpen(),
      closeExperienceModals: () => this._closeExperienceModals(),
      setPaused: (flag) => this._setPaused(flag),
      setSpeed: (speed, persist) => this._setSpeed(speed, persist),
      syncXrayButton: () => this._syncXrayButton(),
      persistUserSettings: () => persistUserSettings(st),
      get liveCaptions() { return st.liveCaptions; },
      applySoundEnabled: (en, p) => applySoundEnabled(st, en, p),
      applyNarratorEnabled: (en, p) => applyNarratorEnabled(st, en, p),
      applyLiveCaptionsEnabled: (en, p) => applyLiveCaptionsEnabled(st, en, p),
      toggleStoryPanel: () => applyStoryPanel(st, !st.storyPanel, true),
      setCinemaMode: (en) => this._setCinemaMode(en),
      syncShortcutsContext: () => syncShortcutsContext(st),
      seekExperienceStep: (idx) => this._seekExperienceStep(idx),
      syncUrl: (mode) => this._syncUrl(mode),
      syncLiveRouteUrl: () => this._syncLiveRouteUrl(),
      shareCurrentEpisode: () => this._shareCurrentEpisode(),
      unlockAutoplayIfArmed: () => this._unlockAutoplayIfArmed(),
      startScreensaver: () => startScreensaver(ss),
      stopScreensaver: (reason) => stopScreensaver(ss, reason),
      applyRoute: (route, init) => this._applyRoute(route, init),
      openActiveScreensaverEpisode: (clip) => openActiveScreensaverEpisode(ss, clip),
      openQuickTour: (triggerEl) => this.quickTour.open({ triggerEl }),
      isQuickTourOpen: () => this.quickTour.isOpen(),
      openReelPrompt: () => openReelPrompt(ss),
      closeReelPrompt: (resume) => closeReelPrompt(ss, resume),
      cycleReelPromptFocus: (back) => cycleReelPromptFocus(ss, back),
      exitScreensaverViaHistory: () => exitScreensaverViaHistory(ss),
      restartReelPromptTimer: () => restartReelPromptTimer(ss),
      hitTestCanvas: (cx, cy) => this._hitTestCanvas(cx, cy),
      handleCanvasClick: (cx, cy) => this._handleCanvasClick(cx, cy),
      registerTestClockTick: (tick) => { this.testClockTick = tick; },
      cycleEpisode: (delta) => this._cycleEpisode(delta),
      cycleDiver: (delta) => this._cycleDiver(delta),
    };
    return this.bindingsHostObj;
  }

  /** Wires all button clicks, canvas hover/click handlers, Gemini drawer forms, and global keyboard shortcuts. */
  private _bindEvents(): void {
    bindAppEvents(this._bindingsHost());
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
    this.narrator.resetTrip(); this.hud.clearNarrationCaption();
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
    const previousStep = ep?.chapter ?? getDiverPhaseStepIndex(this.state.phase);
    let events: SimEvent[];
    if (ep) {
      const creatures = this._spawnEpisodeWildlife(ep.kind, episodeAnchorX(this.renderer.width, ep.kind));
      events = seekEpisodeToChapter(
        this.state,
        stepIndex,
        { viewportWidth: this.renderer.width, viewportHeight: this.renderer.height, pxPerMeter: this.pxPerMeter },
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
        { viewportWidth: this.renderer.width, viewportHeight: this.renderer.height, pxPerMeter: this.pxPerMeter },
        this.simRuntime,
        { creatures }
      );
    }

    this._handleSimEvents(events);
    if (!this.isApplyingRoute && stepIndex !== previousStep) this.kameChallengeHud.complete('chapter');
    this.hud.syncMissionHUD(this.state, this.tripNumber);
    this.hud.updateHUD(this.state, this.started);
    this._syncLiveRouteUrl();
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

  private _settingsHost(): SettingsHost {
    if (this.settingsHostObj) return this.settingsHostObj;
    const self = this;
    this.settingsHostObj = {
      dom: this.dom,
      audio: this.audio,
      narrator: this.narrator,
      renderer: this.renderer,
      get state() { return self.state; },
      speeds: this.speeds,
      storyPanel: false, liveCaptions: true,
      onStoryPanelChange: () => { this.hud.syncStoryPanel(); this.voiceDock.syncStoryPanel(); },
      onLiveCaptionsChange: () => { this.hud?.setLiveCaptionsEnabled(this._settingsHost().liveCaptions); },
      onFastForwardChange: (on) => { this.hud?.setFastForward(on); },
      get paused() { return self.paused; },
      get selectedDiver() { return self.selectedDiver; },
      get selectedMode() { return self.selectedMode; },
      get cinemaMode() { return self.cinemaMode; }, set cinemaMode(v) { self.cinemaMode = v; },
      get speedIdx() { return self.speedIdx; }, set speedIdx(v) { self.speedIdx = v; },
      get speedMultiplier() { return self.speedMultiplier; }, set speedMultiplier(v) { self.speedMultiplier = v; },
      syncLiveRouteUrl: () => this._syncLiveRouteUrl(),
      markDirty: (hud) => this._markDirty(hud),
    };
    return this.settingsHostObj;
  }

  private _isSettingsOpen(): boolean { return isSettingsOpen(this._settingsHost()); }
  private _isShortcutsOpen(): boolean { return isShortcutsOpen(this._settingsHost()); }
  private _isCompleteOpen(): boolean { return isCompleteOpen(this._settingsHost()); }
  private _setCompleteOpen(open: boolean): void { setCompleteOpen(this._settingsHost(), open); }
  private _setSettingsOpen(open: boolean, options?: { focusFirst?: boolean; restoreFocus?: boolean }): void { setSettingsOpen(this._settingsHost(), open, options); }
  private _initSavedSettings(): void { initSavedSettings(this._settingsHost()); }
  private _syncSettingsBadge(): void { syncSettingsBadge(this._settingsHost()); }
  private _setSpeed(speed: number, persist = true): void { setSpeed(this._settingsHost(), speed, persist); }
  private _setShortcutsOpen(open: boolean): void { setShortcutsOpen(this._settingsHost(), open); }
  private _setCinemaMode(enabled: boolean): void { setCinemaMode(this._settingsHost(), enabled); }
  private _syncProfileLabels(): void { syncProfileLabels(this._settingsHost()); }
  private _syncXrayButton(): void { syncXrayButton(this._settingsHost()); }
  private _syncTopSwitcher(episodeKind: RareEpisodeId | null): void { syncTopSwitcher(this._settingsHost(), episodeKind); }
  private _applyDiverUI(diver: DiverSpecies, episodeId?: RareEpisodeId): void { applyDiverUI(this._settingsHost(), diver, episodeId); }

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

  private _startKameChallenge(id: DiverSpecies | RareEpisodeId, hudOff: boolean, resume: boolean): void {
    if (!this.started) return;
    this.kameChallengeHud.start(id, {
      isCinemaHudOverride: hudOff,
      isTestMode: this.preserveTestQuery,
      isHighlightsMode: this.screensaverActive,
    }, resume);
  }

  /** Resets simulation state, plans a multi-stop foraging bout, sleep dive, or rare episode, and launches the trip. */
  public startNewTrip(mode: DiveMode = 'typical', resumeChallenge = false): void {
    const hudOverride = new URLSearchParams(location.search).get('hud');
    const hudOff = hudOverride === '0' || (hudOverride !== '1' && this.cinemaMode);
    this.kameChallengeHud.clear();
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
      this._startKameChallenge(effectiveMode, hudOff, resumeChallenge);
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
    s.pxPerMeter = this.pxPerMeter;
    this._syncTopSwitcher(null);
    s.diver = diver;
    this._applyDiverUI(diver);
    this._syncGlobeCanvasSize();
    flyGeoGlobeTo(this.geoGlobe, `diver:${diver}`, spec.location, {
      reducedMotion: this.reducedMotionQuery.matches,
    });
    this._syncGlobeDom(isGeoGlobeSettled(this.geoGlobe));
    if (!this.screensaverActive) this.hudPanels = launchHudPanelsDom(this.dom.appRoot, this.hudPanels, `diver:${diver}`, false);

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
    s.popups = []; s.animalNames = []; s.highlightedSpecies = new Set(); s.animalNameCooldownSec = 0; s.animalNameSpotlightCooldownSec = 0;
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
    this._startKameChallenge(diver, hudOff, resumeChallenge);
  }

  /** Initializes a dedicated 4-chapter Rare Ocean Episode using the shared `createEpisodeTripState` factory. */
  private _startEpisodeTrip(episodeId: RareEpisodeId, isSurprise = false): void {
    this._clearBrandCompleteGlow();
    this.clickTrail.clear();
    resetSimRuntime(this.simRuntime, this.tripNumber);
    this.heroInspectLatched = false;
    this.pausedByHeroHover = false;

    const anchorX = episodeAnchorX(this.renderer.width, episodeId);
    const creatures = this._spawnEpisodeWildlife(episodeId, anchorX);
    const fresh = createEpisodeTripState(episodeId, this.selectedDiver, {
      viewportWidth: this.renderer.width, viewportHeight: this.renderer.height,
      pxPerMeter: this.pxPerMeter,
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
    if (!this.screensaverActive) this.hudPanels = launchHudPanelsDom(this.dom.appRoot, this.hudPanels, `episode:${episodeId}`, true);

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
        'Rare discovery!',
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
    return spawnEpisodeWildlife(this._wildlifeHost(), episodeId, anchorX);
  }

  private _wildlifeHost(): WildlifeHost {
    if (this.wildlifeHostObj) return this.wildlifeHostObj;
    const self = this;
    this.wildlifeHostObj = {
      get state() { return self.state; },
      pxPerMeter: this.pxPerMeter,
      get viewportWidth() { return self.renderer.width; },
      allocCreatureUid: () => this.nextCreatureUid++,
    };
    return this.wildlifeHostObj;
  }

  private _chapterStoryHost(): ChapterStoryHost {
    const self = this;
    return {
      get state(): SimulationState {
        return self.state;
      },
      hud: this.hud,
      audio: this.audio,
      narrate: (cueId) => this._narrate(cueId),
      addPopup: (x, depth, text, color) => this._addPopup(x, depth, text, color),
      emitSparkles: (x, depth, color, count) => this._emitSparkles(x, depth, color, count),
    };
  }

  /** Triggers chapter-specific story cards, voiceover narration, SFX, and callout popups for the active episode. */
  private _announceEpisodeChapter(chapter: 0 | 1 | 2 | 3): void {
    announceEpisodeChapter(this._chapterStoryHost(), chapter);
    this._syncLiveRouteUrl();
  }

  /** Spawns region-authentic polar ocean neighbors distributed across the planned dive depth range. */
  private _spawnWildlife(maxDiveDepth: number, seafloorDepth: number | null): CreatureInstance[] {
    return spawnWildlife(this._wildlifeHost(), maxDiveDepth, seafloorDepth);
  }

  /** Spawns a short-lived floating world-space callout badge at `(x, depth)`. */
  private _addPopup(x: number, depth: number, text: string, color = '#38e8ff'): void {
    addPopup(this.state, x, depth, text, color);
  }

  /** Emits celebratory discovery sparkles when clicking a creature or reaching an episode milestone. */
  private _emitSparkles(x: number, depth: number, color = '#5bf5c8', count = 18): void {
    emitSparkles(this.state, this.state.pxPerMeter, x, depth, color, count);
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
      const sy = this.renderer.depthToY(s.prey.depth, s.cameraDepth, this.state.pxPerMeter);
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
      const sy = this.renderer.depthToY(c.depth, s.cameraDepth, this.state.pxPerMeter);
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

  /** Opens the Fact Card for `preyData`, logs it as discovered in the Field Guide, and plays a chime. */
  private _openPreyFact(preyData: PreyItem, anchorX?: number, anchorY?: number): void {
    this.overlays.showFactPopup(buildPreyFactData(preyData, this.state.diver, anchorX, anchorY));
    this.discoveredPrey.add(preyData.id);
    this.overlays.updateSpottedBadge();
    this.audio.playChime();
    this.kameChallengeHud.complete('creature');
  }

  /** Opens the Fact Card for `creature`, flashes sparkles, logs the sighting, and plays a discovery chime. */
  private _openCreatureFact(
    creature: CreatureInstance,
    clickWorldX?: number,
    anchorX?: number,
    anchorY?: number
  ): void {
    const s = this.state;
    creature.flashTimer = 1.0;
    creature.clickRingTimer = 1.0;
    this.discoveredWildlife.add(creature.data.id);
    s.spottedThisTrip.add(creature.data.id);
    this.overlays.updateSpottedBadge();

    const sx = creature.x - s.cameraX;
    const onScreen = sx >= -120 && sx <= this.renderer.width + 120;
    const sparkleX = onScreen || clickWorldX === undefined ? creature.x : clickWorldX;
    this._emitSparkles(sparkleX, creature.depth, '#5bf5c8', 12);

    this.overlays.showFactPopup(buildCreatureFactData(
      creature.data, s.diver, anchorX ?? (onScreen ? sx : undefined),
      anchorY ?? this.renderer.depthToY(creature.depth, s.cameraDepth, this.state.pxPerMeter),
    ));
    this.audio.playChime();
    this.kameChallengeHud.complete('creature');
  }

  /** Resolves a Q&A turn `subjectName` to its live `FactPopupData` in the active experience. */
  private _resolveSubjectFactData(subjectName: string): FactPopupData | undefined {
    return resolveSubjectFactData(this.state, subjectName, {
      width: this.renderer.width,
      height: this.renderer.height,
      depthToY: (depth) => this.renderer.depthToY(depth, this.state.cameraDepth, this.state.pxPerMeter),
    });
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
        this._openPreyFact(trailHit.payload.data, cx, cy);
        return;
      }
      this._openCreatureFact(trailHit.payload.instance, cx + s.cameraX, cx, cy);
      return;
    }

    if (hit.kind === 'prey' && s.prey && s.prey.visible) {
      this._openPreyFact(s.prey.data, cx, cy);
      return;
    }

    if (hit.kind === 'creature') {
      const worldX = cx + s.cameraX;
      let bestCreature: CreatureInstance | null = null;
      let bestDist = Infinity;
      for (const c of s.creatures) {
        if (c.data.id !== hit.creatureId) continue;
        const sy = this.renderer.depthToY(c.depth, s.cameraDepth, this.state.pxPerMeter);
        const dist = Math.hypot(worldX - c.x, cy - sy);
        if (dist < bestDist) {
          bestDist = dist;
          bestCreature = c;
        }
      }
      if (bestCreature) {
        this._openCreatureFact(bestCreature, undefined, cx, cy);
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
        interaction: adaptXrayHint(feat.interaction, isTouchOnlyScreen()),
        portraitTarget: { kind: 'episode_feature', featureId: hit.featureId },
        inspectHero: isInspectHeroTarget(s.episode.kind, hit),
        anchorX: cx,
        anchorY: cy,
      });
      this.audio.playChime();
      this.kameChallengeHud.complete('creature');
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
      anchorX: cx,
      anchorY: cy,
    });
    this.audio.playChime();
    this.kameChallengeHud.complete('creature');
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

  private _recordTestRafSample(now: number, frameMs: number): void {
    if (this.rafWindowStartMs === 0 || now - this.rafWindowStartMs > 10_000) {
      this.rafWindowStartMs = now;
      this.rafLastPublishMs = now;
      this.rafTotalMs = 0;
      this.rafSmoothMs = 0;
      this.rafMaxMs = 0;
      this.rafSamples = 0;
    }
    this.rafTotalMs += frameMs;
    if (frameMs <= 17) {
      this.rafSmoothMs += frameMs;
    }
    if (frameMs > this.rafMaxMs) {
      this.rafMaxMs = frameMs;
    }
    this.rafSamples += 1;
    if (now - this.rafLastPublishMs >= 1000 && this.rafTotalMs > 0) {
      this.rafLastPublishMs = now;
      this.dom.appRoot.dataset.rafSmoothPct = ((this.rafSmoothMs / this.rafTotalMs) * 100).toFixed(1);
      this.dom.appRoot.dataset.rafMaxMs = this.rafMaxMs.toFixed(1);
      this.dom.appRoot.dataset.rafSamples = String(this.rafSamples);
    }
  }

  /** `requestAnimationFrame` driver that advances physics when unpaused and sleeps when paused and settled. */
  private _loop(now: number): void {
    const frameMs = now - this.lastFrame;
    if (this.preserveTestQuery && frameMs > 0 && frameMs < 5000) this._recordTestRafSample(now, frameMs);
    this.testClockTick?.(now);
    const rawDt = Math.min(0.05, frameMs / 1000);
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
    if (Math.abs(nextInspectZoom - prevInspectZoom) > 1e-4) this.renderDirty = true;

    if (this.renderer.isTransitioning(this.state)) this.renderDirty = true;

    if (this.renderDirty) {
      this.renderer.render(this.state);
      this.scenePanels.sync(this.state, this.renderer.width, this.renderer.height, this.started && !this.screensaverActive);
      this.renderDirty = false;
    }
    this.hud.syncCaptionProgress(this.narrator.captionProgress);
    if (this.hudDirty) {
      this.hud.updateHUD(this.state, this.started);
      this.hudDirty = false;
    }
    if (this.started && !this.screensaverActive) {
      const held = this.paused || this.cinemaMode || this.overlays.isGeminiOpen() || this.overlays.isGuideOpen() || this._isSettingsOpen() || this._isShortcutsOpen() || this._isCompleteOpen() || this.quickTour.isOpen() || Boolean(document.querySelector('dialog[open]'));
      this.hudPanels = stepHudPanelsDom(this.dom.appRoot, this.hudPanels, rawDt, held, this.state.episode !== null, this.state.whale.oxygen, this.state.whale.bpm, getDiverSpec(this.state.diver).surfaceBpm, (w) => this.hud.triggerVitalsMiniGlow(w));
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
        this.dom.btnExpandGlobe.setAttribute('aria-label', `Show location: ${loc.name}`);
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
      { viewportWidth: this.renderer.width, viewportHeight: this.renderer.height, pxPerMeter: this.pxPerMeter },
      this.simRuntime
    );
    if (this.screensaverActive) {
      this.state.popups = []; this.state.animalNames = []; this.state.highlightedSpecies = new Set(); this.state.animalNameCooldownSec = 0; this.state.animalNameSpotlightCooldownSec = 0;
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
          this._syncLiveRouteUrl();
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

  private _routingHost(): RoutingHost {
    if (this.routingHostObj) return this.routingHostObj;
    const self = this;
    this.routingHostObj = {
      dom: this.dom,
      canvas: this.canvas,
      renderer: this.renderer,
      audio: this.audio,
      narrator: this.narrator,
      hud: this.hud,
      overlays: this.overlays,
      atlas: this.atlas,
      voiceDock: this.voiceDock,
      geoGlobe: this.geoGlobe,
      simRuntime: this.simRuntime,
      clickTrail: this.clickTrail,
      get state() { return self.state; },
      preserveTestQuery: this.preserveTestQuery,
      preserveMockVoice: this.preserveMockVoice,
      get paused() { return self.paused; }, get speedMultiplier() { return self.speedMultiplier; }, get autoplayUnlockArmed() { return self.autoplayUnlockArmed; }, set autoplayUnlockArmed(v) { self.autoplayUnlockArmed = v; },
      get screensaverActive() { return self.screensaverActive; },
      get cinemaMode() { return self.cinemaMode; },
      get tripNumber() { return self.tripNumber; },
      get completeChimePending() { return self.completeChimePending; }, set completeChimePending(v) { self.completeChimePending = v; },
      get completeChimeQuietSec() { return self.completeChimeQuietSec; }, set completeChimeQuietSec(v) { self.completeChimeQuietSec = v; },
      get episodeBoundaryHoldSec() { return self.episodeBoundaryHoldSec; }, set episodeBoundaryHoldSec(v) { self.episodeBoundaryHoldSec = v; },
      get heroInspectLatched() { return self.heroInspectLatched; }, set heroInspectLatched(v) { self.heroInspectLatched = v; },
      get pausedByHeroHover() { return self.pausedByHeroHover; }, set pausedByHeroHover(v) { self.pausedByHeroHover = v; },
      get storyRevertTimer() { return self.storyRevertTimer; }, set storyRevertTimer(v) { self.storyRevertTimer = v; },
      get lastMainStory() { return self.lastMainStory; }, set lastMainStory(v) { self.lastMainStory = v; },
      get started() { return self.started; },
      set started(v) {
        self.started = v;
        if (!v) self.kameChallengeHud.clear();
      },
      get lastGlobeLanded() { return self.lastGlobeLanded; }, set lastGlobeLanded(v) { self.lastGlobeLanded = v; },
      get lastHeroHoverPt() { return self.lastHeroHoverPt; }, set lastHeroHoverPt(v) { self.lastHeroHoverPt = v; },
      get lastHeroHoverMs() { return self.lastHeroHoverMs; }, set lastHeroHoverMs(v) { self.lastHeroHoverMs = v; },
      get selectedDiver() { return self.selectedDiver; }, set selectedDiver(v) { self.selectedDiver = v; },
      get selectedMode() { return self.selectedMode; }, set selectedMode(v) { self.selectedMode = v; },
      get isApplyingRoute() { return self.isApplyingRoute; }, set isApplyingRoute(v) { self.isApplyingRoute = v; },
      isCompleteOpen: () => this._isCompleteOpen(),
      setCompleteOpen: (open) => this._setCompleteOpen(open),
      setSettingsOpen: (open) => this._setSettingsOpen(open),
      setShortcutsOpen: (open) => this._setShortcutsOpen(open),
      setCinemaMode: (enabled) => this._setCinemaMode(enabled),
      setPaused: (flag) => this._setPaused(flag),
      setSpeed: (sp, p) => this._setSpeed(sp, p),
      syncTopSwitcher: (epKind) => this._syncTopSwitcher(epKind),
      syncProfileLabels: () => this._syncProfileLabels(),
      applyDiverUI: (diver, epId) => this._applyDiverUI(diver, epId),
      syncXrayButton: () => this._syncXrayButton(),
      applySoundEnabled: (en, p) => { applySoundEnabled(this._settingsHost(), en, p); if (!this.audio.enabled && !this.narrator.enabled) this._dismissAutoplayUnlockPill(); },
      applyNarratorEnabled: (en, p) => { applyNarratorEnabled(this._settingsHost(), en, p); if (!this.audio.enabled && !this.narrator.enabled) this._dismissAutoplayUnlockPill(); },
      persistUserSettings: () => persistUserSettings(this._settingsHost()),
      showAutoplayUnlockPill: (needsAudio, needsCommentary) => this._showAutoplayUnlockPill(needsAudio, needsCommentary),
      dismissAutoplayUnlockPill: () => this._dismissAutoplayUnlockPill(),
      seekExperienceStep: (idx) => this._seekExperienceStep(idx),
      spawnEpisodeWildlife: (epId, ax) => this._spawnEpisodeWildlife(epId, ax),
      startNewTrip: (mode, resumeChallenge) => this.startNewTrip(mode, resumeChallenge),
      resetHudPanelsOnAtlas: () => { this.hudPanels = resetHudPanelsOnAtlas(this.hudPanels); syncHudPanelClasses(this.dom.appRoot, this.hudPanels, false); },
      markDirty: (hud) => this._markDirty(hud),
    };
    return this.routingHostObj;
  }

  private _syncBrandToggleState(): void { syncBrandToggleState(this._routingHost()); }
  private _closeExperienceModals(): void { closeExperienceModals(this._routingHost()); }
  private _clearBrandCompleteGlow(): void { clearBrandCompleteGlow(this._routingHost()); }
  private _returnToLandingHome(): void { returnToLandingHome(this._routingHost()); }
  private _resetToLandingState(): void { resetToLandingState(this._routingHost()); }
  private _launchExperience(
    target:
      | { kind: 'diver'; diver: DiverSpecies; mode: HeroRouteMode }
      | { kind: 'episode'; episode: RareEpisodeId },
    resumeChallenge = false,
  ): void {
    launchExperience(this._routingHost(), target, resumeChallenge);
  }
  private _syncUrl(mode: 'push' | 'replace' = 'push'): void { syncUrl(this._routingHost(), mode); }
  private _syncLiveRouteUrl(): void { syncLiveRouteUrl(this._routingHost()); }
  private _applyRoute(route: AppRoute, isInitial: boolean): void { applyRoute(this._routingHost(), route, isInitial); }

  private _showAutoplayUnlockPill(needsAudio: boolean, needsCommentary: boolean): void { showAutoplayUnlockPill(this._routingHost(), needsAudio, needsCommentary); }
  private _dismissAutoplayUnlockPill(): void { dismissAutoplayUnlockPill(this._routingHost()); }
  private _unlockAutoplayIfArmed(): void { unlockAutoplayIfArmed(this._routingHost()); }
  private _shareCurrentEpisode(): void { shareCurrentEpisode(this._routingHost(), () => this.passportWiring.setExplorerMenuOpen(false, true)); }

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
  private _showCompleteModal(): void { showCompleteModal(this._completeModalHost()); }

  private _completeModalHost(): CompleteModalHost {
    if (this.completeModalHostObj) return this.completeModalHostObj;
    const self = this;
    this.completeModalHostObj = {
      dom: this.dom,
      get state() { return self.state; },
      passportWiring: this.passportWiring,
      setCompleteOpen: (open) => this._setCompleteOpen(open),
      syncBrandToggleState: () => this._syncBrandToggleState(),
    };
    return this.completeModalHostObj;
  }

  /** Flags the canvas and optionally HUD DOM for refresh on the next animation frame. */
  private _markDirty(hud = true): void {
    this.renderDirty = true;
    if (hud) this.hudDirty = true;
  }

  // ==================== OCEAN REEL SCREENSAVER ====================

  private _screensaverHost(): ScreensaverHost {
    if (this.screensaverHostObj) return this.screensaverHostObj;
    const self = this;
    this.screensaverHostObj = {
      dom: this.dom,
      canvas: this.canvas,
      renderer: this.renderer,
      audio: this.audio,
      narrator: this.narrator,
      overlays: this.overlays,
      atlas: this.atlas,
      voiceDock: this.voiceDock,
      simRuntime: this.simRuntime,
      get state() { return self.state; },
      pxPerMeter: this.pxPerMeter,
      get speedMultiplier() { return self.speedMultiplier; },
      get screensaverActive() { return self.screensaverActive; }, set screensaverActive(v) { self.screensaverActive = v; },
      get screensaverOwnsFullscreen() { return self.screensaverOwnsFullscreen; }, set screensaverOwnsFullscreen(v) { self.screensaverOwnsFullscreen = v; },
      get screensaverBag() { return self.screensaverBag; }, set screensaverBag(v) { self.screensaverBag = v; },
      get screensaverCurrentClip() { return self.screensaverCurrentClip; }, set screensaverCurrentClip(v) { self.screensaverCurrentClip = v; },
      get screensaverLastBagClip() { return self.screensaverLastBagClip; }, set screensaverLastBagClip(v) { self.screensaverLastBagClip = v; },
      get screensaverClipElapsedSec() { return self.screensaverClipElapsedSec; }, set screensaverClipElapsedSec(v) { self.screensaverClipElapsedSec = v; },
      get screensaverClipDurationSec() { return self.screensaverClipDurationSec; }, set screensaverClipDurationSec(v) { self.screensaverClipDurationSec = v; },
      get screensaverFadePhase() { return self.screensaverFadePhase; }, set screensaverFadePhase(v) { self.screensaverFadePhase = v; },
      get screensaverFadeSec() { return self.screensaverFadeSec; }, set screensaverFadeSec(v) { self.screensaverFadeSec = v; },
      get screensaverSavedAtlasView() { return self.screensaverSavedAtlasView; }, set screensaverSavedAtlasView(v) { self.screensaverSavedAtlasView = v; },
      get screensaverSavedSpeed() { return self.screensaverSavedSpeed; }, set screensaverSavedSpeed(v) { self.screensaverSavedSpeed = v; },
      get screensaverSavedXray() { return self.screensaverSavedXray; }, set screensaverSavedXray(v) { self.screensaverSavedXray = v; },
      get screensaverStartToken() { return self.screensaverStartToken; }, set screensaverStartToken(v) { self.screensaverStartToken = v; },
      get reelPromptOpen() { return self.reelPromptOpen; }, set reelPromptOpen(v) { self.reelPromptOpen = v; },
      get reelPromptClip() { return self.reelPromptClip; }, set reelPromptClip(v) { self.reelPromptClip = v; },
      get reelPromptOpenedMs() { return self.reelPromptOpenedMs; }, set reelPromptOpenedMs(v) { self.reelPromptOpenedMs = v; },
      get reelPromptTimer() { return self.reelPromptTimer; }, set reelPromptTimer(v) { self.reelPromptTimer = v; },
      get started() { return self.started; }, set started(v) { self.started = v; },
      get paused() { return self.paused; }, set paused(v) { self.paused = v; },
      get heroInspectLatched() { return self.heroInspectLatched; }, set heroInspectLatched(v) { self.heroInspectLatched = v; },
      get selectedDiver() { return self.selectedDiver; }, set selectedDiver(v) { self.selectedDiver = v; },
      get selectedMode() { return self.selectedMode; }, set selectedMode(v) { self.selectedMode = v; },
      isSettingsOpen: () => this._isSettingsOpen(),
      isShortcutsOpen: () => this._isShortcutsOpen(),
      closeExperienceModals: () => this._closeExperienceModals(),
      setCinemaMode: (enabled) => this._setCinemaMode(enabled),
      spawnWildlife: (maxDepth, floor) => this._spawnWildlife(maxDepth, floor),
      spawnEpisodeWildlife: (epId, anchorX) => this._spawnEpisodeWildlife(epId, anchorX),
      markDirty: (hud) => this._markDirty(hud),
      syncXrayButton: () => this._syncXrayButton(),
      setSpeed: (speed, persist) => this._setSpeed(speed, persist),
      resetToLandingState: () => this._resetToLandingState(),
      applyDiverUI: (diver, epId) => this._applyDiverUI(diver, epId),
      startNewTrip: (mode) => this.startNewTrip(mode),
      startEpisodeTrip: (epId, isSurprise) => this._startEpisodeTrip(epId, isSurprise),
    };
    return this.screensaverHostObj;
  }

  private _stepScreensaver(rawDt: number): void { stepScreensaver(this._screensaverHost(), rawDt); }
}

window.addEventListener('DOMContentLoaded', () => {
  new DeepForagersApp();
  document.documentElement.dataset.appStarted = '1';
  try { sessionStorage.removeItem('deepforagers.bootReload'); } catch { /* storage blocked */ }
});
