import type { SrsState } from './schedule.ts';
import { dueCount } from './store.ts';

export interface DueDeckIndex { decks: Record<string, { cardId: string }[]>; }
export interface ModuleDueCounts { total: number; sections: Record<string, number>; }

export function dueCountsByModule(index: DueDeckIndex, all: Record<string, SrsState>, now: number): Record<string, ModuleDueCounts> {
  const result: Record<string, ModuleDueCounts> = {};
  for (const [key, cards] of Object.entries(index.decks)) {
    const [moduleId, sectionId] = key.split('/');
    if (!moduleId || !sectionId) continue;
    const count = dueCount(all, cards.map((card) => card.cardId), now);
    const module = result[moduleId] ?? { total: 0, sections: {} };
    module.total += count;
    module.sections[sectionId] = count;
    result[moduleId] = module;
  }
  return result;
}
