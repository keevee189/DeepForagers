/**
 * @fileoverview Extracted UI controllers for Living Ocean Atlas:
 *   - `HudController`: dirty-checked live telemetry HUD, cached dive-profile polyline, mission card,
 *     chapter progress bar, and 4-step dive phase stepper (avoiding redundant DOM writes at 60 FPS).
 *   - `OverlaysController`: Fact Card, Polar Field Guide (species & adaptation cards), and the
 *     Gemini Sidekick SSE streaming drawer + chunked Web Speech Read Aloud.
 */

import { streamChatQuestion } from '../chatClient.js';
import { recentTurnsForContext } from '../chatHistory.js';
import type { ChatHistoryStore } from '../chatHistoryStore.js';
import {
  buildUnifiedQaCardDom,
  ChatHistoryDrawerHelper,
  findNextDeleteFocusTarget,
  updateQaCardQuestionLabel,
} from './chatHistoryUi.js';
import {
  chatWaterTempText,
  formatStoryEntryMeta,
  formatStoryProgressTelemetry,
  getStarterChips,
  nextStarterChipIndex,
  normalizeGeminiFontSize,
  shouldArchiveStoryBeat,
  splitSpeechChunks,
  tokenizeScienceHighlights,
  type ChatEntitySnapshot,
  type ChatScreenshot,
  type GeminiChatFontSize,
  type StoryLogEntry,
} from '../chatContext.js';
import {
  PREY_CATALOG,
  WILDLIFE_CATALOG,
  WHALE_ADAPTATIONS,
  buildDiveProfilePoints,
  computeSpotlightEnvelope,
  getDiverMaxDepthScaleM,
  isHeroInspectCard,
  preyHunterTag,
} from '../data.js';
import { DIVER_ORDER, DIVER_SPECS, getDiverSpec } from '../divers.js';
import {
  EPISODE_CATALOG,
  computeDiveProgress,
  computeEpisodeProgress,
  formatEpisodeTimestamp,
  getEpisodeChapterStartSec,
  getEpisodeTelemetry,
} from '../episodes.js';
import {
  ATLAS_CLUSTERS,
  NARROW_ATLAS_WIDTH_PX,
  collectAtlasNavTargets,
  computeAtlasClusterLayout,
  computeAtlasPreviewCardPosition,
  atlasMinClearancePx,
  atlasRegionZoom,
  createAtlasCarouselOrder,
  filterAtlasExpeditions,
  findNextAtlasTarget,
  pickCenterAtlasTarget,
  renderExpeditionAtlas,
  tokenizeAtlasQuery,
  type AtlasClusterId,
  type AtlasLayoutResult,
  type AtlasNavDirection,
  type AtlasNavTarget,
  type AtlasPinInput,
  type AtlasPreviewObstacle,
  type AtlasViewport,
} from '../atlasMap.js';
import { formatGeoCoordinates } from '../geoMap.js';
import { buildHudIdentityText } from './hudText.js';
import {
  buildChatSnapshot,
  resolveSceneZoneTheme,
  type FactPopupData,
} from './sceneText.js';
import { appendFormattedChatText, applyFactPopupAnchor } from './chatHistoryUi.js';
import { diverSilhouetteSvg, getKameLifeStage, iconHtml, kameIconSvg, kameVentralIconSvg, type KameLifeStage } from '../icons.js';
import { pickReadAloudVoice } from '../narrator.js';
import type { PortraitTarget } from '../renderer.js';
import { hudLayoutsEqual, isLandscapePhone, type HudLayout, type HudRect } from '../render/hudLayout.js';
import type { DiverSpecies, GuideTab, RareEpisodeId, SimulationState } from '../types.js';

export interface DomRefs {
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
  missionEnvStrip: HTMLElement;
  missionEnvDepth: HTMLElement;
  missionEnvPressure: HTMLElement;
  missionEnvTemp: HTMLElement;
  missionTipText: HTMLElement;
  missionCaughtRow: HTMLElement;
  missionCaughtBadges: HTMLElement;
  expeditionGlobeCard: HTMLElement;
  globeCanvasBtn: HTMLButtonElement;
  expeditionGlobeCanvas: HTMLCanvasElement;
  globePlace: HTMLElement;
  globeCoords: HTMLElement;
  globeZoomPill: HTMLButtonElement;
  btnGlobeReplay: HTMLButtonElement;
  globeTooltipRegion: HTMLElement;
  globeTooltipTitle: HTMLElement;
  globeTooltipScale: HTMLElement;
  globeTooltipWhy: HTMLElement;
  storyCard: HTMLElement;
  storySpotlightBar: HTMLElement;
  storySpotlightFill: HTMLElement;
  storyIcon: HTMLElement;
  storyBody: HTMLElement;
  storyPhase: HTMLElement;
  storyTitle: HTMLElement;
  storyText: HTMLElement;
  btnStoryArchive: HTMLButtonElement;
  storyArchiveIcon: HTMLElement;
  storyArchiveCount: HTMLElement;
  chapterToast?: HTMLButtonElement;
  btnLiveProfileChip?: HTMLButtonElement;
  liveProfileChipLabel?: HTMLElement;
  spottedCount: HTMLElement;
  welcomeOverlay: HTMLElement;
  completeOverlay: HTMLDialogElement;
  completeHero: HTMLElement;
  completeTitle: HTMLElement;
  completeSummary: HTMLElement;
  sumLabel1: HTMLElement;
  sumLabel2: HTMLElement;
  sumLabel3: HTMLElement;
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
  btnFactKame: HTMLButtonElement;
  factKameIcon: HTMLElement;
  geminiDrawer: HTMLElement;
  geminiZoneBar: HTMLElement;
  geminiPortrait: HTMLCanvasElement;
  geminiEyebrowIcon: HTMLElement;
  geminiEyebrowText: HTMLElement;
  geminiEntityName: HTMLElement;
  geminiEntityMeta: HTMLElement;
  geminiStoryProgress: HTMLElement;
  geminiProgressLabel: HTMLElement;
  geminiProgressFill: HTMLElement;
  geminiProgressTelemetry: HTMLElement;
  geminiFactSummary: HTMLElement;
  geminiStarterChips: HTMLElement;
  geminiMessages: HTMLElement;
  geminiVoiceStatus: HTMLElement;
  geminiChatForm: HTMLFormElement;
  geminiChatInput: HTMLInputElement;
  geminiFooter: HTMLElement;
  btnMeetKame: HTMLButtonElement;
  meetKameCard: HTMLElement;
  meetKameAvatar: HTMLElement;
  btnMeetKamePronounce: HTMLButtonElement;
  btnCloseMeetKame: HTMLButtonElement;
  btnGeminiFontToggle: HTMLButtonElement;
  btnExpandGemini: HTMLButtonElement;
  btnCloseGemini: HTMLButtonElement;
  btnGeminiSend: HTMLButtonElement;
  btnGeminiStartOver: HTMLButtonElement;
  btnGeminiStartOverBottom: HTMLButtonElement;
  geminiStartOverConfirm: HTMLElement;
  btnCancelStartOver: HTMLButtonElement;
  btnConfirmStartOver: HTMLButtonElement;
  geminiHistoryBar: HTMLElement;
  geminiHistoryFootnote: HTMLElement;
  geminiOfflineNotice: HTMLElement;
  guideOverlay: HTMLElement;
  guideContent: HTMLElement;
  guideFilters: HTMLElement;
  guideProgressText: HTMLElement;
  guideProgressFill: HTMLElement;
  tabCountPrey: HTMLElement;
  tabCountNeighbors: HTMLElement;
  playPauseIcon: HTMLElement;
  xrayIcon: HTMLElement;
  settingsIcon: HTMLElement;
  settingsDot: HTMLElement;
  soundIcon: HTMLElement;
  narratorIcon: HTMLElement;
  narratorWave: HTMLElement;
  cinemaIcon: HTMLElement;
  shortcutsIcon: HTMLElement;
  installIcon: HTMLElement;
  guideIcon: HTMLElement;
  settingsPopover: HTMLElement;
  shortcutsPopover: HTMLElement;
  shortcutsTitle: HTMLElement;
  shortcutsGridAtlas: HTMLElement;
  shortcutsGridExpedition: HTMLElement;
  stepActionLabel: HTMLElement;
  stepNames: NodeListOf<HTMLElement>;
  phaseSteps: NodeListOf<HTMLElement>;
  stepLines: NodeListOf<HTMLElement>;
  mobLabel1: HTMLElement;
  mobDepth: HTMLElement;
  mobLabel2: HTMLElement;
  mobOxygen: HTMLElement;
  mobLabel3: HTMLElement;
  mobBpm: HTMLElement;
  mobLabel4: HTMLElement;
  mobZone: HTMLElement;
  btnPlayPause: HTMLButtonElement;
  btnXray: HTMLButtonElement;
  btnSettings: HTMLButtonElement;
  btnCloseSettings: HTMLButtonElement;
  speedSegBtns: NodeListOf<HTMLButtonElement>;
  btnSound: HTMLButtonElement;
  btnNarrator: HTMLButtonElement;
  btnCinema: HTMLButtonElement;
  btnExitCinema: HTMLButtonElement;
  btnShortcuts: HTMLButtonElement;
  btnCloseShortcuts: HTMLButtonElement;
  btnAtlasShortcuts: HTMLButtonElement;
  btnInstall: HTMLButtonElement;
  btnGuide: HTMLButtonElement;
  btnCloseGuide: HTMLButtonElement;
  btnCloseComplete: HTMLButtonElement;
  btnCloseFact: HTMLButtonElement;
  liveProfileSwitcher: HTMLElement;
  liveProfileBtns: NodeListOf<HTMLButtonElement>;
  btnLiveReplay: HTMLButtonElement;
  liveReplayIcon: HTMLElement;
  atlasStage: HTMLElement;
  atlasMapWrap: HTMLElement;
  atlasCanvas: HTMLCanvasElement;
  atlasMarkerLayer: HTMLElement;
  atlasPreviewCard: HTMLElement;
  atlasListView: HTMLElement;
  btnAtlasBack: HTMLButtonElement;
  atlasSectorLabel: HTMLElement;
  atlasMapFooter: HTMLElement;
  atlasSearchInput: HTMLInputElement;
  atlasSearchCount: HTMLElement;
  btnAtlasSearchClear: HTMLButtonElement;
  atlasCarousel: HTMLElement;
  atlasCarouselCard: HTMLElement;
  atlasCarouselCanvas: HTMLCanvasElement;
  atlasCarouselKind: HTMLElement;
  atlasCarouselMeta: HTMLElement;
  atlasCarouselTitle: HTMLElement;
  atlasCarouselDesc: HTMLElement;
  atlasCarouselTag: HTMLElement;
  atlasCarouselCta: HTMLElement;
  atlasCarouselCounter: HTMLElement;
  atlasCarouselProgressFill: HTMLElement;
  btnCarouselPrev: HTMLButtonElement;
  btnCarouselNext: HTMLButtonElement;
  btnViewAtlas: HTMLButtonElement;
  btnViewList: HTMLButtonElement;
  btnScreensaver: HTMLButtonElement;
  screensaverCrossfade: HTMLElement;
  screensaverPill: HTMLElement;
  screensaverPillTitle: HTMLElement;
  btnScreensaverOpen: HTMLButtonElement;
  screensaverIdleRow: HTMLElement;
  btnScreensaverIdle: HTMLButtonElement;
  reelPrompt: HTMLElement;
  reelPromptBackdrop: HTMLElement;
  reelPromptClip: HTMLElement;
  reelPromptDiveName: HTMLElement;
  btnReelDive: HTMLButtonElement;
  btnReelKeep: HTMLButtonElement;
  btnReelExit: HTMLButtonElement;
  reelPromptIdle: HTMLElement;
  btnReelPromptIdle: HTMLButtonElement;
}

export type { FactPopupData } from './sceneText.js';

export interface OverlaysHost {
  getState(): SimulationState;
  renderEntityPortrait(canvas: HTMLCanvasElement, target: PortraitTarget): void;
  resolveSubjectFactData?(subjectName: string): FactPopupData | undefined;
  isStarted(): boolean;
  isPaused(): boolean;
  setPaused(flag: boolean): void;
  isPausedByHeroHover(): boolean;
  setPausedByHeroHover(flag: boolean): void;
  isGeminiEnabled(): boolean;
  refreshGeminiAvailability(): void;
  captureSceneScreenshot?(): ChatScreenshot | undefined;
  getDiscoveredPrey(): ReadonlySet<string>;
  getDiscoveredWildlife(): ReadonlySet<string>;
  isHeroInspectLatched(): boolean;
  setHeroInspectLatched(latched: boolean): void;
  /** Touch-only screens: keep the pause and the 2× hero zoom after the user closes a hero's card. */
  holdHeroInspectAfterCard(): boolean;
  markDirty(hud?: boolean): void;
  stopNarrator(): void;
  playMeetKameName?(): boolean;
  isNarratorSpeaking(): boolean;
  setAudioDucking(ducking: boolean): void;
  isPendingAppReload(): boolean;
  scheduleAppReload(): void;
  getKameStage(): KameLifeStage;
  onSyncVoiceButtons(): void;
  getExperienceKey(): string;
  chatHistory: ChatHistoryStore;
}

// ==================== HUD TELEMETRY & STORY DOCK CONTROLLER ====================

export interface StoryBeatMeta {
  timeLabel: string;
  depthMeters?: number;
  oxygenPct?: number;
  bpm?: number;
  chapter?: number;
  chapterCount?: number;
  kameStep?: number;
  kameStepCount?: number;
}

/**
 * Manages live depth/physiology HUD gauges, cached SVG dive-profile trace points,
 * the Mission Card, the 4-chapter progress bar, and the bottom Story Narration Dock
 * (including the turn-by-turn Story Archive and fly-to-box animation).
 */
export interface StoryGhostRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface StoryGhostKeyframe {
  offset: number;
  transform: string;
  opacity: number;
  dx: number;
  dy: number;
  scale: number;
}

/**
 * Computes a smooth 3-keyframe arc for `.story-fly-ghost` that starts above the story card
 * (clearing `.story-title` and penguin status pills), arcs high-right, and lands centered inside `#btn-story-archive`.
 * Falls back to a 2-keyframe straight glide when `card.height <= 0`.
 */
export function computeStoryGhostKeyframes(
  from: StoryGhostRect,
  card: StoryGhostRect,
  to: StoryGhostRect,
  ghostWidth: number,
  ghostHeight: number
): { startLeft: number; startTop: number; keyframes: StoryGhostKeyframe[] } {
  const startLeft = from.left;
  const startTop = Math.max(8, (card.height > 0 ? card.top : from.top) - 32);
  const endDx = to.left + to.width * 0.5 - (startLeft + ghostWidth * 0.5);
  const endDy = to.top + to.height * 0.5 - (startTop + ghostHeight * 0.5);

  const fmt = (dx: number, dy: number, scale: number) =>
    `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${scale})`;

  if (card.height <= 0) {
    return {
      startLeft,
      startTop,
      keyframes: [
        { offset: 0, dx: 0, dy: 0, scale: 1, opacity: 0.96, transform: fmt(0, 0, 1) },
        { offset: 1, dx: endDx, dy: endDy, scale: 0.32, opacity: 0, transform: fmt(endDx, endDy, 0.32) },
      ],
    };
  }

  const midDx = endDx * 0.72;
  const midDy = Math.min(0, -10);
  return {
    startLeft,
    startTop,
    keyframes: [
      { offset: 0, dx: 0, dy: 0, scale: 1, opacity: 0.96, transform: fmt(0, 0, 1) },
      { offset: 0.45, dx: midDx, dy: midDy, scale: 0.78, opacity: 0.92, transform: fmt(midDx, midDy, 0.78) },
      { offset: 1, dx: endDx, dy: endDy, scale: 0.32, opacity: 0, transform: fmt(endDx, endDy, 0.32) },
    ],
  };
}

export class HudController {
  private readonly hudCache = new Map<string, string>();
  private cachedTraceRef: readonly number[] | null = null;
  private cachedTraceLen = -1;
  private cachedTraceLast = Number.NaN;
  private cachedTraceMaxScaleM = 2400;
  private cachedDepthTicksScaleM = 2400;
  private cachedTracePoints = '0,100 100,100';
  // High-water mark guarantees monotonic HUD progress so depth oscillations never pull the bar backward.
  private tripMaxProgressPct = 0;
  private storyArchive: StoryLogEntry[] = [];
  private currentStoryBeat: StoryLogEntry | null = null;
  private storyPulseTimer: number | null = null;
  private kameStage: KameLifeStage = 'hatchling';
  private kameFlipTimers: number[] = [];
  private pendingKameStage: { stage: KameLifeStage; flip: boolean } | null = null;
  private lastToastChapterKey: string | null = null;
  private chapterToastTimer: number | null = null;

  constructor(
    private readonly dom: DomRefs,
    private readonly getStoryMeta?: () => StoryBeatMeta,
    private readonly onKameEnabled?: () => void
  ) {}

  /** Returns Kame's current life stage for the active dive. */
  public getKameStage(): KameLifeStage {
    return this.kameStage;
  }

  /** Resets the monotonic trip progress high-water mark at the start of each dive or episode. */
  public resetTripProgress(): void {
    this.tripMaxProgressPct = 0;
  }

  /** Clears archived story beats at the start of a fresh dive or Rare Ocean Episode. */
  public resetStoryArchive(): void {
    this.storyArchive = [];
    this.currentStoryBeat = null;
    this.lastToastChapterKey = null;
    this.hideChapterToast();
    this._clearKameFlipTimers();
    this.kameStage = 'hatchling';
    if (!this.dom.btnStoryArchive.classList.contains('is-offline')) {
      this.dom.storyArchiveIcon.innerHTML = kameIconSvg('kame-icon-svg', { stage: 'hatchling' });
    }
    this._syncStoryArchiveBadge();
  }

  /** Returns the full chronological story log (archived beats plus the currently displayed beat). */
  public getFullStoryLog(): StoryLogEntry[] {
    if (!this.currentStoryBeat) {
      return [...this.storyArchive];
    }
    const lastArchived = this.storyArchive[this.storyArchive.length - 1];
    if (
      lastArchived &&
      lastArchived.title === this.currentStoryBeat.title &&
      lastArchived.text === this.currentStoryBeat.text
    ) {
      return [...this.storyArchive];
    }
    return [...this.storyArchive, this.currentStoryBeat];
  }

  /** Updates the bottom Story Narration Dock icon, phase eyebrow, headline, and educational copy. */
  public setStory(
    icon: string,
    phase: string,
    title: string,
    text: string,
    options?: { isRestore?: boolean }
  ): void {
    const isRestore = Boolean(options?.isRestore);

    if (!isRestore) {
      let beatArchived = false;
      if (this.currentStoryBeat && shouldArchiveStoryBeat(this.currentStoryBeat, { title, text }, false)) {
        const outgoing = this.currentStoryBeat;
        const lastArchived = this.storyArchive[this.storyArchive.length - 1];
        if (!lastArchived || lastArchived.title !== outgoing.title || lastArchived.text !== outgoing.text) {
          this.storyArchive.push(outgoing);
          if (this.storyArchive.length > 60) {
            this.storyArchive.shift();
          }
          this._animateStoryToArchive(outgoing.title, outgoing.icon);
          this._syncStoryArchiveBadge();
          beatArchived = true;
        }
      }

      const meta = this.getStoryMeta?.();
      const nextStage = getKameLifeStage(
        meta?.chapter ?? meta?.kameStep,
        meta?.chapterCount ?? meta?.kameStepCount
      );
      if (!this.dom.btnStoryArchive.classList.contains('is-offline')) {
        if (this._isKameVoiceBusy()) {
          if (beatArchived || nextStage !== this.kameStage) {
            const prevFlip = this.pendingKameStage?.flip ?? false;
            this.pendingKameStage = { stage: nextStage, flip: prevFlip || beatArchived };
          }
        } else if (beatArchived) {
          this._flipKameToStage(nextStage);
        } else if (nextStage !== this.kameStage) {
          this.kameStage = nextStage;
          this.dom.storyArchiveIcon.innerHTML = kameIconSvg('kame-icon-svg', { stage: nextStage });
        }
      }
      const nextBeat: StoryLogEntry = {
        icon,
        timeLabel: meta?.timeLabel ?? '0 min',
        title,
        text,
        phase,
      };
      if (meta?.depthMeters !== undefined) {
        nextBeat.depthMeters = meta.depthMeters;
      }
      if (meta?.oxygenPct !== undefined) {
        nextBeat.oxygenPct = meta.oxygenPct;
      }
      if (meta?.bpm !== undefined) {
        nextBeat.bpm = meta.bpm;
      }
      if (meta?.chapter !== undefined) {
        nextBeat.chapter = meta.chapter;
      }
      if (meta?.chapterCount !== undefined) {
        nextBeat.chapterCount = meta.chapterCount;
      }
      this.currentStoryBeat = nextBeat;
      this._syncStoryArchiveBadge();
    }

    this.dom.storyIcon.textContent = icon;
    this.dom.storyPhase.textContent = phase;
    this.dom.storyTitle.textContent = title;
    this.dom.storyText.textContent = text;
  }

