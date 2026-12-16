export type ChatHistoryRole = 'user' | 'gemini';
export type ChatHistoryMode = 'text' | 'voice';

export interface ChatHistoryMessage {
  id: string;
  experience_key: string;
  turn_id: string;
  role: ChatHistoryRole;
  mode: ChatHistoryMode;
  content: string;
  created_at: string;
  subject_name?: string;
}

export interface ChatHistoryPair {
  turnId: string;
  experienceKey: string;
  mode: ChatHistoryMode;
  subjectName?: string;
  question: ChatHistoryMessage;
  answer: ChatHistoryMessage;
  createdAt: string;
}

export interface RecentChatTurn {
  role: ChatHistoryRole;
  text: string;
}

export const CHAT_HISTORY_DB_NAME = 'deepforagers-chat';
export const CHAT_HISTORY_DB_VERSION = 1;
export const CHAT_HISTORY_STORE_NAME = 'messages';
export const CHAT_HISTORY_PAIR_CAP = 50;
export const MAX_MESSAGE_CONTENT_CHARS = 4000;
export const RECENT_TURNS_MAX_ITEMS = 10;
export const RECENT_TURNS_MAX_ITEM_CHARS = 600;
export const RECENT_TURNS_MAX_TOTAL_CHARS = 6000;

function generateUuid(): string {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  const hex = () => Math.floor((1 + Math.random()) * 0x10000).toString(16).slice(1);
  return `${hex()}${hex()}-${hex()}-4${hex().slice(1)}-${((8 + Math.random() * 4) | 0).toString(16)}${hex().slice(1)}-${hex()}${hex()}${hex()}`;
}

function clampContent(text: string, maxChars = MAX_MESSAGE_CONTENT_CHARS): string {
  const trimmed = text.trim();
  if (trimmed.length <= maxChars) return trimmed;
  return trimmed.slice(0, maxChars);
}

/**
 * Builds a paired `[user, gemini]` message tuple sharing a single `turn_id`.
 * Guarantees `gemini.created_at >= user.created_at` so chronological sorting is deterministic.
 */
export function buildPair(
  experienceKey: string,
  question: string,
  answer: string,
  mode: ChatHistoryMode,
  subjectName?: string,
  now: Date = new Date(),
  turnId: string = generateUuid(),
): [ChatHistoryMessage, ChatHistoryMessage] {
  const userTimeMs = now.getTime();
  const userIso = new Date(userTimeMs).toISOString();
  const geminiIso = new Date(userTimeMs + 1).toISOString();
  const cleanSubject = subjectName?.trim() ? subjectName.trim() : undefined;

  const userMsg: ChatHistoryMessage = {
    id: generateUuid(),
    experience_key: experienceKey,
    turn_id: turnId,
    role: 'user',
    mode,
    content: clampContent(question),
    created_at: userIso,
    ...(cleanSubject ? { subject_name: cleanSubject } : {}),
  };

  const geminiMsg: ChatHistoryMessage = {
    id: generateUuid(),
    experience_key: experienceKey,
    turn_id: turnId,
    role: 'gemini',
    mode,
    content: clampContent(answer),
    created_at: geminiIso,
    ...(cleanSubject ? { subject_name: cleanSubject } : {}),
  };

  return [userMsg, geminiMsg];
}

/**
 * Groups flat message records into chronological Q&A pairs, dropping any orphaned half-pairs.
 */
export function groupIntoPairs(messages: readonly ChatHistoryMessage[]): ChatHistoryPair[] {
  const byTurn = new Map<string, { user?: ChatHistoryMessage; gemini?: ChatHistoryMessage }>();

  for (const msg of messages) {
    if (
      !msg ||
      typeof msg.turn_id !== 'string' ||
      !msg.turn_id ||
      typeof msg.content !== 'string' ||
      typeof msg.created_at !== 'string'
    ) {
      continue;
    }
    let bucket = byTurn.get(msg.turn_id);
    if (!bucket) {
      bucket = {};
      byTurn.set(msg.turn_id, bucket);
    }
    if (msg.role === 'user') {
      if (!bucket.user || msg.created_at < bucket.user.created_at) {
        bucket.user = msg;
      }
    } else if (msg.role === 'gemini') {
      if (!bucket.gemini || msg.created_at >= bucket.gemini.created_at) {
        bucket.gemini = msg;
      }
    }
  }

  const pairs: ChatHistoryPair[] = [];
  for (const [turnId, bucket] of byTurn.entries()) {
    if (!bucket.user || !bucket.gemini) continue;
    pairs.push({
      turnId,
      experienceKey: bucket.user.experience_key,
      mode: bucket.user.mode,
      subjectName: bucket.user.subject_name ?? bucket.gemini.subject_name,
      question: bucket.user,
      answer: bucket.gemini,
      createdAt: bucket.user.created_at,
    });
  }

  pairs.sort((a, b) => {
    if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? -1 : 1;
    return a.turnId < b.turnId ? -1 : a.turnId > b.turnId ? 1 : 0;
  });

  return pairs;
}

/**
 * Returns the `turn_id`s of the oldest pairs that exceed `cap`.
 */
export function pairsToDrop(
  pairs: readonly Pick<ChatHistoryPair, 'turnId' | 'createdAt'>[],
  cap: number = CHAT_HISTORY_PAIR_CAP,
): string[] {
  if (cap <= 0) return pairs.map((p) => p.turnId);
  if (pairs.length <= cap) return [];
  const sorted = [...pairs].sort((a, b) => {
    if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? -1 : 1;
    return a.turnId < b.turnId ? -1 : a.turnId > b.turnId ? 1 : 0;
  });
  const excess = sorted.length - cap;
  return sorted.slice(0, excess).map((p) => p.turnId);
}

/**
 * Selects a bounded, newest-last slice of whole Q&A pairs for Gemini context.
 */
export function recentTurnsForContext(
  messages: readonly ChatHistoryMessage[],
  maxTurns: number = RECENT_TURNS_MAX_ITEMS,
  maxTotalChars: number = RECENT_TURNS_MAX_TOTAL_CHARS,
  maxItemChars: number = RECENT_TURNS_MAX_ITEM_CHARS,
): RecentChatTurn[] {
  const maxPairs = Math.floor(maxTurns / 2);
  if (maxPairs <= 0 || maxTotalChars <= 0 || maxItemChars <= 0) return [];

  const pairs = groupIntoPairs(messages);
  if (pairs.length === 0) return [];

  const selected: RecentChatTurn[][] = [];
  let totalChars = 0;

  for (let i = pairs.length - 1; i >= 0 && selected.length < maxPairs; i--) {
    const pair = pairs[i];
    const qText = clampContent(pair.question.content, maxItemChars);
    const aText = clampContent(pair.answer.content, maxItemChars);
    if (!qText || !aText) continue;

    const pairCost = qText.length + aText.length;
    if (totalChars + pairCost > maxTotalChars) break;

    totalChars += pairCost;
    selected.push([
      { role: 'user', text: qText },
      { role: 'gemini', text: aText },
    ]);
  }

  selected.reverse();
  return selected.flat();
}
