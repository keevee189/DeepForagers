import { shouldArchiveStoryBeat, type StoryLogEntry } from '../../chatContext.js';
import { adaptXrayHint, buildDiveProfilePoints, computeSpotlightEnvelope, getDiverMaxDepthScaleM, isTouchOnlyScreen } from '../../data.js';
import { getDiverSpec } from '../../divers.js';
import {
  EPISODE_CATALOG,
  computeDiveProgress,
  computeEpisodeProgress,
  getEpisodeTelemetry,
} from '../../episodes.js';
import { getKameLifeStage, kameIconSvg, kameVentralIconSvg, type KameLifeStage } from '../../icons.js';
import { penguinAirCoatLabel } from '../../render/divers.js';
import { isLandscapePhone } from '../../render/hudLayout.js';
import type { SimulationState } from '../../types.js';
import { captionPieceAt, splitCaption, type CaptionPiece, type CaptionSpace } from '../captionPieces.js';
import { buildHudIdentityText } from '../hudText.js';
import { hudPanelCadence } from '../panelCadence.js';
import type { DomRefs } from './domRefs.js';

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

export type StoryDockBodyMode = 'kame' | 'caption' | 'summary';

/** Shown in place of captions at 2× speed, where the narration is skipped. */
export const CAPTIONS_FAST_FORWARD_TEXT = 'No CC at 2x Speed';

export interface StoryDockBodyInput {
  kameTalkActive: boolean;
  kameTranscript?: string;
  liveCaptionsEnabled: boolean;
  storyPanelVisible: boolean;
  activeNarrationCaption: string | null;
  /** At 2× speed. */
  fastForward?: boolean;
  chapterSummary: string;
}

export interface ResolvedStoryDockBody {
  mode: StoryDockBodyMode;
  text: string;
}

/**
 * Pure either/or precedence for the Story Dock body slot:
 * 1. Kame Talk Live transcript (highest priority)
 * 2. When CC is ON and Story Panel is visible: voice commentary caption only (held until replaced; never falls back to summary),
 *    or at 2× speed a line that says there are none
 * 3. When CC is OFF (or Story Panel is hidden): static chapter summary
 */
export function resolveStoryDockBodyText(input: StoryDockBodyInput): ResolvedStoryDockBody {
  if (input.kameTalkActive) {
    return { mode: 'kame', text: input.kameTranscript ?? '' };
  }
  if (input.liveCaptionsEnabled && input.storyPanelVisible) {
    return { mode: 'caption', text: input.fastForward ? CAPTIONS_FAST_FORWARD_TEXT : (input.activeNarrationCaption?.trim() ?? '') };
  }
  return { mode: 'summary', text: input.chapterSummary };
}

const CAPTION_LINES = 2;
/** Step back (share of the passage) that a resumed clip may make; longer ones are a restart. */
const CAPTION_RESUME_SLACK = 0.06;
let measureCtx: CanvasRenderingContext2D | null = null;

/** Pure SVG arc paths for the segmented chapter ring (works for any chapter count `>= 1`). */
export function buildChapterRingArcs(
  total: number,
  activeIdx: number,
  allDone: boolean
): string {
  const count = Math.max(1, Math.floor(total));
  const cx = 22;
  const cy = 22;
  const r = 18;
  const gapDeg = count === 1 ? 0 : 12;
  const sweepDeg = 360 / count - gapDeg;
  const toXY = (deg: number): [number, number] => {
    const rad = (deg * Math.PI) / 180;
    return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
  };
  const paths: string[] = [];
  for (let i = 0; i < count; i++) {
    const startDeg = -90 + i * (360 / count) + gapDeg * 0.5;
    const endDeg = startDeg + sweepDeg;
    const cls = allDone || i < activeIdx
      ? 'chapter-arc-done'
      : i === activeIdx
        ? 'chapter-arc-active'
        : 'chapter-arc-todo';
    if (count === 1) {
      paths.push(`<circle class="${cls}" cx="${cx}" cy="${cy}" r="${r}" />`);
    } else {
      const [x1, y1] = toXY(startDeg);
      const [x2, y2] = toXY(endDeg);
      const largeArc = sweepDeg > 180 ? 1 : 0;
      paths.push(
        `<path class="${cls}" d="M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}" />`
      );
    }
  }
  return paths.join('');
}

