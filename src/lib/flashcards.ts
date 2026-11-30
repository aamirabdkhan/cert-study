import { slugify } from './notes.ts';

export interface Card {
  front: string;
  back: string;
}

const deckFiles = import.meta.env
  ? import.meta.glob<string>('../content/certs/*/decks/*.tsv', {
      eager: true,
      query: '?raw',
      import: 'default',
    })
  : {};

export function parseTsvDeck(tsv: string): Card[] {
  return tsv.split(/\r?\n/).flatMap((line) => {
    const [front, back] = line.split('\t').map((part) => part.trim());
    return front && back ? [{ front, back }] : [];
  });
}

export function loadDecks(certId: string): Record<string, Card[]> {
  const decks: Record<string, Card[]> = {};

  for (const [path, tsv] of Object.entries(deckFiles)) {
    const match = path.match(/\/certs\/([^/]+)\/decks\/([^/]+)\.tsv$/);
    if (match?.[1] === certId) decks[slugify(match[2])] = parseTsvDeck(tsv);
  }

  return decks;
}

export function selectDeck(decks: Record<string, Card[]>, deck: string): Card[] {
  return decks[slugify(deck)] ?? [];
}
