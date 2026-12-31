import { ALL_EXPERIENCE_IDS, type ExperienceId } from './passportStore.js';

const challengeLabels = {
  creature: 'Tap any swimming sea creature to discover a fun fact',
  xray: 'Toggle X-Ray during the dive',
  chapter: 'Jump to another chapter',
  question: 'Ask Kame 1 question',
  story: 'Open the Dive Story Log',
} as const;

export type KameChallengeId = keyof typeof challengeLabels;
export interface KameChallengeItem {
  readonly id: KameChallengeId;
  readonly label: string;
}

export interface KameChallengeProgress {
  readonly experienceId: ExperienceId;
  readonly accepted: boolean;
  readonly challenges: readonly KameChallengeItem[];
  readonly completedIds: readonly KameChallengeId[];
  readonly stampAwardedAt?: string;
}

interface OfferContext {
  settingEnabled: boolean;
  episodesStartedThisSession: number;
  challengeOfferedThisSession: boolean;
  alreadyCompletedForEpisode: boolean;
  isCinemaHudOverride: boolean;
  isTestMode: boolean;
  isHighlightsMode: boolean;
}

export function shouldOfferKameChallenge(ctx: OfferContext): boolean {
  return ctx.settingEnabled && ctx.episodesStartedThisSession >= 2 &&
    !ctx.challengeOfferedThisSession && !ctx.alreadyCompletedForEpisode &&
    !ctx.isCinemaHudOverride && !ctx.isTestMode && !ctx.isHighlightsMode;
}

function challengeItem(id: KameChallengeId): KameChallengeItem {
  return { id, label: challengeLabels[id] };
}

export function generateKameChallenges(hasXray: boolean, canAskKame: boolean): readonly KameChallengeItem[] {
  const ids: readonly KameChallengeId[] = ['creature', hasXray ? 'xray' : 'chapter', canAskKame ? 'question' : 'story'];
  return ids.map(challengeItem);
}

export function useLocalCuriosity(progress: KameChallengeProgress): KameChallengeProgress {
  if (progress.completedIds.includes('question') || !progress.challenges.some(({ id }) => id === 'question')) {
    return progress;
  }
  return {
    ...progress,
    challenges: progress.challenges.map((item) => item.id === 'question' ? challengeItem('story') : item),
  };
}

export function recordKameChallenge(
  progress: KameChallengeProgress, id: KameChallengeId, now = new Date(),
): KameChallengeProgress {
  if (!progress.accepted || progress.completedIds.includes(id) ||
      !progress.challenges.some((item) => item.id === id)) return progress;
  const completedIds = [...progress.completedIds, id];
  return {
    ...progress,
    completedIds,
    ...(completedIds.length === 3 && { stampAwardedAt: now.toISOString() }),
  };
}

export const KAME_CHALLENGES_STORAGE_KEY = 'deepforagers.kameChallenges';

export function createKameChallengesStore(getStorage: () => Pick<Storage, 'getItem' | 'setItem'>) {
  function list(): KameChallengeProgress[] {
    try {
      const raw = JSON.parse(getStorage().getItem(KAME_CHALLENGES_STORAGE_KEY) ?? '{}') as
        Record<string, Partial<KameChallengeProgress>>;
      return ALL_EXPERIENCE_IDS.flatMap((experienceId) => {
        const entry = raw?.[experienceId];
        if (!entry || entry.accepted !== true || !Array.isArray(entry.challenges) ||
            !Array.isArray(entry.completedIds)) return [];
        const ids = entry.challenges.map((item: KameChallengeItem | null) => item?.id);
        if (ids.length !== 3 || ids[0] !== 'creature' || (ids[1] !== 'xray' && ids[1] !== 'chapter') ||
            (ids[2] !== 'question' && ids[2] !== 'story')) return [];
        const challenges = generateKameChallenges(ids[1] === 'xray', ids[2] === 'question');
        const completedIds = challenges.map(({ id }) => id).filter((id) => entry.completedIds!.includes(id));
        const stampAwardedAt = entry.stampAwardedAt;
        return [{
          experienceId, accepted: true, challenges, completedIds,
          ...(completedIds.length === 3 && typeof stampAwardedAt === 'string' &&
             Number.isFinite(Date.parse(stampAwardedAt)) && { stampAwardedAt }),
        }];
      });
    } catch {
      return [];
    }
  }

  return {
    list,
    get: (id: ExperienceId) => list().find((progress) => progress.experienceId === id),
    save(progress: KameChallengeProgress): void {
      try {
        const byId = Object.fromEntries(list().map((entry) => [entry.experienceId, entry]));
        byId[progress.experienceId] = progress;
        getStorage().setItem(KAME_CHALLENGES_STORAGE_KEY, JSON.stringify(byId));
      } catch {
        // The current dive can still track progress when storage is unavailable.
      }
    },
  };
}

export const kameChallengesStore = createKameChallengesStore(() => window.localStorage);

export class KameChallengeSession {
  private episodesStartedThisSession = 0;
  private challengeOfferedThisSession = false;

  start(ctx: Omit<OfferContext, 'episodesStartedThisSession' | 'challengeOfferedThisSession'>, resume = false): boolean {
    if (ctx.isHighlightsMode) return false;
    this.episodesStartedThisSession += 1;
    if (resume || !shouldOfferKameChallenge({
      ...ctx,
      episodesStartedThisSession: this.episodesStartedThisSession,
      challengeOfferedThisSession: this.challengeOfferedThisSession,
    })) return false;
    // An abandoned or ignored invitation still counts as the session's offer.
    this.challengeOfferedThisSession = true;
    return true;
  }
}