  /** Appends a completed voice Q&A turn into the Dive Story Archive without altering the active beat. */
  public appendVoiceQaToStoryLog(question: string, answer: string): void {
    const cleanQ = question.trim();
    const cleanA = answer.trim();
    if (!cleanQ && !cleanA) return;
    const meta = this.getStoryMeta?.();
    const entry: StoryLogEntry = {
      icon: '🎙️',
      timeLabel: meta?.timeLabel ?? '0 min',
      title: cleanQ ? `Asked: ${cleanQ}` : 'Voice Question',
      text: cleanA || '(Spoken answer)',
      phase: 'GEMINI VOICE Q&A',
    };
    if (meta?.depthMeters !== undefined) entry.depthMeters = meta.depthMeters;
    if (meta?.chapter !== undefined) entry.chapter = meta.chapter;
    if (meta?.chapterCount !== undefined) entry.chapterCount = meta.chapterCount;
    this.storyArchive.push(entry);
    if (this.storyArchive.length > 60) {
      this.storyArchive.shift();
    }
    this._syncStoryArchiveBadge();
  }

  private _syncStoryArchiveBadge(): void {
    const count = this.storyArchive.length;
    this.dom.storyArchiveCount.textContent = String(count);
    const total = this.getFullStoryLog().length;
    const wasDisabled = this.dom.btnStoryArchive.disabled;
    this.dom.btnStoryArchive.disabled = total === 0;
    this.dom.btnStoryArchive.classList.toggle('has-entries', count > 0);
    const voiceHoldSuffix =
      this.dom.btnStoryArchive.dataset.voiceReady === 'true' ? ' Hold to start talking.' : '';
    this.dom.btnStoryArchive.setAttribute(
      'aria-label',
      count > 0
        ? `Ask Kame, a Gemini-powered chat (${count} archived ${count === 1 ? 'message' : 'messages'}).${voiceHoldSuffix}`
        : `Ask Kame, a Gemini-powered chat.${voiceHoldSuffix}`
    );
    if (wasDisabled && !this.dom.btnStoryArchive.disabled) {
      this.onKameEnabled?.();
    }
  }

  /** Spawns a GPU-composited ghost pill that glides from the story title into the bottom-right archive box. */
  private _animateStoryToArchive(titleText: string, icon?: string): void {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const reduceMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      this._pulseStoryArchiveBox();
      return;
    }

    const fromRect = this.dom.storyTitle.getBoundingClientRect();
    const cardRect = this.dom.storyCard.getBoundingClientRect();
    const toRect = this.dom.btnStoryArchive.getBoundingClientRect();
    if (fromRect.width === 0 || toRect.width === 0) {
      this._pulseStoryArchiveBox();
      return;
    }

    document.querySelectorAll('.story-fly-ghost').forEach((el) => el.remove());

    const ghost = document.createElement('div');
    ghost.className = 'story-fly-ghost';
    ghost.setAttribute('aria-hidden', 'true');
    const shortTitle = titleText.length > 40 ? `${titleText.slice(0, 37)}…` : titleText;
    ghost.textContent = icon ? `${icon} ${shortTitle}` : shortTitle;
    document.body.appendChild(ghost);

    const ghostW = ghost.offsetWidth || Math.min(fromRect.width, 220);
    const ghostH = ghost.offsetHeight || fromRect.height;
    const { startLeft, startTop, keyframes } = computeStoryGhostKeyframes(
      fromRect,
      cardRect,
      toRect,
      ghostW,
      ghostH
    );
    ghost.style.left = `${startLeft}px`;
    ghost.style.top = `${startTop}px`;

    if (typeof ghost.animate === 'function') {
      ghost.animate(
        keyframes.map(({ offset, transform, opacity }) => ({ offset, transform, opacity })),
        { duration: 420, easing: 'ease-in-out', fill: 'forwards' }
      );
    } else {
      const last = keyframes[keyframes.length - 1]!;
      requestAnimationFrame(() => {
        ghost.style.transform = last.transform;
        ghost.style.opacity = String(last.opacity);
      });
    }

    window.setTimeout(() => {
      ghost.remove();
      this._pulseStoryArchiveBox();
    }, 420);
  }

  private _pulseStoryArchiveBox(): void {
    if (typeof window === 'undefined') return;
    this.dom.btnStoryArchive.classList.remove('is-receiving');
    void this.dom.btnStoryArchive.offsetWidth;
    this.dom.btnStoryArchive.classList.add('is-receiving');
    if (this.storyPulseTimer !== null) {
      window.clearTimeout(this.storyPulseTimer);
    }
    this.storyPulseTimer = window.setTimeout(() => {
      this.dom.btnStoryArchive.classList.remove('is-receiving');
      this.storyPulseTimer = null;
    }, 460);
  }

  /** Applies any queued Kame life-stage flip or swap once Kame is no longer pressed or in a voice turn. */
  public flushPendingKameStage(): void {
    const pending = this.pendingKameStage;
    if (!pending || this._isKameVoiceBusy()) return;
    this.pendingKameStage = null;
    if (this.dom.btnStoryArchive.classList.contains('is-offline')) return;
    if (pending.flip) {
      this._flipKameToStage(pending.stage);
    } else if (pending.stage !== this.kameStage) {
      this.kameStage = pending.stage;
      this.dom.storyArchiveIcon.innerHTML = kameIconSvg('kame-icon-svg', { stage: pending.stage });
    }
  }

  private _isKameVoiceBusy(): boolean {
    const cl = this.dom.btnStoryArchive.classList;
    return (
      cl.contains('is-pressing') ||
      cl.contains('is-listening') ||
      cl.contains('is-thinking') ||
      cl.contains('is-answering')
    );
  }

  private _clearKameFlipTimers(): void {
    for (const id of this.kameFlipTimers) {
      window.clearTimeout(id);
    }
    this.kameFlipTimers = [];
    this.dom.storyArchiveIcon.classList.remove('is-flipping-mid');
  }

  /** Plays the full dorsal → ventral (0.8 s hold) → dorsal flip cycle when a beat lands in Kame. */
  private _flipKameToStage(nextStage: KameLifeStage): void {
    this._clearKameFlipTimers();
    if (typeof window === 'undefined') {
      this.kameStage = nextStage;
      return;
    }
    const reduceMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      this.kameStage = nextStage;
      this.dom.storyArchiveIcon.innerHTML = kameIconSvg('kame-icon-svg', { stage: nextStage });
      return;
    }

    const fromStage = this.kameStage;
    this.kameStage = nextStage;
    const iconEl = this.dom.storyArchiveIcon;
    iconEl.classList.add('is-flipping-mid');

    this.kameFlipTimers.push(
      window.setTimeout(() => {
        if (!this.dom.btnStoryArchive.classList.contains('is-offline')) {
          iconEl.innerHTML = kameVentralIconSvg(fromStage, 'kame-icon-svg');
        }
        iconEl.classList.remove('is-flipping-mid');
      }, 200),
      window.setTimeout(() => {
        iconEl.classList.add('is-flipping-mid');
      }, 1000),
      window.setTimeout(() => {
        if (!this.dom.btnStoryArchive.classList.contains('is-offline')) {
          iconEl.innerHTML = kameIconSvg('kame-icon-svg', { stage: nextStage });
        }
        iconEl.classList.remove('is-flipping-mid');
      }, 1200)
    );
  }

  /**
   * Synchronizes `.story-card.is-spotlight`, accent glow, and the `3 px` top countdown bar
   * with `state.activeSpotlight` using dirty-checked style mutations.
   */
  public syncSpotlightUI(s: SimulationState): void {
    const sp =
      s.activeSpotlight && (s.episode === null || s.activeSpotlight.storyMode === 'chapter_sync')
        ? s.activeSpotlight
        : null;
    const isActive = sp !== null;
    this._toggleClassIfChanged('storySpotlightActive', this.dom.storyCard, 'is-spotlight', isActive);

    if (!sp) {
      if (this.hudCache.get('spotlightTransform') !== 'scaleX(0)') {
        this.hudCache.set('spotlightTransform', 'scaleX(0)');
        this.dom.storySpotlightFill.style.transform = 'scaleX(0)';
      }
      if (this.hudCache.get('spotlightBarOpacity') !== '0') {
        this.hudCache.set('spotlightBarOpacity', '0');
        this.dom.storySpotlightBar.style.opacity = '0';
      }
      return;
    }

    if (this.hudCache.get('spotlightAccent') !== sp.accent) {
      this.hudCache.set('spotlightAccent', sp.accent);
      this.dom.storyCard.style.setProperty('--spotlight-accent', sp.accent);
    }

    const env = computeSpotlightEnvelope(sp.elapsedSec, sp.durationSec);
    const scaleStr = `scaleX(${env.remainingFrac.toFixed(4)})`;
    if (this.hudCache.get('spotlightTransform') !== scaleStr) {
      this.hudCache.set('spotlightTransform', scaleStr);
      this.dom.storySpotlightFill.style.transform = scaleStr;
    }

    const barOpacity = env.opacity.toFixed(3);
    if (this.hudCache.get('spotlightBarOpacity') !== barOpacity) {
      this.hudCache.set('spotlightBarOpacity', barOpacity);
      this.dom.storySpotlightBar.style.opacity = barOpacity;
    }
  }

  /** Refreshes the right-hand Mission Card (trip counter, current target prey or episode stage, and depth pin). */
  public syncMissionHUD(s: SimulationState, tripNumber: number): void {
    const spec = getDiverSpec(s.diver);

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
            : ep.kind === 'dvm'
              ? 'Isolume Elevator'
              : ep.kind === 'bubble_net'
                ? 'Net & Boyle Physics'
                : ep.kind === 'orca_wave_wash'
                  ? 'Wave-Wash Physics'
                  : ep.kind === 'brine_pool'
                    ? 'Halocline Frontier'
                    : ep.kind === 'barreleye_thief'
                      ? 'Optical Physics'
                      : ep.kind === 'thresher_whip'
                        ? 'Tail-Slap Physics'
                        : ep.kind === 'blue_whale_gulp'
                          ? 'Gulp Physics'
                          : ep.kind === 'iguana_cold_dive'
                            ? 'Body-Heat Physics'
                            : ep.kind === 'swordfish_bullet_time'
                              ? 'Warm-Eye Physics'
                              : ep.kind === 'gannet_plunge_dive'
                                ? 'Ballistic Entry'
                                : ep.kind === 'cuttlefish_hypnosis'
                                  ? 'Neural Skin'
                                  : ep.kind === 'mantis_shrimp_strike'
                                    ? 'Crossbow Physics'
                                    : ep.kind === 'manta_ricochet'
                                      ? 'Ricochet Filtration'
                                      : ep.kind === 'electric_ray_battery'
                                        ? 'Bioelectric Physics'
                                        : ep.kind === 'hammerhead_breath_hold'
                                          ? 'Thermal Thermos'
                                          : ep.kind === 'sailfish_invisible_sword'
                                            ? 'Bill Stealth & Pack'
                                            : ep.kind === 'octopus_long_watch'
                                              ? 'Brood Watch'
                                            : ep.kind === 'humboldt_squid_double_life'
                                              ? 'Two-World Loop'
                                              : ep.kind === 'larvacean_mucus_palace'
                                                ? 'Mucus House Pump'
                                                : ep.kind === 'coral_spawning'
                                                  ? 'Lunar Spawning'
                                                  : ep.kind === 'dolphin_mud_ring'
                                                    ? 'Mud-Ring Hunt'
                                                    : 'Vent Physics';
      this.dom.missionPreyName.textContent =
        ep.kind === 'brinicle'
          ? `${ep.brineTempC.toFixed(1)}°C Brine • ${Math.round(ep.brineSalinityPsu)} PSU`
          : ep.kind === 'whalefall'
            ? `${ep.timeLapseLabel}`
            : ep.kind === 'dvm'
              ? `${Math.round(ep.isolumeDepthM)} m • ${ep.timeOfDayLabel}`
              : ep.kind === 'bubble_net'
                ? `${ep.phaseLabel} • ${ep.boyleExpansionFactor.toFixed(1)}× Vol`
                : ep.kind === 'orca_wave_wash'
                  ? `${ep.phaseLabel} • Floe ${Math.round(ep.floeRemainingPct)}%`
                  : ep.kind === 'brine_pool'
                    ? `${ep.brineSalinityPsu} PSU • ${ep.brineDensityKgM3} kg/m³ (Salt Beats Heat)`
                    : ep.kind === 'barreleye_thief'
                      ? `${ep.phaseLabel} • Eye ${ep.eyePitchDeg}°`
                      : ep.kind === 'thresher_whip'
                        ? `${ep.phaseLabel} • ${ep.tipSpeedKmh} km/h`
                        : ep.kind === 'blue_whale_gulp'
                          ? `${ep.phaseLabel} • ${ep.speedMps.toFixed(1)} m/s • ${ep.engulfedWaterT} t`
                          : ep.kind === 'iguana_cold_dive'
                            ? `${ep.phaseLabel} • Body ${ep.bodyTempC.toFixed(1)}°C • Water ${ep.waterTempC}°C`
                            : ep.kind === 'swordfish_bullet_time'
                              ? `${ep.phaseLabel} • Eye ${ep.eyeTempC.toFixed(1)}°C • Water ${ep.waterTempC.toFixed(1)}°C`
                              : ep.kind === 'gannet_plunge_dive'
                                ? `${ep.phaseLabel} • ${Math.round(ep.speedKmh)} km/h • ${ep.gForce.toFixed(1)} g`
                                : ep.kind === 'cuttlefish_hypnosis'
                                  ? `${ep.phaseLabel} • Papillae ${Math.round(ep.papillaeAmount * 100)}% • ${ep.cuttleboneGasPct}% Gas`
                                  : ep.kind === 'mantis_shrimp_strike'
                                    ? `${ep.phaseLabel} • Saddle ${Math.round(ep.saddleLoad * 100)}% • ${ep.clubSpeedMps.toFixed(1)} m/s`
                                    : ep.kind === 'manta_ricochet'
                                      ? `${ep.phaseLabel} • ${ep.buccalFlowLps} L/s • 0.0% Clog`
                                      : ep.kind === 'electric_ray_battery'
                                        ? `${ep.phaseLabel} • ${Math.round(ep.voltageV)} V • ${Math.round(ep.chargePct)}% Chg`
                                        : ep.kind === 'hammerhead_breath_hold'
                                          ? `${ep.phaseLabel} • Core ${ep.coreTempC.toFixed(1)}°C • ${ep.gillOpenAmount < 0.35 ? 'Gills SEALED' : 'Gills OPEN'}`
                                          : ep.kind === 'sailfish_invisible_sword' || ep.kind === 'octopus_long_watch'
                                            ? ep.phaseLabel
                                            : ep.kind === 'humboldt_squid_double_life'
                                              ? `${ep.phaseLabel} • O₂ ${ep.oxygenLabel}`
                                              : ep.kind === 'larvacean_mucus_palace' || ep.kind === 'coral_spawning' || ep.kind === 'dolphin_mud_ring'
                                                ? ep.phaseLabel
                            : `${ep.orificeTempC}°C Vent • ${ep.pressureAtm} atm (No Boil)`;
      const epTel = getEpisodeTelemetry(ep);
      this.dom.missionEnvStrip.classList.toggle('hidden', !epTel.showEnvStrip);
      this.dom.missionTipText.textContent = 'Click any creature or feature to inspect';
      this.dom.missionCaughtRow.classList.add('hidden');
      const targetD = epTel.depthM;
      this.dom.targetMarker.style.top = `${Math.min(98, Math.max(4, (targetD / 2400) * 100))}%`;
      this.dom.targetMarker.title = `${meta.shortTitle} (${epTel.depthText ?? `${targetD} m`})`;
      return;
    }

    this.dom.missionEnvStrip.classList.add('hidden');
    this.dom.missionTipText.textContent = 'Click any diver, prey, or neighbor to inspect';

    const maxScaleM = getDiverMaxDepthScaleM(s.diver, s.episode !== null);
    if (s.isSleepDive) {
      const sleepMission = spec.story.sleepMission;
      this.dom.missionBadge.textContent = `Trip #${tripNumber} • ${sleepMission.badgeTag}`;
      this.dom.missionTitle.textContent = sleepMission.title(s.sleepDepth);
      this.dom.missionPreyEmoji.textContent = '💤';
      this.dom.missionPreyLabel.textContent = 'Sleep Bout';
      this.dom.missionPreyName.textContent = sleepMission.preyName;
      this.dom.missionCaughtRow.classList.add('hidden');
      this.dom.targetMarker.style.top = `${Math.min(98, Math.max(4, (s.sleepDepth / maxScaleM) * 100))}%`;
      return;
    }

    const total = Math.max(1, s.foragingStops.length);
    const stepNum = Math.min(total, s.currentStopIndex + 1);
    const pData = s.targetPreyData;
    const isDeep = s.targetDepth > 1000;

    this.dom.missionBadge.textContent = `Trip #${tripNumber} • Hunt ${stepNum} of ${total}`;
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
    const markerPct = Math.min(98, Math.max(4, (markerDepth / maxScaleM) * 100));
    this.dom.targetMarker.style.top = `${markerPct}%`;
    if (s.repositionWaypoint !== null) {
      this.dom.targetMarker.title = `Shallow Excursion Waypoint (~${s.repositionWaypoint} m)`;
    } else {
      this.dom.targetMarker.title = `Target Hunting Depth (${s.targetDepth} m)`;
    }
  }

  /** Synchronizes the live telemetry HUD (depth ruler, sparkline, O₂, HR, lungs, pressure, temp, glide mode, and mobile bar). */
  public updateHUD(s: SimulationState, started: boolean): void {
    const w = s.whale;
    const spec = getDiverSpec(s.diver);
    const t = buildHudIdentityText(s);
    const depth = t.depthM;
    const depthText = t.depthText;
    const zone = t.zone;

    this._setTextIfChanged('depthValue', this.dom.depthValue, depthText ?? depth.toLocaleString());
    this._toggleClassIfChanged('depthValueText', this.dom.depthValue, 'is-text', depthText !== null);
    this._setTextIfChanged('zoneName', this.dom.zoneName, t.zoneName);
    this._setTextIfChanged('zoneRange', this.dom.zoneRange, t.zoneRange);
    this._setTextIfChanged('zoneLightLabel', this.dom.zoneLightLabel, t.zoneLightLabel);
    this._setStyleIfChanged('zoneDotBg', this.dom.zoneDot, 'background', zone.dotColor);
    this._setStyleIfChanged('zoneDotShadow', this.dom.zoneDot, 'boxShadow', `0 0 10px ${zone.dotColor}`);
    this._setStyleIfChanged('zonePillBorder', this.dom.zonePill, 'borderColor', `${zone.dotColor}55`);

    const maxScaleM = getDiverMaxDepthScaleM(s.diver, s.episode !== null);
    const pct = Math.min(100, Math.max(0, (depth / maxScaleM) * 100));
    this._setStyleIfChanged('whaleMarkerTop', this.dom.whaleMarker, 'top', `${pct}%`);
    this._setAttrIfChanged(
      'sparklinePoints',
      this.dom.depthSparklineLine,
      'points',
      this._getCachedDiveProfilePoints(s.diveTraceDepths, maxScaleM)
    );
    const ticksEl = this.dom.depthValue.closest('.depth-ruler-card')?.querySelector('.depth-ticks');
    if (ticksEl && this.cachedDepthTicksScaleM !== maxScaleM) {
      this.cachedDepthTicksScaleM = maxScaleM;
      const step = Math.round(maxScaleM / 4);
      const spans = ticksEl.querySelectorAll('span');
      spans.forEach((span, idx) => {
        span.textContent = `${idx * step}m`;
      });
    }

    const oxy = Math.round(w.oxygen);
    this._setTextIfChanged('valOxygen', this.dom.valOxygen, `${oxy}%`);
    this._setStyleIfChanged('barOxygenWidth', this.dom.barOxygen, 'width', `${oxy}%`);

    const bpm = Math.round(w.bpm);
    const hrDisplay = t.heartRate;
    this._setTextIfChanged('valBpm', this.dom.valBpm, hrDisplay);
    const maxBpm = spec.maxHudBpm;
    this._setStyleIfChanged('barBpmWidth', this.dom.barBpm, 'width', `${Math.min(100, (bpm / maxBpm) * 100)}%`);

    this._setTextIfChanged('valLungs', this.dom.valLungs, t.lungs);
    this._setStyleIfChanged('barLungsWidth', this.dom.barLungs, 'width', `${t.lungPct}%`);
    const lungLabelEl = document.getElementById('label-lungs-text');
    if (lungLabelEl) {
      this._setTextIfChanged('labelLungsText', lungLabelEl, t.lungsLabel);
    }

    const isEpisode = Boolean(s.episode);
    const isGliding = !isEpisode && (w.glideFactor ?? 0) >= 0.5;
    const isResting = !isEpisode && !isGliding && s.phase === 'SLEEPING';
    const isStroking = !isEpisode && !isGliding && !isResting;

    this._toggleClassIfChanged('glideHidden', this.dom.glideIndicator, 'hidden', isEpisode);
    this._toggleClassIfChanged('glideGliding', this.dom.glideIndicator, 'is-gliding', isGliding);
    this._toggleClassIfChanged('glideResting', this.dom.glideIndicator, 'is-resting', isResting);
    this._toggleClassIfChanged('glideStroking', this.dom.glideIndicator, 'is-stroking', isStroking);
    this._toggleClassIfChanged('barOxygenGliding', this.dom.barOxygen, 'is-gliding', isGliding);

    if (t.glide) {
      this._setTextIfChanged('glideEffortText', this.dom.glideEffortText, t.glide.effort);
      this._setTextIfChanged('glideTooltipTitle', this.dom.glideTooltipTitle, t.glide.tooltipTitle);
      this._setTextIfChanged('glideTooltipBody', this.dom.glideTooltipBody, t.glide.tooltipBody);
    }

    const pressure = t.pressureAtm;
    const pressureText = t.pressureText;
    this._setTextIfChanged('valPressure', this.dom.valPressure, pressureText);
    this._setStyleIfChanged('barPressureWidth', this.dom.barPressure, 'width', `${Math.min(100, (pressure / 240) * 100)}%`);

    const tempText = t.tempText;
    this._setTextIfChanged('valTemp', this.dom.valTemp, tempText);

    if (t.showEnvStrip) {
      this._setTextIfChanged('missionEnvDepth', this.dom.missionEnvDepth, depthText ?? `${depth.toLocaleString()} m`);
      this._setTextIfChanged('missionEnvPressure', this.dom.missionEnvPressure, pressureText);
      this._setTextIfChanged('missionEnvTemp', this.dom.missionEnvTemp, tempText);
    }

    this._setTextIfChanged('valSonar', this.dom.valSonar, t.sonar);
    this._setTextIfChanged('valDiveTime', this.dom.valDiveTime, `${Math.round(s.diveElapsedMinutes)} min`);

    const shortZone = t.shortZone;

    if (s.episode?.kind === 'orca_wave_wash') {
      const ep = s.episode;
      this._setTextIfChanged('mobLabel1', this.dom.mobLabel1, 'Pass');
      this._setTextIfChanged('mobDepth', this.dom.mobDepth, `${ep.currentPass}/${ep.totalPasses}`);
      this._setTextIfChanged('mobLabel2', this.dom.mobLabel2, 'Crest');
      this._setTextIfChanged('mobOxygen', this.dom.mobOxygen, `${ep.waveAmplitudeM.toFixed(1)} m`);
      this._setTextIfChanged('mobLabel3', this.dom.mobLabel3, 'Floe');
      this._setTextIfChanged('mobBpm', this.dom.mobBpm, `${Math.round(ep.floeRemainingPct)}%`);
      this._setTextIfChanged('mobLabel4', this.dom.mobLabel4, 'Temp');
      this._setTextIfChanged('mobZone', this.dom.mobZone, tempText);
    } else if (s.episode) {
      this._setTextIfChanged('mobLabel1', this.dom.mobLabel1, 'Depth');
      this._setTextIfChanged('mobDepth', this.dom.mobDepth, depthText ?? `${depth.toLocaleString()} m`);
      this._setTextIfChanged('mobLabel2', this.dom.mobLabel2, 'Press');
      this._setTextIfChanged('mobOxygen', this.dom.mobOxygen, pressureText);
      this._setTextIfChanged('mobLabel3', this.dom.mobLabel3, 'Temp');
      this._setTextIfChanged('mobBpm', this.dom.mobBpm, tempText);
      this._setTextIfChanged('mobLabel4', this.dom.mobLabel4, 'Zone');
      this._setTextIfChanged('mobZone', this.dom.mobZone, shortZone);
    } else {
      this._setTextIfChanged('mobLabel1', this.dom.mobLabel1, 'Depth');
      this._setTextIfChanged('mobDepth', this.dom.mobDepth, `${depth.toLocaleString()} m`);
      this._setTextIfChanged('mobLabel2', this.dom.mobLabel2, 'O₂');
      this._setTextIfChanged('mobOxygen', this.dom.mobOxygen, `${oxy}%`);
      this._setTextIfChanged('mobLabel3', this.dom.mobLabel3, 'HR');
      this._setTextIfChanged('mobBpm', this.dom.mobBpm, hrDisplay);
      this._setTextIfChanged('mobLabel4', this.dom.mobLabel4, 'Zone');
      this._setTextIfChanged('mobZone', this.dom.mobZone, shortZone);
    }

    this._syncPhaseStepper(s);
    this._syncEpisodeProgressBar(s, started);
    this.syncSpotlightUI(s);
  }

  // Dirty-checking setters suppress unchanged DOM/style mutations so 60 FPS animation avoids layout thrash.
  private _setTextIfChanged(key: string, el: Element, value: string): void {
    if (this.hudCache.get(key) === value) return;
    this.hudCache.set(key, value);
    el.textContent = value;
  }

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

  private _setAttrIfChanged(key: string, el: Element, attr: string, value: string | null): void {
    const sentinel = value ?? '__REMOVED__';
    if (this.hudCache.get(key) === sentinel) return;
    this.hudCache.set(key, sentinel);
    if (value === null) {
      el.removeAttribute(attr);
    } else {
      el.setAttribute(attr, value);
    }
  }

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

  private _toggleClassIfChanged(key: string, el: Element, cls: string, force: boolean): void {
    const sentinel = force ? '1' : '0';
    if (this.hudCache.get(key) === sentinel) return;
    this.hudCache.set(key, sentinel);
    el.classList.toggle(cls, force);
  }

  private _getCachedDiveProfilePoints(depths: readonly number[], maxDepthMeters = 2400): string {
    const len = depths.length;
    const last = len > 0 ? depths[len - 1]! : Number.NaN;
    if (
      depths !== this.cachedTraceRef ||
      len !== this.cachedTraceLen ||
      last !== this.cachedTraceLast ||
      maxDepthMeters !== this.cachedTraceMaxScaleM
    ) {
      this.cachedTraceRef = depths;
      this.cachedTraceLen = len;
      this.cachedTraceLast = last;
      this.cachedTraceMaxScaleM = maxDepthMeters;
      this.cachedTracePoints = buildDiveProfilePoints(depths, maxDepthMeters);
    }
    return this.cachedTracePoints;
  }

  private _syncEpisodeProgressBar(s: SimulationState, started: boolean): void {
    const ep = s.episode;
    const rail = this.dom.episodeProgressRail;
    if (!started || (!ep && s.phase === 'IDLE')) {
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
      const forageDur = activeStop?.foragingDuration ?? s.foragingDuration ?? 4.5;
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
        foragingDuration: forageDur,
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

  private _syncPhaseStepper(s: SimulationState): void {
    const ep = s.episode;

    if (ep) {
      const labels = EPISODE_CATALOG[ep.kind].chapters;
      this.dom.stepNames.forEach((el, idx) => {
        if (labels[idx]) this._setTextIfChanged(`stepName:${idx}`, el, labels[idx]);
      });
      const activeIdx = ep.chapter;
      const allDone = s.phase === 'COMPLETE';
      this.dom.phaseSteps.forEach((stepEl, i) => {
        const chIdx = i as 0 | 1 | 2 | 3;
        const chLabel = labels[i] ?? `Chapter ${i + 1}`;
        const timeLabel = formatEpisodeTimestamp(getEpisodeChapterStartSec(ep.kind, chIdx));
        this._toggleClassIfChanged(`phaseStep:${i}:done`, stepEl, 'done', allDone || i < activeIdx);
        this._toggleClassIfChanged(`phaseStep:${i}:active`, stepEl, 'active', !allDone && i === activeIdx);
        this._setAttrIfChanged(`phaseStep:${i}:role`, stepEl, 'role', 'button');
        this._setAttrIfChanged(`phaseStep:${i}:tabindex`, stepEl, 'tabindex', '0');
        this._setAttrIfChanged(
          `phaseStep:${i}:ariaCurrent`,
          stepEl,
          'aria-current',
          !allDone && i === activeIdx ? 'step' : 'false'
        );
        this._setAttrIfChanged(
          `phaseStep:${i}:ariaLabel`,
          stepEl,
          'aria-label',
          `Jump to Chapter ${i + 1}: ${chLabel} (${timeLabel})`
        );
        this._setAttrIfChanged(
          `phaseStep:${i}:tooltip`,
          stepEl,
          'data-tooltip',
          `Ch ${i + 1} · ${timeLabel} · Key ${i + 1}`
        );
      });
      this.dom.stepLines.forEach((lineEl, i) => {
        this._toggleClassIfChanged(`stepLine:${i}:done`, lineEl, 'done', allDone || i < activeIdx);
      });
      if (!allDone) {
        this._syncChapterToast(`ep:${ep.kind}:${ep.chapter}`, labels[activeIdx] ?? `Chapter ${activeIdx + 1}`);
      }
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
      case 'FORAGING':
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
      const label = defaultLabels[i] ?? `Step ${i + 1}`;
      this._toggleClassIfChanged(`phaseStep:${i}:done`, stepEl, 'done', allDone || i < activeIdx);
      this._toggleClassIfChanged(`phaseStep:${i}:active`, stepEl, 'active', !allDone && i === activeIdx);
      this._setAttrIfChanged(`phaseStep:${i}:role`, stepEl, 'role', 'button');
      this._setAttrIfChanged(`phaseStep:${i}:tabindex`, stepEl, 'tabindex', '0');
      this._setAttrIfChanged(
        `phaseStep:${i}:ariaCurrent`,
        stepEl,
        'aria-current',
        !allDone && i === activeIdx ? 'step' : 'false'
      );
      this._setAttrIfChanged(
        `phaseStep:${i}:ariaLabel`,
        stepEl,
        'aria-label',
        `Jump to Step ${i + 1}: ${label}`
      );
      this._setAttrIfChanged(
        `phaseStep:${i}:tooltip`,
        stepEl,
        'data-tooltip',
        `Step ${i + 1} · ${label} · Key ${i + 1}`
      );
    });
    this.dom.stepLines.forEach((lineEl, i) => {
      this._toggleClassIfChanged(`stepLine:${i}:done`, lineEl, 'done', allDone || i < activeIdx);
    });
    if (!allDone && s.phase !== 'IDLE') {
      const modeKey = s.isSleepDive ? 'sleep' : 'dive';
      this._syncChapterToast(`diver:${s.diver}:${activeIdx}:${modeKey}`, defaultLabels[activeIdx] ?? '');
    }
  }

  /** Hides the landscape-phone chapter toast immediately. */
  public hideChapterToast(): void {
    if (this.chapterToastTimer !== null) {
      window.clearTimeout(this.chapterToastTimer);
      this.chapterToastTimer = null;
    }
    const toast = this.dom.chapterToast;
    if (!toast) return;
    toast.classList.remove('is-visible');
    toast.tabIndex = -1;
  }

  private _syncChapterToast(chapterKey: string, label: string): void {
    if (chapterKey === this.lastToastChapterKey) return;
    this.lastToastChapterKey = chapterKey;
    const toast = this.dom.chapterToast;
    if (!toast || !label || typeof window === 'undefined') return;
    if (
      this.dom.appRoot.classList.contains('is-onboarding') ||
      !this.dom.welcomeOverlay.classList.contains('hidden')
    ) {
      return;
    }
    if (!isLandscapePhone(window.innerWidth, window.innerHeight)) return;
    if (this.chapterToastTimer !== null) {
      window.clearTimeout(this.chapterToastTimer);
      this.chapterToastTimer = null;
    }
    toast.textContent = label;
    toast.tabIndex = 0;
    toast.classList.add('is-visible');
    this.chapterToastTimer = window.setTimeout(() => {
      toast.classList.remove('is-visible');
      toast.tabIndex = -1;
      this.chapterToastTimer = null;
    }, 4000);
  }
}