/** The chapter's name alone: the ring shows its number and the picture its animal. The story log keeps the whole phase. */
export function storyCardPhase(phase: string): string {
  return phase.replace(/^.* CH \d\/\d • /, '');
}

/** Room for a caption in `el`, measured in its own font. */
export function measureCaptionSpace(el: HTMLElement): CaptionSpace {
  if (typeof getComputedStyle !== 'function' || !el.clientWidth) {
    return { lines: CAPTION_LINES, widthPx: 230, measure: (text) => text.length * 6.6 };
  }
  measureCtx ??= document.createElement('canvas').getContext('2d')!;
  measureCtx.font = getComputedStyle(el).font;
  const ctx = measureCtx;
  // A few px spare, so rounding never makes a third line.
  return { lines: CAPTION_LINES, widthPx: el.clientWidth - 4, measure: (text) => ctx.measureText(text).width };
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
  private chapterSummaryText = '';
  private liveCaptionsEnabled = true;
  private activeNarrationCaption: string | null = null;
  private fastForward = false;
  /** Share of the current passage already spoken. */
  private captionProgress = 0;
  private captionPieces: readonly CaptionPiece[] | null = null;
  private lastRenderedBodyMode: StoryDockBodyMode = 'summary';
  private lastRenderedBodyText = '';
  private storyPulseTimer: number | null = null;
  private kameStage: KameLifeStage = 'hatchling';
  private kameFlipTimers: number[] = [];
  private pendingKameStage: { stage: KameLifeStage; flip: boolean } | null = null;
  private lastToastChapterKey: string | null = null;
  private chapterToastTimer: number | null = null;
  private currentChapterToastLabel = '';
  private chapterToastHoverHeld = false;

  constructor(
    private readonly dom: DomRefs,
    private readonly getStoryMeta?: () => StoryBeatMeta,
    private readonly onKameEnabled?: () => void
  ) {
    if (typeof ResizeObserver !== 'undefined') {
      let width = 0;
      const resplit = (): void => {
        this.captionPieces = null;
        this._syncStoryBodyText();
      };
      // A turned phone or a resized window needs other pieces. Width 0 means the card is hidden: keep the old ones.
      new ResizeObserver((entries) => {
        const next = entries[entries.length - 1]!.contentRect.width;
        if (next === 0 || next === width) return;
        width = next;
        resplit();
      }).observe(this.dom.storyText);
      document.fonts?.addEventListener('loadingdone', resplit);
    }
  }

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
    this.activeNarrationCaption = null;
    this.lastToastChapterKey = null;
    this.currentChapterToastLabel = '';
    this.chapterToastHoverHeld = false;
    this.hideChapterToast();
    this._clearKameFlipTimers();
    this.kameStage = 'hatchling';
    if (!this.dom.btnStoryArchive.classList.contains('is-offline')) {
      this.dom.storyArchiveIcon.innerHTML = kameIconSvg('kame-icon-svg', { stage: 'hatchling' });
    }
    this._syncStoryArchiveBadge();
    this._syncStoryBodyText();
  }

  /** Updates the saved Live Captions (CC) preference for the Story Dock body slot. */
  public setLiveCaptionsEnabled(enabled: boolean): void {
    this.liveCaptionsEnabled = enabled;
    this._syncStoryBodyText();
    this._syncStoryArchiveBadge();
  }

  /**
   * Updates the held Documentary Narration caption without touching icon, phase, or chapter title.
   * Passing `null` (cue finished) preserves the latest caption so readers can finish it until the next cue arrives.
   * `progress` is the share of the passage already spoken (above 0 when a paused line resumes).
   */
  public setNarrationCaption(caption: { id: string; text: string } | null, progress = 0): void {
    if (caption === null) return;
    if (this.activeNarrationCaption !== caption.text) {
      this.activeNarrationCaption = caption.text;
      this.captionPieces = null;
      this.captionProgress = progress;
    }
    this._advanceCaption(progress);
    this._syncStoryBodyText();
  }

  /** Moves the caption along with the voice; called every frame. */
  public syncCaptionProgress(progress: number): void {
    if (this.activeNarrationCaption === null || progress === this.captionProgress) return;
    const wasRunning = this.captionProgress < 1;
    this._advanceCaption(progress);
    const isRunning = this.captionProgress < 1;
    const samePiece =
      this.captionPieces !== null && captionPieceAt(this.captionPieces, this.captionProgress) === this.lastRenderedBodyText;
    if (this._isLiveCaptionsActive() && (!samePiece || wasRunning !== isRunning)) this._syncStoryBodyText();
  }

  /** A clip resumes a moment before the place where it was paused; the caption does not step back for that. */
  private _advanceCaption(progress: number): void {
    const stepBack = this.captionProgress - progress;
    if (stepBack > 0 && stepBack < CAPTION_RESUME_SLACK) return;
    this.captionProgress = progress;
  }

  /** The two lines of the current passage that belong to the voice's position. */
  private _currentCaptionPiece(passage: string): string {
    this.captionPieces ??= splitCaption(passage, measureCaptionSpace(this.dom.storyText));
    return captionPieceAt(this.captionPieces, this.captionProgress);
  }

  /** Clears the held caption immediately (new trip). */
  public clearNarrationCaption(): void {
    this.activeNarrationCaption = null;
    this._syncStoryBodyText();
  }

  /** At 2× speed the held caption goes, and a line says that there are no captions. */
  public setFastForward(on: boolean): void {
    if (on) this.activeNarrationCaption = null;
    this.fastForward = on;
    this._syncStoryBodyText();
  }

  private _isLiveCaptionsActive(): boolean {
    return this.liveCaptionsEnabled && !this._isStoryPanelHidden();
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
    const adaptedText = adaptXrayHint(text, isTouchOnlyScreen());

    if (!isRestore) {
      let beatArchived = false;
      if (this.currentStoryBeat && shouldArchiveStoryBeat(this.currentStoryBeat, { title, text: adaptedText }, false)) {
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
        text: adaptedText,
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
    this.dom.storyPhase.textContent = storyCardPhase(phase);
    this.dom.storyTitle.textContent = title;
    this.chapterSummaryText = adaptedText;
    this._syncStoryBodyText();
  }

  private _syncStoryBodyText(): void {
    const storyTextEl = this.dom.storyText;
    const storyBodyEl = this.dom.storyBody;
    const ccActive = this._isLiveCaptionsActive();
    if (this.dom.btnStoryArchive?.classList) {
      this.dom.btnStoryArchive.classList.toggle('is-cc-active', ccActive);
    }
    if (this.dom.captionIndicator?.classList) {
      this.dom.captionIndicator.classList.toggle('hidden', !ccActive);
    }
    if (!storyTextEl || !storyBodyEl || !this.dom.storyCard) return;
    // Kame's conversation covers this text but does not replace it: keep it current, or the old one is back afterwards.
    const resolved = resolveStoryDockBodyText({
      kameTalkActive: false,
      liveCaptionsEnabled: this.liveCaptionsEnabled,
      storyPanelVisible: !this._isStoryPanelHidden(),
      activeNarrationCaption: this.activeNarrationCaption,
      fastForward: this.fastForward,
      chapterSummary: this.chapterSummaryText,
    });

    const isCaption = resolved.mode === 'caption';
    const hasPassage = isCaption && !this.fastForward && resolved.text !== '';
    // First the classes: the caption's font and width depend on them.
    storyTextEl.classList.toggle('is-live-caption', isCaption);
    storyBodyEl.classList.toggle('has-live-caption', isCaption);
    storyBodyEl.classList.toggle('is-caption-running', hasPassage && this.captionProgress < 1);
    const text = hasPassage ? this._currentCaptionPiece(resolved.text) : resolved.text;
    const changed = this.lastRenderedBodyMode !== resolved.mode || this.lastRenderedBodyText !== text;
    this.lastRenderedBodyMode = resolved.mode;
    this.lastRenderedBodyText = text;
    if (isCaption) storyTextEl.setAttribute('aria-hidden', 'true');
    else storyTextEl.removeAttribute('aria-hidden');
    this._setTextIfChanged('storyCaptionFull', this.dom.storyCaptionFull, isCaption ? resolved.text : '');
    if (storyTextEl.dataset) {
      storyTextEl.dataset.bodyMode = resolved.mode;
    }

    if (storyTextEl.textContent !== text) {
      storyTextEl.textContent = text;
    }

    if (changed && typeof window !== 'undefined') {
      const reduceMotion =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!reduceMotion) {
        storyTextEl.classList.remove('is-caption-swap');
        void storyTextEl.offsetWidth;
        storyTextEl.classList.add('is-caption-swap');
      } else {
        storyTextEl.classList.remove('is-caption-swap');
      }
    }

    if (storyTextEl.scrollTop !== 0) {
      storyTextEl.scrollTop = 0;
    }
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
    if (!this.dom.storyArchiveCount || !this.dom.btnStoryArchive) return;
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
    if (this._isLiveCaptionsActive()) return;
    const reduceMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion || this._isStoryPanelHidden()) {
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
                          ? `${ep.phaseLabel} • ${ep.speedMps.toFixed(1)} m/s • ${ep.engulfedWaterT} t • ${Math.round(ep.heartBpm)} bpm`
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
      this._setTextIfChanged('missionMiniEmoji', this.dom.missionMiniEmoji, meta.emoji);
      this._setTextIfChanged(
        'missionMiniText',
        this.dom.missionMiniText,
        epTel.showEnvStrip ? (epTel.depthText ?? `${epTel.depthM.toLocaleString()} m`) : meta.shortTitle
      );
      const targetD = epTel.depthM;
      this.dom.targetMarker.style.top = `${Math.min(98, Math.max(4, (targetD / 2400) * 100))}%`;
      this.dom.targetMarkerMini.style.top = `${Math.min(98, Math.max(4, (targetD / 2400) * 100))}%`;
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
      this._setTextIfChanged('missionMiniEmoji', this.dom.missionMiniEmoji, '💤');
      this._setTextIfChanged('missionMiniText', this.dom.missionMiniText, '');
      const sleepTop = `${Math.min(98, Math.max(4, (s.sleepDepth / maxScaleM) * 100))}%`;
      this.dom.targetMarker.style.top = sleepTop;
      this.dom.targetMarkerMini.style.top = sleepTop;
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
    this._setTextIfChanged('missionMiniEmoji', this.dom.missionMiniEmoji, pData.emoji);
    this._setTextIfChanged('missionMiniText', this.dom.missionMiniText, `${stepNum} of ${total}`);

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
    this.dom.targetMarkerMini.style.top = `${markerPct}%`;
    if (s.repositionWaypoint !== null) {
      this.dom.targetMarker.title = `Shallow Excursion Waypoint (~${s.repositionWaypoint} m)`;
    } else {
      this.dom.targetMarker.title = `Target Hunting Depth (${s.targetDepth} m)`;
    }
  }

  /** Synchronizes the live telemetry HUD (depth ruler, sparkline, O₂, HR, lungs, pressure, temp, glide mode, and mobile bar). */
  public updateHUD(s: SimulationState, started: boolean): void {
    this._hudNowSec = s.time;
    this._hudCtxKey = s.episode ? `ep:${s.episode.kind}:ch${s.episode.chapter}` : `diver:${s.diver}`;
    const w = s.whale;
    const spec = getDiverSpec(s.diver);
    const t = buildHudIdentityText(s);
    const depth = t.depthM;
    const depthText = t.depthText;
    const zone = t.zone;

    const depthDisplay = depthText ?? depth.toLocaleString();
    this._setTextIfChanged('depthValue', this.dom.depthValue, depthDisplay);
    this._toggleClassIfChanged('depthValueText', this.dom.depthValue, 'is-text', depthText !== null);
    this._setTextIfChanged('depthMiniValue', this.dom.depthMiniValue, depthDisplay);
    this._toggleClassIfChanged('depthMiniUnitHidden', this.dom.depthMiniUnit, 'hidden', depthText !== null);
    this._setTextIfChanged('zoneName', this.dom.zoneName, t.zoneName);
    this._setTextIfChanged('zoneRange', this.dom.zoneRange, t.zoneRange);
    this._setTextIfChanged('zoneLightLabel', this.dom.zoneLightLabel, t.zoneLightLabel);
    this._setStyleIfChanged('zoneDotBg', this.dom.zoneDot, 'background', zone.dotColor);
    this._setStyleIfChanged('zoneDotShadow', this.dom.zoneDot, 'boxShadow', `0 0 10px ${zone.dotColor}`);
    this._setStyleIfChanged('zonePillBorder', this.dom.zonePill, 'borderColor', `${zone.dotColor}55`);

    const maxScaleM = getDiverMaxDepthScaleM(s.diver, s.episode !== null);
    const pct = Math.min(100, Math.max(0, (depth / maxScaleM) * 100));
    this._setStyleIfChanged('whaleMarkerTop', this.dom.whaleMarker, 'top', `${pct}%`);
    this._setStyleIfChanged('whaleMarkerMiniTop', this.dom.whaleMarkerMini, 'top', `${pct}%`);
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
    this._setTextIfChanged('vitalsMiniOxygen', this.dom.vitalsMiniOxygen, `${oxy}%`);
    this._setStyleIfChanged('barOxygenWidth', this.dom.barOxygen, 'width', `${oxy}%`);

    const bpm = Math.round(w.bpm);
    const hrDisplay = t.heartRate;
    const isTrendHr = spec.heartRateMode === 'trend';
    this._setTextIfChanged('valBpm', this.dom.valBpm, hrDisplay);
    this._setTextIfChanged('vitalsMiniHrLabel', this.dom.vitalsMiniHrLabel, isTrendHr ? '♥' : '♥ bpm');
    this._setTextIfChanged('vitalsMiniBpm', this.dom.vitalsMiniBpm, hrDisplay.replace(/\s*bpm$/i, ''));
    const maxBpm = spec.maxHudBpm;
    this._setStyleIfChanged('barBpmWidth', this.dom.barBpm, 'width', `${Math.min(100, (bpm / maxBpm) * 100)}%`);

    this._setTextIfChanged('valLungs', this.dom.valLungs, t.lungs);
    this._setStyleIfChanged('barLungsWidth', this.dom.barLungs, 'width', `${t.lungPct}%`);
    const lungLabelEl = document.getElementById('label-lungs-text');
    if (lungLabelEl) {
      this._setTextIfChanged('labelLungsText', lungLabelEl, t.lungsLabel);
    }

    const showAirCoat = !s.episode && s.diver === 'penguin';
    this._toggleClassIfChanged('airCoatHidden', this.dom.vitalRowAirCoat, 'hidden', !showAirCoat);
    if (showAirCoat) {
      this._setTextIfChanged('valAirCoat', this.dom.valAirCoat, penguinAirCoatLabel(w));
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

  /** Triggers the one-shot 1.5 s highlight glow on a shrunk vitals strip cell (P4). */
  public triggerVitalsMiniGlow(which: 'oxygen' | 'hr'): void {
    const el = which === 'oxygen' ? this.dom.vitalsMiniO2Cell : this.dom.vitalsMiniHrCell;
    el.classList.remove('is-glow');
    void el.offsetWidth;
    el.classList.add('is-glow');
    const clear = (): void => {
      el.classList.remove('is-glow');
    };
    el.addEventListener('animationend', clear, { once: true });
    if (typeof window !== 'undefined') {
      window.setTimeout(clear, 1600);
    }
  }

  private _hudNowSec = 0;
  private _hudCtxKey = '';

  // Dirty-checking setters suppress unchanged DOM/style mutations so 60 FPS animation avoids layout thrash.
  // Numeric text updates are throttled to <= 2 Hz via hudPanelCadence (Q8); discrete words & PK flush immediately.
  private _setTextIfChanged(key: string, el: Element, value: string): void {
    const throttled = hudPanelCadence.sample(key, value, this._hudNowSec, this._hudCtxKey);
    if (this.hudCache.get(key) === throttled) return;
    this.hudCache.set(key, throttled);
    el.textContent = throttled;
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
    let labels: readonly string[];
    let activeIdx = 0;
    const allDone = s.phase === 'COMPLETE';
    let toastKey = '';
    let toastLabel = '';

    if (ep) {
      labels = EPISODE_CATALOG[ep.kind].chapters;
      activeIdx = ep.chapter;
      if (!allDone) {
        toastKey = `ep:${ep.kind}:${ep.chapter}`;
        toastLabel = labels[activeIdx] ?? `Chapter ${activeIdx + 1}`;
      }
    } else {
      labels = ['Surface', 'Descent', s.isSleepDive ? 'Sleep' : 'Hunt', 'Ascent'];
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
      if (!allDone && s.phase !== 'IDLE') {
        const modeKey = s.isSleepDive ? 'sleep' : 'dive';
        toastKey = `diver:${s.diver}:${activeIdx}:${modeKey}`;
        toastLabel = labels[activeIdx] ?? '';
      }
    }

    const total = Math.max(1, labels.length);
    const clampedIdx = Math.max(0, Math.min(total - 1, activeIdx));
    this.currentChapterToastLabel = ep || s.phase !== 'IDLE' ? (labels[clampedIdx] ?? '') : '';
    const displayNum = clampedIdx + 1;
    const circle = this.dom.chapterCircle;
    this._setAttrIfChanged('chapterCircle:active', circle, 'data-active-step', String(clampedIdx));
    this._setAttrIfChanged('chapterCircle:total', circle, 'data-total-steps', String(total));
    this._setTextIfChanged('chapterCircle:count', this.dom.chapterCircleCount, `${displayNum}/${total}`);
    this._setAttrIfChanged('chapterCircle:ringAria', this.dom.chapterCircleRing, 'aria-label', `Chapter ${displayNum} of ${total}`);

    const ringKey = `${total}:${clampedIdx}:${allDone ? 1 : 0}`;
    if (this.hudCache.get('chapterCircle:svg') !== ringKey) {
      this.hudCache.set('chapterCircle:svg', ringKey);
      this.dom.chapterCircleSvg.innerHTML = buildChapterRingArcs(total, clampedIdx, allDone);
    }

    const prevDisabled = clampedIdx <= 0;
    const nextDisabled = clampedIdx >= total - 1;
    const prevLabel = prevDisabled ? 'Previous chapter' : `Previous chapter: ${labels[clampedIdx - 1] ?? `Chapter ${clampedIdx}`}`;
    const nextLabel = nextDisabled ? 'Next chapter' : `Next chapter: ${labels[clampedIdx + 1] ?? `Chapter ${clampedIdx + 2}`}`;
    this._toggleClassIfChanged('chapterPrev:dim', this.dom.btnChapterPrev, 'is-dimmed', prevDisabled);
    this._setAttrIfChanged('chapterPrev:disabled', this.dom.btnChapterPrev, 'aria-disabled', String(prevDisabled));
    this._setAttrIfChanged('chapterPrev:aria', this.dom.btnChapterPrev, 'aria-label', prevLabel);
    this._toggleClassIfChanged('chapterNext:dim', this.dom.btnChapterNext, 'is-dimmed', nextDisabled);
    this._setAttrIfChanged('chapterNext:disabled', this.dom.btnChapterNext, 'aria-disabled', String(nextDisabled));
    this._setAttrIfChanged('chapterNext:aria', this.dom.btnChapterNext, 'aria-label', nextLabel);

    if (toastKey) {
      this._syncChapterToast(toastKey, toastLabel);
    }
  }

  /** Applies a Story Panel switch change at once (also while paused): chapter title and captions. */
  public syncStoryPanel(): void {
    if (!this.dom.appRoot.classList.contains('story-panel-off')) this.hideChapterToast();
    this._syncStoryBodyText();
    this._syncStoryArchiveBadge();
  }

  /** True when the Story Panel switch hides the panel (landscape phones keep their own layout). */
  private _isStoryPanelHidden(): boolean {
    return (
      this.dom.appRoot.classList.contains('story-panel-off') &&
      !isLandscapePhone(window.innerWidth, window.innerHeight)
    );
  }

  /** True when the chapter toast is allowed to show (onboarding/atlas closed, and landscape phone or Story Panel off). */
  private _canShowChapterToast(): boolean {
    if (!this.dom.chapterToast || typeof window === 'undefined') return false;
    if (
      this.dom.appRoot.classList.contains('is-onboarding') ||
      !this.dom.welcomeOverlay.classList.contains('hidden')
    ) {
      return false;
    }
    return isLandscapePhone(window.innerWidth, window.innerHeight) || this._isStoryPanelHidden();
  }

  /** Shows the current chapter title beside the chapter circle (held on hover, or auto-hidden after 4 s on tap/click). */
  public peekChapterToast(options?: { hold?: boolean }): void {
    if (!this._canShowChapterToast() || !this.currentChapterToastLabel) return;
    const toast = this.dom.chapterToast;
    if (!toast) return;
    if (this.chapterToastTimer !== null) {
      window.clearTimeout(this.chapterToastTimer);
      this.chapterToastTimer = null;
    }
    this.chapterToastHoverHeld = options?.hold === true;
    toast.textContent = this.currentChapterToastLabel;
    toast.tabIndex = 0;
    toast.classList.add('is-visible');
    if (!this.chapterToastHoverHeld) {
      this.chapterToastTimer = window.setTimeout(() => {
        toast.classList.remove('is-visible');
        toast.tabIndex = -1;
        this.chapterToastTimer = null;
      }, 4000);
    }
  }

  /** Hides the chapter title if it is currently held open by pointer hover. */
  public releaseChapterToastHold(): void {
    if (!this.chapterToastHoverHeld) return;
    this.hideChapterToast();
  }

  /** Hides the chapter title (landscape phones, or Story Panel off) immediately. */
  public hideChapterToast(): void {
    this.chapterToastHoverHeld = false;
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
    this.currentChapterToastLabel = label;
    if (!label || !this._canShowChapterToast()) return;
    const toast = this.dom.chapterToast;
    if (!toast) return;
    if (this.chapterToastTimer !== null) {
      window.clearTimeout(this.chapterToastTimer);
      this.chapterToastTimer = null;
    }
    toast.textContent = label;
    toast.tabIndex = 0;
    toast.classList.add('is-visible');
    if (!this.chapterToastHoverHeld) {
      this.chapterToastTimer = window.setTimeout(() => {
        toast.classList.remove('is-visible');
        toast.tabIndex = -1;
        this.chapterToastTimer = null;
      }, 4000);
    }
  }
}
