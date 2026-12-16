import {
  buildPair,
  CHAT_HISTORY_DB_NAME,
  CHAT_HISTORY_DB_VERSION,
  CHAT_HISTORY_PAIR_CAP,
  CHAT_HISTORY_STORE_NAME,
  groupIntoPairs,
  pairsToDrop,
  type ChatHistoryMessage,
  type ChatHistoryMode,
  type ChatHistoryPair,
} from './chatHistory.js';

export interface SaveChatPairParams {
  experienceKey: string;
  question: string;
  answer: string;
  mode: ChatHistoryMode;
  subjectName?: string;
  turnId?: string;
}

/**
 * Browser-local per-experience chat history store backed by IndexedDB,
 * with a silent in-memory fallback when IndexedDB is unavailable or blocked.
 */
export class ChatHistoryStore {
  private dbPromise: Promise<IDBDatabase | null> | null = null;
  private memoryMessages = new Map<string, ChatHistoryMessage>();
  private useMemoryFallback = false;
  private persistenceRequested = false;

  private async getDb(): Promise<IDBDatabase | null> {
    if (this.useMemoryFallback) return null;
    try {
      if (typeof indexedDB === 'undefined') {
        this.useMemoryFallback = true;
        return null;
      }
    } catch {
      this.useMemoryFallback = true;
      return null;
    }
    if (!this.dbPromise) {
      this.dbPromise = new Promise<IDBDatabase | null>((resolve) => {
        try {
          const req = indexedDB.open(CHAT_HISTORY_DB_NAME, CHAT_HISTORY_DB_VERSION);
          req.onupgradeneeded = () => {
            const db = req.result;
            const store = db.objectStoreNames.contains(CHAT_HISTORY_STORE_NAME)
              ? req.transaction!.objectStore(CHAT_HISTORY_STORE_NAME)
              : db.createObjectStore(CHAT_HISTORY_STORE_NAME, { keyPath: 'id' });
            if (!store.indexNames.contains('by_experience_created')) {
              store.createIndex('by_experience_created', ['experience_key', 'created_at'], {
                unique: false,
              });
            }
            if (!store.indexNames.contains('by_turn')) {
              store.createIndex('by_turn', 'turn_id', { unique: false });
            }
          };
          req.onsuccess = () => {
            const db = req.result;
            db.onversionchange = () => {
              db.close();
              this.dbPromise = null;
            };
            resolve(db);
          };
          req.onerror = () => {
            this.useMemoryFallback = true;
            resolve(null);
          };
          req.onblocked = () => {
            this.useMemoryFallback = true;
            resolve(null);
          };
        } catch {
          this.useMemoryFallback = true;
          resolve(null);
        }
      });
    }
    return this.dbPromise;
  }

  public requestPersistence(): void {
    if (this.persistenceRequested) return;
    this.persistenceRequested = true;
    try {
      if (
        typeof navigator !== 'undefined' &&
        navigator.storage &&
        typeof navigator.storage.persist === 'function'
      ) {
        void navigator.storage.persist().catch(() => {
          // Ignore persistence denial
        });
      }
    } catch {
      // Ignore storage API errors
    }
  }

  public async load(experienceKey: string): Promise<ChatHistoryPair[]> {
    const messages = await this.loadMessages(experienceKey);
    return groupIntoPairs(messages);
  }

  public async loadMessages(experienceKey: string): Promise<ChatHistoryMessage[]> {
    if (!experienceKey) return [];
    const db = await this.getDb();
    if (!db) {
      return [...this.memoryMessages.values()].filter((m) => m.experience_key === experienceKey);
    }

    return new Promise<ChatHistoryMessage[]>((resolve) => {
      try {
        const tx = db.transaction(CHAT_HISTORY_STORE_NAME, 'readonly');
        const store = tx.objectStore(CHAT_HISTORY_STORE_NAME);
        const index = store.index('by_experience_created');
        const range = IDBKeyRange.bound([experienceKey, ''], [experienceKey, '\uffff']);
        const req = index.getAll(range);
        req.onsuccess = () => {
          resolve(Array.isArray(req.result) ? (req.result as ChatHistoryMessage[]) : []);
        };
        req.onerror = () => resolve([]);
      } catch {
        this.useMemoryFallback = true;
        resolve([...this.memoryMessages.values()].filter((m) => m.experience_key === experienceKey));
      }
    });
  }