// ==================== FACT CARDS, FIELD GUIDE & GEMINI SIDEKICK ====================

/**
 * Coordinates interactive overlays and their simulation pause ownership:
 * Fact Cards, the Polar Field Guide specimen archive, and the Gemini Sidekick drawer.
 */
export class OverlaysController {
  private activeGuideTab: GuideTab = 'prey';
  private activeGuideFilter = 'all';
  private pausedByFactPopup = false;
  private pausedByGeminiDrawer = false;
  private activeFactData: FactPopupData | null = null;
  private factOpenedFromChat = false;
  private factReturnFocusEl: HTMLElement | null = null;
  private activeChatSnapshot: ChatEntitySnapshot | null = null;
  private activeChatScreenshot: ChatScreenshot | null = null;
  private activeStoryLog: readonly StoryLogEntry[] | null = null;
  private activeInteractionId: string | null = null;
  private chatAbortController: AbortController | null = null;
  private chatStreaming = false;
  private geminiExpanded = false;
  private geminiFontSize: GeminiChatFontSize = 11;
  private activeSpeakBtn: HTMLButtonElement | null = null;
  private chatSpeechToken = 0;
  private cachedSpeechVoices: SpeechSynthesisVoice[] = [];
  private speechVoicesBound = false;
  private starterChips: readonly string[] = [];
  private activeStarterChipIndex = 0;
  private askedStarterChipIndices = new Set<number>();
  private readonly historyHelper: ChatHistoryDrawerHelper;
  private liveVoiceCard: {
    root: HTMLElement;
    answerWrap: HTMLElement;
    answerBody: HTMLElement;
    footer: HTMLDivElement;
    speakBtn: HTMLButtonElement;
  } | null = null;

  constructor(
    private readonly dom: DomRefs,
    private readonly host: OverlaysHost
  ) {
    this.historyHelper = new ChatHistoryDrawerHelper(dom, host.chatHistory, {
      getExperienceKey: () => this.host.getExperienceKey(),
      isGeminiOpen: () => this.isGeminiOpen(),
      isGeminiEnabled: () => this.host.isGeminiEnabled(),
      stopGeminiSpeech: () => this.stopGeminiSpeech(),
      resetInteractionId: () => {
        this.activeInteractionId = null;
      },
      renderRestoredPair: (pair, readOnly) => {
        const card = this._createUnifiedQaCard(pair.question.content, {
          isVoice: pair.mode === 'voice',
          isStreaming: false,
          turnId: pair.turnId,
          subjectName: pair.subjectName,
          readOnly,
        });
        appendFormattedChatText(card.answerBody, pair.answer.content);
        if (this._isBrowserSpeechSupported() && pair.answer.content.trim()) {
          card.footer.classList.remove('hidden');
          const spoken = pair.answer.content;
          card.speakBtn.addEventListener('click', () => {
            this._toggleSpeakGeminiReply(card.speakBtn, spoken);
          });
        }
        return card.root;
      },
    });
  }

  /** Returns the active Fact Card data when a creature card or its Kame drawer is open. */
  public getActiveFactData(): FactPopupData | null {
    return this.isFactOpen() || this.isGeminiOpen() ? this.activeFactData : null;
  }

  public isFactOpen(): boolean {
    return this.activeFactData !== null && !this.dom.factPopup.classList.contains('hidden');
  }

  public isGeminiOpen(): boolean {
    return !this.dom.geminiDrawer.classList.contains('hidden');
  }

  public isMeetKameOpen(): boolean {
    return !this.dom.meetKameCard.classList.contains('hidden');
  }

  /** Opens the in-drawer "Meet Kame" card without altering chat messages, story log, or browser history. */
  public openMeetKameCard(): void {
    if (!this.isGeminiOpen()) return;
    this.dom.meetKameAvatar.innerHTML = kameIconSvg('kame-icon-svg', {
      stage: this.host.getKameStage(),
    });
    this.dom.btnMeetKame.classList.add('hidden');
    this.dom.meetKameCard.classList.remove('hidden');
    this.dom.btnMeetKame.setAttribute('aria-expanded', 'true');
  }

  /** Closes the in-drawer "Meet Kame" card and optionally returns focus to the header trigger. */
  public closeMeetKameCard(options?: { restoreFocus?: boolean }): void {
    const wasOpen = this.isMeetKameOpen();
    if (
      wasOpen &&
      document.activeElement instanceof HTMLElement &&
      this.dom.meetKameCard.contains(document.activeElement)
    ) {
      document.activeElement.blur();
    }
    this.dom.meetKameCard.classList.add('hidden');
    this.dom.btnMeetKame.setAttribute('aria-expanded', 'false');
    if (!this.dom.btnMeetKame.disabled) {
      this.dom.btnMeetKame.classList.remove('hidden');
    }
    if (wasOpen && options?.restoreFocus && !this.dom.btnMeetKame.disabled) {
      this.dom.btnMeetKame.focus();
    }
  }

  /** Plays the static "KAH-meh" pronunciation clip (respecting mute/enabled). */
  public playMeetKamePronunciation(): void {
    this.host.playMeetKameName?.();
  }

  private _triggerKameMedallionGlow(): void {
    const btn = this.dom.btnMeetKame;
    btn.classList.remove('is-glowing');
    // Force reflow so re-opening the drawer replays the 2s glow pulse cleanly.
    void btn.offsetWidth;
    btn.classList.add('is-glowing');
  }

  public isGeminiExpanded(): boolean {
    return this.geminiExpanded;
  }

  public isGuideOpen(): boolean {
    return !this.dom.guideOverlay.classList.contains('hidden');
  }

  public hasPauseOwnership(): boolean {
    return this.pausedByFactPopup || this.pausedByGeminiDrawer;
  }

  public clearPauseOwnership(): void {
    this.pausedByFactPopup = false;
    this.pausedByGeminiDrawer = false;
  }

  /** Populates and reveals the interactive Fact Card (pausing the dive while reading). */
  public showFactPopup(data: FactPopupData): void {
    const s = this.host.getState();
    this.activeFactData = data;
    const fromChat = Boolean(data.openedFromChat);
    this.factOpenedFromChat = fromChat;
    if (!fromChat) {
      this.factReturnFocusEl = null;
      if (this.isGeminiOpen()) {
        // Preserve existing overlay pause lock when transitioning directly from Gemini drawer -> Fact Card.
        const wasPausedByDrawer = this.pausedByGeminiDrawer;
        this.closeGeminiDrawer(false);
        if (wasPausedByDrawer) {
          this.pausedByFactPopup = true;
        }
      }
    }
    this.dom.factPopup.dataset.zone = resolveSceneZoneTheme(s);
    const lowerDepth = data.depthLabel.toLowerCase();
    const zoneColor = lowerDepth.includes('midnight')
      ? '#a78bfa'
      : lowerDepth.includes('twilight')
        ? '#4d8cff'
        : '#38e8ff';
    this.dom.factZoneBar.style.background = `linear-gradient(90deg, ${zoneColor}, transparent)`;
    // Episode feature cards give "how to explore" tips, not a hero-diver interaction, so label them accordingly.
    const isEpisodeFeature = data.entityKind === 'episode_feature';
    this.dom.factDiverIcon.innerHTML = isEpisodeFeature
      ? iconHtml('sparkles', 'icon-2xs')
      : diverSilhouetteSvg(s.diver, 'diver-svg-xs');
    this.dom.factInteractionLabel.textContent = isEpisodeFeature
      ? 'Try This:'
      : getDiverSpec(s.diver).interactionLabel;
    this.dom.factEmoji.textContent = data.emoji;
    this.dom.factName.textContent = data.name;
    this.dom.factDepth.textContent = data.depthLabel;
    this.dom.factDesc.textContent = data.desc;
    this.dom.factInteractionText.textContent = data.interaction;
    this.dom.factKameIcon.innerHTML = kameIconSvg('kame-icon-svg icon-2xs', {
      stage: this.host.getKameStage(),
    });
    const showKameBtn = !fromChat && this.host.isGeminiEnabled();
    this.dom.btnFactKame.classList.toggle('hidden', !showKameBtn);
    if (!this.host.isGeminiEnabled()) {
      this.host.refreshGeminiAvailability();
    }
    applyFactPopupAnchor(this.dom.factPopup, data.anchorX, data.anchorY, fromChat ? 'coin' : 'animal');
    this.dom.factPopup.classList.remove('hidden');
    this.dom.btnCloseFact.focus();
    if (!fromChat) {
      if (this.host.isPausedByHeroHover()) {
        this.pausedByFactPopup = true;
        this.host.setPausedByHeroHover(false);
      } else if (this.host.isStarted() && !this.host.isPaused()) {
        this.host.setPaused(true);
        this.pausedByFactPopup = true;
      }
    }
    const prevLatched = this.host.isHeroInspectLatched();
    const isHeroCard = isHeroInspectCard(data.entityKind, data.entityId, data.inspectHero, s.episode?.kind ?? null);
    if (isHeroCard && s.xrayMode) {
      this.host.setHeroInspectLatched(true);
    } else if (!isHeroCard) {
      this.host.setHeroInspectLatched(false);
    }
    if (prevLatched !== this.host.isHeroInspectLatched()) {
      this.host.markDirty(false);
    }
  }

  /**
   * Hides the fact card. `userDismissed` (✕, `Esc`, tap outside) lets a touch-only screen keep the hero at
   * 2× instead of resuming; programmatic closes (chapter jump, new trip, home) always resume.
   */
  public closeFactPopup(userDismissed = false): void {
    const returnEl = this.factOpenedFromChat ? this.factReturnFocusEl : null;
    this.dom.factPopup.classList.add('hidden');
    this.dom.factPopup.classList.remove('is-near-animal');
    this.activeFactData = null;
    this.factOpenedFromChat = false;
    this.factReturnFocusEl = null;
    if (returnEl && returnEl.isConnected && this.isGeminiOpen()) {
      returnEl.focus();
      return;
    }
    if (this.pausedByFactPopup) {
      this.pausedByFactPopup = false;
      if (!(userDismissed && this.host.holdHeroInspectAfterCard())) {
        this.host.setPaused(false);
      }
    }
  }

  /** Restores the user’s preferred Gemini drawer text size (`11pt` or `12pt`) from `localStorage`. */
  public initGeminiFontSize(): void {
    let saved: string | null = null;
    try {
      saved = window.localStorage.getItem('deepforagers.geminiFontSize');
    } catch {
      saved = null;
    }
    this.setGeminiFontSize(normalizeGeminiFontSize(saved), false);
  }

