/**
 * @fileoverview Hands-free Voice Dock controller (Kame long-press-to-latch + shared chat mic/send),
 * parental adult gate, and per-episode conversation budget for `kame-hands-free-voice`.
 */

import { isLandscapePhone } from './render/hudLayout.js';
import { LiveVoiceClient, isMockVoiceTestMode, type VoiceClientPhase } from './liveVoiceClient.js';

export const VOICE_QA_STORAGE_KEYS = {
  enabled: 'deepforagers.voiceQaEnabled',
  limitPerChapter: 'deepforagers.voiceQaLimitPerEpisode',
  inputLanguage: 'deepforagers.voiceQaInputLanguage',
} as const;

export const DEFAULT_VOICE_LIMIT_PER_CHAPTER = 4;
export const DEFAULT_VOICE_INPUT_LANGUAGE = 'en-US';
export const VOICE_INPUT_LANGUAGES: ReadonlyArray<{ code: string; label: string }> = [
  { code: 'en-US', label: 'English (US)' },
  { code: 'en-AU', label: 'English (Australia)' },
  { code: 'en-GB', label: 'English (UK)' },
  { code: 'es-ES', label: 'Spanish' },
  { code: 'fr-FR', label: 'French' },
  { code: 'pt-BR', label: 'Portuguese' },
  { code: 'hi-IN', label: 'Hindi' },
  { code: 'zh-CN', label: 'Chinese' },
  { code: 'auto', label: 'Auto-detect' },
];
const VALID_INPUT_LANGUAGE_CODES = new Set(VOICE_INPUT_LANGUAGES.map((l) => l.code));
export const VOICE_RING_CIRCUMFERENCE = 2 * Math.PI * 29;
export const KAME_HOLD_RING_CIRCUMFERENCE = 2 * Math.PI * 27;
export const KAME_LATCH_THRESHOLD_MS = 600;
export const KAME_EXHAUSTED_HOLD_THRESHOLD_MS = 200;
export const KAME_HOLD_HINT_MS = 3000;
export const KAME_HOLD_NUDGE_MS = 2400;
export const KAME_SHORT_TAP_WINDOW_MS = 5000;
export const LOCKED_VOICE_TOAST_MESSAGE =
  'Grown-up setup (18+) needed — turn on Voice Questions in Settings.';

export interface VoiceQaSettings {
  enabled: boolean;
  limitPerChapter: number;
  inputLanguage?: string;
}

export interface ParentalChallenge {
  prompt: string;
  answer: string;
}

export const PARENTAL_CHALLENGE: ParentalChallenge = {
  prompt: '7 × 8 = ?',
  answer: '56',
};

/** Validates the parental math check and 18+ consent checkbox before unlocking Voice Q&A. */
export function isParentalGateValid(
  answerInput: string,
  expectedAnswer: string,
  consentChecked: boolean
): boolean {
  if (!consentChecked) return false;
  return answerInput.trim() === expectedAnswer.trim();
}

/** Returns true when `?test=true` is present in the URL query string (forces voice limit to 1 for QA). */
export function isVoiceTestMode(search: string | undefined): boolean {
  if (!search) return false;
  try {
    return new URLSearchParams(search.startsWith('?') ? search.slice(1) : search).get('test') === 'true';
  } catch {
    return false;
  }
}

/** Loads persisted Voice Q&A settings from `localStorage` (defaults to disabled until adult unlock). */
export function loadVoiceQaSettings(storage: Pick<Storage, 'getItem'> | null): VoiceQaSettings {
  if (!storage) {
    return {
      enabled: false,
      limitPerChapter: DEFAULT_VOICE_LIMIT_PER_CHAPTER,
      inputLanguage: DEFAULT_VOICE_INPUT_LANGUAGE,
    };
  }
  try {
    const enabled = storage.getItem(VOICE_QA_STORAGE_KEYS.enabled) === 'true';
    const rawItem = storage.getItem(VOICE_QA_STORAGE_KEYS.limitPerChapter);
    const rawLimit = rawItem !== null && rawItem.trim() !== '' ? Number(rawItem) : NaN;
    const limitPerChapter =
      Number.isFinite(rawLimit) && rawLimit >= 0 && rawLimit <= 20
        ? Math.floor(rawLimit)
        : DEFAULT_VOICE_LIMIT_PER_CHAPTER;
    const rawLang = storage.getItem(VOICE_QA_STORAGE_KEYS.inputLanguage);
    const inputLanguage =
      rawLang && VALID_INPUT_LANGUAGE_CODES.has(rawLang)
        ? rawLang
        : DEFAULT_VOICE_INPUT_LANGUAGE;
    return { enabled, limitPerChapter, inputLanguage };
  } catch {
    return {
      enabled: false,
      limitPerChapter: DEFAULT_VOICE_LIMIT_PER_CHAPTER,
      inputLanguage: DEFAULT_VOICE_INPUT_LANGUAGE,
    };
  }
}

/** Persists Voice Q&A settings to `localStorage`. */
export function saveVoiceQaSettings(
  storage: Pick<Storage, 'setItem'> | null,
  settings: VoiceQaSettings
): void {
  if (!storage) return;
  try {
    storage.setItem(VOICE_QA_STORAGE_KEYS.enabled, settings.enabled ? 'true' : 'false');
    storage.setItem(VOICE_QA_STORAGE_KEYS.limitPerChapter, String(settings.limitPerChapter));
    if (settings.inputLanguage && VALID_INPUT_LANGUAGE_CODES.has(settings.inputLanguage)) {
      storage.setItem(VOICE_QA_STORAGE_KEYS.inputLanguage, settings.inputLanguage);
    }
  } catch {
    // Ignore storage quota / private-mode errors
  }
}

/** Appends spoken-answer guidance and removes the text-chat scene-intro requirement. */
export function buildVoiceSystemInstruction(
  baseInstruction: string,
  inputLanguage = DEFAULT_VOICE_INPUT_LANGUAGE
): string {
  const withoutSceneIntroRule = baseInstruction.replace(
    /1\.\s+Structure the first reply[\s\S]*?(?=\n2\.\s)/,
    '1. Jump straight into answering the user’s question directly without opening with a scene intro, depth, or temperature unless they ask about what is on screen.\n'
  );
  const langEntry = VOICE_INPUT_LANGUAGES.find((l) => l.code === inputLanguage);
  const langRule =
    langEntry && langEntry.code !== 'auto'
      ? `\n- The explorer is speaking in ${langEntry.label} (${langEntry.code}); transcribe and interpret their speech in ${langEntry.label}.`
      : '';
  return (
    `${withoutSceneIntroRule}\n\n` +
    'SPOKEN VOICE Q&A MODE (LIVE AUDIO):\n' +
    '- You are speaking out loud to a curious young explorer.\n' +
    '- Answer the question directly and warmly in 2 to 4 short, vivid sentences (roughly 15-25 seconds spoken) ' +
    'without markdown formatting, bullet lists, or asterisks.\n' +
    '- Only mention the current ocean scene, depth, or temperature if the child asks about it.' +
    langRule
  );
}

