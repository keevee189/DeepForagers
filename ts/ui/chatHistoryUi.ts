import { CHAT_HISTORY_PAIR_CAP, type ChatHistoryPair } from '../chatHistory.js';
import type { ChatHistoryStore } from '../chatHistoryStore.js';
import { iconHtml } from '../icons.js';
import { clampFactPopupPosition } from './sceneText.js';

/** Applies or clears near-animal viewport positioning on `#fact-popup`. */
export function applyFactPopupAnchor(
  factPopup: HTMLElement,
  anchorX: number | undefined,
  anchorY: number | undefined,
  mode: 'animal' | 'coin' = 'animal'
): void {
  const appRect = document.getElementById('app')?.getBoundingClientRect();
  const appW = appRect && appRect.width > 0 ? appRect.width : window.innerWidth;
  const appH = appRect && appRect.height > 0 ? appRect.height : window.innerHeight;
  const pos = clampFactPopupPosition(anchorX, anchorY, appW, appH, {
    cardHeight: factPopup.offsetHeight || 200,
    mode,
  });
  factPopup.classList.toggle('is-near-animal', Boolean(pos));
  if (pos) {
    factPopup.style.setProperty('--fact-left', `${pos.left}px`);
    factPopup.style.setProperty('--fact-top', `${pos.top}px`);
  } else {
    factPopup.style.removeProperty('--fact-left');
    factPopup.style.removeProperty('--fact-top');
  }
}

/** Renders plain text with lightweight `**bold**` highlights safely via DOM nodes (no `innerHTML`). */
export function appendFormattedChatText(container: HTMLElement, text: string): void {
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

/** Formats a subject name for the QA coin hover tooltip by trimming parenthetical Latin taxonomy. */
export function formatSpeciesCoinLabel(subjectName: string): string {
  const cleaned = subjectName.replace(/\s*\([^)]*\)\s*$/, '').trim();
  return cleaned || subjectName.trim();
}

export interface ChatHistoryUiElements {
  geminiDrawer: HTMLElement;
  geminiMessages: HTMLElement;
  geminiChatForm: HTMLFormElement;
  geminiChatInput: HTMLInputElement;
  btnGeminiStartOver: HTMLButtonElement;
  btnGeminiStartOverBottom: HTMLButtonElement;
  geminiStartOverConfirm: HTMLElement;
  btnCancelStartOver: HTMLButtonElement;
  geminiHistoryBar: HTMLElement;
  geminiHistoryFootnote: HTMLElement;
}

export interface ChatHistoryUiCallbacks {
  getExperienceKey(): string;
  isGeminiOpen(): boolean;
  isGeminiEnabled(): boolean;
  stopGeminiSpeech(): void;
  resetInteractionId(): void;
  renderRestoredPair(pair: ChatHistoryPair, readOnly: boolean): HTMLElement;
}

export function updateChatHistoryFootnoteLayout(
  bar: HTMLElement,
  footnote: HTMLElement,
  bottomStartOverBtn: HTMLButtonElement
): void {
  const fullCopy = `Kame remembers your last ${CHAT_HISTORY_PAIR_CAP} questions · this device only`;
  const shortCopy = `Last ${CHAT_HISTORY_PAIR_CAP} questions · this device only`;

  bar.classList.remove('is-stacked');
  footnote.textContent = fullCopy;

  if (footnote.scrollWidth > footnote.clientWidth + 1) {
    footnote.textContent = shortCopy;
    if (
      !bottomStartOverBtn.classList.contains('hidden') &&
      footnote.scrollWidth > footnote.clientWidth + 1
    ) {
      bar.classList.add('is-stacked');
    }
  }
}

export function clearQaCardsFromContainer(container: HTMLElement): void {
  for (const card of container.querySelectorAll('.gemini-qa-card')) {
    card.remove();
  }
}

