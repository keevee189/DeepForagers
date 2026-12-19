import { kameIconSvg, type KameLifeStage } from '../icons.js';
import {
  computeMedal,
  passportStore,
  type ExperienceId,
  type PassportMedal,
} from '../passportStore.js';
import type { QuizQuestion } from '../quizData.js';
import { medalToStampTier, renderStampSvg } from './stampArt.js';

export type QuizMode = 'episode' | 'animal';

export interface OpenQuizOptions {
  mode: QuizMode;
  experienceId: ExperienceId;
  title: string;
  emoji: string;
  questions: readonly QuizQuestion[];
  triggerEl?: HTMLElement | null;
  /** Optional PRNG hook for deterministic tests only; defaults to `Math.random`. */
  rng?: () => number;
}

export interface QuizKameHandoffPayload {
  experienceId: ExperienceId;
  subjectName: string;
  emoji: string;
  question: QuizQuestion;
  chosenIndex: number;
  formattedQuestion: string;
  formattedAnswer: string;
}

export interface QuizModalCallbacks {
  getKameStage?: () => KameLifeStage;
  isGeminiEnabled?: () => boolean;
  onAskKameFromQuiz: (payload: QuizKameHandoffPayload) => void;
  onOpenPassport?: () => void;
  onClose?: () => void;
}

/**
 * Returns a copy of `q` with its options Fisher-Yates shuffled and `correctIndex`
 * remapped to the correct answer's new slot. Never mutates the input question.
 */
export function shuffleQuizQuestionOptions(
  q: QuizQuestion,
  rng: () => number = Math.random
): QuizQuestion {
  const order = q.options.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = order[i]!;
    order[i] = order[j]!;
    order[j] = tmp;
  }
  const options = order.map((i) => q.options[i]!) as unknown as readonly [
    string,
    string,
    string,
    string,
  ];
  const correctIndex = order.indexOf(q.correctIndex) as 0 | 1 | 2 | 3;
  return { ...q, options, correctIndex };
}

/**
 * Returns a shuffled copy of `questions` with each question's answer options
 * also Fisher-Yates shuffled. Never mutates the source array or questions.
 */
