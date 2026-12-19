import type { ExperienceId } from '../passportStore.js';

export interface QuizQuestion {
  readonly id: string;
  readonly prompt: string;
  readonly options: readonly [string, string, string, string];
  readonly correctIndex: 0 | 1 | 2 | 3;
  readonly explanation: string;
  readonly kameContext: string;
}

export interface SpeciesStickerMeta {
  readonly key: string;
  readonly name: string;
  readonly emoji: string;
  readonly zoneLabel: string;
  readonly relatedExperiences: readonly { id: ExperienceId; label: string }[];
}
