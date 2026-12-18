import { DIVER_ORDER } from './divers.js';
import { EPISODE_CATALOG } from './episodeData.js';
import type { DiverSpecies, RareEpisodeId } from './types.js';

export type PassportMedal = 'none' | 'bronze' | 'silver' | 'gold';
export type ExperienceId = DiverSpecies | RareEpisodeId;

export interface EpisodeStampRecord {
  visited: boolean;
  lastScore: number | null;
  bestScore: number | null;
  medal: PassportMedal;
  updatedAt: number;
}

export interface PassportStateV1 {
  version: 1;
  episodes: Partial<Record<ExperienceId, EpisodeStampRecord>>;
  spottedSpecies: string[];
}

export interface PassportSummary {
  visitedCount: number;
  totalExperiences: number;
  completionPercent: number;
  goldCount: number;
  silverCount: number;
  bronzeCount: number;
  spottedSpeciesCount: number;
  earnedIds: ExperienceId[];
}

export const PASSPORT_STORAGE_KEY = 'deepforagers.passport.v1';

/** Builds a deterministic test-mode passport state with all 32 experiences populated across tiers. */
export function createTestModeSeedState(now = Date.now()): PassportStateV1 {
  const episodes: Partial<Record<ExperienceId, EpisodeStampRecord>> = {};
  const tierCycle: readonly { medal: PassportMedal; score: number | null }[] = [
    { medal: 'gold', score: 10 },
    { medal: 'silver', score: 8 },
    { medal: 'bronze', score: 6 },
    { medal: 'none', score: null },
  ];
  ALL_EXPERIENCE_IDS.forEach((id, idx) => {
    const entry = tierCycle[idx % tierCycle.length]!;
    episodes[id] = {
      visited: true,
      lastScore: entry.score,
      bestScore: entry.score,
      medal: entry.medal,
      updatedAt: now,
    };
  });
  return {
    version: 1,
    episodes,
    spottedSpecies: ['penguin', 'toothfish', 'yeti_crab', 'orca_wave_pod', 'mantis_saddle_spring', 'coral_polyp_colony'],
  };
}

const MEDAL_RANK: Record<PassportMedal, number> = {
  none: 0,
  bronze: 1,
  silver: 2,
  gold: 3,
};

export const ALL_EXPERIENCE_IDS: readonly ExperienceId[] = [
  ...DIVER_ORDER,
  ...(Object.keys(EPISODE_CATALOG) as RareEpisodeId[]),
];

export function computeMedal(score: number, total: number): PassportMedal {
  if (!Number.isFinite(score) || !Number.isFinite(total) || total <= 0) return 'none';
  const clampedScore = Math.max(0, Math.min(total, Math.floor(score)));
  const ratio = clampedScore / total;
  if (ratio >= 1) return 'gold';
  if (ratio >= 0.8) return 'silver';
  if (ratio >= 0.6) return 'bronze';
  return 'none';
}

export function higherMedal(a: PassportMedal, b: PassportMedal): PassportMedal {
  return MEDAL_RANK[a] >= MEDAL_RANK[b] ? a : b;
}

function emptyState(): PassportStateV1 {
  return {
    version: 1,
    episodes: {},
    spottedSpecies: [],
  };
}

function sanitizeMedal(raw: unknown): PassportMedal {
  return raw === 'bronze' || raw === 'silver' || raw === 'gold' || raw === 'none' ? raw : 'none';
}

function sanitizeScore(raw: unknown): number | null {
  return typeof raw === 'number' && Number.isFinite(raw) && raw >= 0 ? Math.floor(raw) : null;
}

export function parsePassportState(rawJson: string | null | undefined): PassportStateV1 {
  if (!rawJson) return emptyState();
  try {
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return emptyState();
    const state = emptyState();
    const rawEpisodes = parsed.episodes;
    if (rawEpisodes && typeof rawEpisodes === 'object') {
      for (const id of ALL_EXPERIENCE_IDS) {
        const rec = (rawEpisodes as Record<string, unknown>)[id];
        if (!rec || typeof rec !== 'object') continue;
        const r = rec as Record<string, unknown>;
        const visited = Boolean(r.visited);
        const lastScore = sanitizeScore(r.lastScore);
        const bestScore = sanitizeScore(r.bestScore);
        const medal = sanitizeMedal(r.medal);
        const updatedAt = typeof r.updatedAt === 'number' && Number.isFinite(r.updatedAt) ? r.updatedAt : 0;
        if (visited || lastScore !== null || bestScore !== null || medal !== 'none') {
          state.episodes[id] = {
            visited: visited || lastScore !== null || bestScore !== null,
            lastScore,
            bestScore: bestScore ?? lastScore,
            medal,
            updatedAt,
          };
        }
      }
    }
    if (Array.isArray(parsed.spottedSpecies)) {
      const seen = new Set<string>();
      for (const item of parsed.spottedSpecies) {
        if (typeof item === 'string' && item.trim().length > 0 && !seen.has(item)) {
          seen.add(item);
          state.spottedSpecies.push(item);
        }
      }
    }
    return state;
  } catch {
    return emptyState();
  }
}

export class PassportStore {
  private memoryState: PassportStateV1 | null = null;
  private listeners = new Set<() => void>();

  private readRaw(): string | null {
    try {
      if (typeof localStorage === 'undefined') return null;
      return localStorage.getItem(PASSPORT_STORAGE_KEY);
    } catch {
      return null;
    }
  }