export function ensureGeminiEmptyHint(container: HTMLElement, isStoryLog: boolean): void {
  if (
    !isStoryLog &&
    container.querySelectorAll('.gemini-qa-card').length === 0 &&
    !container.querySelector('.gemini-empty-hint')
  ) {
    const hint = document.createElement('div');
    hint.className = 'gemini-empty-hint';
    hint.textContent =
      'Ask Kame anything about this dive — pick a question below or type your own.';
    container.appendChild(hint);
  }
}

export function findNextDeleteFocusTarget(
  container: HTMLElement,
  removingCard: HTMLElement
): HTMLButtonElement | null {
  const allCards = [...container.querySelectorAll<HTMLElement>('.gemini-qa-card')];
  const idx = allCards.indexOf(removingCard);
  return (
    (idx >= 0 && idx + 1 < allCards.length ? allCards[idx + 1] : null)?.querySelector<HTMLButtonElement>(
      '.gemini-qa-action-btn[data-action="delete"]'
    ) ??
    (idx > 0 ? allCards[idx - 1] : null)?.querySelector<HTMLButtonElement>(
      '.gemini-qa-action-btn[data-action="delete"]'
    ) ??
    null
  );
}

export interface QaCardDomOptions {
  isStreaming?: boolean;
  isVoice?: boolean;
  turnId?: string;
  subjectName?: string;
  subjectEmoji?: string;
  readOnly?: boolean;
  replayDisabled: boolean;
  speakFooter: { footer: HTMLDivElement; speakBtn: HTMLButtonElement };
  onSubjectClick?: (coinBtn: HTMLButtonElement) => void;
  onCopy: () => Promise<boolean>;
  onReplay: (card: HTMLElement) => void;
  onDelete: (card: HTMLElement) => void;
}

interface ParsedQuizQuestion {
  prompt: string;
  choices: { num: string; text: string; isCorrect: boolean }[];
}

function parseQuizQuestionFormat(raw: string): ParsedQuizQuestion | null {
  if (!raw.startsWith('Quiz Question:')) return null;
  const lines = raw.split('\n').map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) return null;
  const prompt = lines[0]!.replace(/^Quiz Question:\s*/, '').trim();
  const choices: { num: string; text: string; isCorrect: boolean }[] = [];
  for (const line of lines.slice(1)) {
    const match = line.match(/^(\d+)\.\s*(.+)$/);
    if (!match) continue;
    const isCorrect = /\s*✓$/.test(match[2]!);
    const text = match[2]!.replace(/\s*✓$/, '').trim();
    choices.push({ num: match[1]!, text, isCorrect });
  }
  return choices.length > 0 ? { prompt, choices } : null;
}

