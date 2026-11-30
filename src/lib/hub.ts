import type { CertManifest } from './notes.ts';
import { noteToRoute, slugify } from './notes.ts';

export interface HubData {
  progress: { done: number; total: number; pct: number };
  modules: { code: string; title: string; href: string; hasNotes: boolean }[];
  launch: { flashcards: number; quizzes: number; exams: number };
}

export function buildHubData(
  cert: CertManifest,
  notes: { slug: string }[],
  counts: { flashcards: number; quizzes: number; exams: number },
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
    launch: counts,
  };
}