  /** Applies `11pt` or `12pt` typography to the Gemini drawer and optionally persists the choice. */
  public setGeminiFontSize(size: GeminiChatFontSize, persist = true): void {
    if (
      this.geminiFontSize === size &&
      this.dom.geminiDrawer.dataset.fontSize === String(size)
    ) {
      return;
    }
    this.geminiFontSize = size;
    this.dom.geminiDrawer.dataset.fontSize = String(size);
    const isLarge = size === 12;
    this.dom.btnGeminiFontToggle.setAttribute('aria-pressed', String(isLarge));
    this.dom.btnGeminiFontToggle.setAttribute(
      'aria-label',
      isLarge ? 'Text size 12pt, switch to 11pt' : 'Text size 11pt, switch to 12pt'
    );
    this.dom.btnGeminiFontToggle.title = isLarge
      ? 'Text size: 12pt (click for 11pt)'
      : 'Text size: 11pt (click for 12pt)';
    if (persist) {
      try {
        window.localStorage.setItem('deepforagers.geminiFontSize', String(size));
      } catch {
        // Ignore storage restrictions in private browsing modes
      }
    }
  }

  /** Toggles between `11pt` and `12pt` typography in the Gemini drawer. */
  public toggleGeminiFontSize(): void {
    this.setGeminiFontSize(this.geminiFontSize === 12 ? 11 : 12, true);
  }

  /** Applies the live scene's depth-zone palette (`sunlight` | `twilight` | `midnight`) to the drawer. */
  private _applyGeminiZoneTheme(): void {
    const theme = resolveSceneZoneTheme(this.host.getState());
    this.dom.geminiDrawer.dataset.zone = theme;
    this.dom.geminiZoneBar.style.background = '';
  }

  /** Renders the 1-expanded `(2)` `(3)` starter-chip switcher in fixed spatial order. */
  private _setStarterChips(chips: readonly string[]): void {
    this.starterChips = [...chips];
    this.activeStarterChipIndex = 0;
    this.askedStarterChipIndices.clear();
    this.dom.geminiStarterChips.innerHTML = '';
    if (this.starterChips.length === 0) return;

    this.starterChips.forEach((chipText, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.chipIndex = String(idx);

      const numSpan = document.createElement('span');
      numSpan.className = 'gemini-chip-num';
      numSpan.setAttribute('aria-hidden', 'true');

      const bodySpan = document.createElement('span');
      bodySpan.className = 'gemini-chip-body';

      const bodyInner = document.createElement('span');
      bodyInner.className = 'gemini-chip-body-inner';

      const textSpan = document.createElement('span');
      textSpan.className = 'gemini-chip-text';
      textSpan.textContent = chipText;

      const sendSpan = document.createElement('span');
      sendSpan.className = 'gemini-chip-send';
      sendSpan.setAttribute('aria-hidden', 'true');
      sendSpan.textContent = '↗';

      bodyInner.appendChild(textSpan);
      bodyInner.appendChild(sendSpan);
      bodySpan.appendChild(bodyInner);
      btn.appendChild(numSpan);
      btn.appendChild(bodySpan);

      btn.addEventListener('click', () => {
        if (idx === this.activeStarterChipIndex) {
          if (this.chatStreaming) return;
          this.askedStarterChipIndices.add(idx);
          this.activeStarterChipIndex = nextStarterChipIndex(
            idx,
            this.askedStarterChipIndices,
            this.starterChips.length
          );
          this._renderStarterChipSwitcher();
          void this.submitGeminiQuestion(chipText);
        } else {
          this.activeStarterChipIndex = idx;
          this._renderStarterChipSwitcher();
        }
      });

      this.dom.geminiStarterChips.appendChild(btn);
    });

    this._renderStarterChipSwitcher();
  }

  private _renderStarterChipSwitcher(): void {
    if (this.starterChips.length === 0) {
      this.dom.geminiStarterChips.innerHTML = '';
      return;
    }

    const buttons = this.dom.geminiStarterChips.querySelectorAll<HTMLButtonElement>('button[data-chip-index]');
    buttons.forEach((btn) => {
      const idx = Number(btn.dataset.chipIndex);
      const chipText = this.starterChips[idx] ?? '';
      const isExpanded = idx === this.activeStarterChipIndex;
      const isAsked = this.askedStarterChipIndices.has(idx);
      const numLabel = isAsked ? '✓' : String(idx + 1);

      const numSpan = btn.querySelector<HTMLElement>('.gemini-chip-num');
      if (numSpan) {
        numSpan.textContent = numLabel;
      }

      if (isExpanded) {
        btn.className = isAsked
          ? 'gemini-chip is-expanded-chip is-asked'
          : 'gemini-chip is-expanded-chip';
        btn.disabled = this.chatStreaming;
        btn.setAttribute('aria-expanded', 'true');
        btn.setAttribute('aria-label', `Ask Kame: ${chipText}`);
        btn.title = 'Click to ask Kame';
      } else {
        btn.className = isAsked ? 'gemini-chip-tab is-asked' : 'gemini-chip-tab';
        btn.disabled = false;
        btn.setAttribute('aria-expanded', 'false');
        btn.setAttribute('aria-label', `Show suggested question ${idx + 1}: ${chipText}`);
        btn.title = `Question ${idx + 1}: ${chipText}`;
      }
    });
  }

  /** Appends story beat text with safe display-only highlight pills on quantitative science measurements. */
  private _appendStoryTextWithHighlights(container: HTMLElement, text: string): void {
    const tokens = tokenizeScienceHighlights(text);
    for (const token of tokens) {
      if (token.highlight) {
        const pill = document.createElement('span');
        pill.className = 'story-stat-pill';
        pill.textContent = token.text;
        container.appendChild(pill);
      } else if (token.text.length > 0) {
        container.appendChild(document.createTextNode(token.text));
      }
    }
  }

  /** Toggles the expanded reading-window layout for the Gemini Sidekick drawer. */
  public setGeminiExpanded(expanded: boolean): void {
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

  /** Opens the Gemini Sidekick drawer for the active subject or live scene, populates starter chips, and optionally sends `initialQuestion`. */
  public openGeminiDrawer(initialQuestion?: string, sceneFactData?: FactPopupData): void {
    const data = sceneFactData ?? this.activeFactData;
    if (!this.host.isGeminiEnabled() || !data) return;

    this.activeFactData = data;

    const snapshot = this._buildChatSnapshot(data);
    this.activeChatSnapshot = snapshot;
    this.activeFactData = null;
    this.activeChatScreenshot = this.host.captureSceneScreenshot?.() ?? null;
    this.activeStoryLog = null;
    this.activeInteractionId = null;
    this.chatAbortController?.abort();
    this.chatAbortController = null;
    this.stopGeminiSpeech();
    this._setChatStreaming(false);

    // Transfer pause ownership smoothly from fact popup / hover inspect to drawer.
    this.pausedByGeminiDrawer =
      this.pausedByFactPopup || this.host.isPausedByHeroHover() || (this.host.isStarted() && !this.host.isPaused());
    this.pausedByFactPopup = false;
    this.host.setPausedByHeroHover(false);
    if (this.host.isStarted() && !this.host.isPaused()) {
      this.host.setPaused(true);
    }

    this.dom.factPopup.classList.add('hidden');
    this.dom.appRoot.classList.add('gemini-open');
    this.dom.geminiDrawer.classList.remove('hidden', 'is-story-log');
    this.dom.geminiStoryProgress.classList.add('hidden');
    this.dom.geminiStarterChips.classList.remove('hidden');
    this.dom.geminiChatForm.classList.remove('hidden');
    this.dom.geminiFooter.classList.remove('hidden');
    this.dom.geminiOfflineNotice.classList.add('hidden');
    this.dom.geminiHistoryBar.classList.remove('hidden');
    this.closeStartOverConfirm(false);
    this.dom.geminiChatInput.placeholder = 'Ask Kame a follow-up question...';

    this._applyGeminiZoneTheme();

    this.host.renderEntityPortrait(this.dom.geminiPortrait, data.portraitTarget);
    this.closeMeetKameCard({ restoreFocus: false });
    this.dom.geminiEyebrowText.parentElement?.classList.add('hidden');
    this.dom.btnMeetKame.classList.remove('hidden');
    this.dom.btnMeetKame.disabled = false;
    this.dom.btnMeetKame.title = 'Meet Kame';
    this.dom.btnMeetKame.setAttribute('aria-label', 'Meet Kame');
    this.dom.geminiEyebrowIcon.innerHTML = kameIconSvg('kame-icon-svg', {
      stage: this.host.getKameStage(),
    });
    this._triggerKameMedallionGlow();
    this.dom.geminiEyebrowText.textContent = 'ASK KAME';
    this.dom.geminiEntityName.textContent = data.name;
    this.dom.geminiEntityName.title = data.name;
    const tempText = chatWaterTempText(snapshot);
    this.dom.geminiEntityMeta.textContent = `${snapshot.currentDepthMeters.toLocaleString()} m • ${snapshot.pressureAtm} atm${tempText ? ` • ${tempText}` : ''}${this.activeChatScreenshot ? ' • Live frame attached' : ''}`;
    this.dom.geminiFactSummary.textContent = data.desc;

    this._setStarterChips(getStarterChips(snapshot));

    this.dom.geminiMessages.innerHTML = '';
    this.dom.geminiChatInput.value = '';
    this.host.onSyncVoiceButtons();

    if (initialQuestion && initialQuestion.trim().length > 0) {
      void this.historyHelper.loadAndRender(false, true);
      void this.submitGeminiQuestion(initialQuestion.trim());
    } else {
      const hint = document.createElement('div');
      hint.className = 'gemini-empty-hint';
      hint.textContent =
        'Ask Kame anything about this dive — pick a question below or type your own.';
      this.dom.geminiMessages.appendChild(hint);
      if (
        document.activeElement instanceof HTMLElement &&
        this.dom.geminiDrawer.contains(document.activeElement)
      ) {
        document.activeElement.blur();
      }
      void this.historyHelper.loadAndRender(false, false);
    }
  }

  /**
   * Opens the Dive Story Log inside the bright ocean-framed Gemini corner drawer as one unified
   * story-paper timeline with a Gemini chat box directly underneath.
   * Works even when Gemini is offline (hiding the chat form while keeping the timeline readable).
   */
  public openStoryLogDrawer(storyLog: readonly StoryLogEntry[], sceneFactData: FactPopupData): void {
    const entries = [...storyLog];
    if (entries.length === 0) return;

    const snapshot = this._buildChatSnapshot(sceneFactData);
    this.activeChatSnapshot = snapshot;
    this.activeFactData = null;
    this.activeChatScreenshot = this.host.isGeminiEnabled() ? (this.host.captureSceneScreenshot?.() ?? null) : null;
    this.activeStoryLog = entries;
    this.activeInteractionId = null;
    this.chatAbortController?.abort();
    this.chatAbortController = null;
    this.stopGeminiSpeech();
    this._setChatStreaming(false);

    // Auto-pause the dive while reading/chatting, transferring pause ownership cleanly.
    this.pausedByGeminiDrawer =
      this.pausedByFactPopup || this.host.isPausedByHeroHover() || (this.host.isStarted() && !this.host.isPaused());
    this.pausedByFactPopup = false;
    this.host.setPausedByHeroHover(false);
    if (this.host.isStarted() && !this.host.isPaused()) {
      this.host.setPaused(true);
    }

    this.dom.factPopup.classList.add('hidden');
    this.dom.appRoot.classList.add('gemini-open');
    this.dom.geminiDrawer.classList.remove('hidden');
    this.dom.geminiDrawer.classList.add('is-story-log');
    this._applyGeminiZoneTheme();

    this.host.renderEntityPortrait(this.dom.geminiPortrait, sceneFactData.portraitTarget);
    this.closeMeetKameCard({ restoreFocus: false });
    const geminiOnline = this.host.isGeminiEnabled();
    this.dom.geminiEyebrowText.parentElement?.classList.toggle('hidden', geminiOnline);
    this.dom.btnMeetKame.classList.toggle('hidden', !geminiOnline);
    this.dom.btnMeetKame.disabled = !geminiOnline;
    this.dom.btnMeetKame.title = geminiOnline ? 'Meet Kame' : 'Dive Story Log';
    this.dom.btnMeetKame.setAttribute('aria-label', geminiOnline ? 'Meet Kame' : 'Dive Story Log');
    this.dom.geminiEyebrowIcon.innerHTML = geminiOnline
      ? kameIconSvg('kame-icon-svg', { stage: this.host.getKameStage() })
      : '';
    if (geminiOnline) {
      this._triggerKameMedallionGlow();
    } else {
      this.dom.btnMeetKame.classList.remove('is-glowing');
    }
    this.dom.geminiEyebrowText.textContent = geminiOnline ? 'YOUR STORY WITH KAME' : 'YOUR DIVE STORY LOG';
    this.dom.geminiEntityName.textContent = sceneFactData.name;
    this.dom.geminiEntityName.title = sceneFactData.name;
    const beatCountLabel = `${entries.length} ${entries.length === 1 ? 'beat' : 'beats'} logged`;
    this.dom.geminiEntityMeta.textContent = `${sceneFactData.depthLabel} • ${beatCountLabel}${this.activeChatScreenshot ? ' • Live frame attached' : ''}`;
    this.dom.geminiFactSummary.textContent = sceneFactData.desc;

    // Progress strip (episodes only, when chapter & chapterCount are present)
    const currentEntry = entries[entries.length - 1]!;
    const hasChapters =
      currentEntry.chapter !== undefined &&
      currentEntry.chapterCount !== undefined &&
      currentEntry.chapter >= 1 &&
      currentEntry.chapterCount >= 1;
    if (hasChapters) {
      const ch = Math.min(currentEntry.chapter!, currentEntry.chapterCount!);
      const total = currentEntry.chapterCount!;
      this.dom.geminiStoryProgress.classList.remove('hidden');
      this.dom.geminiProgressLabel.innerHTML = `<span class="gemini-progress-prefix-long">Chapter</span><span class="gemini-progress-prefix-short">Ch</span> ${ch} of ${total}`;
      this.dom.geminiProgressFill.style.width = `${Math.round((ch / total) * 100)}%`;
      const tel = formatStoryProgressTelemetry(currentEntry);
      this.dom.geminiProgressTelemetry.textContent = tel;
      this.dom.geminiProgressTelemetry.classList.toggle('hidden', tel.length === 0);
    } else {
      this.dom.geminiStoryProgress.classList.add('hidden');
      this.dom.geminiProgressTelemetry.textContent = '';
    }

    if (!geminiOnline) {
      this.host.refreshGeminiAvailability();
    }

    this.dom.geminiStarterChips.classList.toggle('hidden', !geminiOnline);
    this.dom.geminiChatForm.classList.toggle('hidden', !geminiOnline);
    this.dom.geminiFooter.classList.toggle('hidden', !geminiOnline);
    this.dom.geminiOfflineNotice.classList.toggle('hidden', geminiOnline);
    this.dom.geminiHistoryBar.classList.remove('hidden');
    this.closeStartOverConfirm(false);
    this.dom.geminiChatInput.value = '';
    this.dom.geminiChatInput.placeholder = 'Ask Kame about this story...';
    this.host.onSyncVoiceButtons();

    if (geminiOnline) {
      this._setStarterChips(getStarterChips(snapshot));
    } else {
      this._setStarterChips([]);
    }

    this.dom.geminiMessages.innerHTML = '';

    const paperCard = document.createElement('section');
    paperCard.className = 'story-paper-card';
    paperCard.setAttribute('aria-label', 'The story so far');

    const paperHeading = document.createElement('div');
    paperHeading.className = 'story-paper-heading';
    paperHeading.textContent = 'THE STORY SO FAR';
    paperCard.appendChild(paperHeading);

    const timeline = document.createElement('div');
    timeline.className = 'story-log-timeline';
    timeline.setAttribute('aria-label', 'Turn-by-turn dive story timeline');

    const storyEntries = entries.filter((entry) => entry.phase !== 'GEMINI VOICE Q&A');

    // In compact mode, keep <= 2 beats expanded by default; collapse earlier beats when 3+ beats exist.
    const collapseEarlierInCompact = storyEntries.length >= 3;
    let currentBeatEl: HTMLElement | null = null;

    storyEntries.forEach((entry, idx) => {
      const isCurrent = idx === storyEntries.length - 1;
      const isCollapsible = !isCurrent && collapseEarlierInCompact;

      const item = document.createElement('article');
      item.className = isCurrent
        ? 'story-log-item is-current'
        : isCollapsible
          ? 'story-log-item is-collapsible'
          : 'story-log-item';
      if (isCurrent) {
        currentBeatEl = item;
      }

      const dot = document.createElement('span');
      dot.className = isCurrent ? 'story-log-dot is-current' : 'story-log-dot';
      dot.setAttribute('aria-hidden', 'true');
      const dotEmoji = document.createElement('span');
      dotEmoji.textContent = entry.icon || '🌊';
      dot.appendChild(dotEmoji);

      const content = document.createElement('div');
      content.className = 'story-log-content';

      const row1 = document.createElement('div');
      row1.className = 'story-log-meta';
      const metaLeft = document.createElement('span');
      metaLeft.className = 'story-log-meta-left';
      const metaText = document.createElement('span');
      metaText.textContent = formatStoryEntryMeta(entry);
      metaLeft.appendChild(metaText);
      if (isCurrent) {
        const nowBadge = document.createElement('span');
        nowBadge.className = 'story-log-now-badge';
        nowBadge.textContent = 'NOW';
        metaLeft.appendChild(nowBadge);
      }
      row1.appendChild(metaLeft);

      if (isCollapsible) {
        const chevron = document.createElement('span');
        chevron.className = 'story-log-chevron';
        chevron.setAttribute('aria-hidden', 'true');
        chevron.textContent = '▸';
        row1.appendChild(chevron);
      }

      const row2 = document.createElement('div');
      row2.className = 'story-log-body';
      const heading = document.createElement('strong');
      heading.className = 'story-log-title';
      heading.textContent = entry.title;
      const copy = document.createElement('p');
      copy.className = 'story-log-text';
      this._appendStoryTextWithHighlights(copy, entry.text);

      row2.appendChild(heading);
      row2.appendChild(copy);
      content.appendChild(row1);
      content.appendChild(row2);

      if (isCollapsible) {
        item.setAttribute('role', 'button');
        item.tabIndex = 0;
        item.setAttribute('aria-expanded', 'false');
        const toggleBeat = (): void => {
          if (this.geminiExpanded) return;
          const nowOpen = item.classList.toggle('is-open');
          item.setAttribute('aria-expanded', String(nowOpen));
          const chev = item.querySelector('.story-log-chevron');
          if (chev) chev.textContent = nowOpen ? '▾' : '▸';
        };
        item.addEventListener('click', toggleBeat);
        item.addEventListener('keydown', (e: KeyboardEvent) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggleBeat();
          }
        });
      }

      item.appendChild(dot);
      item.appendChild(content);
      timeline.appendChild(item);
    });

    if (hasChapters && currentEntry.chapter! < currentEntry.chapterCount!) {
      const nextCh = currentEntry.chapter! + 1;
      const upcoming = document.createElement('div');
      upcoming.className = 'story-log-item is-upcoming';
      upcoming.setAttribute('aria-label', `Chapter ${nextCh} coming up`);

      const qDot = document.createElement('span');
      qDot.className = 'story-log-dot is-upcoming';
      qDot.setAttribute('aria-hidden', 'true');
      qDot.textContent = '?';

      const upContent = document.createElement('div');
      upContent.className = 'story-log-content';
      const upMeta = document.createElement('div');
      upMeta.className = 'story-log-meta';
      upMeta.textContent = `Chapter ${nextCh}`;
      const upText = document.createElement('p');
      upText.className = 'story-log-upcoming-text';
      upText.textContent = 'Keep diving to find out what happens next';

      upContent.appendChild(upMeta);
      upContent.appendChild(upText);
      upcoming.appendChild(qDot);
      upcoming.appendChild(upContent);
      timeline.appendChild(upcoming);
    }

    paperCard.appendChild(timeline);

    const footer = document.createElement('div');
    footer.className = 'story-paper-footer';
    footer.textContent = geminiOnline
      ? '✦ Kame knows this whole story — pick a question below or ask anything.'
      : 'Gemini chat is currently offline (set GEMINI_API_KEY on the server to chat about this story).';
    paperCard.appendChild(footer);

    this.dom.geminiMessages.appendChild(paperCard);

    if (
      document.activeElement instanceof HTMLElement &&
      this.dom.geminiDrawer.contains(document.activeElement)
    ) {
      document.activeElement.blur();
    }

    void this.historyHelper.loadAndRender(true, false);