/** Tracks soft per-chapter voice question counts to gently pace young viewers. */
export class ChapterQuestionBudget {
  private counts = new Map<string, number>();

  /** Returns the number of completed voice questions in `chapterKey`. */
  getCount(chapterKey: string): number {
    return this.counts.get(chapterKey) ?? 0;
  }

  /** Returns true when `chapterKey` has reached `limitPerChapter`. */
  isAtLimit(chapterKey: string, limitPerChapter: number): boolean {
    if (limitPerChapter < 0) return false;
    return this.getCount(chapterKey) >= limitPerChapter;
  }

  /** Increments the completed voice question count for `chapterKey`. */
  recordQuestion(chapterKey: string): number {
    const next = this.getCount(chapterKey) + 1;
    this.counts.set(chapterKey, next);
    return next;
  }

  /** Resets all chapter counts (e.g. on a fresh dive). */
  reset(): void {
    this.counts.clear();
  }
}

/** Computes the circular progress ring dashoffset (`0%` empty at 0 used → `100%` full at limit). */
export function computeVoiceBudgetRing(used: number, limit: number): {
  pct: number;
  dashOffset: number;
  exhausted: boolean;
} {
  if (limit <= 0) {
    return { pct: 100, dashOffset: 0, exhausted: true };
  }
  const ratio = Math.max(0, Math.min(1, used / limit));
  const pct = Math.round(ratio * 100);
  const dashOffset = VOICE_RING_CIRCUMFERENCE * (1 - ratio);
  return { pct, dashOffset, exhausted: used >= limit };
}

/** How long the `Shift+K` "voice is off" reminder stays up. */
const VOICE_OFF_CARD_MS = 3000;

export type VoiceTriggerMode = 'dock' | 'chat' | 'fact';

export interface VoiceDockDom {
  storyCard: HTMLElement;
  storyIcon: HTMLElement;
  storyBody: HTMLElement;
  storyVoiceLimitMsg?: HTMLElement;
  voiceOffCard: HTMLElement;
  kameBtn: HTMLButtonElement;
  kameHoldRingArc: SVGCircleElement;
  kameMicBadge: HTMLElement;
  kameVoiceCount: HTMLElement;
  kameHoldHint: HTMLElement;
  qaPanel: HTMLElement;
  qaBadge: HTMLElement;
  qaQuestion: HTMLElement;
  qaAnswer: HTMLElement;
  qaStatus: HTMLElement;
  qaBars: HTMLElement;
  geminiChatInput: HTMLInputElement;
  btnGeminiSend: HTMLButtonElement;
  geminiVoiceStatus: HTMLElement;
  geminiVoiceBars?: HTMLElement;
  geminiVoiceQuestion: HTMLElement;
  geminiVoiceAnswer: HTMLElement;
  geminiVoiceQuota?: HTMLElement;
  factAskInput?: HTMLInputElement;
  factVoiceBars?: HTMLElement;
  btnFactAskSend?: HTMLButtonElement;
  factVoiceQuota?: HTMLElement;
  btnSettingsVoice: HTMLButtonElement;
  settingsVoiceGate: HTMLElement;
  settingsVoiceChallenge: HTMLElement;
  settingsVoiceAnswer: HTMLInputElement;
  settingsVoiceConsent: HTMLInputElement;
  btnUnlockVoice: HTMLButtonElement;
  settingsVoiceError: HTMLElement;
  settingsVoiceLimitRow: HTMLElement;
  settingsVoiceLimitSelect: HTMLSelectElement;
  settingsVoiceLanguageRow?: HTMLElement;
  settingsVoiceLanguageSelect?: HTMLSelectElement;
}

export interface VoiceDockHooks {
  getSystemInstruction: (mode: VoiceTriggerMode) => string;
  getChapterKey: () => string;
  isDiveStarted: () => boolean;
  isScreensaverActive: () => boolean;
  /** True while the Story Panel is switched off, so there is no card height to hold steady. */
  isStoryPanelOff?: () => boolean;
  isGeminiEnabled: () => boolean;
  isGeminiDrawerOpen: () => boolean;
  isChatStreaming: () => boolean;
  onSuspendStory: () => void;
  onResumeStory: () => void;
  onRecordQa: (question: string, answer: string) => void;
  onRecordChatQa: (mode: 'chat' | 'fact', question: string, answer: string) => void;
  onTapKame: () => void;
  onOpenFactDrawerForVoice: () => void;
  onKameVoiceIdle?: () => void;
  onLiveVoiceTurnUpdate?: (state: { phase: 'listening' | 'thinking' | 'answering'; question: string; answer: string } | null) => void;
}

/** Coordinates Kame tap-to-chat / hold-to-talk, shared chat mic/send, adult gate, and Gemini Live turns. */
export class VoiceDockController {
  private settings: VoiceQaSettings;
  private readonly testMode: boolean;
  private testLimitOverride: number | null;
  private budget = new ChapterQuestionBudget();
  private client: LiveVoiceClient;
  private phase: VoiceClientPhase = 'idle';
  private activeMode: VoiceTriggerMode = 'dock';
  private voiceOffTimer: number | null = null;
  private noticeText = '';
  private noticeTimer: number | null = null;
  private storyLimitTimer: ReturnType<typeof setTimeout> | null = null;
  private hintTimer: number | null = null;
  private hintVisible = false;
  private shownHintChapters = new Set<string>();
  private holdTimer: number | null = null;
  private holdTriggered = false;
  private pointerDown = false;
  private activePointerId: number | null = null;
  private shortTapTimes: number[] = [];
  private inputTranscript = '';
  private outputTranscript = '';
  private storySuspendedByVoice = false;
  private micDenied = false;
  private kKeyHeld = false;
  private kKeyHoldTimer: number | null = null;
  private kKeyHoldTriggered = false;
  private conversationBudgetRecorded = false;
  private completedTurnsInSession = 0;
  private lockedStoryCardHeight: number | null = null;
  private readonly qaBarSpans: HTMLElement[];
  private readonly geminiBarSpans: HTMLElement[];
  private readonly factBarSpans: HTMLElement[];

