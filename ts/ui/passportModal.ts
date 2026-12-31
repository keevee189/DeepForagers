import { kameChallengesStore } from '../kameChallenges.js';
import { DIVER_ORDER, DIVER_SPECS } from '../divers.js';
import { EPISODE_CATALOG } from '../episodeData.js';
import type { KameLifeStage } from '../icons.js';
import { passportStore, type ExperienceId } from '../passportStore.js';
import { getEpisodeQuiz, SPECIES_STICKER_META } from '../quizData.js';
import { medalToStampTier, renderStampSvg } from './stampArt.js';

export interface PassportModalCallbacks {
  getKameStage?: () => KameLifeStage;
  onStartEpisodeQuiz: (id: ExperienceId) => void;
  onNavigateToExperience: (id: ExperienceId) => void;
  onResumeKameChallenge?: (id: ExperienceId) => void;
  kameChallengesEnabled?: () => boolean;
  onExploreAtlas: () => void;
  onClose?: () => void;
}

interface ExperienceDisplayMeta {
  id: ExperienceId;
  name: string;
  maxDepthLabel: string;
}

function getExperienceDisplayMeta(id: ExperienceId): ExperienceDisplayMeta {
  if ((DIVER_ORDER as readonly string[]).includes(id)) {
    const spec = DIVER_SPECS[id as keyof typeof DIVER_SPECS];
    const typicalMode = spec.modeLabels.typical;
    const depthMatch = typicalMode.match(/\(([^)]+)\)/);
    return {
      id,
      name: spec.chatLabel,
      maxDepthLabel: depthMatch ? depthMatch[1] : spec.brandSubtitle.split('•').pop()?.trim() ?? '',
    };
  }
  const ep = EPISODE_CATALOG[id as keyof typeof EPISODE_CATALOG];
  return {
    id,
    name: ep.shortTitle,
    maxDepthLabel: ep.depthLabel,
  };
}

export function getPassportPageSize(viewportWidth: number): number {
  return viewportWidth < 640 ? 4 : 8;
}

export function shouldReflowPassportOnResize(
  prevPageSize: number,
  nextViewportWidth: number,
): boolean {
  return getPassportPageSize(nextViewportWidth) !== prevPageSize;
}

export function computeTotalPages(itemCount: number, pageSize: number): number {
  if (itemCount <= 0) return 1;
  return Math.max(1, Math.ceil(itemCount / Math.max(1, pageSize)));
}

export class PassportModalController {
  private root: HTMLElement;
  private callbacks: PassportModalCallbacks;
  private activeTab: 'stamps' | 'stickers' | 'challenges' = 'stamps';
  private currentPage = 0;
  private selectedStampId: ExperienceId | null = null;
  private testTierOverrides = new Map<ExperienceId, 'watched' | 'bronze' | 'silver' | 'gold'>();
  private testTargetStampId: ExperienceId | null = null;
  private returnFocusEl: HTMLElement | null = null;
  private pageTurnTimer: number | null = null;
  private lastPageSize = 0;

  constructor(root: HTMLElement, callbacks: PassportModalCallbacks) {
    this.root = root;
    this.callbacks = callbacks;
    this.root.addEventListener('click', (e) => {
      if (e.target === this.root) {
        this.close();
      }
    });
    window.addEventListener('resize', this.handleResize.bind(this));
  }

  public isOpen(): boolean {
    return !this.root.classList.contains('hidden');
  }

  public isTopInfoOpen(): boolean {
    return this.selectedStampId !== null;
  }

  public closeTopInfo(): boolean {
    if (!this.selectedStampId) return false;
    this.setFlippedStamp(null);
    return true;
  }

  private setFlippedStamp(nextId: ExperienceId | null): void {
    this.selectedStampId = nextId;
    if (nextId) {
      this.testTargetStampId = nextId;
    }
    this.root.querySelectorAll<HTMLElement>('.passport-stamp-tile').forEach((tile) => {
      const tileId = tile.dataset.stampId as ExperienceId | undefined;
      const flipped = Boolean(nextId && tileId === nextId);
      tile.classList.toggle('is-flipped', flipped);
      const back = tile.querySelector<HTMLElement>('.passport-coin-back');
      if (back) {
        back.setAttribute('aria-hidden', flipped ? 'false' : 'true');
      }
    });
  }

