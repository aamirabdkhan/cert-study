import type { CertManifest } from './notes.ts';
import type { Card } from './flashcards.ts';
import type { Quiz } from './mcq.ts';
import type { ExamDef } from './exams.ts';
import type { RecallSheet } from './recall.ts';
import type { MissCard } from './misslog.ts';
import { noteToRoute, slugify } from './notes.ts';

export interface HubLaunchRoutes {
  flashcards: string;
  quizzes: string;
  exam: string;
  recall: string;
  misses: string;
}

export interface HubCountsInput {
  flashcards: number | Record<string, readonly Card[]>;
  quizzes: number | Record<string, Quiz>;
  exams: number | readonly ExamDef[];
  recall?: number | readonly RecallSheet[];
  misses?: number | readonly MissCard[];
}

export interface HubData {
  progress: { done: number; total: number; pct: number };
  modules: { code: string; title: string; href: string; hasNotes: boolean }[];
  launch: {
    flashcards: number;
    quizzes: number;
    exams: number;
    examQuestions: number | null;
    recall: number;
    misses: number;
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

function countArray(value: number | readonly unknown[] | undefined): number {
  if (value === undefined) return 0;
  return typeof value === 'number' ? value : value.length;
}

function countExamQuestions(exams: HubCountsInput['exams']): number | null {
  if (typeof exams === 'number' || exams.length === 0) return null;
  const counts = new Set(exams.map((exam) => exam.questions.length).filter((n) => n > 0));
  return counts.size === 1 ? [...counts][0] : null;
}

function countRecall(recall: HubCountsInput['recall']): number {
  if (recall === undefined) return 0;
  if (typeof recall === 'number') return recall;
  return recall.reduce((sum, sheet) => sum + sheet.prompts.length, 0);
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
      exams: countArray(counts.exams),
      examQuestions: countExamQuestions(counts.exams),
      recall: countRecall(counts.recall),
      misses: countArray(counts.misses),
      routes: {
        flashcards: `/certs/${cert.id}/flashcards`,
        quizzes: `/certs/${cert.id}/quizzes`,
        exam: `/certs/${cert.id}/exam`,
        recall: `/certs/${cert.id}/recall`,
        misses: `/certs/${cert.id}/misses`,
      },
    },
  };
}