  constructor(
    private readonly dom: VoiceDockDom,
    private readonly hooks: VoiceDockHooks
  ) {
    this.settings = loadVoiceQaSettings(
      typeof window !== 'undefined' ? window.localStorage : null
    );
    this.testMode =
      typeof window !== 'undefined' && isVoiceTestMode(window.location?.search);
    this.testLimitOverride = this.testMode ? 1 : null;
    this.client = new LiveVoiceClient({
      mockMode:
        typeof window !== 'undefined' && isMockVoiceTestMode(window.location?.search),
      onPhaseChange: (next) => this.handlePhaseChange(next),
      onInputTranscript: (text) => {
        this.inputTranscript = text;
        this.renderState();
      },
      onOutputTranscript: (text) => {
        this.outputTranscript = text;
        this.renderState();
      },
      onAudioLevel: (level) => {
        this.applyAudioLevel(level);
      },
      onTurnComplete: (result) => {
        const mode = this.activeMode;
        if (result.answer.trim().length > 0 && !this.conversationBudgetRecorded) {
          this.conversationBudgetRecorded = true;
          this.budget.recordQuestion(this.hooks.getChapterKey());
          this.syncVisibility();
        }
        if (!result.interrupted && (result.question || result.answer)) {
          this.completedTurnsInSession += 1;
          if (mode === 'chat' || mode === 'fact') {
            this.hooks.onRecordChatQa(mode, result.question, result.answer);
          } else {
            this.hooks.onRecordQa(result.question, result.answer);
          }
        }
      },
      onNotice: (kind, message) => {
        if (kind === 'mic-denied') {
          this.micDenied = true;
          this.syncVisibility();
        }
        this.showNotice(message, 2200);
        this.resumeStoryIfSuspended();
      },
    });

    this.qaBarSpans = Array.from(this.dom.qaBars.querySelectorAll<HTMLElement>('span'));
    this.geminiBarSpans = this.dom.geminiVoiceBars
      ? Array.from(this.dom.geminiVoiceBars.querySelectorAll<HTMLElement>('span'))
      : [];
    this.factBarSpans = this.dom.factVoiceBars
      ? Array.from(this.dom.factVoiceBars.querySelectorAll<HTMLElement>('span'))
      : [];
    this.bindEvents();
    this.syncSettingsUi();
    this.syncVisibility();
  }

  /** Returns true when voice hold-to-talk is unlocked, mic is allowed, online, and Gemini is enabled. */
  public voiceFeatureActive(): boolean {
    if (!this.settings.enabled || this.micDenied) return false;
    const online = typeof navigator !== 'undefined' ? navigator.onLine : true;
    return online && this.hooks.isGeminiEnabled();
  }

  private getEffectiveLimit(): number {
    return this.testLimitOverride ?? this.settings.limitPerChapter;
  }

  /** Returns true when the per-dive voice question budget has reached its limit. */
  public isBudgetExhausted(): boolean {
    return this.budget.isAtLimit(this.hooks.getChapterKey(), this.getEffectiveLimit());
  }

  /** Returns true when voice hold-to-talk is unlocked, online, Gemini-enabled, and within budget. */
  public canUseVoiceHold(): boolean {
    return this.voiceFeatureActive() && !this.isBudgetExhausted();
  }

  /** Returns true while voice listening, thinking, or spoken answering is holding the chapter clock. */
  public isBlockingChapterClock(): boolean {
    return this.phase === 'listening' || this.phase === 'thinking' || this.phase === 'answering';
  }

  /** Returns true when voice Q&A is active (for `Esc` handling). */
  public isActive(): boolean {
    return this.phase !== 'idle' || this.noticeText.length > 0;
  }

  /** Resets per-chapter soft limits for a new dive or episode. */
  public resetTrip(): void {
    this.budget.reset();
    this.shortTapTimes = [];
    this.cancelActiveTurn();
    this.hideHoldBubble();
  }

  /** Cancels any in-flight voice turn or pending mic permission and restores the Story Dock / chat to idle. */
  public cancelActiveTurn(): void {
    this.holdTriggered = false;
    this.clearHoldGesture();
    this.clearKKeyHold();
    this.hideVoiceOffCard();
    this.client.cancelPendingStart();
    if (this.phase !== 'idle') {
      this.client.stopEarly();
    }
    this.clearNotice();
    this.resumeStoryIfSuspended();
    this.renderState();
    this.syncActionButtons();
  }

  /** Syncs Kame mic badge, orange/red budget ring & counter, first-time hint, and shared mic/send buttons. */
  public syncVisibility(): void {
    const voiceReady = this.canUseVoiceHold();
    const voiceFeatureActive = this.voiceFeatureActive();
    const used = this.budget.getCount(this.hooks.getChapterKey());
    const limit = this.getEffectiveLimit();
    const ring = computeVoiceBudgetRing(used, limit);
    const showBudget = voiceFeatureActive && (used > 0 || limit <= 0);

    const exhausted = voiceFeatureActive && ring.exhausted;

    // 0/4 shows the cyan mic badge; 1/4..4/4 replaces it in the same bottom-left spot.
    this.dom.kameBtn.dataset.voiceReady = voiceReady ? 'true' : 'false';
    this.dom.kameMicBadge.classList.toggle('hidden', !voiceReady || used > 0);
    this.dom.kameBtn.classList.toggle('has-voice-budget', showBudget);
    this.dom.kameBtn.classList.toggle('is-voice-exhausted', exhausted);
    this.dom.kameVoiceCount.classList.toggle('hidden', !showBudget);
    this.dom.kameVoiceCount.classList.toggle('is-exhausted', exhausted);
    if (showBudget) {
      this.dom.kameVoiceCount.textContent = `${used}/${limit}`;
    }
    if (this.dom.storyVoiceLimitMsg) {
      this.dom.storyVoiceLimitMsg.setAttribute('aria-label', 'Voice limit reached');
      this.dom.storyVoiceLimitMsg.classList.toggle('hidden', !exhausted);
      if (!exhausted) {
        this.clearStoryVoiceLimitNotice();
      }
    }

    if (this.hooks.isGeminiEnabled()) {
      this.dom.kameBtn.removeAttribute?.('data-tooltip');
      this.dom.kameBtn.removeAttribute?.('title');
      this.dom.kameBtn.setAttribute(
        'aria-label',
        voiceReady
          ? 'Ask Kame, a Gemini-powered chat. Hold to start talking.'
          : 'Ask Kame, a Gemini-powered chat'
      );
    }

    const canShowHint =
      voiceReady &&
      this.phase === 'idle' &&
      this.hooks.isDiveStarted() &&
      !this.hooks.isScreensaverActive() &&
      !this.dom.kameBtn.disabled;
    if (canShowHint && !this.hasShownHoldHint()) {
      this.showHoldBubble('Tap to chat · Hold to start talking', KAME_HOLD_HINT_MS, true);
    } else if (!voiceReady || !this.hooks.isDiveStarted() || this.hooks.isScreensaverActive()) {
      this.hideHoldBubble();
    }

    this.syncActionButtons();
  }