    // Gentle scroll-to-NOW: only scroll when NOW sits below the fold, leaving ~28px of prior context peeking above.
    this.dom.geminiMessages.scrollTop = 0;
    const nowEl = currentBeatEl as HTMLElement | null;
    if (nowEl) {
      requestAnimationFrame(() => {
        const container = this.dom.geminiMessages;
        if (!nowEl.isConnected || this.dom.geminiDrawer.classList.contains('hidden')) return;
        const containerRect = container.getBoundingClientRect();
        const nowRect = nowEl.getBoundingClientRect();
        if (nowRect.bottom > containerRect.bottom || nowRect.top < containerRect.top) {
          const offsetWithinScroll = nowRect.top - containerRect.top + container.scrollTop;
          container.scrollTop = Math.max(0, Math.round(offsetWithinScroll - 28));
        }
      });
    }
  }

  /** Aborts any in-flight stream, stops Read Aloud speech, hides the Gemini drawer, and optionally resumes the dive. */
  public closeGeminiDrawer(resumeIfPaused: boolean): void {
    if (this.isFactOpen() && this.factOpenedFromChat) {
      this.closeFactPopup(false);
    }
    this.chatAbortController?.abort();
    this.chatAbortController = null;
    this.historyHelper.cancelPendingLoads();
    this.liveVoiceCard?.root.remove();
    this.liveVoiceCard = null;
    this.stopGeminiSpeech();
    this.dom.btnMeetKame.classList.remove('is-glowing');
    this.closeMeetKameCard({ restoreFocus: false });
    this.closeStartOverConfirm(false);
    this.dom.geminiOfflineNotice.classList.add('hidden');
    this._setChatStreaming(false);
    this.setGeminiExpanded(false);
    const wasStoryLog = this.dom.geminiDrawer.classList.contains('is-story-log');
    const wasFocusInDrawer =
      document.activeElement instanceof HTMLElement &&
      this.dom.geminiDrawer.contains(document.activeElement);
    if (wasFocusInDrawer) {
      (document.activeElement as HTMLElement).blur();
    }
    this.dom.geminiDrawer.classList.add('hidden');
    this.dom.geminiDrawer.classList.remove('is-story-log');
    this.dom.geminiStoryProgress.classList.add('hidden');
    this.dom.geminiStarterChips.classList.remove('hidden');
    this.dom.geminiChatForm.classList.remove('hidden');
    this.dom.appRoot.classList.remove('gemini-open');
    this.activeChatScreenshot = null;
    this.activeStoryLog = null;
    this.activeFactData = null;
    if ((wasFocusInDrawer || wasStoryLog) && this.host.isStarted() && !this.dom.btnStoryArchive.disabled) {
      this.dom.btnStoryArchive.focus();
    }
    if (resumeIfPaused && this.pausedByGeminiDrawer) {
      this.pausedByGeminiDrawer = false;
      this.host.setPaused(false);
    } else if (!resumeIfPaused) {
      this.pausedByGeminiDrawer = false;
    }
    if (this.host.isPendingAppReload()) {
      this.host.scheduleAppReload();
    }
  }

  /** Returns true while a text chat response is currently streaming. */
  public isChatStreaming(): boolean {
    return this.chatStreaming;
  }

  public isStartOverConfirmOpen(): boolean { return this.historyHelper.isStartOverConfirmOpen(); }
  public openStartOverConfirm(): void { this.historyHelper.openStartOverConfirm(); }
  public closeStartOverConfirm(restoreFocus: boolean): void { this.historyHelper.closeStartOverConfirm(restoreFocus); }
  public async confirmStartOver(): Promise<void> { await this.historyHelper.confirmStartOver(); }
  public async clearAllSavedChats(): Promise<void> { await this.historyHelper.clearAllSavedChats(); }
  public updateHistoryLayout(): void { this.historyHelper.updateLayout(); }

  public updateLiveVoiceTurn(
    state: { phase: 'listening' | 'thinking' | 'answering'; question: string; answer: string } | null
  ): void {
    if (!state || !this.isGeminiOpen()) {
      this.liveVoiceCard?.root.remove();
      this.liveVoiceCard = null;
      return;
    }
    this.dom.geminiMessages.querySelector('.gemini-empty-hint')?.remove();
    const cleanQ = state.question.trim() || 'Listening…';
    if (!this.liveVoiceCard || !this.liveVoiceCard.root.isConnected) {
      this.liveVoiceCard = this._createUnifiedQaCard(cleanQ, {
        isVoice: true,
        isStreaming: true,
        subjectName: this.activeChatSnapshot?.name,
        readOnly: !this.host.isGeminiEnabled(),
      });
      this.dom.geminiMessages.appendChild(this.liveVoiceCard.root);
    } else {
      updateQaCardQuestionLabel(this.liveVoiceCard.root, cleanQ, true);
    }
    const cleanA = state.answer.trim();
    this.liveVoiceCard.answerWrap.classList.toggle('is-streaming', state.phase !== 'answering' || !cleanA);
    if (state.phase === 'answering' && cleanA) {
      appendFormattedChatText(this.liveVoiceCard.answerBody, cleanA);
    } else {
      this.liveVoiceCard.answerBody.textContent = state.phase === 'thinking' ? 'Kame is thinking…' : '';
    }
    this.dom.geminiMessages.scrollTop = this.dom.geminiMessages.scrollHeight;
  }

  /** Appends a completed voice Q&A turn into the open Kame chat drawer as a unified Q&A card. */
  public appendVoiceTurnToDrawer(question: string, answer: string): void {
    const cleanQ = question.trim();
    const cleanA = answer.trim();
    if (!cleanQ && !cleanA) return;
    this.dom.geminiMessages.querySelector('.gemini-empty-hint')?.remove();
    const turnId = crypto.randomUUID();
    const liveCard = this.liveVoiceCard;
    this.liveVoiceCard = null;
    const card = liveCard && liveCard.root.isConnected
      ? liveCard
      : this._createUnifiedQaCard(cleanQ || 'Voice question', {
          isVoice: true,
          isStreaming: false,
          turnId,
          subjectName: this.activeChatSnapshot?.name,
          readOnly: !this.host.isGeminiEnabled(),
        });
    card.root.dataset.turnId = turnId;
    card.answerWrap.classList.remove('is-streaming');
    updateQaCardQuestionLabel(card.root, cleanQ || 'Voice question', true);
    if (cleanA) {
      appendFormattedChatText(card.answerBody, cleanA);
      if (this._isBrowserSpeechSupported()) {
        card.footer.classList.remove('hidden');
        card.speakBtn.addEventListener('click', () => {
          this._toggleSpeakGeminiReply(card.speakBtn, cleanA);
        });
      }
      const experienceKey = this.host.getExperienceKey();
      const subjectName = this.activeChatSnapshot?.name;
      void this.host.chatHistory
        .savePair({
          experienceKey,
          question: cleanQ || 'Voice question',
          answer: cleanA,
          mode: 'voice',
          subjectName,
          turnId,
        })
        .then((saved) => {
          if (saved) {
            this.historyHelper.recordSavedPair(saved);
          }
        });
    }
    this.dom.geminiMessages.appendChild(card.root);
    this.dom.geminiMessages.scrollTop = this.dom.geminiMessages.scrollHeight;
  }

  /** Cancels active browser Read Aloud playback and restores ocean SFX ducking. */
  public stopGeminiSpeech(): void {
    this.chatSpeechToken++;
    if (this.activeSpeakBtn) {
      const btn = this.activeSpeakBtn;
      this.activeSpeakBtn = null;
      btn.classList.remove('is-speaking');
      btn.setAttribute('aria-pressed', 'false');
      btn.setAttribute('aria-label', 'Read response aloud');
      btn.title = 'Read aloud';
      btn.innerHTML = `${iconHtml('volume2', 'icon-2xs')}<span>Read aloud</span>`;
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore browser speech cancellation errors
      }
    }

    if (!this.host.isNarratorSpeaking()) {
      this.host.setAudioDucking(false);
    }
  }

  /** Streams a question to `/api/chat`, renders incremental markdown deltas, and attaches Read Aloud when done. */
  public async submitGeminiQuestion(question: string, replayTurn?: HTMLElement): Promise<void> {
    if (!this.activeChatSnapshot || this.chatStreaming) return;

    const cleanQ = question.trim();
    if (!cleanQ) return;

    const emptyHint = this.dom.geminiMessages.querySelector('.gemini-empty-hint');
    if (emptyHint) {
      emptyHint.remove();
    }

    const replayTurnId = replayTurn?.dataset.turnId;
    const turnId = replayTurnId || crypto.randomUUID();
    const experienceKey = this.host.getExperienceKey();
    const subjectName = this.activeChatSnapshot.name;

    const card = this._createUnifiedQaCard(cleanQ, {
      isStreaming: true,
      turnId,
      subjectName,
      readOnly: !this.host.isGeminiEnabled(),
    });
    if (replayTurn && replayTurn.isConnected) {
      if (this.activeSpeakBtn && replayTurn.contains(this.activeSpeakBtn)) {
        this.stopGeminiSpeech();
      }
      replayTurn.replaceWith(card.root);
    } else {
      this.dom.geminiMessages.appendChild(card.root);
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
      card.footer.classList.remove('hidden');
      card.speakBtn.addEventListener('click', () => {
        this._toggleSpeakGeminiReply(card.speakBtn, spokenText);
      });
    };

    try {
      let recentTurns = undefined;
      if (!this.activeInteractionId) {
        const storedMessages = await this.host.chatHistory.loadMessages(experienceKey);
        const filteredMessages = replayTurnId
          ? storedMessages.filter((m) => m.turn_id !== replayTurnId)
          : storedMessages;
        const slice = recentTurnsForContext(filteredMessages);
        if (slice.length > 0) {
          recentTurns = slice;
        }
      }

      await streamChatQuestion({
        question: cleanQ,
        snapshot: this.activeChatSnapshot,
        previousInteractionId: this.activeInteractionId ?? undefined,
        screenshot:
          !this.activeInteractionId && this.activeChatScreenshot
            ? this.activeChatScreenshot
            : undefined,
        storyLog:
          !this.activeInteractionId && this.activeStoryLog && this.activeStoryLog.length > 0
            ? this.activeStoryLog
            : undefined,
        recentTurns,
        signal: controller.signal,
        onDelta: (delta) => {
          fullText += delta;
          appendFormattedChatText(card.answerBody, fullText);
          this.dom.geminiMessages.scrollTop = this.dom.geminiMessages.scrollHeight;
        },
        onDone: (interactionId) => {
          card.answerWrap.classList.remove('is-streaming');
          if (interactionId) {
            this.activeInteractionId = interactionId;
          }
          if (!fullText && !hadError) {
            const quietMsg =
              'Hmm, the deep sea stayed quiet on that one—try asking another way!';
            card.answerBody.textContent = quietMsg;
            enableSpeakButton(quietMsg);
          } else {
            enableSpeakButton(fullText);
            if (!hadError && fullText.trim().length > 0) {
              void this.host.chatHistory
                .savePair({
                  experienceKey,
                  question: cleanQ,
                  answer: fullText,
                  mode: 'text',
                  subjectName,
                  turnId,
                })
                .then((saved) => {
                  if (saved) {
                    this.historyHelper.recordSavedPair(saved);
                  }
                });
            }
          }
          requestAnimationFrame(() => {
            this.dom.geminiMessages.scrollTop = this.dom.geminiMessages.scrollHeight;
          });
        },
        onError: (errMsg) => {
          hadError = true;
          card.answerWrap.classList.remove('is-streaming');
          const errNote = document.createElement('div');
          errNote.className = 'gemini-msg gemini-msg-error gemini-qa-error';
          errNote.textContent = errMsg;
          if (!fullText) {
            card.answerBody.replaceWith(errNote);
          } else {
            card.answerWrap.appendChild(errNote);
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

  /** Updates the top-bar Field Guide badge and accessible label with total unique prey + wildlife species discovered. */
  public updateSpottedBadge(): void {
    const total = this.host.getDiscoveredPrey().size + this.host.getDiscoveredWildlife().size;
    this.dom.spottedCount.textContent = String(total);
    this.dom.btnGuide.setAttribute('aria-label', `Open Field Guide (${total} discovered)`);
  }

  /** Returns the currently selected Field Guide tab. */
  public getActiveGuideTab(): GuideTab {
    return this.activeGuideTab;
  }

  /** Renders and displays the Polar Field Guide modal for the currently selected tab. */
  public openFieldGuide(): void {
    this.renderFieldGuide(this.activeGuideTab);
    this.dom.guideOverlay.classList.remove('hidden');
  }

  /** Closes the Polar Field Guide modal. */
  public closeFieldGuide(): void {
    this.dom.guideOverlay.classList.add('hidden');
  }

  /** Switches active Field Guide tab and resets the category filter chip. */
  public selectGuideTab(tab: GuideTab): void {
    this.activeGuideTab = tab;
    this.activeGuideFilter = 'all';
    this.renderFieldGuide(tab);
  }

  /** Renders the filtered species or physiological superpower cards and overall discovery progress bar. */
  public renderFieldGuide(tab: GuideTab): void {
    const discoveredPrey = this.host.getDiscoveredPrey();
    const discoveredWildlife = this.host.getDiscoveredWildlife();
    const s = this.host.getState();

    const totalPrey = PREY_CATALOG.length;
    const totalWildlife = WILDLIFE_CATALOG.length;
    const totalSpecies = totalPrey + totalWildlife;
    const foundSpecies = discoveredPrey.size + discoveredWildlife.size;
    const pct = totalSpecies > 0 ? Math.round((foundSpecies / totalSpecies) * 100) : 0;

    this.dom.guideProgressText.textContent = `${foundSpecies} / ${totalSpecies} Discovered`;
    this.dom.guideProgressFill.style.width = `${pct}%`;
    this.dom.tabCountPrey.textContent = `${discoveredPrey.size}/${totalPrey}`;
    this.dom.tabCountNeighbors.textContent = `${discoveredWildlife.size}/${totalWildlife}`;

    this._renderGuideFilters(tab);

    const container = this.dom.guideContent;
    container.innerHTML = '';
    const filter = this.activeGuideFilter;

    if (tab === 'prey') {
      const items = PREY_CATALOG.filter((p) => {
        if (filter === 'discovered') return discoveredPrey.has(p.id);
        if (filter === 'pelagic' || filter === 'benthic') return p.habitat === filter;
        return true;
      });

      if (items.length === 0) {
        container.innerHTML =
          '<div class="guide-empty">No prey match this filter yet — keep diving to build your specimen archive!</div>';
        return;
      }

      for (const p of items) {
        const found = discoveredPrey.has(p.id);
        const habitatLabel = p.habitat === 'benthic' ? 'Seafloor' : 'Midwater';
        const zoneColor = p.maxDepth > 1000 ? '#a78bfa' : '#4d8cff';
        const hunterTag = preyHunterTag(p.id, s.diver);
        const exclusiveTag = hunterTag
          ? `<span class="specimen-tag">${hunterTag}</span>`
          : '';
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
        if (filter === 'discovered') return discoveredWildlife.has(w.id);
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
        const found = discoveredWildlife.has(w.id);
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
          <div class="comparison-col">
            <strong class="comparison-head">${diverSilhouetteSvg('penguin', 'diver-svg-sm')} Emperor Penguin (Antarctic Fast Ice • 565 m)</strong>
            45% air sacs &amp; rigid lungs • Micro-bubble drag boost outruns Leopard seals &amp; rockets +2 m onto fast ice • 4s ice-shelf micro-naps.
          </div>
        </div>
      `;
      if (filter === 'all') {
        container.appendChild(comparison);
      }

      const filtered = WHALE_ADAPTATIONS.filter((a) => (filter !== 'all' ? a.diver === filter : true));
      const sorted = [...filtered].sort((a, b) => {
        if (a.diver === s.diver && b.diver !== s.diver) return -1;
        if (a.diver !== s.diver && b.diver === s.diver) return 1;
        return 0;
      });
      for (const a of sorted) {
        const el = document.createElement('div');
        el.className = 'guide-item discovered';
        const diverIcon = diverSilhouetteSvg(a.diver, 'diver-svg-xs');
        const diverLabel = DIVER_SPECS[a.diver].shortLabel;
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

  private _buildChatSnapshot(data: FactPopupData): ChatEntitySnapshot {
    return buildChatSnapshot(this.host.getState(), data);
  }

  private _setChatStreaming(streaming: boolean): void {
    this.chatStreaming = streaming;
    this.dom.geminiChatInput.disabled = streaming;
    this.dom.btnGeminiSend.classList.toggle('is-streaming', streaming);
    this.host.onSyncVoiceButtons();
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

  private _createUnifiedQaCard(
    questionText: string,
    options?: { isStreaming?: boolean; isVoice?: boolean; turnId?: string; subjectName?: string; readOnly?: boolean }
  ): ReturnType<typeof buildUnifiedQaCardDom> {
    const subjectName = options?.subjectName;
    const resolvedFact = subjectName ? this.host.resolveSubjectFactData?.(subjectName) : undefined;
    return buildUnifiedQaCardDom(questionText, {
      ...options,
      subjectTarget: resolvedFact?.portraitTarget,
      replayDisabled: this.chatStreaming,
      speakFooter: this._createSpeakButtonFooter(),
      onRenderPortrait: (canvas, target) => this.host.renderEntityPortrait(canvas, target),
      onSubjectClick: resolvedFact
        ? (coinBtn) => {
            const factData = (subjectName && this.host.resolveSubjectFactData?.(subjectName)) || resolvedFact;
            const rect = coinBtn.getBoundingClientRect();
            this.factReturnFocusEl = coinBtn;
            this.showFactPopup({ ...factData, openedFromChat: true, anchorX: rect.left + rect.width / 2, anchorY: rect.top + rect.height / 2 });
          }
        : undefined,
      onCopy: () => this._copyTextToClipboard(questionText),
      onReplay: (card) => {
        if (this.chatStreaming) return;
        this.dom.geminiChatInput.value = questionText;
        this.dom.geminiChatInput.focus();
        void this.submitGeminiQuestion(questionText, card);
      },
      onDelete: (card) => {
        const nextTarget = findNextDeleteFocusTarget(this.dom.geminiMessages, card);
        if (this.activeSpeakBtn && card.contains(this.activeSpeakBtn)) {
          this.stopGeminiSpeech();
        }
        const turnId = card.dataset.turnId;
        card.remove();
        if (turnId) {
          this.historyHelper.removeTurnId(turnId);
        } else {
          this.historyHelper.updateStartOverVisibility();
        }
        if (nextTarget && nextTarget.isConnected) {
          nextTarget.focus();
        } else if (!this.dom.geminiChatForm.classList.contains('hidden')) {
          this.dom.geminiChatInput.focus();
        }
      },
    });
  }

  private _createSpeakButtonFooter(): {
    footer: HTMLDivElement;
    speakBtn: HTMLButtonElement;
  } {
    const footer = document.createElement('div');
    footer.className = 'gemini-bubble-footer hidden';

    const speakBtn = document.createElement('button');
    speakBtn.type = 'button';
    speakBtn.className = 'gemini-msg-action-btn gemini-speak-btn';
    speakBtn.dataset.action = 'speak';
    speakBtn.setAttribute('aria-pressed', 'false');
    speakBtn.setAttribute('aria-label', 'Read response aloud');
    speakBtn.title = 'Read aloud';
    speakBtn.innerHTML = `${iconHtml('volume2', 'icon-2xs')}<span>Read aloud</span>`;

    footer.appendChild(speakBtn);
    return { footer, speakBtn };
  }

  private _isBrowserSpeechSupported(): boolean {
    return (
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      typeof SpeechSynthesisUtterance !== 'undefined'
    );
  }

  private _getSpeechVoices(synth: SpeechSynthesis): SpeechSynthesisVoice[] {
    const live = synth.getVoices();
    if (live.length > 0) {
      this.cachedSpeechVoices = live;
    }
    if (!this.speechVoicesBound && typeof synth.addEventListener === 'function') {
      this.speechVoicesBound = true;
      synth.addEventListener('voiceschanged', () => {
        const next = synth.getVoices();
        if (next.length > 0) {
          this.cachedSpeechVoices = next;
        }
      });
    }
    return this.cachedSpeechVoices;
  }

  private _toggleSpeakGeminiReply(btn: HTMLButtonElement, rawText: string): void {
    if (!this._isBrowserSpeechSupported()) return;

    if (this.activeSpeakBtn === btn) {
      this.stopGeminiSpeech();
      return;
    }

    this.host.stopNarrator();
    this.stopGeminiSpeech();

    const chunks = splitSpeechChunks(rawText);
    if (chunks.length === 0) return;

    const token = ++this.chatSpeechToken;
    this.activeSpeakBtn = btn;
    btn.classList.add('is-speaking');
    btn.setAttribute('aria-pressed', 'true');
    btn.setAttribute('aria-label', 'Stop reading aloud');
    btn.title = 'Stop reading';
    btn.innerHTML = `${iconHtml('square', 'icon-2xs')}<span>Stop</span>`;
    this.host.setAudioDucking(true);

    const synth = window.speechSynthesis;
    const voices = this._getSpeechVoices(synth);
    const chosen = pickReadAloudVoice(voices);
    let started = false;
    let retriedFallback = false;
    let activeGeneration = 0;

    const speakChunks = (startIndex: number, voice: SpeechSynthesisVoice | null): void => {
      const gen = ++activeGeneration;
      for (let i = startIndex; i < chunks.length; i++) {
        const utterance = new SpeechSynthesisUtterance(chunks[i]);
        if (voice) {
          utterance.voice = voice;
          utterance.lang = voice.lang;
        } else {
          utterance.lang = 'en-GB';
        }
        utterance.rate = 0.96;
        utterance.pitch = 1.0;
        utterance.volume = 1.0;

        utterance.onstart = () => {
          if (token !== this.chatSpeechToken || gen !== activeGeneration) return;
          started = true;
        };
        if (i === chunks.length - 1) {
          utterance.onend = () => {
            if (token !== this.chatSpeechToken || gen !== activeGeneration) return;
            this.stopGeminiSpeech();
          };
        }
        utterance.onerror = () => {
          if (token !== this.chatSpeechToken || gen !== activeGeneration) return;
          if (!started && !retriedFallback && voice) {
            retriedFallback = true;
            const fallbackVoice = pickReadAloudVoice(voices.filter((v) => v !== voice));
            activeGeneration++;
            synth.cancel();
            speakChunks(i, fallbackVoice);
            return;
          }
          this.stopGeminiSpeech();
        };

        synth.speak(utterance);
      }
    };

    try {
      speakChunks(0, chosen);
    } catch {
      if (token === this.chatSpeechToken) {
        this.stopGeminiSpeech();
      }
    }
  }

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
        { id: 'penguin', label: 'Emperor Penguin' },
        { id: 'leatherback', label: 'Leatherback' },
        { id: 'beaked_whale', label: 'Beaked Whale' },
        { id: 'bluefin_tuna', label: 'Bluefin Tuna' },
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
        this.renderFieldGuide(this.activeGuideTab);
      });
      this.dom.guideFilters.appendChild(btn);
    }
  }
}

// ==================== IDEA 15: EXPEDITION ATLAS LANDING CONTROLLER ====================

interface AtlasCatalogEntry {
  readonly id: string;
  readonly kind: 'diver' | 'episode';
  readonly diverId?: DiverSpecies;
  readonly episodeId?: RareEpisodeId;
  readonly title: string;
  readonly shortLabel: string;
  readonly emoji: string;
  readonly badge: string;
  readonly tag: string;
  readonly description: string;
  readonly placeName: string;
  readonly scientificName?: string;
  readonly lat: number;
  readonly lon: number;
}

export interface ExpeditionAtlasCallbacks {
  onLaunchDiver(diver: DiverSpecies): void;
  onLaunchEpisode(episode: RareEpisodeId): void;
  onClusterChange?(clusterId: AtlasClusterId | null): void;
  isReducedMotion(): boolean;
  renderCarouselVisual?(
    canvas: HTMLCanvasElement,
    target: { kind: 'diver'; diverId: DiverSpecies } | { kind: 'episode'; episodeId: RareEpisodeId }
  ): void;
}

/**
 * Manages the Living Ocean Expedition Atlas on the landing overlay:
 * Equal-Earth canvas painting, living animated habitat clusters, smooth regional zoom +
 * deterministic auto-spiderfy, viewport-clamped hover/tap preview cards, and the `All 15` list fallback.
 */
export class ExpeditionAtlasController {
  private static readonly KEYBOARD_PREVIEW_DWELL_MS = 1000;
  private static readonly CAROUSEL_DWELL_SEC = 3.8;
  private static readonly CAROUSEL_TRANSITION_MS = 380;

  private readonly entries: readonly AtlasCatalogEntry[];
  private readonly entryMap = new Map<string, AtlasCatalogEntry>();
  private readonly pinInputs: readonly AtlasPinInput[];
  private readonly ctx: CanvasRenderingContext2D | null;

  private carouselOrder: string[] = [];
  private carouselIndex = 0;
  private carouselElapsedSec = 0;
  private carouselPaused = false;
  private carouselSwapTimer: number | null = null;

  private viewMode: 'atlas' | 'list' = 'atlas';
  private activeClusterId: AtlasClusterId | null = null;
  private focusedTargetId: string | null = null;
  private returnClusterFocusId: AtlasClusterId | null = null;
  private previewTargetId: string | null = null;
  private previewPinnedByTap = false;
  private hoverCloseTimer: number | null = null;
  private keyboardPreviewTimer: number | null = null;
  private suppressNextFocusPreview = false;
  private hoverSuppressedUntilMove = false;
  private lastPointerPos: { x: number; y: number } | null = null;
  private suppressUnlockAnchor: { x: number; y: number } | null = null;

  // Smooth camera state (World View <-> Regional Cluster Zoom)
  private camLat = 0;
  private camLon = 0;
  private camZoom = 1;
  private fromLat = 0;
  private fromLon = 0;
  private fromZoom = 1;
  private toLat = 0;
  private toLon = 0;
  private toZoom = 1;
  private animT = 1;
  private readonly animDurationSec = 0.62;

  private clusterCycleElapsed = 0;
  private clusterCycleStep = 0;
  private lastCssWidth = 0;
  private lastCssHeight = 0;
  private currentLayout: AtlasLayoutResult | null = null;
  private needsRepaint = true;
  private searchQuery = '';
  private matchedIds = new Set<string>();

  constructor(
    private readonly dom: DomRefs,
    private readonly callbacks: ExpeditionAtlasCallbacks
  ) {
    this.ctx = this.dom.atlasCanvas.getContext('2d');
    this.entries = this._buildCatalog();
    for (const entry of this.entries) {
      this.entryMap.set(entry.id, entry);
      this.matchedIds.add(entry.id);
    }
    this.pinInputs = this.entries.map((e) => ({
      id: e.id,
      kind: e.kind,
      lat: e.lat,
      lon: e.lon,
      label: e.shortLabel,
    }));

    this._syncTotalCountLabels();
    this._initCarousel();
    this._renderListFallback();
    this._bindEvents();
  }

  private _syncTotalCountLabels(): void {
    const total = this.entries.length;
    const diverCount = this.entries.filter((e) => e.kind === 'diver').length;
    const epCount = total - diverCount;
    const heroCount = document.getElementById('atlas-total-count');
    if (heroCount) heroCount.textContent = String(total);
    const legendDivers = document.getElementById('atlas-legend-divers');
    if (legendDivers) legendDivers.textContent = `Foraging Heroes (${diverCount})`;
    const legendEps = document.getElementById('atlas-legend-episodes');
    if (legendEps) legendEps.textContent = `Deep-Sea Stories (${epCount})`;
    const listCount = document.getElementById('atlas-list-count');
    if (listCount) listCount.textContent = `All ${total}`;
    this.dom.atlasListView.setAttribute('aria-label', `All ${total} Ocean Expeditions`);
  }

  private _buildCatalog(): AtlasCatalogEntry[] {
    const out: AtlasCatalogEntry[] = [];
    for (const diverId of DIVER_ORDER) {
      const spec = DIVER_SPECS[diverId];
      out.push({
        id: `diver:${diverId}`,
        kind: 'diver',
        diverId,
        title: spec.chatLabel,
        shortLabel: spec.shortLabel,
        emoji: spec.bioCard.emoji,
        badge: spec.bioCard.subtitle,
        tag: spec.oxygenStores.pillLabel,
        description: spec.bioCard.description,
        placeName: spec.location.name,
        scientificName: spec.bioCard.name,
        lat: spec.location.lat,
        lon: spec.location.lon,
      });
    }
    for (const ep of Object.values(EPISODE_CATALOG)) {
      out.push({
        id: `episode:${ep.id}`,
        kind: 'episode',
        episodeId: ep.id,
        title: ep.title,
        shortLabel: ep.shortTitle,
        emoji: ep.emoji,
        badge: `${ep.depthLabel} • ${ep.durationLabel}`,
        tag: `4 Chapters • ${ep.chapters[0]}`,
        description: ep.scienceHook,
        placeName: ep.location.name,
        scientificName: ep.featureFact.name,
        lat: ep.location.lat,
        lon: ep.location.lon,
      });
    }
    return out;
  }

  private _bindEvents(): void {
    this.dom.btnViewAtlas.addEventListener('click', () => this.setViewMode('atlas'));
    this.dom.btnViewList.addEventListener('click', () => this.setViewMode('list'));
    this.dom.btnAtlasBack.addEventListener('click', () => this.stepOutCluster());
    this.dom.atlasSearchInput.addEventListener('input', () => {
      this.setSearchQuery(this.dom.atlasSearchInput.value);
    });
    this.dom.btnAtlasSearchClear.addEventListener('click', () => {
      this.clearSearch(false);
      this.focusSearch();
    });
    this.dom.atlasCarousel.addEventListener('mouseenter', () => {
      this.carouselPaused = true;
    });
    this.dom.atlasCarousel.addEventListener('mouseleave', () => {
      this.carouselPaused = false;
    });
    this.dom.atlasCarousel.addEventListener('focusin', () => {
      this.carouselPaused = true;
    });
    this.dom.atlasCarousel.addEventListener('focusout', (e: FocusEvent) => {
      const next = e.relatedTarget as Node | null;
      if (!next || !this.dom.atlasCarousel.contains(next)) {
        this.carouselPaused = false;
      }
    });
    this.dom.btnCarouselPrev.addEventListener('click', () => this._advanceCarousel(-1));
    this.dom.btnCarouselNext.addEventListener('click', () => this._advanceCarousel(1));
    this.dom.atlasCarouselCard.addEventListener('click', () => this._launchActiveCarouselEntry());
    this.dom.atlasCarouselCard.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this._launchActiveCarouselEntry();
      }
    });

    // Clicking open ocean inside the map zooms back out (when zoomed in) or dismisses a tapped preview card
    this.dom.atlasCanvas.addEventListener('click', () => {
      if (this.previewPinnedByTap) {
        this.hidePreview();
        return;
      }
      if (this.activeClusterId !== null) {
        this.stepOutCluster();
      }
    });

    this.dom.atlasPreviewCard.addEventListener('mouseenter', () => {
      if (this.hoverCloseTimer !== null) {
        window.clearTimeout(this.hoverCloseTimer);
        this.hoverCloseTimer = null;
      }
    });

    this.dom.atlasPreviewCard.addEventListener('mouseleave', () => {
      if (!this.previewPinnedByTap) {
        this._schedulePreviewClose();
      }
    });

    this.dom.atlasMapWrap.addEventListener('pointerdown', (ev: PointerEvent) => {
      if (ev.pointerType !== 'touch') {
        this.lastPointerPos = { x: ev.clientX, y: ev.clientY };
      }
    });

    this.dom.atlasMapWrap.addEventListener('pointerleave', () => {
      this.lastPointerPos = null;
    });

    this.dom.atlasMapWrap.addEventListener('pointermove', (ev: PointerEvent) => {
      if (ev.pointerType === 'touch') return;
      this.lastPointerPos = { x: ev.clientX, y: ev.clientY };
      if (!this.hoverSuppressedUntilMove || this.animT < 1) return;
      if (
        this.suppressUnlockAnchor !== null &&
        Math.hypot(ev.clientX - this.suppressUnlockAnchor.x, ev.clientY - this.suppressUnlockAnchor.y) < 4
      ) {
        return;
      }
      this.hoverSuppressedUntilMove = false;
      this.suppressUnlockAnchor = null;
      if (this.previewPinnedByTap) return;

      const marker = (ev.target as HTMLElement | null)?.closest<HTMLElement>('.atlas-pin, .atlas-cluster');
      if (!marker) return;
      if (marker.classList.contains('atlas-pin')) {
        const entry = this.entryMap.get(marker.dataset.pinId ?? '');
        if (entry) this._showPinPreview(entry);
      } else if (marker.classList.contains('atlas-cluster')) {
        const cid = marker.dataset.clusterId as AtlasClusterId | undefined;
        if (cid) this._showClusterPreview(cid);
      }
    });
  }

  /** Returns the current search query string. */
  public getSearchQuery(): string {
    return this.searchQuery;
  }

  /** Returns true when a non-empty species search filter is active. */
  public hasActiveSearch(): boolean {
    return tokenizeAtlasQuery(this.searchQuery).length > 0;
  }

  /** Returns true when the Atlas search input currently has DOM focus. */
  public isSearchInputFocused(): boolean {
    return document.activeElement === this.dom.atlasSearchInput;
  }

  /** Focuses and selects the Atlas search input. */
  public focusSearch(): void {
    this.dom.atlasSearchInput.focus({ preventScroll: true });
    this.dom.atlasSearchInput.select();
  }

  /** Blurs the Atlas search input if it is currently focused. */
  public blurSearch(): void {
    if (document.activeElement === this.dom.atlasSearchInput) {
      this.dom.atlasSearchInput.blur();
    }
  }

  /** Updates the active species search filter without moving the map camera. */
  public setSearchQuery(query: string): void {
    this.searchQuery = query;
    if (this.dom.atlasSearchInput.value !== query) {
      this.dom.atlasSearchInput.value = query;
    }

    const active = this.hasActiveSearch();
    const matched = active ? filterAtlasExpeditions(this.entries, this.searchQuery) : this.entries;
    this.matchedIds = new Set(matched.map((e) => e.id));

    this.dom.btnAtlasSearchClear.classList.toggle('hidden', query.length === 0);
    if (active) {
      const n = matched.length;
      this.dom.atlasSearchCount.classList.remove('hidden');
      this.dom.atlasSearchCount.classList.toggle('is-empty', n === 0);
      this.dom.atlasSearchCount.textContent =
        n === 0 ? '0 matches' : n === 1 ? '1 match • Enter to launch' : `${n} matches`;
    } else {
      this.dom.atlasSearchCount.classList.add('hidden');
      this.dom.atlasSearchCount.classList.remove('is-empty');
      this.dom.atlasSearchCount.textContent = '';
    }

    if (this.previewTargetId && !this.dom.atlasPreviewCard.classList.contains('hidden')) {
      if (this.previewTargetId.startsWith('cluster:')) {
        const cid = this.previewTargetId.slice('cluster:'.length) as AtlasClusterId;
        const cluster = this.currentLayout?.clusters.find((c) => c.id === cid);
        const hasMatch = cluster?.memberIds.some((id) => this.matchedIds.has(id)) ?? false;
        if (hasMatch) {
          this._showClusterPreview(cid);
        } else {
          this.hidePreview();
        }
      } else if (!this.matchedIds.has(this.previewTargetId)) {
        this.hidePreview();
      }
    }

    this._syncSearchMarkerStates();
    if (this.currentLayout) {
      this._ensureFocusedTarget(this.currentLayout, this._mapCssWidth(), this._mapCssHeight());
      this._syncFocusedMarkerClass();
    }
    this._renderListFallback();
    this.syncLayout(false);
  }

  /** Clears the active search filter and optionally blurs the search input. */
  public clearSearch(blur = false): void {
    if (this.searchQuery.length > 0 || this.dom.atlasSearchInput.value.length > 0) {
      this.setSearchQuery('');
    }
    if (blur) {
      this.blurSearch();
    }
  }

  /** Resumes Spotlight Expedition Carousel auto-advance (e.g. after returning from a dive). */
  public resumeCarousel(): void {
    this.carouselPaused = false;
  }

  /** Handles `Enter` inside the search input: launches a single match or focuses the first glowing marker. */
  public handleSearchEnter(): boolean {
    if (!this.hasActiveSearch()) return false;
    if (this.matchedIds.size === 1) {
      const onlyId = this.matchedIds.values().next().value as string | undefined;
      const entry = onlyId ? this.entryMap.get(onlyId) : undefined;
      if (!entry) return false;
      this._launchEntry(entry);
      return true;
    }
    if (this.matchedIds.size > 1) {
      this.blurSearch();
      if (this.viewMode === 'atlas' && this.currentLayout) {
        const activeTargets = this._collectActiveNavTargets(this.currentLayout);
        if (activeTargets.length > 0) {
          this._setFocusedTarget(activeTargets[0]!.id, true);
        }
      }
      return true;
    }
    return false;
  }

  /** Returns the current Atlas view mode (`atlas` map or `list` catalog). */
  public getViewMode(): 'atlas' | 'list' {
    return this.viewMode;
  }

  /** Switches between the Equal-Earth Atlas canvas and the unified All-14 scrollable index. */
  public setViewMode(mode: 'atlas' | 'list'): void {
    this.viewMode = mode;
    const isAtlas = mode === 'atlas';
    this.dom.btnViewAtlas.classList.toggle('active', isAtlas);
    this.dom.btnViewAtlas.setAttribute('aria-pressed', String(isAtlas));
    this.dom.btnViewList.classList.toggle('active', !isAtlas);
    this.dom.btnViewList.setAttribute('aria-pressed', String(!isAtlas));
    this.dom.atlasMapWrap.classList.toggle('hidden', !isAtlas);
    this.dom.atlasListView.classList.toggle('hidden', isAtlas);
    this.hidePreview();
    this._syncToolbarState();
    if (isAtlas) {
      this.syncLayout(true);
    }
  }

  /** Returns true when the Atlas is currently zoomed into a regional habitat cluster. */
  public isZoomedIn(): boolean {
    return this.activeClusterId !== null;
  }

  /** Returns the currently zoomed Atlas cluster ID, or `null` in World View. */
  public getActiveClusterId(): AtlasClusterId | null {
    return this.activeClusterId;
  }

  /** Steps back one level (to parent macro-region on narrow maps if any, else to World View). */
  public stepOutCluster(): void {
    const leavingClusterId = this.activeClusterId;
    if (leavingClusterId) {
      this.returnClusterFocusId = leavingClusterId;
    }
    if (leavingClusterId && this._mapCssWidth() < NARROW_ATLAS_WIDTH_PX) {
      const parentId = ATLAS_CLUSTERS[leavingClusterId].parentClusterId;
      if (parentId) {
        this.zoomToCluster(parentId);
        return;
      }
    }
    this.zoomToWorld();
  }

  /** Resets the Atlas cleanly back to World View (e.g. when returning from a live dive or pressing Esc). */
  public zoomToWorld(immediate = false, notify = true): void {
    const changed = this.activeClusterId !== null;
    if (changed && !this.returnClusterFocusId && this.activeClusterId) {
      this.returnClusterFocusId = this.activeClusterId;
    }
    this.activeClusterId = null;
    this.focusedTargetId = null;
    this.hidePreview();
    this._startCameraTransition(0, 0, 1, immediate || this.callbacks.isReducedMotion());
    this._syncToolbarState();
    if (notify && changed) {
      this.callbacks.onClusterChange?.(null);
    }
  }

  /** Smoothly zooms into a regional habitat cluster (`peninsula_scotia`, `ross_sea`, `california_current` (Pacific Coast of North America), or `gulf_florida`). */
  public zoomToCluster(clusterId: AtlasClusterId, immediate = false, notify = true): void {
    const def = ATLAS_CLUSTERS[clusterId];
    const changed = this.activeClusterId !== clusterId;
    this.activeClusterId = clusterId;
    if (this.returnClusterFocusId !== clusterId) {
      this.focusedTargetId = null;
    }
    this.hidePreview();
    this._startCameraTransition(def.zoomLat, def.zoomLon, atlasRegionZoom(def, this.pinInputs, this._mapCssWidth(), this._mapCssHeight()), immediate || this.callbacks.isReducedMotion());
    this._syncToolbarState();
    if (notify && changed) {
      this.callbacks.onClusterChange?.(clusterId);
    }
  }

  /** Handles spatial arrow-key navigation and Enter activation on the active Atlas map. */
  public handleAtlasKey(key: 'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown' | 'Enter'): boolean {
    if (this.viewMode !== 'atlas' || !this.currentLayout) return false;
    const width = this._mapCssWidth();
    const height = this._mapCssHeight();
    this._ensureFocusedTarget(this.currentLayout, width, height);

    if (key === 'Enter') {
      this._clearKeyboardPreviewTimer();
      if (!this.focusedTargetId) return false;
      if (this.focusedTargetId.startsWith('cluster:')) {
        const clusterId = this.focusedTargetId.slice('cluster:'.length) as AtlasClusterId;
        this.zoomToCluster(clusterId);
        return true;
      }
      const entry = this.entryMap.get(this.focusedTargetId);
      if (!entry) return false;
      this._launchEntry(entry);
      return true;
    }

    const dirMap: Record<'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown', AtlasNavDirection> = {
      ArrowLeft: 'left',
      ArrowRight: 'right',
      ArrowUp: 'up',
      ArrowDown: 'down',
    };
    const targets = this._collectActiveNavTargets(this.currentLayout);
    if (targets.length === 0) return false;
    const currentId = this.focusedTargetId ?? pickCenterAtlasTarget(targets, width, height);
    if (!currentId) return false;
    const nextId = findNextAtlasTarget(targets, currentId, dirMap[key], width);
    if (!nextId) return false;
    this.hidePreview();
    this._setFocusedTarget(nextId, true);
    this._scheduleKeyboardPreview(nextId);
    return true;
  }

  /** Current Atlas map width in CSS px (last laid-out width, else measured). */
  private _mapCssWidth(): number {
    return this.lastCssWidth > 0 ? this.lastCssWidth : Math.round(this.dom.atlasMapWrap.getBoundingClientRect().width);
  }

  private _mapCssHeight(): number {
    return this.lastCssHeight > 0 ? this.lastCssHeight : Math.round(this.dom.atlasMapWrap.getBoundingClientRect().height);
  }

  private _startCameraTransition(lat: number, lon: number, zoom: number, immediate: boolean): void {
    this.fromLat = this.camLat;
    this.fromLon = this.camLon;
    this.fromZoom = this.camZoom;
    this.toLat = lat;
    this.toLon = lon;
    this.toZoom = zoom;
    this.hoverSuppressedUntilMove = true;
    if (immediate) {
      this.camLat = lat;
      this.camLon = lon;
      this.camZoom = zoom;
      this.animT = 1;
      this.suppressUnlockAnchor = this.lastPointerPos ? { ...this.lastPointerPos } : null;
    } else {
      this.animT = 0;
      this.suppressUnlockAnchor = null;
    }
    this.needsRepaint = true;
    this.syncLayout(true);
  }

  private _syncToolbarState(): void {
    const zoomed = this.activeClusterId !== null;
    this.dom.btnAtlasBack.classList.toggle('hidden', !zoomed);
    if (this.activeClusterId) {
      const def = ATLAS_CLUSTERS[this.activeClusterId];
      this.dom.atlasSectorLabel.textContent = `${def.title} • ${def.subtitle}`;
      const isNarrow = this._mapCssWidth() < NARROW_ATLAS_WIDTH_PX;
      const parentDef = isNarrow && def.parentClusterId ? ATLAS_CLUSTERS[def.parentClusterId] : null;
      this.dom.btnAtlasBack.textContent = parentDef ? `← ${parentDef.narrowLabel ?? parentDef.shortLabel}` : '← World View';
      this.dom.btnAtlasBack.setAttribute(
        'aria-label',
        parentDef ? `Zoom back out to ${parentDef.title}` : 'Zoom back out to World Atlas'
      );
    } else {
      this.dom.atlasSectorLabel.textContent = 'World Ocean View';
    }

    if (this.viewMode === 'list') {
      this.dom.atlasMapFooter.textContent =
        'Click any expedition card to launch • Press / to filter by species, alias, or habitat';
    } else if (zoomed) {
      this.dom.atlasMapFooter.textContent =
        'Hover or tap any marker to preview • Click open ocean or press Esc to zoom back out';
    } else {
      this.dom.atlasMapFooter.textContent =
        'Hover or tap any marker to preview, or select a region cluster to zoom in • Press / to search';
    }
  }

  /** Initializes the randomized Spotlight Expedition Carousel. */
  private _initCarousel(): void {
    const ids = this.entries.map((e) => e.id);
    this.carouselOrder = createAtlasCarouselOrder(ids);
    this.carouselIndex = 0;
    this.carouselElapsedSec = 0;
    this._renderCarouselCard();
  }

  private _renderCarouselCard(): void {
    if (this.carouselOrder.length === 0) return;
    const entryId = this.carouselOrder[this.carouselIndex]!;
    const entry = this.entryMap.get(entryId);
    if (!entry) return;

    const isEpisode = entry.kind === 'episode';
    this.dom.atlasCarouselKind.textContent = isEpisode ? 'Deep-Sea Story' : 'Foraging Hero';
    this.dom.atlasCarouselKind.classList.toggle('is-episode', isEpisode);
    this.dom.atlasCarouselMeta.textContent = `${entry.placeName} • ${entry.badge}`;
    this.dom.atlasCarouselTitle.textContent = `${entry.emoji} ${entry.title}`;
    this.dom.atlasCarouselDesc.textContent = entry.description;
    this.dom.atlasCarouselTag.textContent = entry.tag;
    this.dom.atlasCarouselCta.textContent = isEpisode ? 'Watch Story →' : 'Launch Dive →';
    this.dom.atlasCarouselCounter.textContent = `${this.carouselIndex + 1} / ${this.carouselOrder.length}`;
    this.dom.atlasCarouselCard.setAttribute(
      'aria-label',
      `${entry.title} — ${entry.placeName}. ${isEpisode ? 'Watch story' : 'Launch dive'}`
    );
    this.dom.atlasCarouselProgressFill.style.transform = 'scaleX(0)';
    this.callbacks.renderCarouselVisual?.(
      this.dom.atlasCarouselCanvas,
      isEpisode ? { kind: 'episode', episodeId: entry.episodeId! } : { kind: 'diver', diverId: entry.diverId! }
    );
  }

  private _advanceCarousel(delta: 1 | -1): void {
    if (this.carouselOrder.length === 0) return;
    if (this.carouselSwapTimer !== null) {
      window.clearTimeout(this.carouselSwapTimer);
      this.carouselSwapTimer = null;
    }

    const currentId = this.carouselOrder[this.carouselIndex];
    let nextIdx = this.carouselIndex + delta;
    if (nextIdx >= this.carouselOrder.length) {
      this.carouselOrder = createAtlasCarouselOrder(
        this.entries.map((e) => e.id),
        Math.random,
        currentId
      );
      nextIdx = 0;
    } else if (nextIdx < 0) {
      nextIdx = this.carouselOrder.length - 1;
    }

    this.carouselElapsedSec = 0;
    this.dom.atlasCarouselProgressFill.style.transform = 'scaleX(0)';

    if (this.callbacks.isReducedMotion()) {
      this.carouselIndex = nextIdx;
      this.dom.atlasCarouselCard.classList.remove('is-fading');
      this._renderCarouselCard();
      return;
    }

    const card = this.dom.atlasCarouselCard;
    card.classList.add('is-fading');
    this.carouselSwapTimer = window.setTimeout(() => {
      this.carouselSwapTimer = null;
      this.carouselIndex = nextIdx;
      this._renderCarouselCard();
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          card.classList.remove('is-fading');
        });
      });
    }, ExpeditionAtlasController.CAROUSEL_TRANSITION_MS);
  }

  private _launchActiveCarouselEntry(): void {
    if (this.carouselOrder.length === 0) return;
    const entry = this.entryMap.get(this.carouselOrder[this.carouselIndex]!);
    if (entry) {
      this._launchEntry(entry);
    }
  }

  /** Advances smooth cluster zoom interpolation, cluster glyph cycling, and carousel rotation while landing is visible. */
  public step(rawDt: number): void {
    const dt = Math.max(0, Math.min(0.05, rawDt));
    if (!this.carouselPaused && !this.callbacks.isReducedMotion() && this.carouselSwapTimer === null) {
      this.carouselElapsedSec += dt;
      const pct = Math.min(1, this.carouselElapsedSec / ExpeditionAtlasController.CAROUSEL_DWELL_SEC);
      this.dom.atlasCarouselProgressFill.style.transform = `scaleX(${pct.toFixed(3)})`;
      if (this.carouselElapsedSec >= ExpeditionAtlasController.CAROUSEL_DWELL_SEC) {
        this._advanceCarousel(1);
      }
    }

    if (this.viewMode !== 'atlas') return;
    if (this.animT < 1) {
      this.animT = Math.min(1, this.animT + dt / this.animDurationSec);
      if (this.animT >= 1 && this.hoverSuppressedUntilMove) {
        this.suppressUnlockAnchor = this.lastPointerPos ? { ...this.lastPointerPos } : null;
      }
      const e = this.animT < 0.5 ? 4 * this.animT ** 3 : 1 - Math.pow(-2 * this.animT + 2, 3) / 2;
      this.camLat = this.fromLat + (this.toLat - this.fromLat) * e;
      this.camLon = this.fromLon + (this.toLon - this.fromLon) * e;
      this.camZoom = this.fromZoom + (this.toZoom - this.fromZoom) * e;
      this.needsRepaint = true;
    }

    if (this.needsRepaint) {
      this.syncLayout(false);
    }

    // Gently cycle member emojis inside World-View living habitat clusters (skipped under reduced motion)
    if (this.activeClusterId === null && !this.callbacks.isReducedMotion()) {
      this.clusterCycleElapsed += dt;
      if (this.clusterCycleElapsed >= 2.2) {
        this.clusterCycleElapsed = 0;
        this.clusterCycleStep += 1;
        this._updateClusterGlyphs();
      }
    }
  }

  /** Resizes the HiDPI canvas if needed, recomputes Equal-Earth layout, paints map, and syncs markers. */
  public syncLayout(rebuildMarkers: boolean): void {
    if (this.viewMode !== 'atlas') return;
    const rect = this.dom.atlasMapWrap.getBoundingClientRect();
    const cssW = Math.round(rect.width);
    const cssH = Math.round(rect.height);
    if (cssW < 40 || cssH < 40) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const sizeChanged = cssW !== this.lastCssWidth || cssH !== this.lastCssHeight;
    if (sizeChanged) {
      this.lastCssWidth = cssW;
      this.lastCssHeight = cssH;
      this.dom.atlasCanvas.width = Math.round(cssW * dpr);
      this.dom.atlasCanvas.height = Math.round(cssH * dpr);
      this.dom.atlasMapWrap.classList.toggle('is-narrow', cssW < NARROW_ATLAS_WIDTH_PX);
      this._syncToolbarState();
      // Keep a width-dependent regional zoom (compactBelowWidth) right when the map is resized while zoomed in
      if (this.activeClusterId) {
        const zoom = atlasRegionZoom(ATLAS_CLUSTERS[this.activeClusterId], this.pinInputs, cssW, cssH);
        if (zoom !== this.toZoom) {
          if (this.animT >= 1) this.camZoom = zoom;
          this.toZoom = zoom;
        }
      }
    }

    const view: AtlasViewport = {
      width: cssW,
      height: cssH,
      centerLat: this.camLat,
      centerLon: this.camLon,
      zoom: this.camZoom,
    };

    const layout = computeAtlasClusterLayout(this.pinInputs, view, this.activeClusterId, atlasMinClearancePx(cssW));
    this.currentLayout = layout;
    this._ensureFocusedTarget(layout, cssW, cssH);

    if (this.ctx) {
      this.ctx.save();
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderExpeditionAtlas(this.ctx, view, layout, this.hasActiveSearch() ? this.matchedIds : null);
      this.ctx.restore();
    }

    if (rebuildMarkers || sizeChanged || this.dom.atlasMarkerLayer.childElementCount === 0) {
      this._renderMarkers(layout);
    } else {
      this._repositionMarkers(layout);
    }
    this._syncFocusedMarkerClass();

    this._repositionOpenPreview();
    this.needsRepaint = this.animT < 1;
  }

  private _collectActiveNavTargets(layout: AtlasLayoutResult): AtlasNavTarget[] {
    const all = collectAtlasNavTargets(layout);
    if (!this.hasActiveSearch()) return all;
    const clusterMap = new Map(layout.clusters.map((c) => [c.id, c]));
    return all.filter((t) => {
      if (t.id.startsWith('cluster:')) {
        const cid = t.id.slice('cluster:'.length) as AtlasClusterId;
        const cluster = clusterMap.get(cid);
        return cluster ? cluster.memberIds.some((id) => this.matchedIds.has(id)) : false;
      }
      return this.matchedIds.has(t.id);
    });
  }

  private _ensureFocusedTarget(layout: AtlasLayoutResult, width: number, height: number): void {
    const targets = this._collectActiveNavTargets(layout);
    if (targets.length === 0) {
      this.focusedTargetId = null;
      return;
    }
    if (this.returnClusterFocusId) {
      const returnId = `cluster:${this.returnClusterFocusId}`;
      if (targets.some((t) => t.id === returnId)) {
        this.focusedTargetId = returnId;
        this.returnClusterFocusId = null;
        return;
      }
      this.returnClusterFocusId = null;
    }
    if (this.focusedTargetId && targets.some((t) => t.id === this.focusedTargetId)) {
      return;
    }
    // During an animated zoom transition, pick the center target from the destination viewport
    // rather than frame 0 of the previous view.
    let pickTargets = targets;
    if (this.animT < 1) {
      const destView: AtlasViewport = {
        width,
        height,
        centerLat: this.toLat,
        centerLon: this.toLon,
        zoom: this.toZoom,
      };
      const destLayout = computeAtlasClusterLayout(
        this.pinInputs,
        destView,
        this.activeClusterId,
        atlasMinClearancePx(width)
      );
      const destTargets = this._collectActiveNavTargets(destLayout);
      if (destTargets.length > 0) {
        pickTargets = destTargets;
      }
    }
    this.focusedTargetId = pickCenterAtlasTarget(pickTargets, width, height);
  }

  private _syncFocusedMarkerClass(): void {
    this.dom.atlasMarkerLayer.querySelectorAll<HTMLElement>('.atlas-pin').forEach((el) => {
      el.classList.toggle('is-focused', el.dataset.pinId === this.focusedTargetId);
    });
    this.dom.atlasMarkerLayer.querySelectorAll<HTMLElement>('.atlas-cluster').forEach((el) => {
      el.classList.toggle('is-focused', `cluster:${el.dataset.clusterId ?? ''}` === this.focusedTargetId);
    });
  }

  private _setFocusedTarget(targetId: string, focusDomQuietly = false): void {
    this.focusedTargetId = targetId;
    this._syncFocusedMarkerClass();
    if (!focusDomQuietly) return;

    const btn = targetId.startsWith('cluster:')
      ? this.dom.atlasMarkerLayer.querySelector<HTMLElement>(
          `.atlas-cluster[data-cluster-id="${targetId.slice('cluster:'.length)}"]`
        )
      : this.dom.atlasMarkerLayer.querySelector<HTMLElement>(`.atlas-pin[data-pin-id="${targetId}"]`);
    if (btn && document.activeElement !== btn) {
      this.suppressNextFocusPreview = true;
      try {
        btn.focus({ preventScroll: true });
      } finally {
        this.suppressNextFocusPreview = false;
      }
    }
  }

  private _renderMarkers(layout: AtlasLayoutResult): void {
    const activeEl = document.activeElement as HTMLElement | null;
    if (activeEl && this.dom.atlasMarkerLayer.contains(activeEl)) {
      activeEl.blur();
    }
    this.dom.atlasMarkerLayer.textContent = '';
    const isNarrow = this._mapCssWidth() < NARROW_ATLAS_WIDTH_PX;

    for (const pin of layout.pins) {
      const entry = this.entryMap.get(pin.id);
      if (!entry) continue;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `atlas-pin ${entry.kind === 'episode' ? 'is-episode' : 'is-diver'}`;
      btn.dataset.pinId = pin.id;
      btn.style.left = `${pin.x.toFixed(1)}px`;
      btn.style.top = `${pin.y.toFixed(1)}px`;
      btn.setAttribute('aria-label', `${entry.title} — ${entry.placeName}`);

      const disc = document.createElement('span');
      disc.className = 'atlas-pin-disc';
      disc.setAttribute('aria-hidden', 'true');
      if (entry.kind === 'diver' && entry.diverId) {
        disc.innerHTML = diverSilhouetteSvg(entry.diverId, 'atlas-pin-svg');
      } else {
        disc.textContent = entry.emoji;
      }

      const label = document.createElement('span');
      label.className = 'atlas-pin-label';
      label.textContent = entry.shortLabel;

      btn.appendChild(disc);
      btn.appendChild(label);

      btn.addEventListener('mouseenter', () => {
        if (this.hasActiveSearch() && !this.matchedIds.has(entry.id)) return;
        if (!this.previewPinnedByTap && !this.hoverSuppressedUntilMove && this.animT >= 1) {
          this._setFocusedTarget(entry.id);
          this._showPinPreview(entry);
        }
      });
      btn.addEventListener('focus', () => {
        if (this.hasActiveSearch() && !this.matchedIds.has(entry.id)) return;
        this._setFocusedTarget(entry.id);
        if (!this.suppressNextFocusPreview) {
          this._showPinPreview(entry);
        }
      });
      btn.addEventListener('mouseleave', () => {
        if (!this.previewPinnedByTap) {
          this._schedulePreviewClose();
        }
      });
      btn.addEventListener('pointerdown', (ev: PointerEvent) => {
        if (this.hasActiveSearch() && !this.matchedIds.has(entry.id)) return;
        if (ev.pointerType === 'touch') {
          this._setFocusedTarget(entry.id);
          if (this.previewTargetId === entry.id && this.previewPinnedByTap) {
            this._launchEntry(entry);
          } else {
            ev.preventDefault();
            this.previewPinnedByTap = true;
            this._showPinPreview(entry);
          }
        }
      });
      btn.addEventListener('click', (ev: MouseEvent) => {
        if (this.hasActiveSearch() && !this.matchedIds.has(entry.id)) return;
        // Touch launches via the preview card CTA or second tap; desktop mouse/keyboard launches directly
        if (ev.detail === 0 || !this.previewPinnedByTap) {
          this._launchEntry(entry);
        }
      });

      this.dom.atlasMarkerLayer.appendChild(btn);
    }

    for (const cluster of layout.clusters) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'atlas-cluster';
      btn.dataset.clusterId = cluster.id;
      btn.style.left = `${cluster.x.toFixed(1)}px`;
      btn.style.top = `${cluster.y.toFixed(1)}px`;
      btn.setAttribute(
        'aria-label',
        `${cluster.title}: ${cluster.memberIds.length} expeditions. Click to zoom in.`
      );

      const orb = document.createElement('span');
      orb.className = 'atlas-cluster-orb';
      orb.setAttribute('aria-hidden', 'true');

      const glyph = document.createElement('span');
      glyph.className = 'atlas-cluster-glyph';
      const memberEntries = cluster.memberIds
        .map((id) => this.entryMap.get(id))
        .filter((e): e is AtlasCatalogEntry => Boolean(e));
      glyph.textContent = memberEntries[this.clusterCycleStep % Math.max(1, memberEntries.length)]?.emoji ?? '🌊';

      const count = document.createElement('span');
      count.className = 'atlas-cluster-count';
      count.textContent = String(cluster.memberIds.length);

      orb.appendChild(glyph);
      orb.appendChild(count);

      const label = document.createElement('span');
      label.className = 'atlas-cluster-label';
      label.textContent = isNarrow ? (cluster.def.narrowLabel ?? cluster.def.shortLabel) : cluster.def.shortLabel;

      btn.appendChild(orb);
      btn.appendChild(label);

      btn.addEventListener('mouseenter', () => {
        if (this.hasActiveSearch() && !cluster.memberIds.some((id) => this.matchedIds.has(id))) return;
        if (!this.previewPinnedByTap && !this.hoverSuppressedUntilMove && this.animT >= 1) {
          this._setFocusedTarget(`cluster:${cluster.id}`);
          this._showClusterPreview(cluster.id);
        }
      });
      btn.addEventListener('focus', () => {
        if (this.hasActiveSearch() && !cluster.memberIds.some((id) => this.matchedIds.has(id))) return;
        this._setFocusedTarget(`cluster:${cluster.id}`);
        if (!this.suppressNextFocusPreview) {
          this._showClusterPreview(cluster.id);
        }
      });
      btn.addEventListener('mouseleave', () => {
        if (!this.previewPinnedByTap) {
          this._schedulePreviewClose();
        }
      });
      btn.addEventListener('click', () => {
        if (this.hasActiveSearch() && !cluster.memberIds.some((id) => this.matchedIds.has(id))) return;
        this.zoomToCluster(cluster.id);
      });

      this.dom.atlasMarkerLayer.appendChild(btn);
    }

    this._syncSearchMarkerStates();
  }

  private _syncSearchMarkerStates(): void {
    const active = this.hasActiveSearch();
    const clusterMap = new Map((this.currentLayout?.clusters ?? []).map((c) => [c.id, c]));

    this.dom.atlasMarkerLayer.querySelectorAll<HTMLElement>('.atlas-pin').forEach((el) => {
      const id = el.dataset.pinId ?? '';
      const isMatch = !active || this.matchedIds.has(id);
      el.classList.toggle('is-search-match', active && isMatch);
      el.classList.toggle('is-search-dimmed', active && !isMatch);
      el.tabIndex = active && !isMatch ? -1 : 0;
      if (active && !isMatch) {
        el.setAttribute('aria-disabled', 'true');
      } else {
        el.removeAttribute('aria-disabled');
      }
    });

    this.dom.atlasMarkerLayer.querySelectorAll<HTMLElement>('.atlas-cluster').forEach((el) => {
      const cid = (el.dataset.clusterId ?? '') as AtlasClusterId;
      const cluster = clusterMap.get(cid);
      if (!cluster) return;
      const matchedMembers = active
        ? cluster.memberIds.filter((id) => this.matchedIds.has(id))
        : cluster.memberIds;
      const isMatch = !active || matchedMembers.length > 0;
      el.classList.toggle('is-search-match', active && isMatch);
      el.classList.toggle('is-search-dimmed', active && !isMatch);
      el.tabIndex = active && !isMatch ? -1 : 0;
      if (active && !isMatch) {
        el.setAttribute('aria-disabled', 'true');
      } else {
        el.removeAttribute('aria-disabled');
      }

      const countEl = el.querySelector<HTMLElement>('.atlas-cluster-count');
      if (countEl) {
        countEl.textContent = String(active ? matchedMembers.length : cluster.memberIds.length);
      }
      const glyphEl = el.querySelector<HTMLElement>('.atlas-cluster-glyph');
      if (glyphEl && matchedMembers.length > 0) {
        const memberId = matchedMembers[this.clusterCycleStep % matchedMembers.length]!;
        const entry = this.entryMap.get(memberId);
        if (entry) {
          glyphEl.textContent = entry.emoji;
        }
      }
      el.setAttribute(
        'aria-label',
        active
          ? `${cluster.title}: ${matchedMembers.length} matching of ${cluster.memberIds.length} expeditions. Click to zoom in.`
          : `${cluster.title}: ${cluster.memberIds.length} expeditions. Click to zoom in.`
      );
    });
  }

  private _repositionMarkers(layout: AtlasLayoutResult): void {
    const pinMap = new Map(layout.pins.map((p) => [p.id, p]));
    const clusterMap = new Map(layout.clusters.map((c) => [c.id, c]));

    this.dom.atlasMarkerLayer.querySelectorAll<HTMLElement>('.atlas-pin').forEach((el) => {
      const pin = pinMap.get(el.dataset.pinId ?? '');
      if (pin) {
        el.style.left = `${pin.x.toFixed(1)}px`;
        el.style.top = `${pin.y.toFixed(1)}px`;
      }
    });
    this.dom.atlasMarkerLayer.querySelectorAll<HTMLElement>('.atlas-cluster').forEach((el) => {
      const c = clusterMap.get((el.dataset.clusterId ?? '') as AtlasClusterId);
      if (c) {
        el.style.left = `${c.x.toFixed(1)}px`;
        el.style.top = `${c.y.toFixed(1)}px`;
      }
    });
  }

  private _updateClusterGlyphs(): void {
    if (!this.currentLayout || this.currentLayout.clusters.length === 0) return;
    const active = this.hasActiveSearch();
    for (const cluster of this.currentLayout.clusters) {
      const el = this.dom.atlasMarkerLayer.querySelector<HTMLElement>(
        `.atlas-cluster[data-cluster-id="${cluster.id}"] .atlas-cluster-glyph`
      );
      const pool = active ? cluster.memberIds.filter((id) => this.matchedIds.has(id)) : cluster.memberIds;
      if (!el || pool.length === 0) continue;
      const memberId = pool[this.clusterCycleStep % pool.length]!;
      const entry = this.entryMap.get(memberId);
      if (entry) {
        el.textContent = entry.emoji;
      }
    }
  }

  private _schedulePreviewClose(): void {
    if (this.dom.atlasPreviewCard.classList.contains('hidden')) return;
    if (this.hoverCloseTimer !== null) {
      window.clearTimeout(this.hoverCloseTimer);
    }
    this.hoverCloseTimer = window.setTimeout(() => {
      this.hoverCloseTimer = null;
      if (!this.previewPinnedByTap && !this.dom.atlasPreviewCard.classList.contains('hidden')) {
        this.hidePreview();
      }
    }, 180);
  }

  private _clearKeyboardPreviewTimer(): void {
    if (this.keyboardPreviewTimer !== null) {
      window.clearTimeout(this.keyboardPreviewTimer);
      this.keyboardPreviewTimer = null;
    }
  }

  private _scheduleKeyboardPreview(targetId: string): void {
    this._clearKeyboardPreviewTimer();
    this.keyboardPreviewTimer = window.setTimeout(() => {
      this.keyboardPreviewTimer = null;
      if (this.viewMode !== 'atlas' || this.focusedTargetId !== targetId) return;
      this.previewPinnedByTap = false;
      if (targetId.startsWith('cluster:')) {
        this._showClusterPreview(targetId.slice('cluster:'.length) as AtlasClusterId);
      } else {
        const entry = this.entryMap.get(targetId);
        if (entry) {
          this._showPinPreview(entry);
        }
      }
      if (!this.dom.atlasPreviewCard.classList.contains('hidden')) {
        this.dom.atlasPreviewCard.scrollIntoView({ block: 'nearest' });
      }
    }, ExpeditionAtlasController.KEYBOARD_PREVIEW_DWELL_MS);
  }

  public hidePreview(): void {
    this._clearKeyboardPreviewTimer();
    if (this.hoverCloseTimer !== null) {
      window.clearTimeout(this.hoverCloseTimer);
      this.hoverCloseTimer = null;
    }
    this.previewTargetId = null;
    this.previewPinnedByTap = false;
    this.dom.atlasPreviewCard.classList.add('hidden');
  }

  /** Dismisses an open Atlas preview card in map mode, returning focus to the active marker if needed. */
  public dismissPreview(): boolean {
    if (this.viewMode !== 'atlas' || this.dom.atlasPreviewCard.classList.contains('hidden')) {
      return false;
    }
    const activeEl = document.activeElement;
    if (activeEl instanceof HTMLElement && this.dom.atlasPreviewCard.contains(activeEl)) {
      const marker = this.dom.atlasMarkerLayer.querySelector<HTMLElement>('.atlas-pin.is-focused, .atlas-cluster.is-focused');
      marker?.focus({ preventScroll: true });
    }
    this.hidePreview();
    return true;
  }

  private _showPinPreview(entry: AtlasCatalogEntry): void {
    const pin = this.currentLayout?.pins.find((p) => p.id === entry.id);
    if (!pin) return;
    this._clearKeyboardPreviewTimer();
    if (this.hoverCloseTimer !== null) {
      window.clearTimeout(this.hoverCloseTimer);
      this.hoverCloseTimer = null;
    }
    this.previewTargetId = entry.id;
    this._setFocusedTarget(entry.id);
    const card = this.dom.atlasPreviewCard;
    card.classList.remove('hidden', 'is-episode', 'is-diver');
    card.classList.add(entry.kind === 'episode' ? 'is-episode' : 'is-diver');
    card.textContent = '';

    const top = document.createElement('div');
    top.className = 'atlas-preview-top';
    const badge = document.createElement('span');
    badge.className = 'atlas-preview-badge';
    badge.textContent = entry.kind === 'diver' ? 'Foraging Hero' : 'Deep-Sea Story';
    const coords = document.createElement('span');
    coords.className = 'atlas-preview-coords';
    coords.textContent = formatGeoCoordinates(entry.lat, entry.lon);
    top.append(badge, coords);

    const title = document.createElement('div');
    title.className = 'atlas-preview-title';
    title.textContent = `${entry.emoji} ${entry.title}`;

    const place = document.createElement('div');
    place.className = 'atlas-preview-place';
    place.textContent = `${entry.placeName} • ${entry.badge}`;

    const desc = document.createElement('p');
    desc.className = 'atlas-preview-desc';
    desc.textContent = entry.description;

    const footer = document.createElement('div');
    footer.className = 'atlas-preview-footer';
    const tag = document.createElement('span');
    tag.className = 'atlas-preview-tag';
    tag.textContent = entry.tag;
    const cta = document.createElement('button');
    cta.type = 'button';
    cta.className = 'atlas-preview-cta';
    cta.textContent = entry.kind === 'diver' ? 'Launch Dive →' : 'Watch Story →';
    cta.addEventListener('click', (e) => {
      e.stopPropagation();
      this._launchEntry(entry);
    });
    footer.append(tag, cta);

    card.append(top, title, place, desc, footer);
    this._positionPreviewCard(pin.x, pin.y, 'pin', entry.id);
  }

  private _showClusterPreview(clusterId: AtlasClusterId): void {
    const cluster = this.currentLayout?.clusters.find((c) => c.id === clusterId);
    if (!cluster) return;
    this._clearKeyboardPreviewTimer();
    if (this.hoverCloseTimer !== null) {
      window.clearTimeout(this.hoverCloseTimer);
      this.hoverCloseTimer = null;
    }
    this.previewTargetId = `cluster:${cluster.id}`;
    this._setFocusedTarget(`cluster:${cluster.id}`);
    const card = this.dom.atlasPreviewCard;
    card.classList.remove('hidden', 'is-episode');
    card.classList.add('is-diver');
    card.textContent = '';

    const active = this.hasActiveSearch();
    const visibleMemberIds = active
      ? cluster.memberIds.filter((id) => this.matchedIds.has(id))
      : cluster.memberIds;

    const top = document.createElement('div');
    top.className = 'atlas-preview-top';
    const badge = document.createElement('span');
    badge.className = 'atlas-preview-badge';
    badge.textContent = active
      ? `${visibleMemberIds.length} ${visibleMemberIds.length === 1 ? 'match' : 'matches'} of ${cluster.memberIds.length}`
      : `${cluster.memberIds.length} Ocean Expeditions`;
    const coords = document.createElement('span');
    coords.className = 'atlas-preview-coords';
    coords.textContent = formatGeoCoordinates(cluster.def.centerLat, cluster.def.centerLon);
    top.append(badge, coords);

    const title = document.createElement('div');
    title.className = 'atlas-preview-title';
    title.textContent = cluster.title;

    const membersWrap = document.createElement('div');
    membersWrap.className = 'atlas-preview-members';
    for (const id of visibleMemberIds) {
      const entry = this.entryMap.get(id);
      if (!entry) continue;
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `atlas-member-chip ${entry.kind === 'episode' ? 'is-episode' : 'is-diver'}`;
      chip.textContent = `${entry.emoji} ${entry.shortLabel}`;
      const label = entry.kind === 'diver' ? `Launch ${entry.title} dive` : `Watch ${entry.title}`;
      chip.title = label;
      chip.setAttribute('aria-label', label);
      chip.addEventListener('click', (e) => {
        e.stopPropagation();
        this._launchEntry(entry);
      });
      membersWrap.appendChild(chip);
    }

    const footer = document.createElement('div');
    footer.className = 'atlas-preview-footer';
    const tag = document.createElement('span');
    tag.className = 'atlas-preview-tag';
    tag.textContent = cluster.subtitle;
    const cta = document.createElement('button');
    cta.type = 'button';
    cta.className = 'atlas-preview-cta';
    cta.textContent = 'Zoom In →';
    cta.addEventListener('click', (e) => {
      e.stopPropagation();
      this.zoomToCluster(cluster.id);
    });
    footer.append(tag, cta);

    card.append(top, title, membersWrap, footer);
    this._positionPreviewCard(cluster.x, cluster.y, 'cluster', `cluster:${cluster.id}`);
  }

  private _repositionOpenPreview(): void {
    if (!this.previewTargetId || this.dom.atlasPreviewCard.classList.contains('hidden')) return;
    if (!this.currentLayout) return;
    if (this.previewTargetId.startsWith('cluster:')) {
      const clusterId = this.previewTargetId.slice('cluster:'.length) as AtlasClusterId;
      const cluster = this.currentLayout.clusters.find((c) => c.id === clusterId);
      if (cluster) {
        this._positionPreviewCard(cluster.x, cluster.y, 'cluster', this.previewTargetId);
      } else {
        this.hidePreview();
      }
      return;
    }
    const pin = this.currentLayout.pins.find((p) => p.id === this.previewTargetId);
    if (pin) {
      this._positionPreviewCard(pin.x, pin.y, 'pin', this.previewTargetId);
    } else {
      this.hidePreview();
    }
  }

  private _collectPreviewObstacles(excludeTargetId: string): AtlasPreviewObstacle[] {
    if (!this.currentLayout) return [];
    const obstacles: AtlasPreviewObstacle[] = [];
    for (const pin of this.currentLayout.pins) {
      if (pin.id === excludeTargetId) continue;
      obstacles.push({ x: pin.x, y: pin.y, radius: 30 });
    }
    for (const cluster of this.currentLayout.clusters) {
      if (`cluster:${cluster.id}` === excludeTargetId) continue;
      obstacles.push({ x: cluster.x, y: cluster.y, radius: 40 });
    }
    return obstacles;
  }

  private _positionPreviewCard(
    anchorX: number,
    anchorY: number,
    targetKind: 'pin' | 'cluster',
    targetId: string
  ): void {
    const wrapW = this.lastCssWidth || this.dom.atlasMapWrap.clientWidth || 800;
    const wrapH = this.lastCssHeight || this.dom.atlasMapWrap.clientHeight || 400;
    const card = this.dom.atlasPreviewCard;
    const cardW = card.offsetWidth || 300;
    const cardH = card.offsetHeight || 190;

    const placement = computeAtlasPreviewCardPosition({
      anchorX,
      anchorY,
      anchorRadiusX: targetKind === 'cluster' ? 40 : 30,
      anchorRadiusY: targetKind === 'cluster' ? 42 : 34,
      cardWidth: cardW,
      cardHeight: cardH,
      wrapWidth: wrapW,
      wrapHeight: wrapH,
      margin: 12,
      gap: 16,
      obstacles: this._collectPreviewObstacles(targetId),
    });

    card.style.left = `${placement.left.toFixed(1)}px`;
    card.style.top = `${placement.top.toFixed(1)}px`;
  }

  private _launchEntry(entry: AtlasCatalogEntry): void {
    this.hidePreview();
    this.blurSearch();
    if (entry.kind === 'diver' && entry.diverId) {
      this.callbacks.onLaunchDiver(entry.diverId);
    } else if (entry.kind === 'episode' && entry.episodeId) {
      this.callbacks.onLaunchEpisode(entry.episodeId);
    }
  }

  private _renderListFallback(): void {
    const container = this.dom.atlasListView;
    container.textContent = '';

    const active = this.hasActiveSearch();
    const visibleEntries = active
      ? this.entries.filter((e) => this.matchedIds.has(e.id))
      : this.entries;

    if (visibleEntries.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'atlas-list-empty';
      const title = document.createElement('strong');
      title.textContent = 'No matching expeditions';
      const hint = document.createElement('span');
      hint.textContent = 'Try another species, alias, or habitat.';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'atlas-list-clear-btn';
      btn.textContent = 'Clear search';
      btn.addEventListener('click', () => {
        this.clearSearch(false);
        this.focusSearch();
      });
      empty.append(title, hint, btn);
      container.appendChild(empty);
      return;
    }

    const divers = visibleEntries.filter((e) => e.kind === 'diver');
    const episodes = visibleEntries.filter((e) => e.kind === 'episode');

    const renderSection = (heading: string, isEpisode: boolean, list: readonly AtlasCatalogEntry[]): void => {
      const section = document.createElement('div');
      const h = document.createElement('h3');
      h.className = `atlas-list-section-title ${isEpisode ? 'is-episode' : ''}`;
      h.textContent = heading;
      section.appendChild(h);

      const grid = document.createElement('div');
      grid.className = 'atlas-list-grid';

      for (const entry of list) {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = `exp-card ${isEpisode ? 'miracle-card' : 'hero-card'}`;

        const top = document.createElement('div');
        top.className = 'card-top';
        const emblem = document.createElement('span');
        emblem.className = 'card-emblem';
        emblem.setAttribute('aria-hidden', 'true');
        if (entry.kind === 'diver' && entry.diverId) {
          emblem.innerHTML = diverSilhouetteSvg(entry.diverId, 'atlas-list-svg');
        } else {
          emblem.textContent = entry.emoji;
        }
        const pill = document.createElement('span');
        pill.className = 'card-pill';
        pill.textContent = entry.badge;
        top.append(emblem, pill);

        const title = document.createElement('strong');
        title.className = 'card-title';
        title.textContent = entry.title;

        const desc = document.createElement('span');
        desc.className = 'card-desc';
        desc.textContent = entry.description;

        const footer = document.createElement('div');
        footer.className = 'card-footer';
        const tag = document.createElement('span');
        tag.className = 'card-tag';
        tag.textContent = entry.placeName;
        const launch = document.createElement('span');
        launch.className = 'card-launch';
        launch.textContent = isEpisode ? 'Watch →' : 'Launch Dive →';
        footer.append(tag, launch);

        card.append(top, title, desc, footer);
        card.addEventListener('click', () => this._launchEntry(entry));
        grid.appendChild(card);
      }

      section.appendChild(grid);
      container.appendChild(section);
    };

    if (divers.length > 0) {
      renderSection(`Foraging Heroes (${divers.length})`, false, divers);
    }
    if (episodes.length > 0) {
      renderSection(`Miracles from the Deep (${episodes.length})`, true, episodes);
    }
  }
}

// ==================== HUD CLEARANCE MEASUREMENT (X-Ray pill safe zone) ====================

/** Full-width top chrome whose bottom edge bounds the pill band from above. */
const HUD_TOP_CHROME_SELECTORS = ['.top-bar', '#mobile-telemetry-bar', '.zone-pill'] as const;
const HUD_TOP_CHROME_LANDSCAPE_SELECTORS = ['.top-bar', '.zone-pill'] as const;
/** Partial-height HUD cards measured individually (containers can be full-width flex rows). */
export const HUD_OBSTACLE_SELECTORS = ['.hud-left > *', '.hud-right > *', '.story-card', '#fact-popup'] as const;
const HUD_OBSTACLE_LANDSCAPE_SELECTORS = [
  '.hud-left > *',
  '.hud-right > *',
  '#mobile-telemetry-bar',
  '#btn-story-archive',
  '.chapter-toast.is-visible',
  '#voice-qa-panel:not(.hidden)',
  '#fact-popup',
] as const;

/**
 * True when `el` is rendered and (when `honorOpacity`) not faded out by itself or an ancestor.
 * Cinema mode fades chrome with `opacity: 0`, so a faded element no longer occludes pills.
 */
function isHudElementVisible(el: Element, honorOpacity: boolean): boolean {
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return false;
  for (let node: Element | null = el; node && node !== document.documentElement; node = node.parentElement) {
    const cs = getComputedStyle(node);
    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    if (honorOpacity && parseFloat(cs.opacity) <= 0.05) return false;
  }
  return true;
}

/**
 * Reads the visible HUD rects (CSS px) into a plain `HudLayout` for the renderer.
 * `honorOpacity = false` treats fading elements as still present (strict, used while a
 * cinema/drawer transition is in flight so pills never flash under a still-visible card).
 */
export function measureHudLayout(root: ParentNode, honorOpacity = true): HudLayout {
  const viewportW = window.innerWidth;
  const viewportH = window.innerHeight;
  const landscapePhone = isLandscapePhone(viewportW, viewportH);
  const topSelectors = landscapePhone ? HUD_TOP_CHROME_LANDSCAPE_SELECTORS : HUD_TOP_CHROME_SELECTORS;
  let topInset = 0;
  for (const sel of topSelectors) {
    root.querySelectorAll(sel).forEach((el) => {
      if (!isHudElementVisible(el, honorOpacity)) return;
      topInset = Math.max(topInset, Math.ceil(el.getBoundingClientRect().bottom));
    });
  }
  let bottomInset = landscapePhone ? 24 : 0;
  if (!landscapePhone) {
    root.querySelectorAll('.story-card').forEach((el) => {
      if (!isHudElementVisible(el, honorOpacity)) return;
      bottomInset = Math.max(bottomInset, Math.ceil(viewportH - el.getBoundingClientRect().top));
    });
  }
  const obstacles: HudRect[] = [];
  const obstacleSelectors = landscapePhone ? HUD_OBSTACLE_LANDSCAPE_SELECTORS : HUD_OBSTACLE_SELECTORS;
  for (const sel of obstacleSelectors) {
    root.querySelectorAll(sel).forEach((el) => {
      if (!isHudElementVisible(el, honorOpacity)) return;
      const r = el.getBoundingClientRect();
      obstacles.push({ x: Math.floor(r.left), y: Math.floor(r.top), w: Math.ceil(r.width), h: Math.ceil(r.height) });
    });
  }
  return { topInset, bottomInset, obstacles, viewportW, viewportH };
}

/** HUD fade transitions run 320 ms; re-measure exactly once they have settled. */
const HUD_SETTLE_MS = 420;

/**
 * Keeps the renderer's `HudLayout` in sync with the live HUD: re-measures (coalesced to one
 * animation frame) on HUD element resizes, `#app` state-class changes and the end of HUD
 * fade transitions. Idempotent: identical measurements are not re-pushed, and `connect()`
 * is a no-op when already connected.
 */
export class HudLayoutObserver {
  private resizeObserver: ResizeObserver | null = null;
  private mutationObserver: MutationObserver | null = null;
  private rafId = 0;
  private settleTimer = 0;
  private strictPending = false;
  private last: HudLayout | null = null;
  private readonly onTransitionEnd = (e: TransitionEvent): void => {
    if (e.propertyName === 'opacity' || e.propertyName === 'transform') this.schedule(false);
  };
  private readonly onResize = (): void => this.schedule(false);

  constructor(
    private readonly root: HTMLElement,
    private readonly apply: (layout: HudLayout) => void
  ) {}

  public connect(): void {
    if (this.resizeObserver) return;
    this.resizeObserver = new ResizeObserver(() => this.schedule(false));
    for (const sel of ['.story-card', '.top-bar', '#mobile-telemetry-bar', '.hud-left', '.hud-right', '.story-dock', '#fact-popup', '#btn-story-archive']) {
      this.root.querySelectorAll(sel).forEach((el) => this.resizeObserver!.observe(el));
    }
    // State classes (cinema-mode, gemini-open, is-rare-episode, is-onboarding) move/fade HUD chrome:
    // measure strictly now, then again once the fade has settled.
    this.mutationObserver = new MutationObserver(() => this.schedule(true));
    this.mutationObserver.observe(this.root, { attributes: true, attributeFilter: ['class'] });
    for (const sel of ['#fact-popup', '#chapter-toast', '#voice-qa-panel']) {
      const el = this.root.querySelector(sel);
      if (el) {
        this.mutationObserver.observe(el, { attributes: true, attributeFilter: ['class'] });
      }
    }
    this.root.addEventListener('transitionend', this.onTransitionEnd);
    window.addEventListener('resize', this.onResize);
    this.schedule(false);
  }

  public disconnect(): void {
    this.resizeObserver?.disconnect();
    this.mutationObserver?.disconnect();
    this.resizeObserver = null;
    this.mutationObserver = null;
    this.root.removeEventListener('transitionend', this.onTransitionEnd);
    window.removeEventListener('resize', this.onResize);
    if (this.rafId) cancelAnimationFrame(this.rafId);
    if (this.settleTimer) window.clearTimeout(this.settleTimer);
    this.rafId = 0;
    this.settleTimer = 0;
  }

  /** Coalesces measurement into the next frame; `strict` ignores opacity for that measurement. */
  public schedule(strict: boolean): void {
    this.strictPending = this.strictPending || strict;
    if (strict) {
      // HUD fades run 320 ms; settle to an exact (opacity-aware) measurement afterwards even if
      // no `transitionend` fires (e.g. a pure layout change), so stale obstacles never linger.
      if (this.settleTimer) window.clearTimeout(this.settleTimer);
      this.settleTimer = window.setTimeout(() => {
        this.settleTimer = 0;
        this.schedule(false);
      }, HUD_SETTLE_MS);
    }
    if (this.rafId) return;
    this.rafId = requestAnimationFrame(() => {
      this.rafId = 0;
      const strictNow = this.strictPending;
      this.strictPending = false;
      const next = measureHudLayout(this.root, !strictNow);
      if (strictNow) {
        // Keep the stricter union while a fade is in flight: never relax mid-transition.
        this.push(this.last ? mergeStrict(this.last, next) : next);
        return;
      }
      this.push(next);
    });
  }

  private push(next: HudLayout): void {
    if (hudLayoutsEqual(this.last, next)) return;
    this.last = next;
    this.apply(next);
  }
}

/** Union of two layouts measured at the same viewport (the stricter of each inset, all obstacles). */
function mergeStrict(a: HudLayout, b: HudLayout): HudLayout {
  if (a.viewportW !== b.viewportW || a.viewportH !== b.viewportH) return b;
  const seen = new Set<string>();
  const obstacles = [...a.obstacles, ...b.obstacles].filter((r) => {
    const k = `${r.x},${r.y},${r.w},${r.h}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  return {
    topInset: Math.max(a.topInset, b.topInset),
    bottomInset: Math.max(a.bottomInset, b.bottomInset),
    obstacles,
    viewportW: b.viewportW,
    viewportH: b.viewportH,
  };
}
