import type { CertManifest } from './notes.ts';
import type { Card } from './flashcards.ts';
import type { Quiz } from './mcq.ts';
import { noteToRoute, slugify } from './notes.ts';

export interface HubLaunchRoutes {
  flashcards: string;
  quizzes: string;
  exam: string;
}

export interface HubCountsInput {
  flashcards: number | Record<string, readonly Card[]>;
  quizzes: number | Record<string, Quiz>;
  exams: number;
}

export interface HubData {
  progress: { done: number; total: number; pct: number };
  modules: { code: string; title: string; href: string; hasNotes: boolean }[];
  launch: {
    flashcards: number;
    quizzes: number;
    exams: number;
    routes: HubLaunchRoutes;
  };
}

function countFlashcards(flashcards: HubCountsInput['flashcards']): number {
  if (typeof flashcards === 'number') return flashcards;
  return Object.values(flashcards).reduce((sum, cards) => sum + cards.length, 0);
}

function countQuizzes(quizzes: HubCountsInput['quizzes']): number {
  if (typeof quizzes === 'number') return quizzes;
  return Object.keys(quizzes).length;
}

export function buildHubData(
  cert: CertManifest,
  notes: { slug: string }[],
  counts: HubCountsInput,
): HubData {
  const have = new Set(notes.map((n) => n.slug));
  const modules = cert.modules.map((m) => {
    const slug = m.slug ?? slugify(`${m.code} ${m.title}`);
    return {
      code: m.code,
      title: m.title,
      href: noteToRoute(cert.id, slug),
      hasNotes: have.has(slug),
    };
  });
  const done = modules.filter((m) => m.hasNotes).length;
  const total = modules.length;
  return {
    progress: { done, total, pct: total ? Math.round((done / total) * 100) : 0 },
    modules,
    launch: {
      flashcards: countFlashcards(counts.flashcards),
      quizzes: countQuizzes(counts.quizzes),
      exams: counts.exams,
      routes: {
        flashcards: `/certs/${cert.id}/flashcards`,
        quizzes: `/certs/${cert.id}/quizzes`,
        exam: `/certs/${cert.id}/exam`,
      },
    },
  };
}