  /** Syncs the shared mic/send buttons in the Kame chat drawer and creature fact card. */
  public syncActionButtons(): void {
    const voiceReady = this.canUseVoiceHold();
    const voiceFeatureActive = this.voiceFeatureActive();
    const used = this.budget.getCount(this.hooks.getChapterKey());
    const limit = this.getEffectiveLimit();
    const streaming = this.hooks.isChatStreaming();
    this.syncOneActionButton(
      this.dom.btnGeminiSend,
      this.dom.geminiChatInput,
      this.dom.geminiVoiceQuota,
      voiceReady,
      voiceFeatureActive,
      used,
      limit,
      streaming
    );
    if (this.dom.btnFactAskSend && this.dom.factAskInput) {
      this.syncOneActionButton(
        this.dom.btnFactAskSend,
        this.dom.factAskInput,
        this.dom.factVoiceQuota,
        voiceReady,
        voiceFeatureActive,
        used,
        limit,
        false
      );
    }
  }

  private syncOneActionButton(
    btn: HTMLButtonElement,
    input: HTMLInputElement,
    quotaEl: HTMLElement | undefined,
    voiceReady: boolean,
    voiceFeatureActive: boolean,
    used: number,
    limit: number,
    streaming: boolean
  ): void {
    const hasText = input.value.trim().length > 0;
    const micMode = !hasText && voiceReady;
    const exhausted = voiceFeatureActive && used >= limit;
    const showBudget = !hasText && voiceReady && used > 0;

    btn.classList.toggle('is-mic-mode', micMode);
    btn.classList.toggle('has-voice-budget', showBudget);
    btn.classList.remove('is-voice-exhausted');

    if (quotaEl) {
      quotaEl.classList.toggle('hidden', !exhausted);
    }

    const badge = btn.querySelector<HTMLElement>('.kame-action-voice-count');
    if (badge) {
      badge.classList.toggle('hidden', !showBudget);
      badge.classList.remove('is-exhausted');
      if (showBudget) {
        badge.textContent = `${used}/${limit}`;
      }
    }

    if (micMode) {
      btn.type = 'button';
      btn.disabled = streaming;
      btn.setAttribute('aria-label', 'Tap to talk to Kame');
      btn.title = used > 0 ? `Tap to talk to Kame (${used}/${limit} used)` : 'Tap to talk to Kame';
    } else {
      btn.type = 'submit';
      btn.disabled = streaming || !hasText;
      btn.setAttribute('aria-label', 'Send question');
      btn.title = 'Send';
    }
  }

  /** Handles `keydown` for `K` (tap = chat, hold = talk), `Shift+K` (talk at once) and `Esc` early stop. */
  public handleKeyDown(e: KeyboardEvent): boolean {
    if (!this.hooks.isDiveStarted() || this.hooks.isScreensaverActive()) {
      return false;
    }
    if (e.key === 'Escape' && this.isActive()) {
      e.preventDefault();
      this.cancelActiveTurn();
      return true;
    }
    if (
      e.key.toLowerCase() === 'k' &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      !e.repeat &&
      !this.kKeyHeld
    ) {
      if (this.dom.kameBtn.disabled && !this.hooks.isGeminiDrawerOpen()) {
        return false;
      }
      e.preventDefault();
      this.hideHoldBubble();
      if (e.shiftKey && !this.settings.enabled) {
        this.showVoiceOffCard();
        return true;
      }
      // Shift+K: start or stop talking on the press itself, so releasing it never cancels the mic prompt.
      if (e.shiftKey && this.voiceFeatureActive()) {
        const mode: VoiceTriggerMode = this.hooks.isGeminiDrawerOpen() ? 'chat' : 'dock';
        if (this.phase !== 'idle') this.cancelActiveTurn();
        else if (this.isBudgetExhausted()) this.showBudgetExhaustedNotice(mode);
        else void this.beginHandsFree(mode);
        return true;
      }
      this.kKeyHeld = true;
      this.kKeyHoldTriggered = false;

      if (this.phase !== 'idle') {
        this.cancelActiveTurn();
        this.kKeyHeld = true;
        this.kKeyHoldTriggered = true;
        return true;
      }

      if (this.voiceFeatureActive()) {
        const exhausted = this.isBudgetExhausted();
        this.kKeyHoldTimer = window.setTimeout(() => {
          this.kKeyHoldTimer = null;
          if (!this.kKeyHeld) return;
          this.kKeyHoldTriggered = true;
          const mode: VoiceTriggerMode = this.hooks.isGeminiDrawerOpen() ? 'chat' : 'dock';
          if (exhausted) {
            this.showBudgetExhaustedNotice(mode);
          } else {
            void this.beginHandsFree(mode);
          }
        }, exhausted ? KAME_EXHAUSTED_HOLD_THRESHOLD_MS : KAME_LATCH_THRESHOLD_MS);
      }
      return true;
    }
    return false;
  }

  /** Handles `keyup` for `K` (tap opens/closes chat; releasing after 600 ms stays hands-free). */
  public handleKeyUp(e: KeyboardEvent): boolean {
    if (e.key.toLowerCase() === 'k' && this.kKeyHeld) {
      e.preventDefault();
      const wasHoldTriggered = this.kKeyHoldTriggered;
      this.clearKKeyHold();
      if (wasHoldTriggered) {
        if (this.client.cancelPendingStart()) {
          this.resumeStoryIfSuspended();
        }
      } else {
        this.hideHoldBubble();
        this.hooks.onTapKame();
      }
      return true;
    }
    return false;
  }