export function shuffleQuiz(
  questions: readonly QuizQuestion[],
  rng: () => number = Math.random
): QuizQuestion[] {
  const copy = [...questions];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy.map((q) => shuffleQuizQuestionOptions(q, rng));
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatMedalLabel(medal: PassportMedal): string {
  if (medal === 'gold') return 'GOLD';
  if (medal === 'silver') return 'SILVER';
  if (medal === 'bronze') return 'BRONZE';
  return 'LOGGED';
}

export class QuizModalController {
  private root: HTMLElement;
  private callbacks: QuizModalCallbacks;
  private session: OpenQuizOptions | null = null;
  private sourceQuestions: readonly QuizQuestion[] = [];
  private questionIndex = 0;
  private score = 0;
  private chosenIndex: number | null = null;
  private finished = false;
  private suspendedForKame = false;
  private returnFocusEl: HTMLElement | null = null;

  constructor(root: HTMLElement, callbacks: QuizModalCallbacks) {
    this.root = root;
    this.callbacks = callbacks;
    // Intentionally ignore backdrop clicks on #quiz-modal so accidental clicks never wipe quiz progress.
  }

  public isOpen(): boolean {
    return !this.root.classList.contains('hidden');
  }

  public isSuspendedForKame(): boolean {
    return this.suspendedForKame;
  }

  public open(opts: OpenQuizOptions): void {
    if (opts.questions.length === 0) return;
    this.returnFocusEl =
      opts.triggerEl ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    this.sourceQuestions = opts.questions;
    this.session = {
      ...opts,
      questions: shuffleQuiz(this.sourceQuestions, opts.rng),
    };
    this.questionIndex = 0;
    this.score = 0;
    this.chosenIndex = null;
    this.finished = false;
    this.suspendedForKame = false;
    this.root.classList.remove('hidden');
    this.render();
    this.root.querySelector<HTMLButtonElement>('#btn-close-quiz')?.focus();
  }

  public close(): void {
    if (!this.isOpen() && !this.suspendedForKame) return;
    this.root.classList.add('hidden');
    this.suspendedForKame = false;
    this.session = null;
    this.sourceQuestions = [];
    this.callbacks.onClose?.();
    if (this.returnFocusEl && document.contains(this.returnFocusEl)) {
      this.returnFocusEl.focus();
    }
    this.returnFocusEl = null;
  }

  public resumeFromKameDrawer(): void {
    if (!this.suspendedForKame || !this.session) return;
    this.suspendedForKame = false;
    this.root.classList.remove('hidden');
    this.render();
    const kameBtn = this.root.querySelector<HTMLButtonElement>('#btn-quiz-kame');
    if (kameBtn && !kameBtn.disabled) {
      kameBtn.focus();
    } else {
      this.root.querySelector<HTMLButtonElement>('#btn-close-quiz')?.focus();
    }
  }

  private render(): void {
    const session = this.session;
    if (!session) return;
    const total = session.questions.length;
    const kameSvg = kameIconSvg('kame-icon-svg', {
      stage: this.callbacks.getKameStage?.() ?? 'adult',
    });

    if (this.finished) {
      const medal = session.mode === 'episode' ? computeMedal(this.score, total) : 'none';
      const medalText = formatMedalLabel(medal);
      const stampHtml =
        session.mode === 'episode'
          ? renderStampSvg({
              id: session.experienceId,
              name: session.title,
              maxDepthLabel: '565 m',
              tier: medalToStampTier(medal),
              score: this.score,
              total,
              instanceKey: 'quiz-finish',
            })
          : '';

      this.root.innerHTML = `
        <div class="quiz-card gemini-style-panel" role="dialog" aria-modal="true" aria-labelledby="quiz-title">
          <header class="quiz-header">
            <div class="quiz-header-title">
              <span class="quiz-header-emoji" aria-hidden="true">${escapeHtml(session.emoji)}</span>
              <div>
                <div class="quiz-eyebrow">${session.mode === 'episode' ? 'EXPEDITION QUIZ COMPLETE' : 'LEARNING QUIZ COMPLETE'}</div>
                <h2 id="quiz-title">${escapeHtml(session.title)}</h2>
              </div>
            </div>
            <button type="button" class="close-btn quiz-close-btn" id="btn-close-quiz" aria-label="Close quiz">
              <svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
            </button>
          </header>

          <div class="quiz-body quiz-finish-body">
            ${stampHtml ? `<div class="quiz-finish-stamp">${stampHtml}</div>` : ''}
            <div class="quiz-finish-score">${this.score} / ${total} Correct</div>
            <p class="quiz-finish-desc">
              ${
                session.mode === 'episode'
                  ? medal === 'none'
                    ? 'Score 6/10 or higher to earn Bronze, 8/10 for Silver, or 10/10 for Gold!'
                    : `Passport Stamp Upgraded: <strong>${medalText}</strong>!`
                  : 'Great curiosity! Ask Kame anytime or explore another creature.'
              }
            </p>
          </div>

          <footer class="quiz-footer quiz-finish-footer">
            <button type="button" class="quiz-secondary-btn" id="btn-quiz-retake">Retake Quiz</button>
            ${
              session.mode === 'episode'
                ? '<button type="button" class="quiz-primary-btn" id="btn-quiz-open-passport">View Passport</button>'
                : '<button type="button" class="quiz-primary-btn" id="btn-quiz-done">Done</button>'
            }
          </footer>
        </div>
      `;
      this.bindFinishEvents();
      return;
    }

    const q = session.questions[this.questionIndex]!;
    const answered = this.chosenIndex !== null;
    const isCorrect = answered && this.chosenIndex === q.correctIndex;
    const geminiAllowed = this.callbacks.isGeminiEnabled?.() ?? true;

    const optionsHtml = q.options
      .map((opt, idx) => {
        let stateClass = '';
        let badge = '';
        if (answered) {
          if (idx === q.correctIndex) {
            stateClass = ' is-correct';
            badge = '<span class="quiz-opt-mark" aria-label="Correct">✓</span>';
          } else if (idx === this.chosenIndex) {
            stateClass = ' is-wrong';
            badge = '<span class="quiz-opt-mark" aria-label="Incorrect">✕</span>';
          }
        }
        return `
          <button
            type="button"
            class="quiz-option-btn${stateClass}"
            data-quiz-opt="${idx}"
            ${answered ? 'disabled' : ''}
          >
            <span class="quiz-opt-letter">${String.fromCharCode(65 + idx)}</span>
            <span class="quiz-opt-text">${escapeHtml(opt)}</span>
            ${badge}
          </button>
        `;
      })
      .join('');

    const feedbackHtml = answered
      ? `
        <div class="quiz-feedback ${isCorrect ? 'is-correct' : 'is-wrong'}" role="status">
          <strong>${isCorrect ? 'Spot on!' : 'Not quite!'}</strong>
          <span>${escapeHtml(q.explanation)}</span>
        </div>
      `
      : '<div class="quiz-feedback-placeholder" aria-hidden="true">Pick an answer to unlock Kame Q&amp;A</div>';

    this.root.innerHTML = `
      <div class="quiz-card gemini-style-panel" role="dialog" aria-modal="true" aria-labelledby="quiz-title">
        <header class="quiz-header">
          <div class="quiz-header-title">
            <span class="quiz-header-emoji" aria-hidden="true">${escapeHtml(session.emoji)}</span>
            <div>
              <div class="quiz-eyebrow">${session.mode === 'episode' ? 'EXPEDITION QUIZ' : 'LEARNING QUIZ'}</div>
              <h2 id="quiz-title">${escapeHtml(session.title)}</h2>
            </div>
          </div>
          <div class="quiz-header-meta">
            <span class="quiz-progress-pill" id="quiz-progress-pill">${this.questionIndex + 1} / ${total}</span>
            <span class="quiz-score-pill" id="quiz-score-pill">Score: ${this.score}</span>
            <button type="button" class="close-btn quiz-close-btn" id="btn-close-quiz" aria-label="Close quiz">
              <svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
            </button>
          </div>
        </header>

        <div class="quiz-body">
          <p class="quiz-question-prompt">${escapeHtml(q.prompt)}</p>
          <div class="quiz-options-list">${optionsHtml}</div>
          ${feedbackHtml}
        </div>

        <footer class="quiz-footer">
          <button
            type="button"
            class="quiz-kame-coin${answered && geminiAllowed ? '' : ' is-locked'}"
            id="btn-quiz-kame"
            aria-label="Ask Kame about this question"
            title="${answered ? 'Ask Kame about this question' : 'Answer first to ask Kame'}"
            ${answered && geminiAllowed ? '' : 'disabled'}
          >
            <span class="quiz-kame-coin-icon" aria-hidden="true">${kameSvg}</span>
          </button>
          <button
            type="button"
            class="quiz-primary-btn"
            id="btn-quiz-next"
            ${answered ? '' : 'disabled'}
          >
            ${this.questionIndex + 1 >= total ? 'Finish Quiz' : 'Next Question'}
          </button>
        </footer>
      </div>
    `;

    this.bindQuestionEvents(q);
  }

  private bindQuestionEvents(q: QuizQuestion): void {
    this.root.querySelector('#btn-close-quiz')?.addEventListener('click', () => this.close());

    this.root.querySelectorAll<HTMLButtonElement>('[data-quiz-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.chosenIndex !== null) return;
        const idx = Number(btn.dataset.quizOpt);
        if (!Number.isFinite(idx)) return;
        this.chosenIndex = idx;
        if (idx === q.correctIndex) {
          this.score += 1;
        }
        this.render();
      });
    });

    this.root.querySelector('#btn-quiz-next')?.addEventListener('click', () => {
      const session = this.session;
      if (!session || this.chosenIndex === null) return;
      if (this.questionIndex + 1 < session.questions.length) {
        this.questionIndex += 1;
        this.chosenIndex = null;
        this.render();
      } else {
        this.finished = true;
        if (session.mode === 'episode') {
          passportStore.recordEpisodeQuizScore(
            session.experienceId,
            this.score,
            session.questions.length
          );
        }
        this.render();
      }
    });

    this.root.querySelector('#btn-quiz-kame')?.addEventListener('click', () => {
      const session = this.session;
      if (!session || this.chosenIndex === null) return;
      const choicesText = q.options
        .map((opt, idx) => `${idx + 1}. ${opt}${idx === q.correctIndex ? ' ✓' : ''}`)
        .join('\n');
      const formattedQuestion = `Quiz Question: ${q.prompt}\n\n${choicesText}`;
      const formattedAnswer = q.explanation;

      this.suspendedForKame = true;
      this.root.classList.add('hidden');
      this.callbacks.onAskKameFromQuiz({
        experienceId: session.experienceId,
        subjectName: session.title,
        emoji: session.emoji,
        question: q,
        chosenIndex: this.chosenIndex,
        formattedQuestion,
        formattedAnswer,
      });
    });
  }

  private bindFinishEvents(): void {
    this.root.querySelector('#btn-close-quiz')?.addEventListener('click', () => this.close());
    this.root.querySelector('#btn-quiz-done')?.addEventListener('click', () => this.close());
    this.root.querySelector('#btn-quiz-retake')?.addEventListener('click', () => {
      if (!this.session) return;
      const source = this.sourceQuestions.length > 0 ? this.sourceQuestions : this.session.questions;
      this.session = {
        ...this.session,
        questions: shuffleQuiz(source, this.session.rng),
      };
      this.questionIndex = 0;
      this.score = 0;
      this.chosenIndex = null;
      this.finished = false;
      this.render();
    });
    this.root.querySelector('#btn-quiz-open-passport')?.addEventListener('click', () => {
      this.close();
      this.callbacks.onOpenPassport?.();
    });
  }
}
