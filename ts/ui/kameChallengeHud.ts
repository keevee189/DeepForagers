import {
  generateKameChallenges, KameChallengeSession, kameChallengesStore,
  recordKameChallenge, useLocalCuriosity, type KameChallengeId, type KameChallengeProgress,
} from '../kameChallenges.js';
import type { ExperienceId } from '../passportStore.js';

interface ChallengeHudHost {
  isEnabled(): boolean;
  canAskKame(): boolean;
  isPaused(): boolean;
  setPaused(paused: boolean): void;
  chime(): void;
  toast(message: string): void;
}

export class KameChallengeHud {
  private readonly coin = document.querySelector<HTMLElement>('#kame-challenge-coin')!;
  private readonly button = this.coin.querySelector<HTMLButtonElement>('.kame-coin-button')!;
  private readonly dismiss = this.coin.querySelector<HTMLButtonElement>('.kame-coin-dismiss')!;
  private readonly badge = this.coin.querySelector<HTMLElement>('.kame-coin-count')!;
  private readonly intro = document.querySelector<HTMLDialogElement>('#kame-challenge-card')!;
  private readonly status = document.querySelector<HTMLDialogElement>('#kame-challenge-status-card')!;
  private readonly zone = document.querySelector<HTMLElement>('#zone-pill')!;
  private readonly telemetry = document.querySelector<HTMLElement>('#mobile-telemetry-bar')!;
  private readonly topBar = document.querySelector<HTMLElement>('.top-bar')!;
  private readonly session = new KameChallengeSession();
  private progress?: KameChallengeProgress;
  private accepted = false;
  private pausedByIntro = false;
  private inviteTimer = 0;
  private feedbackTimer = 0;

  constructor(private readonly host: ChallengeHudHost) {
    this.button.addEventListener('click', () => this.open());
    this.dismiss.addEventListener('click', () => this.clear());
    this.intro.querySelector('[data-accept]')!.addEventListener('click', () => this.accept());
    this.intro.querySelector('[data-dismiss]')!.addEventListener('click', () => this.clear());
    this.status.querySelector('[data-dismiss]')!.addEventListener('click', () => this.status.close());
    this.intro.addEventListener('cancel', (event) => {
      event.preventDefault();
      this.clear();
    });
    for (const dialog of [this.intro, this.status]) {
      dialog.addEventListener('keydown', (event) => event.stopPropagation());
    }

    const observer = new ResizeObserver(() => this.position());
    for (const el of [this.topBar, this.zone, this.telemetry]) observer.observe(el);
    window.addEventListener('resize', () => this.position());
    window.addEventListener('offline', () => this.syncAvailability());
  }

  start(id: ExperienceId, flags: { isCinemaHudOverride: boolean; isTestMode: boolean; isHighlightsMode: boolean }): void {
    this.clear();
    const previous = kameChallengesStore.get(id);
    if (!this.session.start({
      ...flags,
      settingEnabled: this.host.isEnabled(),
      alreadyCompletedForEpisode: Boolean(previous?.stampAwardedAt),
    })) return;

    this.progress = previous ?? {
      experienceId: id, accepted: false,
      challenges: generateKameChallenges(true, this.host.canAskKame()), completedIds: [],
    };
    this.render();
    this.inviteTimer = window.setTimeout(() => {
      this.coin.classList.add('is-tucking');
      this.inviteTimer = window.setTimeout(() => this.clear(), 300);
    }, 9700);
  }

  resume(id: ExperienceId): void {
    const progress = kameChallengesStore.get(id);
    if (!this.host.isEnabled() || !progress || progress.stampAwardedAt) return;
    this.clear();
    this.progress = progress;
    this.accepted = true;
    this.render();
  }

  clear(): void {
    window.clearTimeout(this.inviteTimer);
    window.clearTimeout(this.feedbackTimer);
    this.coin.classList.remove('is-tucking', 'is-celebrating');
    this.progress = undefined;
    this.accepted = false;
    this.render();
    this.closeIntro();
    if (this.status.open) this.status.close();
  }

