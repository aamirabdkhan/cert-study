import { buildBacklinkIndex } from './wikilinks.ts';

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
