import { buildBacklinkIndex } from './wikilinks.ts';
import type { StudyIndex } from './study/index-build.ts';

export interface NoteEntry {
  slug: string;
  body: string;
  data: { title?: string; [k: string]: unknown };
}
export interface NotePageProps {
  entry: NoteEntry;
  backlinks: { slug: string; title: string }[];
}

export function notePageProps(slug: string, notes: NoteEntry[]): NotePageProps | null {
  const entry = notes.find((n) => n.slug === slug);
  if (!entry) return null;
  const index = buildBacklinkIndex(notes.map((n) => ({ slug: n.slug, markdown: n.body })));
  const bySlug = new Map(notes.map((n) => [n.slug, n]));
  const backlinks = (index.get(slug) ?? []).map((s) => ({
    slug: s,
    title: bySlug.get(s)?.data.title ?? s,
  }));
  return { entry, backlinks };
}

export function studyRunBackLink(noteRoute: string, index: Pick<StudyIndex, 'cert' | 'modules'>): { href: string; label: string } {
  const module = index.modules.find((entry) => entry.noteRoute === noteRoute);
  return module
    ? { href: `/certs/${index.cert}/${module.id}`, label: `Back to ${module.code} study run` }
    : { href: `/certs/${index.cert}/board`, label: `Back to ${index.cert.toUpperCase()} board` };
}
