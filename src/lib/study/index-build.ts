import type { Card } from './deck.ts';
import { sectionsFromNote } from './sections.ts';

export interface StudyModule {
  id: string;
  code: string;
  title: string;
  day: number;
  noteRoute: string;
  sections: StudySectionEntry[];
  exam?: { slug: string };
  recall?: { slug: string };
  misses?: boolean;
}

export interface StudySectionEntry {
  id: string;
  title: string;
  deck: { count: number; cardIds: string[] };
  quiz: { count: number; questions: StudyQuizQuestion[] };
}

export interface StudyQuizQuestion {
  question: string;
  choices: string[];
  correctIndex: number;
}

export interface StudyIndex {
  version: 1;
  cert: string;
  decks: Record<string, Card[]>;
  modules: StudyModule[];
}

export interface BuildModuleInput {
  published: boolean;
  id: string;
  code: string;
  title: string;
  day: number;
  noteRoute: string;
  noteMarkdown: string;
  cards: Card[];
  quizCounts: Record<string, number | { count: number; questions: StudyQuizQuestion[] }>;
  exam?: { slug: string };
  recall?: { slug: string };
  misses?: boolean;
}

export interface BuildInput {
  cert: string;
  modules: BuildModuleInput[];
}

export function buildStudyIndex(input: BuildInput): StudyIndex {
  const decks: Record<string, Card[]> = {};
  for (const module of input.modules) {
    if (!module.published) continue;
    for (const card of module.cards) (decks[`${module.id}/${card.section}`] ??= []).push(card);
  }
  return {
    version: 1,
    cert: input.cert,
    decks,
    modules: input.modules.filter((module) => module.published).map((module) => {
      const cardsBySection = new Map<string, Card[]>();
      for (const card of module.cards) {
        const cards = cardsBySection.get(card.section) ?? [];
        cards.push(card);
        cardsBySection.set(card.section, cards);
      }
      return {
        id: module.id,
        code: module.code,
        title: module.title,
        day: module.day,
        noteRoute: module.noteRoute,
        sections: sectionsFromNote(module.noteMarkdown)
          .sort((a, b) => a.index - b.index)
          .map((section) => {
            const cards = cardsBySection.get(section.id) ?? [];
            const quiz = module.quizCounts[section.id] ?? 0;
            return {
              id: section.id,
              title: section.title,
              deck: { count: cards.length, cardIds: cards.map((card) => card.cardId) },
              quiz: typeof quiz === 'number' ? { count: quiz, questions: [] } : quiz,
            };
          }),
        ...(module.exam ? { exam: module.exam } : {}),
        ...(module.recall ? { recall: module.recall } : {}),
        ...(module.misses === undefined ? {} : { misses: module.misses }),
      };
    }),
  };
}
