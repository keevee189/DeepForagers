/**
 * @fileoverview Push-to-talk Voice Dock controller, parental adult gate, and per-chapter question budget
 * for the `ask-out-loud` feature.
 */

import { LiveVoiceClient, type VoiceClientPhase } from './liveVoiceClient.js';

export const VOICE_QA_STORAGE_KEYS = {
  enabled: 'deepforagers.voiceQaEnabled',
  limitPerChapter: 'deepforagers.voiceQaLimitPerEpisode',
} as const;

export const DEFAULT_VOICE_LIMIT_PER_CHAPTER = 4;
export const VOICE_RING_CIRCUMFERENCE = 2 * Math.PI * 29;
export const LOCKED_VOICE_TOAST_MESSAGE =
  'Grown-up setup (18+) needed — turn on Voice Questions in Settings.';
export const LOCKED_VOICE_TOAST_MS = 3000;

export interface VoiceQaSettings {
  enabled: boolean;
  limitPerChapter: number;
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

/** Loads persisted Voice Q&A settings from `localStorage` (defaults to disabled until adult unlock). */
export function loadVoiceQaSettings(storage: Pick<Storage, 'getItem'> | null): VoiceQaSettings {
  if (!storage) {
    return { enabled: false, limitPerChapter: DEFAULT_VOICE_LIMIT_PER_CHAPTER };
  }
  try {
    const enabled = storage.getItem(VOICE_QA_STORAGE_KEYS.enabled) === 'true';
    const rawLimit = Number(storage.getItem(VOICE_QA_STORAGE_KEYS.limitPerChapter));
    const limitPerChapter =
      Number.isFinite(rawLimit) && rawLimit >= 1 && rawLimit <= 20
        ? Math.floor(rawLimit)
        : DEFAULT_VOICE_LIMIT_PER_CHAPTER;
    return { enabled, limitPerChapter };
  } catch {
    return { enabled: false, limitPerChapter: DEFAULT_VOICE_LIMIT_PER_CHAPTER };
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
  } catch {
    // Ignore storage quota / private-mode errors
  }
}

/** Appends spoken-answer guidance and removes the text-chat scene-intro requirement. */
export function buildVoiceSystemInstruction(baseInstruction: string): string {
  const withoutSceneIntroRule = baseInstruction.replace(
    /1\.\s+Structure the first reply[\s\S]*?(?=\n2\.\s)/,
    '1. Jump straight into answering the user’s question directly without opening with a scene intro, depth, or temperature unless they ask about what is on screen.\n'
  );
  return (
    `${withoutSceneIntroRule}\n\n` +
    'SPOKEN VOICE Q&A MODE (LIVE AUDIO):\n' +
    '- You are speaking out loud to a curious young explorer.\n' +
    '- Answer the question directly and warmly in 2 to 4 short, vivid sentences (roughly 15-25 seconds spoken) ' +
    'without markdown formatting, bullet lists, or asterisks.\n' +
    '- Only mention the current ocean scene, depth, or temperature if the child asks about it.'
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
    if (limitPerChapter <= 0) return false;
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
  const safeLimit = Math.max(1, limit);
  const ratio = Math.max(0, Math.min(1, used / safeLimit));
  const pct = Math.round(ratio * 100);
  const dashOffset = VOICE_RING_CIRCUMFERENCE * (1 - ratio);
  return { pct, dashOffset, exhausted: used >= safeLimit };
}

export interface VoiceDockDom {
  storyCard: HTMLElement;
  storyIcon: HTMLElement;
  storyBody: HTMLElement;
  micWrap: HTMLElement;
  lockedToast: HTMLElement;
  micBtn: HTMLButtonElement;
  micBudgetArc: SVGCircleElement;
  micSubLabel: HTMLElement;
  qaPanel: HTMLElement;
  qaBadge: HTMLElement;
  qaQuestion: HTMLElement;
  qaAnswer: HTMLElement;
  qaStatus: HTMLElement;
  qaBookNudge: HTMLElement;
  qaBars: HTMLElement;
  btnTypeInstead: HTMLButtonElement;
  btnSettingsVoice: HTMLButtonElement;
  settingsVoiceGate: HTMLElement;
  settingsVoiceChallenge: HTMLElement;
  settingsVoiceAnswer: HTMLInputElement;
  settingsVoiceConsent: HTMLInputElement;
  btnUnlockVoice: HTMLButtonElement;
  settingsVoiceError: HTMLElement;
  settingsVoiceLimitRow: HTMLElement;
  settingsVoiceLimitSelect: HTMLSelectElement;
}

export interface VoiceDockHooks {
  getSystemInstruction: () => string;
  getChapterKey: () => string;
  isDiveStarted: () => boolean;
  isScreensaverActive: () => boolean;
  isGeminiEnabled: () => boolean;
  onSuspendStory: () => void;
  onResumeStory: () => void;
  onRecordQa: (question: string, answer: string) => void;
  onOpenTypeInstead: () => void;
}

/** Coordinates the Voice Dock UI, ocean wave activity rings, adult gate, and Gemini Live turns. */
export class VoiceDockController {
  private settings: VoiceQaSettings;
  private budget = new ChapterQuestionBudget();
  private client: LiveVoiceClient;
  private phase: VoiceClientPhase = 'idle';
  private noticeText = '';
  private noticeTimer: number | null = null;
  private lockedToastTimer: number | null = null;
  private inputTranscript = '';
  private outputTranscript = '';
  private storySuspendedByVoice = false;
  private micDenied = false;
  private vKeyHeld = false;
  private readonly qaBarSpans: HTMLElement[];

  constructor(
    private readonly dom: VoiceDockDom,
    private readonly hooks: VoiceDockHooks
  ) {
    this.settings = loadVoiceQaSettings(
      typeof window !== 'undefined' ? window.localStorage : null
    );
    this.client = new LiveVoiceClient({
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
        if (result.question || result.answer) {
          this.budget.recordQuestion(this.hooks.getChapterKey());
          if (!result.interrupted) {
            this.hooks.onRecordQa(result.question, result.answer);
          }
          this.syncVisibility();
        }
        this.resumeStoryIfSuspended();
      },
      onNotice: (kind, message) => {
        if (kind === 'mic-denied') {
          this.micDenied = true;
        }
        this.showNotice(message, 2200);
        this.resumeStoryIfSuspended();
      },
    });

    this.qaBarSpans = Array.from(this.dom.qaBars.querySelectorAll<HTMLElement>('span'));
    this.bindEvents();
    this.syncSettingsUi();
    this.syncVisibility();
  }

  /** Returns true while voice capture, thinking, or spoken answering is holding the chapter clock. */
  isBlockingChapterClock(): boolean {
    return this.phase === 'holding' || this.phase === 'thinking' || this.phase === 'answering';
  }

  /** Returns true when voice Q&A or the locked-mic toast is active (for `Esc` handling). */
  isActive(): boolean {
    return this.phase !== 'idle' || this.lockedToastTimer !== null;
  }

  /** Resets per-chapter soft limits for a new dive or episode. */
  resetTrip(): void {
    this.budget.reset();
    this.cancelActiveTurn();
  }

  /** Cancels any in-flight voice turn or locked toast and restores the Story Dock to idle. */
  cancelActiveTurn(): void {
    this.vKeyHeld = false;
    this.hideLockedToast();
    if (this.phase !== 'idle') {
      this.client.stopEarly();
    }
    this.clearNotice();
    this.resumeStoryIfSuspended();
    this.renderState();
  }

  /** Syncs mic visibility, locked state, and offline/disabled state when dive or network changes. */
  syncVisibility(): void {
    const canShow =
      this.hooks.isDiveStarted() &&
      !this.hooks.isScreensaverActive();
    this.dom.micWrap.classList.toggle('hidden', !canShow);

    const locked = !this.settings.enabled;
    const chapterKey = this.hooks.getChapterKey();
    const used = this.budget.getCount(chapterKey);
    const ring = computeVoiceBudgetRing(used, this.settings.limitPerChapter);
    const exhausted = !locked && ring.exhausted && this.phase === 'idle';

    const online = typeof navigator !== 'undefined' ? navigator.onLine : true;
    const available =
      !locked && !exhausted && online && this.hooks.isGeminiEnabled() && !this.micDenied;
    this.dom.micBtn.classList.toggle('is-locked', locked);
    this.dom.micBtn.classList.toggle('is-exhausted', exhausted);
    this.dom.micBtn.classList.toggle('has-budget-glow', !locked && ring.pct > 0);
    this.dom.micBtn.classList.toggle('is-unavailable', !locked && !exhausted && !available);
    this.dom.micBtn.disabled = exhausted;
    this.dom.micBudgetArc.style.strokeDashoffset = ring.dashOffset.toFixed(2);
    this.dom.micBtn.setAttribute(
      'aria-disabled',
      available ? 'false' : 'true'
    );

    this.dom.micSubLabel.classList.toggle(
      'is-budget-ok',
      !locked && !exhausted && used > 0 && this.phase === 'idle'
    );
    this.dom.micSubLabel.classList.toggle('is-budget-full', exhausted);

    if (locked) {
      this.dom.micSubLabel.textContent = 'Adult setup';
      this.dom.micBtn.title = LOCKED_VOICE_TOAST_MESSAGE;
      this.dom.micBtn.setAttribute('aria-label', LOCKED_VOICE_TOAST_MESSAGE);
    } else if (exhausted) {
      this.hideLockedToast();
      this.dom.micSubLabel.textContent = `${used}/${this.settings.limitPerChapter}`;
      this.dom.micBtn.title = 'All voice questions used for this episode — try Type instead or next episode!';
      this.dom.micBtn.setAttribute('aria-label', 'All voice questions used for this episode');
    } else {
      this.hideLockedToast();
      this.dom.micBtn.title = 'Hold to ask a question (or hold V)';
      this.dom.micBtn.setAttribute('aria-label', 'Hold to ask Gemini a question by voice (V)');
      if (!available && this.phase === 'idle') {
        this.dom.micSubLabel.textContent = !online
          ? 'Offline · Type instead'
          : this.micDenied
            ? 'Mic off · Type instead'
            : 'Type instead';
      } else if (this.phase === 'idle') {
        this.dom.micSubLabel.textContent =
          used > 0 ? `${used}/${this.settings.limitPerChapter}` : 'Hold to ask';
      }
    }
  }

  /** Handles `keydown` for `V` push-to-talk (hold) and `Esc` early stop / toast dismiss. */
  handleKeyDown(e: KeyboardEvent): boolean {
    if (!this.hooks.isDiveStarted() || this.hooks.isScreensaverActive()) {
      return false;
    }
    if (e.key === 'Escape' && this.isActive()) {
      e.preventDefault();
      this.cancelActiveTurn();
      return true;
    }
    if (
      e.key.toLowerCase() === 'v' &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      !e.repeat &&
      !this.vKeyHeld
    ) {
      e.preventDefault();
      if (!this.settings.enabled) {
        this.showLockedToast();
        return true;
      }
      this.vKeyHeld = true;
      void this.beginHold();
      return true;
    }
    return false;
  }

  /** Handles `keyup` for releasing `V` push-to-talk. */
  handleKeyUp(e: KeyboardEvent): boolean {
    if (e.key.toLowerCase() === 'v' && this.vKeyHeld) {
      e.preventDefault();
      this.vKeyHeld = false;
      void this.client.endHold();
      return true;
    }
    return false;
  }

  private bindEvents(): void {
    const micBtn = this.dom.micBtn;

    micBtn.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      if (!this.settings.enabled) {
        this.showLockedToast();
        return;
      }
      if (this.phase === 'answering' || this.phase === 'thinking') {
        this.cancelActiveTurn();
        return;
      }
      try {
        micBtn.setPointerCapture(e.pointerId);
      } catch {
        // Ignore pointer capture errors
      }
      void this.beginHold();
    });