  /** Reminds the visitor for 3 s that voice must be unlocked in Settings; pressing again restarts the 3 s. */
  private showVoiceOffCard(): void {
    this.hideVoiceOffCard();
    this.dom.voiceOffCard.classList.add('is-visible');
    this.voiceOffTimer = window.setTimeout(() => this.hideVoiceOffCard(), VOICE_OFF_CARD_MS);
  }

  private hideVoiceOffCard(): void {
    if (this.voiceOffTimer !== null) window.clearTimeout(this.voiceOffTimer);
    this.voiceOffTimer = null;
    this.dom.voiceOffCard.classList.remove('is-visible');
  }

  private clearKKeyHold(): void {
    this.kKeyHeld = false;
    this.kKeyHoldTriggered = false;
    if (this.kKeyHoldTimer !== null) {
      window.clearTimeout(this.kKeyHoldTimer);
      this.kKeyHoldTimer = null;
    }
  }

  private bindEvents(): void {
    const kameBtn = this.dom.kameBtn;

    kameBtn.addEventListener('contextmenu', (e) => {
      e.preventDefault();
    });

    kameBtn.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || kameBtn.disabled) return;
      if (this.phase !== 'idle') {
        e.preventDefault();
        this.cancelActiveTurn();
        this.holdTriggered = true;
        return;
      }
      if (!this.voiceFeatureActive()) {
        return;
      }