  public open(triggerEl?: HTMLElement | null): void {
    this.returnFocusEl =
      triggerEl ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    this.selectedStampId = null;
    this.currentPage = 0;
    this.root.classList.remove('hidden');
    this.render();
    const closeBtn = this.root.querySelector<HTMLButtonElement>('#btn-close-passport');
    closeBtn?.focus();
  }

  public close(): void {
    if (!this.isOpen()) return;
    this.selectedStampId = null;
    this.root.classList.add('hidden');
    this.callbacks.onClose?.();
    if (this.returnFocusEl && document.contains(this.returnFocusEl)) {
      this.returnFocusEl.focus();
    }
    this.returnFocusEl = null;
  }

  private goToPage(nextPage: number, dir: 'prev' | 'next'): void {
    const summary = passportStore.getPassportSummary();
    const pageSize = getPassportPageSize(window.innerWidth);
    const totalPages = computeTotalPages(summary.earnedIds.length, pageSize);
    const clamped = Math.max(0, Math.min(totalPages - 1, nextPage));
    if (clamped === this.currentPage) return;
    this.currentPage = clamped;
    this.selectedStampId = null;
    this.render(dir);
  }

  public render(turnDir?: 'prev' | 'next'): void {
    const summary = passportStore.getPassportSummary();
    const state = passportStore.getState();
    const pageSize = getPassportPageSize(window.innerWidth);
    this.lastPageSize = pageSize;
    const earnedIds = summary.earnedIds;
    const totalPages = computeTotalPages(earnedIds.length, pageSize);
    if (this.currentPage >= totalPages) {
      this.currentPage = Math.max(0, totalPages - 1);
    }

    const start = this.currentPage * pageSize;
    const pageIds = earnedIds.slice(start, start + pageSize);
    const activeTestTargetId: ExperienceId =
      this.testTargetStampId && pageIds.includes(this.testTargetStampId)
        ? this.testTargetStampId
        : (pageIds[0] ?? 'penguin');
    const activeTestTier = this.testTierOverrides.get(activeTestTargetId) ?? null;
    const activeTestName = getExperienceDisplayMeta(activeTestTargetId).name;

    const isTestMode = new URLSearchParams(window.location.search).get('test') === 'true';
    const testSwatchBarHtml =
      isTestMode && this.activeTab === 'stamps'
        ? `
          <div class="passport-test-swatches" id="passport-test-swatches" role="group" aria-label="Test mode stamp tier preview">
            <span class="passport-test-label">Test (${activeTestName}):</span>
            ${(['watched', 'bronze', 'silver', 'gold'] as const)
              .map(
                (t) => `
                  <button
                    type="button"
                    class="passport-swatch-btn tier-${t}${activeTestTier === t ? ' active' : ''}"
                    data-test-tier="${t}"
                    data-test-target="${activeTestTargetId}"
                    aria-pressed="${activeTestTier === t}"
                  >
                    <span class="passport-swatch-dot" aria-hidden="true"></span>
                    <span>${t[0]!.toUpperCase() + t.slice(1)}</span>
                  </button>
                `
              )
              .join('')}
            ${
              this.testTierOverrides.size > 0
                ? `<button type="button" class="passport-swatch-reset" data-test-tier="reset">Reset</button>`
                : ''
            }
          </div>
        `
        : '';

    const challengeProgress = kameChallengesStore.list();
    const challengeCount = challengeProgress.filter((entry) => entry.stampAwardedAt).length;

    let bodyHtml = '';
    if (this.activeTab === 'stamps') {
      if (earnedIds.length === 0) {
        const sampleHtml = renderStampSvg({
          id: 'penguin',
          name: 'Emperor Penguin',
          maxDepthLabel: '565 m',
          tier: activeTestTier ?? 'mockup',
          score: null,
          instanceKey: 'sample',
        });
        bodyHtml = `
          <div class="passport-empty-state">
            <div class="passport-sample-stamp" aria-label="Sample passport stamp mockup">
              ${sampleHtml}
            </div>
            <div class="passport-empty-copy">
              <h3>Your Ocean Passport is ready!</h3>
              <p>Finish any expedition to earn its full-color stamp, then take the 10-question quiz to upgrade it to Bronze, Silver, or Gold.</p>
              <button type="button" class="passport-explore-btn" id="btn-passport-explore-atlas">Explore dives on Atlas</button>
            </div>
          </div>
        `;
      } else {
        const cardsHtml = pageIds
          .map((id, idx) => {
            const meta = getExperienceDisplayMeta(id);
            const rec = state.episodes[id]!;
            const tier = this.testTierOverrides.get(id) ?? medalToStampTier(rec.medal);
            const score = rec.bestScore ?? rec.lastScore;
            const isFlipped = this.selectedStampId === id;
            const hasQuiz = Boolean(getEpisodeQuiz(id));
            const scoresHtml =
              rec.lastScore !== null
                ? `<div class="passport-coin-scores"><strong>Last ${rec.lastScore}/10</strong><span>Best ${rec.bestScore ?? rec.lastScore}/10</span></div>`
                : `<div class="passport-coin-scores"><strong>Logged</strong><span>Not quizzed</span></div>`;
            const actionHtml = hasQuiz
              ? `<button type="button" class="passport-coin-action" data-stamp-quiz="${id}">${
                  rec.lastScore !== null ? 'Redo Quiz' : 'Take Quiz'
                }</button>`
              : `<button type="button" class="passport-coin-action secondary" data-stamp-visit="${id}">Open Dive</button>`;
            return `
              <div class="passport-stamp-tile${isFlipped ? ' is-flipped' : ''}" data-stamp-id="${id}">
                <div class="passport-coin-inner">
                  <button
                    type="button"
                    class="passport-coin-face passport-coin-front"
                    data-stamp-flip="${id}"
                    aria-label="${meta.name} stamp (${tier}${score !== null ? `, ${score} out of 10` : ''})"
                  >
                    ${renderStampSvg({
                      id,
                      name: meta.name,
                      maxDepthLabel: meta.maxDepthLabel,
                      tier,
                      score,
                      total: 10,
                      instanceKey: `p${this.currentPage}-${idx}`,
                    })}
                  </button>
                  <div
                    class="passport-coin-face passport-coin-back"
                    role="region"
                    aria-label="${meta.name} details"
                    aria-hidden="${isFlipped ? 'false' : 'true'}"
                  >
                    <button
                      type="button"
                      class="passport-coin-close"
                      data-stamp-dismiss="${id}"
                      aria-label="Flip ${meta.name} stamp back"
                    >×</button>
                    ${scoresHtml}
                    ${actionHtml}
                  </div>
                </div>
              </div>
            `;
          })
          .join('');
        bodyHtml = `
          <div class="passport-stamp-grid" id="passport-stamp-grid">
            ${cardsHtml}
          </div>
        `;
      }
    } else if (this.activeTab === 'challenges') {
      const cards = challengeProgress.filter((entry) => entry.completedIds.length > 0);
      const canResume = this.callbacks.kameChallengesEnabled?.() !== false;
      bodyHtml = cards.length ? `
        <div class="passport-stickers-grid passport-challenges-grid">
          ${cards.map((entry) => {
            const name = getExperienceDisplayMeta(entry.experienceId).name;
            const earned = entry.stampAwardedAt;
            return `<article class="passport-sticker-card passport-challenge-card">
              <h3>${name}</h3>
              <p>${entry.completedIds.length}/3 complete${earned ? ` · ${new Date(earned).toLocaleDateString()}` : ''}</p>
              <ul>${entry.challenges.map(({ id, label }) => {
                const done = entry.completedIds.includes(id);
                return `<li class="${done ? 'is-done' : ''}">${done ? '✓ ' : ''}${label}</li>`;
              }).join('')}</ul>
              ${earned ? '<img src="/icons/stamps/certified-by-kame.png?v=2" alt="Certified by Kame">'
                : canResume ? `<button type="button" class="passport-eco-chip" data-resume-challenge="${entry.experienceId}">Resume</button>` : ''}
            </article>`;
          }).join('')}
        </div>` : `<div class="passport-empty-stickers">
          <p>Start an expedition — Chief Explorer Kame may pop in with 3 quick challenges!</p>
        </div>`;
    } else {
      const spotted = state.spottedSpecies;
      if (spotted.length === 0) {
        bodyHtml = `
          <div class="passport-empty-stickers">
            <p>Click creatures during any dive to collect Species Stickers and unlock ecosystem links here.</p>
          </div>
        `;
      } else {
        const stickerCards = spotted
          .map((key) => {
            const meta = SPECIES_STICKER_META[key];
            const name = meta?.name ?? key.replace(/_/g, ' ');
            const emoji = meta?.emoji ?? '🐠';
            const zone = meta?.zoneLabel ?? 'Ocean Discovery';
            const links = meta?.relatedExperiences ?? [];
            const linksHtml = links
              .map(
                (l) =>
                  `<button type="button" class="passport-eco-chip" data-nav-exp="${l.id}">${l.label}</button>`
              )
              .join('');
            return `
              <div class="passport-sticker-card">
                <div class="passport-sticker-head">
                  <span class="passport-sticker-emoji" aria-hidden="true">${emoji}</span>
                  <div>
                    <strong>${name}</strong>
                    <div class="passport-sticker-zone">${zone}</div>
                  </div>
                </div>
                ${linksHtml ? `<div class="passport-sticker-links">${linksHtml}</div>` : ''}
              </div>
            `;
          })
          .join('');
        bodyHtml = `<div class="passport-stickers-grid">${stickerCards}</div>`;
      }
    }

    const animClass =
      turnDir === 'next' ? ' is-turning-next' : turnDir === 'prev' ? ' is-turning-prev' : '';

    this.root.innerHTML = `
      <div class="passport-booklet" role="dialog" aria-modal="true" aria-labelledby="passport-title">
        <header class="passport-header">
          <div class="passport-header-left">
            <img class="passport-kame-medallion-img" src="/icons/stamps/kame-medallion.png?v=2" alt="" aria-hidden="true" />
            <div>
              <h2 id="passport-title">Kame’s Ocean Field Passport</h2>
              <p class="passport-issuer">Issued by Chief Explorer Kame</p>
            </div>
          </div>
          <div class="passport-header-right">
            <span class="passport-progress-pill" id="passport-progress-pill">
              ${summary.visitedCount} / ${summary.totalExperiences} Expeditions • ${summary.goldCount} Gold • ${summary.silverCount} Silver • ${summary.bronzeCount} Bronze
            </span>
            <button type="button" class="close-btn passport-close-btn" id="btn-close-passport" aria-label="Close Ocean Passport">
              <svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
            </button>
          </div>
        </header>

        <div class="passport-paper">
          <div class="passport-tabs" role="tablist" aria-label="Passport sections">
            <button
              type="button"
              role="tab"
              class="passport-tab-btn${this.activeTab === 'stamps' ? ' active' : ''}"
              data-passport-tab="stamps"
              aria-selected="${this.activeTab === 'stamps'}"
            >
              Expedition Stamps (${summary.visitedCount})
            </button>
            <button
              type="button"
              role="tab"
              class="passport-tab-btn${this.activeTab === 'stickers' ? ' active' : ''}"
              data-passport-tab="stickers"
              aria-selected="${this.activeTab === 'stickers'}"
            >
              Species Stickers (${summary.spottedSpeciesCount})
            </button>
            <button type="button" role="tab"
              class="passport-tab-btn${this.activeTab === 'challenges' ? ' active' : ''}"
              data-passport-tab="challenges"
              aria-selected="${this.activeTab === 'challenges'}">
              <img class="passport-challenge-tab-icon" src="/icons/stamps/kame-medallion.png?v=2" alt="">
              Challenges (${challengeCount})
            </button>
          </div>

          <div class="passport-page-body${animClass}" id="passport-page-body">
            ${testSwatchBarHtml}
            ${bodyHtml}
          </div>

          <footer class="passport-footer">
            <div class="passport-pagination">
              ${
                this.activeTab === 'stamps'
                  ? `
                <button type="button" class="passport-page-btn" id="btn-passport-prev" aria-label="Previous page" ${this.currentPage <= 0 ? 'disabled' : ''}>&lt;</button>
                <span class="passport-page-indicator" id="passport-page-indicator">Page ${this.currentPage + 1} of ${totalPages}</span>
                <button type="button" class="passport-page-btn" id="btn-passport-next" aria-label="Next page" ${this.currentPage >= totalPages - 1 ? 'disabled' : ''}>&gt;</button>
              `
                  : this.activeTab === 'stickers'
                    ? `<span class="passport-page-indicator">${summary.spottedSpeciesCount} species logged</span>`
                    : ''
              }
            </div>
            <div class="passport-certified-seal" aria-hidden="true">
              <img class="passport-certified-seal-img" src="/icons/stamps/certified-by-kame.png?v=2" alt="" />
            </div>
          </footer>
        </div>
      </div>
    `;

    if (turnDir) {
      if (this.pageTurnTimer !== null) {
        window.clearTimeout(this.pageTurnTimer);
      }
      this.pageTurnTimer = window.setTimeout(() => {
        this.root.querySelector('#passport-page-body')?.classList.remove('is-turning-next', 'is-turning-prev');
        this.pageTurnTimer = null;
      }, 260);
    }

    this.bindDomEvents();
  }