    const releaseHold = () => {
      if (this.phase === 'holding') {
        void this.client.endHold();
      }
    };
    micBtn.addEventListener('pointerup', releaseHold);
    micBtn.addEventListener('pointercancel', releaseHold);

    this.dom.btnTypeInstead.addEventListener('click', () => {
      this.cancelActiveTurn();
      this.hooks.onOpenTypeInstead();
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
      if (Number.isFinite(val) && val >= 1) {
        this.settings.limitPerChapter = val;
        saveVoiceQaSettings(window.localStorage, this.settings);
      }
    });

    window.addEventListener('online', () => this.syncVisibility());
    window.addEventListener('offline', () => this.syncVisibility());
    window.addEventListener('blur', () => {
      if (this.vKeyHeld) {
        this.vKeyHeld = false;
        void this.client.endHold();
      }
    });
  }

  private async beginHold(): Promise<void> {
    if (!this.settings.enabled) return;

    const online = typeof navigator !== 'undefined' ? navigator.onLine : true;
    if (!online || !this.hooks.isGeminiEnabled()) {
      this.showNotice('Offline right now — tap "Type instead" when back online!', 2400);
      return;
    }

    const chapterKey = this.hooks.getChapterKey();
    if (this.budget.isAtLimit(chapterKey, this.settings.limitPerChapter)) {
      this.syncVisibility();
      return;
    }

    this.clearNotice();
    this.inputTranscript = '';
    this.outputTranscript = '';
    this.suspendStoryForVoice();

    const sysInstruction = buildVoiceSystemInstruction(this.hooks.getSystemInstruction());
    const started = await this.client.startHold(sysInstruction);
    if (!started) {
      this.resumeStoryIfSuspended();
    }
  }

  private handlePhaseChange(next: VoiceClientPhase): void {
    this.phase = next;
    if (next === 'idle') {
      this.applyAudioLevel(0);
    }
    this.renderState();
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
  }

  private showLockedToast(): void {
    this.hideLockedToast();
    this.dom.lockedToast.textContent = LOCKED_VOICE_TOAST_MESSAGE;
    this.dom.lockedToast.classList.remove('hidden');
    this.lockedToastTimer = window.setTimeout(() => {
      this.hideLockedToast();
    }, LOCKED_VOICE_TOAST_MS);
  }

  private hideLockedToast(): void {
    if (this.lockedToastTimer !== null) {
      window.clearTimeout(this.lockedToastTimer);
      this.lockedToastTimer = null;
    }
    this.dom.lockedToast.classList.add('hidden');
  }

  private applyAudioLevel(level: number): void {
    const clamped = Math.max(0, Math.min(1, level));
    this.dom.micBtn.style.setProperty('--voice-level', clamped.toFixed(3));
    this.qaBarSpans.forEach((bar, idx) => {
      const wave = 0.25 + clamped * (0.65 + 0.35 * Math.sin(performance.now() * 0.014 + idx * 1.1));
      bar.style.transform = `scaleY(${Math.max(0.18, Math.min(1.2, wave)).toFixed(2)})`;
    });
  }

  private syncSettingsUi(): void {
    this.dom.btnSettingsVoice.classList.toggle('is-on', this.settings.enabled);
    this.dom.btnSettingsVoice.setAttribute('aria-checked', String(this.settings.enabled));
    this.dom.settingsVoiceChallenge.textContent = PARENTAL_CHALLENGE.prompt;
    this.dom.settingsVoiceLimitRow.classList.toggle('hidden', !this.settings.enabled);
    const targetVal = String(this.settings.limitPerChapter);
    const hasOption = Array.from(this.dom.settingsVoiceLimitSelect.options).some(
      (opt) => opt.value === targetVal
    );
    this.dom.settingsVoiceLimitSelect.value = hasOption
      ? targetVal
      : String(DEFAULT_VOICE_LIMIT_PER_CHAPTER);
  }

  private renderState(): void {
    const showQaPanel = this.phase !== 'idle' || this.noticeText.length > 0;
    this.dom.storyCard.dataset.voiceState = this.phase;
    this.dom.storyCard.classList.toggle('is-voice-active', showQaPanel);
    this.dom.qaPanel.classList.toggle('hidden', !showQaPanel);
    this.dom.storyBody.classList.toggle('hidden', showQaPanel);
    this.dom.storyIcon.classList.toggle('hidden', showQaPanel);

    this.dom.micBtn.classList.toggle('is-holding', this.phase === 'holding');
    this.dom.micBtn.classList.toggle('is-thinking', this.phase === 'thinking');
    this.dom.micBtn.classList.toggle('is-answering', this.phase === 'answering');

    if (this.noticeText) {
      this.dom.qaBadge.textContent = 'Notice';
      this.dom.qaQuestion.textContent = this.noticeText;
      this.dom.qaAnswer.textContent = '';
      this.dom.qaStatus.textContent = '▶ Story resumes in a moment';
      this.dom.qaBars.classList.add('hidden');
      this.dom.qaBookNudge.classList.add('hidden');
      this.dom.micSubLabel.textContent = 'Hold to ask';
      return;
    }

    if (this.phase === 'holding') {
      this.dom.qaBadge.textContent = '■ Story paused';
      this.dom.qaQuestion.textContent = 'Listening… ask your question!';
      this.dom.qaAnswer.textContent = '';
      this.dom.qaStatus.textContent = 'Release mic when done';
      this.dom.qaBars.classList.remove('hidden');
      this.dom.qaBookNudge.classList.add('hidden');
      this.dom.micSubLabel.textContent = 'Listening…';
    } else if (this.phase === 'thinking') {
      this.dom.qaBadge.textContent = '■ Story paused';
      this.dom.qaQuestion.textContent = 'Thinking…';
      this.dom.qaAnswer.textContent = '';
      this.dom.qaStatus.textContent = 'Getting Gemini ready';
      this.dom.qaBars.classList.add('hidden');
      this.dom.qaBookNudge.classList.add('hidden');
      this.dom.micSubLabel.textContent = 'Thinking…';
    } else if (this.phase === 'answering') {
      this.dom.qaBadge.textContent = 'Gemini Marine Guide';
      this.dom.qaQuestion.textContent = this.inputTranscript
        ? `You asked: ${this.inputTranscript}`
        : 'You asked: …';
      this.dom.qaAnswer.textContent = this.outputTranscript || 'Speaking…';
      this.dom.qaAnswer.scrollLeft = Math.max(
        0,
        this.dom.qaAnswer.scrollWidth - this.dom.qaAnswer.clientWidth
      );
      this.dom.qaStatus.textContent = '▶ Story resumes after the answer · Tap speaker or Esc to stop';
      this.dom.qaBars.classList.remove('hidden');
      this.dom.qaBookNudge.classList.remove('hidden');
      this.dom.micSubLabel.textContent = 'Tap to stop';
    } else {
      this.dom.qaBookNudge.classList.add('hidden');
      const used = this.budget.getCount(this.hooks.getChapterKey());
      const exhausted = this.settings.enabled && used >= this.settings.limitPerChapter;
      this.dom.micSubLabel.classList.toggle(
        'is-budget-ok',
        this.settings.enabled && !exhausted && used > 0
      );
      this.dom.micSubLabel.classList.toggle('is-budget-full', exhausted);
      this.dom.micSubLabel.textContent = !this.settings.enabled
        ? 'Adult setup'
        : used > 0
          ? `${used}/${this.settings.limitPerChapter}`
          : 'Hold to ask';
    }
  }
}