  private writeRaw(state: PassportStateV1): void {
    this.memoryState = state;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(PASSPORT_STORAGE_KEY, JSON.stringify(state));
      }
    } catch {
      // Ignore storage quota or sandbox restrictions; memoryState stays authoritative.
    }
    for (const listener of this.listeners) {
      listener();
    }
  }

  public getState(): PassportStateV1 {
    const raw = this.readRaw();
    if (raw !== null) {
      const parsed = parsePassportState(raw);
      this.memoryState = parsed;
      return parsed;
    }
    if (this.memoryState) return this.memoryState;
    const fresh = emptyState();
    this.memoryState = fresh;
    return fresh;
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getEpisodeRecord(id: ExperienceId): EpisodeStampRecord | null {
    const state = this.getState();
    return state.episodes[id] ?? null;
  }

  public recordEpisodeVisit(id: ExperienceId, now = Date.now()): EpisodeStampRecord {
    const state = this.getState();
    const existing = state.episodes[id];
    if (existing?.visited) {
      return existing;
    }
    const next: EpisodeStampRecord = {
      visited: true,
      lastScore: existing?.lastScore ?? null,
      bestScore: existing?.bestScore ?? null,
      medal: existing?.medal ?? 'none',
      updatedAt: now,
    };
    state.episodes[id] = next;
    this.writeRaw(state);
    return next;
  }

  public recordEpisodeQuizScore(
    id: ExperienceId,
    score: number,
    total: number,
    now = Date.now()
  ): EpisodeStampRecord {
    const state = this.getState();
    const existing = state.episodes[id];
    const safeTotal = Math.max(1, Math.floor(total));
    const clampedScore = Math.max(0, Math.min(safeTotal, Math.floor(score)));
    const newMedal = computeMedal(clampedScore, safeTotal);
    const prevBest = existing?.bestScore ?? null;
    const nextBest = prevBest === null ? clampedScore : Math.max(prevBest, clampedScore);
    const nextMedal = existing ? higherMedal(existing.medal, newMedal) : newMedal;

    const next: EpisodeStampRecord = {
      visited: true,
      lastScore: clampedScore,
      bestScore: nextBest,
      medal: nextMedal,
      updatedAt: now,
    };
    state.episodes[id] = next;
    this.writeRaw(state);
    return next;
  }

  public recordSpeciesSpotted(key: string): boolean {
    const trimmed = key.trim();
    if (!trimmed) return false;
    const state = this.getState();
    if (state.spottedSpecies.includes(trimmed)) return false;
    state.spottedSpecies.push(trimmed);
    this.writeRaw(state);
    return true;
  }

  public getPassportSummary(): PassportSummary {
    const state = this.getState();
    let visitedCount = 0;
    let goldCount = 0;
    let silverCount = 0;
    let bronzeCount = 0;
    const earnedIds: ExperienceId[] = [];

    for (const id of ALL_EXPERIENCE_IDS) {
      const rec = state.episodes[id];
      if (!rec?.visited) continue;
      visitedCount += 1;
      earnedIds.push(id);
      if (rec.medal === 'gold') goldCount += 1;
      else if (rec.medal === 'silver') silverCount += 1;
      else if (rec.medal === 'bronze') bronzeCount += 1;
    }

    const totalExperiences = ALL_EXPERIENCE_IDS.length;
    return {
      visitedCount,
      totalExperiences,
      completionPercent: Math.round((visitedCount / totalExperiences) * 100),
      goldCount,
      silverCount,
      bronzeCount,
      spottedSpeciesCount: state.spottedSpecies.length,
      earnedIds,
    };
  }

  /** Seeds any missing stamps out of all 32 experiences when in `?test=true` mode, preserving existing earned scores/medals. */
  public seedTestModeIfEmpty(now = Date.now()): boolean {
    const current = this.getState();
    const seed = createTestModeSeedState(now);
    let changed = false;
    const mergedEpisodes: Partial<Record<ExperienceId, EpisodeStampRecord>> = { ...current.episodes };
    for (const id of ALL_EXPERIENCE_IDS) {
      if (!mergedEpisodes[id]?.visited && seed.episodes[id]) {
        mergedEpisodes[id] = seed.episodes[id];
        changed = true;
      }
    }
    const mergedSpecies = [...current.spottedSpecies];
    for (const sp of seed.spottedSpecies) {
      if (!mergedSpecies.includes(sp)) {
        mergedSpecies.push(sp);
        changed = true;
      }
    }
    if (!changed) return false;
    this.writeRaw({
      version: 1,
      episodes: mergedEpisodes,
      spottedSpecies: mergedSpecies,
    });
    return true;
  }

  public reset(): void {
    this.memoryState = emptyState();
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(PASSPORT_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors.
    }
    for (const listener of this.listeners) {
      listener();
    }
  }
}

export const passportStore = new PassportStore();

export function recordEpisodeVisit(id: ExperienceId, now?: number): EpisodeStampRecord {
  return passportStore.recordEpisodeVisit(id, now);
}

export function recordEpisodeQuizScore(
  id: ExperienceId,
  score: number,
  total: number,
  now?: number
): EpisodeStampRecord {
  return passportStore.recordEpisodeQuizScore(id, score, total, now);
}

export function recordSpeciesSpotted(key: string): boolean {
  return passportStore.recordSpeciesSpotted(key);
}

export function getPassportSummary(): PassportSummary {
  return passportStore.getPassportSummary();
}