  syncAvailability(): void {
    if (!this.progress || this.host.canAskKame()) return;
    const updated = useLocalCuriosity(this.progress);
    if (updated === this.progress) return;
    this.progress = updated;
    if (this.accepted) kameChallengesStore.save(updated);
    this.render();
  }

  complete(id: KameChallengeId): void {
    if (!this.progress || !this.accepted) return;
    // A question the player managed to send still counts if voice availability changed mid-turn.
    if (id !== 'question') this.syncAvailability();
    const updated = recordKameChallenge(this.progress, id);
    if (updated === this.progress) return;
    this.progress = updated;
    kameChallengesStore.save(updated);
    this.render();
    this.host.chime();
    window.clearTimeout(this.feedbackTimer);
    this.coin.classList.remove('is-celebrating');
    void this.coin.offsetWidth;
    this.coin.classList.add('is-celebrating');
    this.feedbackTimer = window.setTimeout(() => this.coin.classList.remove('is-celebrating'), 2000);
    if (updated.stampAwardedAt) {
      this.host.toast('Kame Challenge Complete! Micro-stamp added to your Passport.');
    }
  }

  private open(): void {
    if (!this.progress) return;
    window.clearTimeout(this.inviteTimer);
    this.coin.classList.remove('is-tucking');
    this.syncAvailability();
    if (this.accepted) {
      this.renderList(this.status);
      this.status.showModal();
      return;
    }
    this.pausedByIntro = !this.host.isPaused();
    if (this.pausedByIntro) this.host.setPaused(true);
    this.renderList(this.intro);
    this.intro.showModal();
  }

  private accept(): void {
    if (!this.progress) return;
    this.progress = { ...this.progress, accepted: true };
    this.accepted = true;
    kameChallengesStore.save(this.progress);
    this.render();
    this.closeIntro();
  }

  private closeIntro(): void {
    if (this.intro.open) this.intro.close();
    if (this.pausedByIntro) this.host.setPaused(false);
    this.pausedByIntro = false;
  }

  private render(): void {
    this.coin.classList.toggle('hidden', !this.progress);
    this.coin.classList.toggle('is-invite', !!this.progress && !this.accepted);
    this.dismiss.hidden = this.accepted;
    this.badge.hidden = !this.accepted;
    this.badge.textContent = `${this.progress?.completedIds.length ?? 0}/3`;
    this.button.setAttribute('aria-label', this.accepted
      ? `Kame Challenges, ${this.progress?.completedIds.length ?? 0} of 3 complete`
      : 'See Kame’s challenges');
    if (this.intro.open) this.renderList(this.intro);
    if (this.status.open) this.renderList(this.status);
    this.position();
  }

  private renderList(dialog: HTMLDialogElement): void {
    const rows = (this.progress?.challenges ?? []).map(({ id, label }) => {
      const item = document.createElement('li');
      const done = this.progress?.completedIds.includes(id);
      item.textContent = done ? `✓ ${label}` : label;
      if (this.accepted) item.setAttribute('aria-label', `${done ? 'Complete' : 'Remaining'}: ${label}`);
      item.classList.toggle('is-done', !!done);
      return item;
    });
    dialog.querySelector('ol')!.replaceChildren(...rows);
  }

  private position(): void {
    if (!this.progress) return;
    const zone = this.zone.getBoundingClientRect();
    const topBar = this.topBar.getBoundingClientRect();
    const telemetry = this.telemetry.getBoundingClientRect();
    const phone = zone.height === 0;
    const width = this.coin.offsetWidth;
    const controls = this.topBar.querySelector('.controls')?.getBoundingClientRect();
    const fitsBeside = !phone && zone.right + width + 12 <= (controls?.left ?? topBar.right);
    const left = fitsBeside ? zone.right + 6 : phone ? (topBar.left + topBar.right - this.button.offsetWidth) / 2
      : (zone.left + zone.right - width) / 2;
    const besideTop = zone.top + (zone.height - this.coin.offsetHeight) / 2;
    const top = fitsBeside && zone.top < topBar.bottom ? besideTop
      : Math.max(besideTop, topBar.bottom + 5, telemetry.bottom + 5);
    this.coin.style.left = `${left}px`;
    this.coin.style.top = `${top}px`;
  }
}