  private bindDomEvents(): void {
    this.root.querySelector('#btn-close-passport')?.addEventListener('click', () => this.close());

    this.root.querySelectorAll<HTMLButtonElement>('[data-test-tier]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tier = btn.dataset.testTier;
        const targetId = btn.dataset.testTarget as ExperienceId | undefined;
        if (tier === 'reset') {
          this.testTierOverrides.clear();
        } else if (
          targetId &&
          (tier === 'watched' || tier === 'bronze' || tier === 'silver' || tier === 'gold')
        ) {
          if (this.testTierOverrides.get(targetId) === tier) {
            this.testTierOverrides.delete(targetId);
          } else {
            this.testTierOverrides.set(targetId, tier);
          }
        }
        this.selectedStampId = null;
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-stamp-dismiss]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.closeTopInfo();
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-stamp-quiz]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.dataset.stampQuiz as ExperienceId | undefined;
        if (!id) return;
        this.close();
        this.callbacks.onStartEpisodeQuiz(id);
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-stamp-visit]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.dataset.stampVisit as ExperienceId | undefined;
        if (!id) return;
        this.close();
        this.callbacks.onNavigateToExperience(id);
      });
    });

    this.root.querySelector('#btn-passport-explore-atlas')?.addEventListener('click', () => {
      this.close();
      this.callbacks.onExploreAtlas();
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-passport-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextTab = btn.dataset.passportTab;
        if (nextTab !== 'stamps' && nextTab !== 'stickers' && nextTab !== 'challenges') return;
        if (nextTab === this.activeTab) return;
        this.activeTab = nextTab;
        this.selectedStampId = null;
        this.render();
        this.root.querySelector<HTMLButtonElement>(`[data-passport-tab="${nextTab}"]`)?.focus();
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-stamp-flip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.stampFlip as ExperienceId | undefined;
        if (!id) return;
        this.setFlippedStamp(this.selectedStampId === id ? null : id);
      });
    });

    this.root.querySelector('#btn-passport-prev')?.addEventListener('click', () => {
      this.goToPage(this.currentPage - 1, 'prev');
    });

    this.root.querySelector('#btn-passport-next')?.addEventListener('click', () => {
      this.goToPage(this.currentPage + 1, 'next');
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-resume-challenge]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.resumeChallenge as ExperienceId;
        this.close();
        this.callbacks.onResumeKameChallenge?.(id);
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-nav-exp]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.navExp as ExperienceId | undefined;
        if (!id) return;
        this.close();
        this.callbacks.onNavigateToExperience(id);
      });
    });
  }

  private handleResize(): void {
    if (!this.isOpen()) return;
    if (!shouldReflowPassportOnResize(this.lastPageSize, window.innerWidth)) return;
    this.render();
  }
}