export function buildUnifiedQaCardDom(questionText: string, opts: QaCardDomOptions): {
  root: HTMLElement;
  answerWrap: HTMLElement;
  answerBody: HTMLElement;
  footer: HTMLDivElement;
  speakBtn: HTMLButtonElement;
} {
  const card = document.createElement('section');
  card.className = 'gemini-qa-card';
  if (opts.turnId) card.dataset.turnId = opts.turnId;

  const item = document.createElement('div');
  item.className = 'gemini-qa-item';

  const header = document.createElement('div');
  header.className = 'gemini-qa-header';

  const qEl = document.createElement('div');
  qEl.className = 'gemini-qa-q';
  const parsedQuiz = parseQuizQuestionFormat(questionText);
  if (parsedQuiz) {
    qEl.textContent = `Question: ${parsedQuiz.prompt}`;
  } else {
    qEl.textContent = opts.isVoice ? `🎙️ Asked: ${questionText}` : `Asked: ${questionText}`;
  }
  header.appendChild(qEl);

  const actions = document.createElement('div');
  actions.className = 'gemini-msg-actions';

  const copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.className = 'gemini-msg-action-btn gemini-qa-action-btn';
  copyBtn.dataset.action = 'copy';
  copyBtn.title = 'Copy question';
  copyBtn.setAttribute('aria-label', 'Copy question');
  copyBtn.innerHTML = iconHtml('copy', 'icon-2xs');
  let copyTimer: number | null = null;
  copyBtn.addEventListener('click', () => {
    void opts.onCopy().then((copied) => {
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
  replayBtn.className = 'gemini-msg-action-btn gemini-qa-action-btn';
  replayBtn.dataset.action = 'replay';
  replayBtn.title = 'Replay question';
  replayBtn.setAttribute('aria-label', 'Replay question');
  replayBtn.innerHTML = iconHtml('rotateCcw', 'icon-2xs');
  replayBtn.disabled = opts.replayDisabled;
  replayBtn.addEventListener('click', () => opts.onReplay(card));

  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'gemini-msg-action-btn gemini-qa-action-btn';
  deleteBtn.dataset.action = 'delete';
  deleteBtn.title = 'Delete this question and answer';
  deleteBtn.setAttribute('aria-label', 'Delete this question and answer');
  deleteBtn.innerHTML = iconHtml('trash', 'icon-2xs');
  deleteBtn.addEventListener('click', () => opts.onDelete(card));

  actions.appendChild(copyBtn);
  if (!opts.readOnly) actions.appendChild(replayBtn);
  actions.appendChild(deleteBtn);
  header.appendChild(actions);
  item.appendChild(header);

  if (parsedQuiz) {
    const choicesEl = document.createElement('div');
    choicesEl.className = 'gemini-quiz-choices';
    for (const choice of parsedQuiz.choices) {
      const row = document.createElement('div');
      row.className = choice.isCorrect ? 'gemini-quiz-choice is-correct' : 'gemini-quiz-choice';
      const numEl = document.createElement('span');
      numEl.className = choice.isCorrect ? 'gemini-quiz-num is-correct' : 'gemini-quiz-num';
      numEl.textContent = choice.num;
      const textEl = document.createElement('span');
      textEl.className = 'gemini-quiz-opt-text';
      textEl.textContent = choice.text;
      row.appendChild(numEl);
      row.appendChild(textEl);
      choicesEl.appendChild(row);
    }
    item.appendChild(choicesEl);
  }

  const answerWrap = document.createElement('div');
  answerWrap.className = opts.isStreaming ? 'gemini-qa-answer is-streaming' : 'gemini-qa-answer';

  const answerBody = document.createElement('div');
  answerBody.className = 'gemini-msg-body';
  answerWrap.appendChild(answerBody);
  answerWrap.appendChild(opts.speakFooter.footer);

  item.appendChild(answerWrap);
  card.appendChild(item);

  const emoji = opts.subjectEmoji?.trim();
  if (opts.subjectName || emoji) {
    const displayLabel = opts.subjectName ? formatSpeciesCoinLabel(opts.subjectName) : 'Creature Info';
    const coinBtn = document.createElement('button');
    coinBtn.type = 'button';
    coinBtn.className = 'gemini-qa-coin';
    coinBtn.dataset.speciesLabel = displayLabel;
    coinBtn.title = displayLabel;
    coinBtn.setAttribute('aria-label', `View info card for ${displayLabel}`);

    const icon = document.createElement('span');
    icon.className = emoji ? 'gemini-qa-coin-emoji' : 'gemini-qa-coin-fallback';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = emoji || displayLabel.charAt(0).toUpperCase() || '?';
    coinBtn.appendChild(icon);

    if (opts.onSubjectClick) {
      coinBtn.addEventListener('click', () => opts.onSubjectClick?.(coinBtn));
    } else {
      coinBtn.disabled = true;
    }
    card.appendChild(coinBtn);
  }

  return {
    root: card,
    answerWrap,
    answerBody,
    footer: opts.speakFooter.footer,
    speakBtn: opts.speakFooter.speakBtn,
  };
}

export function bindChatHistoryDomEvents(
  dom: {
    btnGeminiStartOver: HTMLButtonElement;
    btnGeminiStartOverBottom: HTMLButtonElement;
    btnCancelStartOver: HTMLButtonElement;
    btnConfirmStartOver: HTMLButtonElement;
  },
  handlers: {
    openStartOverConfirm(): void;
    closeStartOverConfirm(restoreFocus: boolean): void;
    confirmStartOver(): Promise<void>;
    clearAllSavedChats(): Promise<void>;
  }
): void {
  dom.btnGeminiStartOver.addEventListener('click', () => handlers.openStartOverConfirm());
  dom.btnGeminiStartOverBottom.addEventListener('click', () => handlers.openStartOverConfirm());
  dom.btnCancelStartOver.addEventListener('click', () => handlers.closeStartOverConfirm(true));
  dom.btnConfirmStartOver.addEventListener('click', () => void handlers.confirmStartOver());

  const btnClearAll = document.getElementById('btn-clear-all-chats') as HTMLButtonElement | null;
  const confirmEl = document.getElementById('settings-clear-chats-confirm');
  const btnCancel = document.getElementById('btn-cancel-clear-all-chats') as HTMLButtonElement | null;
  const btnConfirm = document.getElementById('btn-confirm-clear-all-chats') as HTMLButtonElement | null;
  if (!btnClearAll || !confirmEl || !btnCancel || !btnConfirm) return;

  btnClearAll.addEventListener('click', () => {
    const opening = confirmEl.classList.contains('hidden');
    confirmEl.classList.toggle('hidden', !opening);
    if (opening) btnCancel.focus();
  });
  btnCancel.addEventListener('click', () => {
    confirmEl.classList.add('hidden');
    btnClearAll.focus();
  });
  btnConfirm.addEventListener('click', () => {
    confirmEl.classList.add('hidden');
    void handlers.clearAllSavedChats();
    btnClearAll.focus();
  });
}

export function updateQaCardQuestionLabel(cardRoot: HTMLElement, questionText: string, isVoice = true): void {
  const qEl = cardRoot.querySelector('.gemini-qa-q');
  if (!qEl) return;
  qEl.textContent = isVoice ? `🎙️ Asked: ${questionText}` : `Asked: ${questionText}`;
}

export class ChatHistoryDrawerHelper {
  private openSeq = 0;
  private activePairs: ChatHistoryPair[] = [];

  constructor(
    private readonly el: ChatHistoryUiElements,
    private readonly store: ChatHistoryStore,
    private readonly cb: ChatHistoryUiCallbacks
  ) {}

  public cancelPendingLoads(): void {
    this.openSeq++;
  }

  public recordSavedPair(pair: ChatHistoryPair): void {
    const idx = this.activePairs.findIndex((p) => p.turnId === pair.turnId);
    if (idx >= 0) {
      this.activePairs[idx] = pair;
    } else {
      this.activePairs.push(pair);
    }
    this.updateStartOverVisibility();
  }

  public removeTurnId(turnId: string): void {
    this.activePairs = this.activePairs.filter((p) => p.turnId !== turnId);
    void this.store.deletePair(turnId);
    ensureGeminiEmptyHint(
      this.el.geminiMessages,
      this.el.geminiDrawer.classList.contains('is-story-log')
    );
    this.updateStartOverVisibility();
  }

  public isStartOverConfirmOpen(): boolean {
    return !this.el.geminiStartOverConfirm.classList.contains('hidden');
  }

  public openStartOverConfirm(): void {
    if (!this.cb.isGeminiOpen()) return;
    this.el.geminiStartOverConfirm.classList.remove('hidden');
    this.el.btnCancelStartOver.focus();
  }

  public closeStartOverConfirm(restoreFocus: boolean): void {
    if (this.el.geminiStartOverConfirm.classList.contains('hidden')) return;
    this.el.geminiStartOverConfirm.classList.add('hidden');
    if (restoreFocus && this.cb.isGeminiOpen()) {
      if (!this.el.btnGeminiStartOver.classList.contains('hidden') && this.el.btnGeminiStartOver.offsetParent !== null) {
        this.el.btnGeminiStartOver.focus();
      } else if (!this.el.btnGeminiStartOverBottom.classList.contains('hidden') && this.el.btnGeminiStartOverBottom.offsetParent !== null) {
        this.el.btnGeminiStartOverBottom.focus();
      }
    }
  }

  public async confirmStartOver(): Promise<void> {
    const experienceKey = this.cb.getExperienceKey();
    this.closeStartOverConfirm(false);
    this.cb.stopGeminiSpeech();
    this.cb.resetInteractionId();
    this.activePairs = [];
    clearQaCardsFromContainer(this.el.geminiMessages);
    ensureGeminiEmptyHint(
      this.el.geminiMessages,
      this.el.geminiDrawer.classList.contains('is-story-log')
    );
    this.updateStartOverVisibility();
    await this.store.clearExperience(experienceKey);
    if (!this.el.geminiChatForm.classList.contains('hidden')) {
      this.el.geminiChatInput.focus();
    }
  }

  public async clearAllSavedChats(): Promise<void> {
    this.activePairs = [];
    this.cb.resetInteractionId();
    clearQaCardsFromContainer(this.el.geminiMessages);
    if (this.cb.isGeminiOpen()) {
      ensureGeminiEmptyHint(
        this.el.geminiMessages,
        this.el.geminiDrawer.classList.contains('is-story-log')
      );
    }
    this.updateStartOverVisibility();
    await this.store.clearAll();
  }

  public updateLayout(): void {
    updateChatHistoryFootnoteLayout(
      this.el.geminiHistoryBar,
      this.el.geminiHistoryFootnote,
      this.el.btnGeminiStartOverBottom
    );
  }

  public updateStartOverVisibility(): void {
    const hasHistory =
      this.activePairs.length > 0 ||
      this.el.geminiMessages.querySelectorAll('.gemini-qa-card[data-turn-id]').length > 0;
    this.el.btnGeminiStartOver.classList.toggle('hidden', !hasHistory);
    this.el.btnGeminiStartOverBottom.classList.toggle('hidden', !hasHistory);
    this.updateLayout();
  }

  public async loadAndRender(isStoryLog: boolean, skipScrollToBottom: boolean): Promise<void> {
    const seq = ++this.openSeq;
    const experienceKey = this.cb.getExperienceKey();
    this.activePairs = [];
    this.updateStartOverVisibility();

    const pairs = await this.store.load(experienceKey);
    if (seq !== this.openSeq || !this.cb.isGeminiOpen()) return;

    this.activePairs = pairs;
    if (pairs.length > 0) {
      const readOnly = !this.cb.isGeminiEnabled();
      const emptyHint = this.el.geminiMessages.querySelector('.gemini-empty-hint');
      if (emptyHint) emptyHint.remove();

      const firstLiveCard = this.el.geminiMessages.querySelector('.gemini-qa-card');
      const frag = document.createDocumentFragment();
      for (const pair of pairs) {
        if (this.el.geminiMessages.querySelector(`.gemini-qa-card[data-turn-id="${pair.turnId}"]`)) {
          continue;
        }
        frag.appendChild(this.cb.renderRestoredPair(pair, readOnly));
      }
      if (firstLiveCard && !isStoryLog) {
        this.el.geminiMessages.insertBefore(frag, firstLiveCard);
      } else {
        this.el.geminiMessages.appendChild(frag);
      }
      if (!isStoryLog && !skipScrollToBottom) {
        this.el.geminiMessages.scrollTop = this.el.geminiMessages.scrollHeight;
      }
    }
    this.updateStartOverVisibility();
  }
}
