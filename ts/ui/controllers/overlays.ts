import { streamChatQuestion } from '../../chatClient.js';
import {
  chatWaterTempText, formatStoryEntryMeta, formatStoryProgressTelemetry, getStarterChips,
  nextStarterChipIndex, normalizeGeminiFontSize, splitSpeechChunks, tokenizeScienceHighlights,
  type ChatEntitySnapshot, type ChatScreenshot, type GeminiChatFontSize, type StoryLogEntry,
} from '../../chatContext.js';
import { recentTurnsForContext } from '../../chatHistory.js';
import type { ChatHistoryStore } from '../../chatHistoryStore.js';
import { PREY_CATALOG, WILDLIFE_CATALOG, WHALE_ADAPTATIONS, isHeroInspectCard, preyHunterTag } from '../../data.js';
import { DIVER_SPECS } from '../../divers.js';
import { diverSilhouetteSvg, iconHtml, kameIconSvg, type KameLifeStage } from '../../icons.js';
import { pickReadAloudVoice } from '../../narrator.js';
import { passportStore } from '../../passportStore.js';
import { getAnimalLearningQuiz, normalizeAnimalQuizKey } from '../../quizData.js';
import type { PortraitTarget } from '../../renderer.js';
import type { GuideTab, SimulationState } from '../../types.js';
import {
  appendFormattedChatText, applyFactPopupAnchor, buildUnifiedQaCardDom,
  ChatHistoryDrawerHelper, findNextDeleteFocusTarget, updateQaCardQuestionLabel,
} from '../chatHistoryUi.js';
import { ExperienceCard } from '../experienceCard.js';
import { buildChatSnapshot, resolveSceneZoneTheme, type FactPopupData } from '../sceneText.js';
import type { DomRefs } from './domRefs.js';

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
  onGeminiDrawerClosed?: () => void;
  onKameQuestionSent?: () => void;
  onSyncVoiceButtons(): void;
  getExperienceKey(): string;
  chatHistory: ChatHistoryStore;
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
  /** The story's or dive's card in the top bar. */
  public readonly experienceCard: ExperienceCard;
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
    this.experienceCard = new ExperienceCard(
      { card: dom.experienceCard, button: dom.btnExperienceCard, playPause: dom.btnPlayPause },
      host,
      () => this.closeFactPopup()
    );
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
    return this.pausedByFactPopup || this.pausedByGeminiDrawer || this.experienceCard.hasPauseOwnership();
  }

  public clearPauseOwnership(): void {
    this.experienceCard.release();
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
    this.dom.factEmoji.textContent = data.emoji;
    this.dom.factName.textContent = data.name;
    this.dom.factDesc.textContent = data.desc;
    this.dom.factKameIcon.innerHTML = kameIconSvg('kame-icon-svg icon-2xs', {
      stage: this.host.getKameStage(),
    });
    const showKameBtn = !fromChat && this.host.isGeminiEnabled();
    this.dom.btnFactKame.classList.toggle('hidden', !showKameBtn);
    const hasQuiz = !fromChat && Boolean(getAnimalLearningQuiz(data.entityId));
    this.dom.btnFactQuiz.classList.toggle('hidden', !hasQuiz);
    if (data.entityKind === 'prey' || data.entityKind === 'creature' || data.entityKind === 'diver') {
      passportStore.recordSpeciesSpotted(normalizeAnimalQuizKey(data.entityId));
    }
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

    this.dom.geminiPortrait.textContent = data.emoji;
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

    this.dom.geminiPortrait.textContent = sceneFactData.emoji;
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
    this.host.onGeminiDrawerClosed?.();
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

      if (!replayTurn) this.host.onKameQuestionSent?.();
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
      subjectEmoji: resolvedFact?.emoji,
      replayDisabled: this.chatStreaming,
      speakFooter: this._createSpeakButtonFooter(),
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
