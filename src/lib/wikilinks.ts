import { slugify } from './notes';

const wikilinkPattern = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g;

export function resolveWikilinks(markdown: string, index: Map<string, string>): string {
  return markdown.replace(wikilinkPattern, (_match, target: string, alias?: string) => {
    const label = alias ?? target;
    const route = index.get(slugify(target));

    return route ? `[${label}](${route})` : `<span class="broken-link">${label}</span>`;
  });
}

export function buildBacklinkIndex(notes: { slug: string; markdown: string }[]): Map<string, string[]> {
  const backlinks = new Map<string, string[]>();

  for (const note of notes) {
    const linkedSlugs = new Set<string>();

    for (const match of note.markdown.matchAll(wikilinkPattern)) {
      const targetSlug = slugify(match[1]);
      if (targetSlug !== note.slug) linkedSlugs.add(targetSlug);
    }

    for (const targetSlug of linkedSlugs) {
      const sources = backlinks.get(targetSlug) ?? [];
      sources.push(note.slug);
      backlinks.set(targetSlug, sources);
    }
  }

  return backlinks;
}
