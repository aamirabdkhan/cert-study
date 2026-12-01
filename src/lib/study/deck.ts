// Parse Obsidian "H# Anki.tsv" decks (tab-separated front<TAB>back) into cards.
// cardId is a stable content hash so the same card keeps its SRS state across builds.
import { createHash } from 'node:crypto';

export interface Card {
  cardId: string;
  module: string;
  section: string;
  front: string;
  back: string;
  tier?: 'CORE' | 'SKIM';
  topic?: string;
}

export function cardId(module: string, section: string, front: string): string {
  return createHash('sha256').update(`${module}\u0000${section}\u0000${front}`).digest('hex').slice(0, 16);
}

export function parseAnkiTsv(tsv: string, module: string, section: string): Card[] {
  return tsv.split(/\r?\n/).flatMap((line) => {
    const cols = line.split('\t');
    const front = (cols[0] ?? '').trim();
    const back = (cols[1] ?? '').trim();
    if (!front || !back) return [];
    return [{ cardId: cardId(module, section, front), module, section, front, back }];
  });
}