      e.preventDefault();
      this.hideHoldBubble();
      this.pointerDown = true;
      this.holdTriggered = false;
      this.activePointerId = e.pointerId;
      try {
        kameBtn.setPointerCapture(e.pointerId);
      } catch {
        // Ignore pointer capture errors
      }
      const exhausted = this.isBudgetExhausted();
      if (!exhausted) {
        this.startFillRing();
      }
      this.holdTimer = window.setTimeout(() => {
        this.holdTimer = null;
        if (!this.pointerDown) return;
        this.holdTriggered = true;
        if (exhausted) {
          this.pulseStoryVoiceLimitNotice();
        } else {
          this.resetFillRing();
          if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
            navigator.vibrate(15);
          }
          void this.beginHandsFree('dock');
        }
      }, exhausted ? KAME_EXHAUSTED_HOLD_THRESHOLD_MS : KAME_LATCH_THRESHOLD_MS);
    });

    const releaseKamePointer = (isCancel: boolean) => {
      if (!this.pointerDown) return;
      const wasHoldTriggered = this.holdTriggered;
      this.clearHoldGesture();
      if (wasHoldTriggered) {
        if (this.client.cancelPendingStart()) {
          this.resumeStoryIfSuspended();
        }
      } else if (!isCancel) {
        this.recordShortTapNudge();
        this.hooks.onTapKame();
      }
    };

    kameBtn.addEventListener('pointerup', () => releaseKamePointer(false));
    kameBtn.addEventListener('pointercancel', () => releaseKamePointer(true));
    kameBtn.addEventListener('click', (e) => {
      if (this.holdTriggered) {
        e.preventDefault();
        e.stopImmediatePropagation();
        this.holdTriggered = false;
        return;
      }
      if (this.phase !== 'idle' && e.detail === 0) {
        e.preventDefault();
        e.stopImmediatePropagation();
        this.cancelActiveTurn();
        return;
      }
      // If voice feature is active (including when budget is exhausted), pointerdown/up already
      // handled tap on mouse/touch; allow keyboard Enter/Space (detail === 0) to trigger tap cleanly.
      if (this.voiceFeatureActive() && e.detail !== 0) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    });

    this.bindChatMicButton(this.dom.btnGeminiSend, this.dom.geminiChatInput, 'chat');
    if (this.dom.btnFactAskSend && this.dom.factAskInput) {
      this.bindChatMicButton(this.dom.btnFactAskSend, this.dom.factAskInput, 'fact');
    }

    this.dom.geminiChatInput.addEventListener('input', () => this.syncActionButtons());
    this.dom.factAskInput?.addEventListener('input', () => this.syncActionButtons());

    window.addEventListener('pagehide', () => {
      this.client.dispose();
    });

    this.dom.btnSettingsVoice.addEventListener('click', () => {
      if (!this.settings.enabled) {
        const gateOpen = !this.dom.settingsVoiceGate.classList.contains('hidden');
        this.dom.settingsVoiceGate.classList.toggle('hidden', gateOpen);
        if (!gateOpen) {
          this.dom.settingsVoiceAnswer.value = '';
          this.dom.settingsVoiceError.classList.add('hidden');
          this.dom.settingsVoiceAnswer.focus();
        }
      } else {
        this.settings.enabled = false;
        saveVoiceQaSettings(window.localStorage, this.settings);
        this.cancelActiveTurn();
        this.client.dispose();
        this.syncSettingsUi();
        this.syncVisibility();
      }
    });

    this.dom.btnUnlockVoice.addEventListener('click', () => {
      const ok = isParentalGateValid(
        this.dom.settingsVoiceAnswer.value,
        PARENTAL_CHALLENGE.answer,
        this.dom.settingsVoiceConsent.checked
      );
      if (!ok) {
        this.dom.settingsVoiceError.classList.remove('hidden');
        return;
      }
      this.dom.settingsVoiceError.classList.add('hidden');
      this.settings.enabled = true;
      saveVoiceQaSettings(window.localStorage, this.settings);
      this.dom.settingsVoiceGate.classList.add('hidden');
      this.syncSettingsUi();
      this.syncVisibility();
      this.dom.settingsVoiceLimitSelect.focus();
    });

    this.dom.settingsVoiceLimitSelect.addEventListener('change', () => {
      const val = Number(this.dom.settingsVoiceLimitSelect.value);
      if (!Number.isFinite(val) || val < 0) return;
      if (this.testMode) {
        this.testLimitOverride = val;
        this.syncVisibility();
        return;
      }
      if (val >= 1) {
        this.settings.limitPerChapter = val;
        saveVoiceQaSettings(window.localStorage, this.settings);
        this.syncVisibility();
      }
    });

    this.dom.settingsVoiceLanguageSelect?.addEventListener('change', () => {
      const val = this.dom.settingsVoiceLanguageSelect?.value;
      if (val && VALID_INPUT_LANGUAGE_CODES.has(val)) {
        this.settings.inputLanguage = val;
        saveVoiceQaSettings(window.localStorage, this.settings);
      }
    });

    window.addEventListener('online', () => this.syncVisibility());
    window.addEventListener('offline', () => this.syncVisibility());
    window.addEventListener('resize', () => {
      if (window.innerWidth <= 768) {
        this.unlockStoryCardHeight();
      }
    });
    window.addEventListener('blur', () => {
      if (this.kKeyHeld) {
        const wasHold = this.kKeyHoldTriggered;
        this.clearKKeyHold();
        if (wasHold && this.client.cancelPendingStart()) {
          this.resumeStoryIfSuspended();
        }
      }
      if (this.pointerDown) {
        releaseKamePointer(true);
      }
    });
  }

  private bindChatMicButton(
    btn: HTMLButtonElement,
    input: HTMLInputElement,
    mode: 'chat' | 'fact'
  ): void {
    btn.addEventListener('contextmenu', (e) => {
      if (btn.classList.contains('is-mic-mode') || btn.classList.contains('is-voice-exhausted')) {
        e.preventDefault();
      }
    });

    btn.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || btn.disabled) return;
      if (input.value.trim().length > 0 || !this.voiceFeatureActive()) return;
      e.preventDefault();
      if (this.phase !== 'idle') {
        this.cancelActiveTurn();
        return;
      }
      if (this.isBudgetExhausted()) {
        this.showBudgetExhaustedNotice(mode);
      } else {
        void this.beginHandsFree(mode);
      }
    });

    btn.addEventListener('click', (e) => {
      if (e.detail !== 0 || btn.disabled) return;
      if (input.value.trim().length > 0 || !this.voiceFeatureActive()) return;
      e.preventDefault();
      if (this.phase !== 'idle') {
        this.cancelActiveTurn();
        return;
      }
      if (this.isBudgetExhausted()) {
        this.showBudgetExhaustedNotice(mode);
      } else {
        void this.beginHandsFree(mode);
      }
    });
  }

  private showBudgetExhaustedNotice(mode: VoiceTriggerMode): void {
    if (mode === 'dock') {
      this.pulseStoryVoiceLimitNotice();
      return;
    }
    this.activeMode = mode === 'fact' && !this.hooks.isGeminiDrawerOpen() ? 'dock' : mode;
    if (this.activeMode === 'dock') {
      this.pulseStoryVoiceLimitNotice();
      return;
    }
    this.showNotice('Talk quota reached', 2600);
  }

  private pulseStoryVoiceLimitNotice(): void {
    this.clearStoryVoiceLimitNotice();
    const el = this.dom.storyVoiceLimitMsg;
    if (!el) return;
    el.setAttribute('aria-label', 'Voice limit reached');
    el.classList.remove('hidden');
    el.classList.remove('is-pulsing');
    void el.getBoundingClientRect?.();
    el.classList.add('is-pulsing');
    this.storyLimitTimer = globalThis.setTimeout(() => {
      el.classList.remove('is-pulsing');
      this.storyLimitTimer = null;
    }, 1100);
  }

  private clearStoryVoiceLimitNotice(): void {
    if (this.storyLimitTimer !== null) {
      globalThis.clearTimeout(this.storyLimitTimer);
      this.storyLimitTimer = null;
    }
    if (this.dom.storyVoiceLimitMsg) {
      this.dom.storyVoiceLimitMsg.classList.remove('is-pulsing');
    }
  }

  private startFillRing(): void {
    this.dom.kameBtn.classList.add('is-pressing');
    this.dom.kameHoldRingArc.style.transition = 'none';
    this.dom.kameHoldRingArc.style.strokeDashoffset = KAME_HOLD_RING_CIRCUMFERENCE.toFixed(2);
    void this.dom.kameHoldRingArc.getBoundingClientRect();
    this.dom.kameHoldRingArc.style.transition = `stroke-dashoffset ${KAME_LATCH_THRESHOLD_MS}ms linear`;
    this.dom.kameHoldRingArc.style.strokeDashoffset = '0';
  }

  private resetFillRing(): void {
    this.dom.kameBtn.classList.remove('is-pressing');
    this.dom.kameHoldRingArc.style.transition = 'none';
    this.dom.kameHoldRingArc.style.strokeDashoffset = KAME_HOLD_RING_CIRCUMFERENCE.toFixed(2);
    if (this.phase === 'idle') {
      this.hooks.onKameVoiceIdle?.();
    }
  }

  private clearHoldGesture(): void {
    this.pointerDown = false;
    if (this.activePointerId !== null) {
      try {
        if (this.dom.kameBtn.hasPointerCapture(this.activePointerId)) {
          this.dom.kameBtn.releasePointerCapture(this.activePointerId);
        }
      } catch {
        // Ignore
      }
      this.activePointerId = null;
    }
    if (this.holdTimer !== null) {
      window.clearTimeout(this.holdTimer);
      this.holdTimer = null;
    }
    this.resetFillRing();
  }

  private hasShownHoldHint(): boolean {
    return this.shownHintChapters.has(this.hooks.getChapterKey());
  }

  private markHoldHintShown(): void {
    this.shownHintChapters.add(this.hooks.getChapterKey());
  }

  private showHoldBubble(text: string, durationMs: number, markAsHint: boolean): void {
    this.hideHoldBubble();
    this.dom.kameHoldHint.textContent = text;
    this.dom.kameHoldHint.classList.remove('hidden', 'is-fading');
    this.hintVisible = true;
    if (markAsHint) {
      this.markHoldHintShown();
    }
    this.hintTimer = window.setTimeout(() => {
      this.dom.kameHoldHint.classList.add('is-fading');
      this.hintTimer = window.setTimeout(() => {
        this.hideHoldBubble();
      }, 260);
    }, durationMs);
  }

  /** Sideways phones have no Story Panel, so its switch changes nothing there. */
  private isStoryPanelHidden(): boolean {
    return this.hooks.isStoryPanelOff?.() === true && !isLandscapePhone(window.innerWidth, window.innerHeight);
  }

  /** Story Panel off: says once per conversation how to stop, in a bubble at Kame instead of a status line. */
  private showStopHint(): void {
    if (!this.isStoryPanelHidden()) return;
    this.showHoldBubble('Tap Kame or press Esc to stop', KAME_HOLD_HINT_MS, false);
  }

  private hideHoldBubble(): void {
    if (this.hintTimer !== null) {
      window.clearTimeout(this.hintTimer);
      this.hintTimer = null;
    }
    this.hintVisible = false;
    this.dom.kameHoldHint.classList.add('hidden');
    this.dom.kameHoldHint.classList.remove('is-fading');
  }

  private recordShortTapNudge(): void {
    if (!this.canUseVoiceHold() || this.hintVisible || !this.hasShownHoldHint()) {
      return;
    }
    const now = performance.now();
    this.shortTapTimes = this.shortTapTimes.filter((t) => now - t <= KAME_SHORT_TAP_WINDOW_MS);
    this.shortTapTimes.push(now);
    if (this.shortTapTimes.length >= 2) {
      this.shortTapTimes = [];
      this.showHoldBubble('Hold longer to talk', KAME_HOLD_NUDGE_MS, false);
    }
  }

  private async beginHandsFree(mode: VoiceTriggerMode): Promise<void> {
    if (!this.canUseVoiceHold()) return;

    this.hideHoldBubble();
    this.activeMode = mode;
    if (mode === 'fact') {
      this.hooks.onOpenFactDrawerForVoice();
    }
    this.clearNotice();
    this.inputTranscript = '';
    this.outputTranscript = '';
    this.conversationBudgetRecorded = false;
    this.completedTurnsInSession = 0;
    if (mode === 'dock') {
      this.lockStoryCardHeight();
      this.suspendStoryForVoice();
    }

    const inputLanguage = this.settings.inputLanguage ?? DEFAULT_VOICE_INPUT_LANGUAGE;
    const sysInstruction = buildVoiceSystemInstruction(
      this.hooks.getSystemInstruction(mode),
      inputLanguage
    );
    const started = await this.client.startHandsFree(sysInstruction, inputLanguage);
    if (!started) {
      this.unlockStoryCardHeight();
      this.resumeStoryIfSuspended();
    }
  }

  private handlePhaseChange(next: VoiceClientPhase): void {
    const wasIdle = this.phase === 'idle';
    this.phase = next;
    if (wasIdle && next === 'listening' && this.activeMode === 'dock') this.showStopHint();
    if (next === 'listening') {
      this.inputTranscript = '';
      this.outputTranscript = '';
    } else if (next === 'idle') {
      this.hideHoldBubble();
      this.applyAudioLevel(0);
      this.unlockStoryCardHeight();
      this.resumeStoryIfSuspended();
    }
    this.renderState();
  }

  /** Drops a held card height when the Story Panel is switched off mid-conversation. */
  public syncStoryPanel(): void {
    if (this.isStoryPanelHidden()) this.unlockStoryCardHeight();
  }

  private lockStoryCardHeight(): void {
    if (this.lockedStoryCardHeight !== null || this.isStoryPanelHidden()) return;
    if (typeof window !== 'undefined' && window.innerWidth <= 768) return;
    const h = this.dom.storyCard.offsetHeight;
    if (h > 0) {
      this.lockedStoryCardHeight = h;
      this.dom.storyCard.style.minHeight = `${h}px`;
    }
  }

  private unlockStoryCardHeight(): void {
    if (this.lockedStoryCardHeight === null) return;
    this.lockedStoryCardHeight = null;
    this.dom.storyCard.style.minHeight = '';
  }

  private suspendStoryForVoice(): void {
    if (!this.storySuspendedByVoice) {
      this.storySuspendedByVoice = true;
      this.hooks.onSuspendStory();
    }
  }

  private resumeStoryIfSuspended(): void {
    if (this.storySuspendedByVoice) {
      this.storySuspendedByVoice = false;
      this.hooks.onResumeStory();
    }
  }

  private showNotice(message: string, durationMs: number): void {
    this.clearNotice();
    this.noticeText = message;
    this.renderState();
    this.noticeTimer = window.setTimeout(() => {
      this.noticeText = '';
      this.noticeTimer = null;
      this.renderState();
    }, durationMs);
  }

  private clearNotice(): void {
    if (this.noticeTimer !== null) {
      window.clearTimeout(this.noticeTimer);
      this.noticeTimer = null;
    }
    this.noticeText = '';
    this.clearStoryVoiceLimitNotice();
  }

  private applyAudioLevel(level: number): void {
    const clamped = Math.max(0, Math.min(1, level));
    this.dom.kameBtn.style.setProperty('--voice-level', clamped.toFixed(3));
    const now = performance.now();
    const animateBars = (spans: readonly HTMLElement[]): void => {
      spans.forEach((bar, idx) => {
        const wave = 0.25 + clamped * (0.65 + 0.35 * Math.sin(now * 0.014 + idx * 1.1));
        bar.style.transform = `scaleY(${Math.max(0.18, Math.min(1.2, wave)).toFixed(2)})`;
      });
    };
    animateBars(this.qaBarSpans);
    animateBars(this.geminiBarSpans);
    animateBars(this.factBarSpans);
  }

  private syncSettingsUi(): void {
    this.dom.btnSettingsVoice.classList.toggle('is-on', this.settings.enabled);
    this.dom.btnSettingsVoice.setAttribute('aria-checked', String(this.settings.enabled));
    this.dom.settingsVoiceChallenge.textContent = PARENTAL_CHALLENGE.prompt;
    this.dom.settingsVoiceLimitRow.classList.toggle('hidden', !this.settings.enabled);
    const select = this.dom.settingsVoiceLimitSelect;
    if (this.testMode && typeof document !== 'undefined' && typeof select.insertBefore === 'function') {
      const testOptions: ReadonlyArray<{ value: string; label: string }> = [
        { value: '0', label: '0 (Test: Text only)' },
        { value: '1', label: '1 (Test: 1 conversation)' },
      ];
      for (const item of [...testOptions].reverse()) {
        const exists = Array.from(select.options).some((opt) => opt.value === item.value);
        if (!exists) {
          const opt = document.createElement('option');
          opt.value = item.value;
          opt.textContent = item.label;
          opt.dataset.testOnly = 'true';
          select.insertBefore(opt, select.firstChild);
        }
      }
    }
    const targetVal = String(this.getEffectiveLimit());
    const hasOption = Array.from(select.options).some((opt) => opt.value === targetVal);
    select.value = hasOption ? targetVal : String(DEFAULT_VOICE_LIMIT_PER_CHAPTER);
    if (this.dom.settingsVoiceLanguageRow) {
      this.dom.settingsVoiceLanguageRow.classList.toggle('hidden', !this.settings.enabled);
    }
    if (this.dom.settingsVoiceLanguageSelect) {
      const targetLang = this.settings.inputLanguage ?? DEFAULT_VOICE_INPUT_LANGUAGE;
      const hasLang = Array.from(this.dom.settingsVoiceLanguageSelect.options).some(
        (opt) => opt.value === targetLang
      );
      this.dom.settingsVoiceLanguageSelect.value = hasLang
        ? targetLang
        : DEFAULT_VOICE_INPUT_LANGUAGE;
    }
  }

  private renderState(): void {
    const inChat = this.activeMode === 'chat' || this.activeMode === 'fact';
    const showDockQaPanel = !inChat && (this.phase !== 'idle' || this.noticeText.length > 0);
    this.dom.storyCard.dataset.voiceState = inChat ? 'idle' : this.phase;
    this.dom.storyCard.classList.toggle('is-voice-active', showDockQaPanel);
    this.dom.qaPanel.classList.toggle('hidden', !showDockQaPanel);
    this.dom.storyBody.classList.toggle('hidden', showDockQaPanel);
    this.dom.storyIcon.classList.toggle('hidden', showDockQaPanel);

    this.dom.kameBtn.classList.toggle('is-listening', !inChat && this.phase === 'listening');
    this.dom.kameBtn.classList.toggle('is-thinking', !inChat && this.phase === 'thinking');
    this.dom.kameBtn.classList.toggle('is-answering', !inChat && this.phase === 'answering');

    if (this.phase === 'idle' && !this.dom.kameBtn.classList.contains('is-pressing')) {
      this.hooks.onKameVoiceIdle?.();
    }

    this.dom.btnGeminiSend.classList.toggle('is-listening', this.activeMode === 'chat' && this.phase === 'listening');
    this.dom.btnGeminiSend.classList.toggle('is-thinking', this.activeMode === 'chat' && this.phase === 'thinking');
    this.dom.btnGeminiSend.classList.toggle('is-answering', this.activeMode === 'chat' && this.phase === 'answering');

    this.dom.btnFactAskSend?.classList.toggle('is-listening', this.activeMode === 'fact' && this.phase === 'listening');
    this.dom.btnFactAskSend?.classList.toggle('is-thinking', this.activeMode === 'fact' && this.phase === 'thinking');
    this.dom.btnFactAskSend?.classList.toggle('is-answering', this.activeMode === 'fact' && this.phase === 'answering');

    const showFactBars =
      this.activeMode === 'fact' &&
      (this.phase === 'listening' || this.phase === 'answering') &&
      !this.noticeText;
    this.dom.factVoiceBars?.classList.toggle('hidden', !showFactBars);

    const showGeminiBars =
      inChat &&
      (this.phase === 'listening' || this.phase === 'answering') &&
      !this.noticeText;
    this.dom.geminiVoiceBars?.classList.toggle('hidden', !showGeminiBars);

    if (inChat && (this.phase !== 'idle' || this.noticeText.length > 0)) {
      this.dom.geminiChatInput.classList.add('hidden');
      this.dom.geminiVoiceStatus.classList.remove('hidden');
      this.dom.geminiVoiceQuestion.classList.add('hidden');
      if (this.noticeText) {
        this.dom.geminiVoiceAnswer.classList.remove('hidden');
        this.dom.geminiVoiceAnswer.textContent = this.noticeText;
        this.dom.geminiVoiceAnswer.scrollLeft = 0;
        this.hooks.onLiveVoiceTurnUpdate?.(null);
      } else {
        this.dom.geminiVoiceAnswer.classList.add('hidden');
        this.dom.geminiVoiceAnswer.textContent = '';
        this.hooks.onLiveVoiceTurnUpdate?.({
          phase: this.phase as 'listening' | 'thinking' | 'answering',
          question: this.inputTranscript,
          answer: this.outputTranscript,
        });
      }
      return;
    } else {
      this.hooks.onLiveVoiceTurnUpdate?.(null);
      this.dom.geminiChatInput.classList.remove('hidden');
      this.dom.geminiVoiceStatus.classList.add('hidden');
      this.dom.geminiVoiceQuestion.classList.add('hidden');
      this.dom.geminiVoiceAnswer.classList.remove('hidden');
      this.dom.geminiVoiceQuestion.textContent = '';
      this.dom.geminiVoiceAnswer.textContent = '';
    }

    if (this.noticeText) {
      this.dom.qaBadge.textContent = 'Notice';
      this.dom.qaQuestion.textContent = this.noticeText;
      this.dom.qaAnswer.textContent = '';
      this.dom.qaStatus.textContent = this.storySuspendedByVoice ? '▶ Story resumes in a moment' : '';
      this.dom.qaBars.classList.add('hidden');
      return;
    }

    if (this.phase === 'listening') {
      this.dom.qaBadge.textContent = 'KAME IS LISTENING · STORY PAUSED';
      this.dom.qaQuestion.textContent = this.inputTranscript
        ? this.inputTranscript
        : this.completedTurnsInSession > 0
          ? 'Ask a follow-up…'
          : 'Ask me! What do you want to know? 🙂';
      this.dom.qaAnswer.textContent = '';
      this.dom.qaStatus.textContent =
        this.completedTurnsInSession > 0
          ? 'Still listening · tap Kame to stop'
          : 'Kame is listening · tap Kame to stop';
      this.dom.qaBars.classList.remove('hidden');
    } else if (this.phase === 'thinking') {
      this.dom.qaBadge.textContent = '■ Story paused';
      this.dom.qaQuestion.textContent = 'Thinking…';
      this.dom.qaAnswer.textContent = '';
      this.dom.qaStatus.textContent = 'Getting Kame ready';
      this.dom.qaBars.classList.add('hidden');
    } else if (this.phase === 'answering') {
      this.dom.qaBadge.textContent = 'Kame';
      this.dom.qaQuestion.textContent = this.inputTranscript
        ? `You asked: ${this.inputTranscript}`
        : 'You asked: …';
      this.dom.qaAnswer.textContent = this.outputTranscript || 'Speaking…';
      this.dom.qaAnswer.scrollLeft = Math.max(
        0,
        this.dom.qaAnswer.scrollWidth - this.dom.qaAnswer.clientWidth
      );
      // Panel off: the answer wraps onto two lines, so keep the newest line in view.
      if (this.isStoryPanelHidden()) this.dom.qaAnswer.scrollTop = this.dom.qaAnswer.scrollHeight;
      this.dom.qaStatus.textContent = '▶ Tap Kame or Esc to stop';
      this.dom.qaBars.classList.remove('hidden');
    }
  }
}
