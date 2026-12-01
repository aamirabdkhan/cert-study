import type { SrsState } from './schedule.ts';

export interface SrsBackend {
  getAll(): Record<string, SrsState>;
  set(cardId: string, state: SrsState): void;
}

const KEY = 'cert-srs:v1';

export function localStorageBackend(): SrsBackend {
  let memory: Record<string, SrsState> = {};
  let storage: Storage | undefined;
  try {
    storage = globalThis.localStorage;
    const raw = storage.getItem(KEY);
    if (raw) memory = JSON.parse(raw) as Record<string, SrsState>;
  } catch {
    storage = undefined;
  }

  return {
    getAll: () => ({ ...memory }),
    set(cardId, state) {
      memory = { ...memory, [cardId]: state };
      try { storage?.setItem(KEY, JSON.stringify(memory)); } catch { storage = undefined; }
    },
  };
}

export function dueCount(all: Record<string, SrsState>, cardIds: string[], now: number): number {
  return [...new Set(cardIds)].reduce((count, cardId) => count + (all[cardId]?.due <= now ? 1 : 0), 0);
}
