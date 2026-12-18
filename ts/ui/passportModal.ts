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

export function computeTotalPages(itemCount: number, pageSize: number): number {
  if (itemCount <= 0) return 1;
  return Math.max(1, Math.ceil(itemCount / Math.max(1, pageSize)));
}

export class PassportModalController {
  private root: HTMLElement;
  private callbacks: PassportModalCallbacks;
  private activeTab: 'stamps' | 'stickers' = 'stamps';
  private currentPage = 0;
  private selectedStampId: ExperienceId | null = null;
  private returnFocusEl: HTMLElement | null = null;
  private pageTurnTimer: number | null = null;

  constructor(root: HTMLElement, callbacks: PassportModalCallbacks) {
    this.root = root;
    this.callbacks = callbacks;
    this.root.addEventListener('click', (e) => {
      if (e.target === this.root) {
        this.close();
      }
    });
  }

  public isOpen(): boolean {
    return !this.root.classList.contains('hidden');
  }

  public isTopInfoOpen(): boolean {
    return this.selectedStampId !== null;
  }

  public closeTopInfo(): boolean {
    if (!this.selectedStampId) return false;
    this.selectedStampId = null;
    this.render();
    return true;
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

  public handleKeyDown(e: KeyboardEvent): boolean {
    if (!this.isOpen()) return false;
    if (e.key === 'Escape') {
      e.preventDefault();
      if (this.isTopInfoOpen()) {
        this.closeTopInfo();
      } else {
        this.close();
      }
      return true;
    }
    if (this.activeTab === 'stamps') {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        this.goToPage(this.currentPage - 1, 'prev');
        return true;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        this.goToPage(this.currentPage + 1, 'next');
        return true;
      }
    }
    return false;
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
    const earnedIds = summary.earnedIds;
    const totalPages = computeTotalPages(earnedIds.length, pageSize);
    if (this.currentPage >= totalPages) {
      this.currentPage = Math.max(0, totalPages - 1);
    }

    const selectedRecord = this.selectedStampId ? state.episodes[this.selectedStampId] : null;
    const selectedMeta = this.selectedStampId ? getExperienceDisplayMeta(this.selectedStampId) : null;
    const selectedHasQuiz = this.selectedStampId ? Boolean(getEpisodeQuiz(this.selectedStampId)) : false;

    const topInfoHtml =
      selectedRecord && selectedMeta
        ? `
        <div class="passport-top-info" id="passport-stamp-info" role="region" aria-label="Selected stamp details">
          <div class="passport-top-info-text">
            <strong>${selectedMeta.name}</strong>
            <span>${
              selectedRecord.lastScore !== null
                ? `Last Score: ${selectedRecord.lastScore}/10 • Best: ${selectedRecord.bestScore ?? selectedRecord.lastScore}/10`
                : 'Watched • Not quizzed yet'
            }</span>
          </div>
          <div class="passport-top-info-actions">
            ${
              selectedHasQuiz
                ? `<button type="button" class="passport-redo-btn" id="btn-passport-redo-quiz">${
                    selectedRecord.lastScore !== null ? 'Redo Exam' : 'Take Quiz'
                  }</button>`
                : `<button type="button" class="passport-redo-btn secondary" id="btn-passport-visit-dive">Open Dive</button>`
            }
            <button type="button" class="passport-top-info-close" id="btn-close-stamp-info" aria-label="Dismiss stamp details">×</button>
          </div>
        </div>
      `
        : '';

    let bodyHtml = '';
    if (this.activeTab === 'stamps') {
      if (earnedIds.length === 0) {
        const sampleHtml = renderStampSvg({
          id: 'penguin',
          name: 'Emperor Penguin',
          maxDepthLabel: '565 m',
          tier: 'mockup',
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
        const start = this.currentPage * pageSize;
        const pageIds = earnedIds.slice(start, start + pageSize);
        const cardsHtml = pageIds
          .map((id, idx) => {
            const meta = getExperienceDisplayMeta(id);
            const rec = state.episodes[id]!;
            const tier = medalToStampTier(rec.medal);
            const score = rec.bestScore ?? rec.lastScore;
            const selectedClass = this.selectedStampId === id ? ' is-selected' : '';
            return `
              <button
                type="button"
                class="passport-stamp-tile${selectedClass}"
                data-stamp-id="${id}"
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
            `;
          })
          .join('');
        bodyHtml = `
          <div class="passport-stamp-grid" id="passport-stamp-grid">
            ${cardsHtml}
          </div>
        `;
      }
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
          ${topInfoHtml}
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
          </div>

          <div class="passport-page-body${animClass}" id="passport-page-body">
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
                  : `<span class="passport-page-indicator">${summary.spottedSpeciesCount} species logged</span>`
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
    this.root.querySelector('#btn-close-stamp-info')?.addEventListener('click', () => this.closeTopInfo());

    this.root.querySelector('#btn-passport-redo-quiz')?.addEventListener('click', () => {
      const id = this.selectedStampId;
      if (!id) return;
      this.close();
      this.callbacks.onStartEpisodeQuiz(id);
    });

    this.root.querySelector('#btn-passport-visit-dive')?.addEventListener('click', () => {
      const id = this.selectedStampId;
      if (!id) return;
      this.close();
      this.callbacks.onNavigateToExperience(id);
    });

    this.root.querySelector('#btn-passport-explore-atlas')?.addEventListener('click', () => {
      this.close();
      this.callbacks.onExploreAtlas();
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-passport-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextTab = btn.dataset.passportTab === 'stickers' ? 'stickers' : 'stamps';
        if (nextTab === this.activeTab) return;
        this.activeTab = nextTab;
        this.selectedStampId = null;
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-stamp-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.stampId as ExperienceId | undefined;
        if (!id) return;
        this.selectedStampId = this.selectedStampId === id ? null : id;
        this.render();
      });
    });

    this.root.querySelector('#btn-passport-prev')?.addEventListener('click', () => {
      this.goToPage(this.currentPage - 1, 'prev');
    });

    this.root.querySelector('#btn-passport-next')?.addEventListener('click', () => {
      this.goToPage(this.currentPage + 1, 'next');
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
}