  public async savePair(params: SaveChatPairParams): Promise<ChatHistoryPair | null> {
    const cleanQ = params.question.trim();
    const cleanA = params.answer.trim();
    if (!params.experienceKey || !cleanQ || !cleanA) return null;

    this.requestPersistence();
    const [userMsg, geminiMsg] = buildPair(
      params.experienceKey,
      cleanQ,
      cleanA,
      params.mode,
      params.subjectName,
      new Date(),
      params.turnId,
    );

    const db = await this.getDb();
    if (!db) {
      this.savePairInMemory(userMsg, geminiMsg);
      return {
        turnId: userMsg.turn_id,
        experienceKey: userMsg.experience_key,
        mode: userMsg.mode,
        subjectName: userMsg.subject_name,
        question: userMsg,
        answer: geminiMsg,
        createdAt: userMsg.created_at,
      };
    }

    return new Promise<ChatHistoryPair | null>((resolve) => {
      try {
        const tx = db.transaction(CHAT_HISTORY_STORE_NAME, 'readwrite');
        const store = tx.objectStore(CHAT_HISTORY_STORE_NAME);
        const expIndex = store.index('by_experience_created');
        const turnIndex = store.index('by_turn');

        const existingTurnReq = turnIndex.getAllKeys(IDBKeyRange.only(userMsg.turn_id));
        existingTurnReq.onsuccess = () => {
          const keys = existingTurnReq.result ?? [];
          for (const key of keys) {
            store.delete(key);
          }

          store.put(userMsg);
          store.put(geminiMsg);

          const range = IDBKeyRange.bound(
            [params.experienceKey, ''],
            [params.experienceKey, '\uffff'],
          );
          const allReq = expIndex.getAll(range);
          allReq.onsuccess = () => {
            const allMsgs = (allReq.result as ChatHistoryMessage[]) ?? [];
            const pairs = groupIntoPairs(allMsgs);
            const dropTurnIds = new Set(pairsToDrop(pairs, CHAT_HISTORY_PAIR_CAP));
            if (dropTurnIds.size > 0) {
              for (const m of allMsgs) {
                if (dropTurnIds.has(m.turn_id)) {
                  store.delete(m.id);
                }
              }
            }
          };
        };

        tx.oncomplete = () => {
          resolve({
            turnId: userMsg.turn_id,
            experienceKey: userMsg.experience_key,
            mode: userMsg.mode,
            subjectName: userMsg.subject_name,
            question: userMsg,
            answer: geminiMsg,
            createdAt: userMsg.created_at,
          });
        };
        tx.onerror = () => {
          this.useMemoryFallback = true;
          this.savePairInMemory(userMsg, geminiMsg);
          resolve(null);
        };
        tx.onabort = () => resolve(null);
      } catch {
        this.useMemoryFallback = true;
        this.savePairInMemory(userMsg, geminiMsg);
        resolve(null);
      }
    });
  }

  private savePairInMemory(userMsg: ChatHistoryMessage, geminiMsg: ChatHistoryMessage): void {
    for (const [id, msg] of this.memoryMessages.entries()) {
      if (msg.turn_id === userMsg.turn_id) {
        this.memoryMessages.delete(id);
      }
    }
    this.memoryMessages.set(userMsg.id, userMsg);
    this.memoryMessages.set(geminiMsg.id, geminiMsg);

    const expMsgs = [...this.memoryMessages.values()].filter(
      (m) => m.experience_key === userMsg.experience_key,
    );
    const dropTurnIds = new Set(pairsToDrop(groupIntoPairs(expMsgs), CHAT_HISTORY_PAIR_CAP));
    if (dropTurnIds.size > 0) {
      for (const [id, msg] of this.memoryMessages.entries()) {
        if (dropTurnIds.has(msg.turn_id)) {
          this.memoryMessages.delete(id);
        }
      }
    }
  }

  public async deletePair(turnId: string): Promise<void> {
    if (!turnId) return;
    for (const [id, msg] of this.memoryMessages.entries()) {
      if (msg.turn_id === turnId) {
        this.memoryMessages.delete(id);
      }
    }
    const db = await this.getDb();
    if (!db) return;

    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(CHAT_HISTORY_STORE_NAME, 'readwrite');
        const store = tx.objectStore(CHAT_HISTORY_STORE_NAME);
        const turnIndex = store.index('by_turn');
        const req = turnIndex.getAllKeys(IDBKeyRange.only(turnId));
        req.onsuccess = () => {
          for (const key of req.result ?? []) {
            store.delete(key);
          }
        };
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
        tx.onabort = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  public async clearExperience(experienceKey: string): Promise<void> {
    if (!experienceKey) return;
    for (const [id, msg] of this.memoryMessages.entries()) {
      if (msg.experience_key === experienceKey) {
        this.memoryMessages.delete(id);
      }
    }
    const db = await this.getDb();
    if (!db) return;

    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(CHAT_HISTORY_STORE_NAME, 'readwrite');
        const store = tx.objectStore(CHAT_HISTORY_STORE_NAME);
        const expIndex = store.index('by_experience_created');
        const range = IDBKeyRange.bound([experienceKey, ''], [experienceKey, '\uffff']);
        const req = expIndex.getAllKeys(range);
        req.onsuccess = () => {
          for (const key of req.result ?? []) {
            store.delete(key);
          }
        };
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
        tx.onabort = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  public async clearAll(): Promise<void> {
    this.memoryMessages.clear();
    const db = await this.getDb();
    if (!db) return;

    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(CHAT_HISTORY_STORE_NAME, 'readwrite');
        tx.objectStore(CHAT_HISTORY_STORE_NAME).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
        tx.onabort = () => resolve();
      } catch {
        resolve();
      }
    });
  }
}
