// Site structure (sections) — schema + resolution against published notes.
// site.json gates placement/order; the manifest gates visibility. A note shows
// only if published AND (assigned to a section or caught by the default bucket).

export interface SiteItem {
  type: 'folder' | 'note';
  path: string;
  children?: SiteItem[];
}
export interface Section {
  id: string;
  title: string;
  children: SiteItem[];
}
export interface SiteConfig {
  version: 1;
  sections: Section[];
}

export interface ResolvedSection {
  id: string;
  title: string;
  notes: { path: string; title: string }[];
}

const DEFAULT: SiteConfig = { version: 1, sections: [] };

function noteTitle(path: string): string {
  return path
    .split('/')
    .pop()!
    .replace(/\.md$/i, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function loadSiteConfig(json: unknown): SiteConfig {
  if (json === undefined || json === null) return { ...DEFAULT };
  if (typeof json !== 'object') throw new Error('site.json: not an object');
  const obj = json as Record<string, unknown>;
  const sections = (obj.sections ?? []) as unknown;
  if (!Array.isArray(sections)) throw new Error('site.json: sections must be an array');
  const taken = new Set<string>();
  const out: Section[] = sections.map((s) => {
    const sec = s as Record<string, unknown>;
    if (typeof sec.title !== 'string' || sec.title.length === 0) {
      throw new Error('site.json: every section needs a title');
    }
    const base = typeof sec.id === 'string' && sec.id ? sec.id : slugifyId(sec.title);
    let id = base;
    let n = 2;
    while (taken.has(id)) id = `${base}-${n++}`; // keep /s/<id> paths unique
    taken.add(id);
    return { id, title: sec.title, children: normChildren(sec.children) };
  });
  return { version: 1, sections: out };
}

function normChildren(children: unknown): SiteItem[] {
  if (!Array.isArray(children)) return [];
  return children.map((c) => {
    const item = c as Record<string, unknown>;
    const type = item.type === 'folder' ? 'folder' : 'note';
    const path = String(item.path ?? '');
    return type === 'folder'
      ? { type, path, children: normChildren(item.children) }
      : { type, path };
  });
}

function slugifyId(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'section';
}

// Collect, in order, the published paths an item resolves to. A note → itself
// if published. A folder → its explicitly-ordered published children first,
// then any remaining published descendants (alpha), de-duplicated.
function itemPaths(item: SiteItem, publishedSet: Set<string>, all: string[]): string[] {
  if (item.type === 'note') return publishedSet.has(item.path) ? [item.path] : [];
  const seen = new Set<string>();
  const ordered: string[] = [];
  for (const child of item.children ?? []) {
    for (const p of itemPaths(child, publishedSet, all)) {
      if (!seen.has(p)) { seen.add(p); ordered.push(p); }
    }
  }
  const prefix = item.path.endsWith('/') ? item.path : item.path + '/';
  for (const p of all) {
    if ((p === item.path || p.startsWith(prefix)) && publishedSet.has(p) && !seen.has(p)) {
      seen.add(p); ordered.push(p);
    }
  }
  return ordered;
}

export function resolveSections(config: SiteConfig, publishedPaths: string[]): ResolvedSection[] {
  const publishedSet = new Set(publishedPaths);
  const all = [...publishedPaths].sort();
  const placed = new Set<string>();
  const sections: ResolvedSection[] = [];

  for (const section of config.sections) {
    const paths: string[] = [];
    const seen = new Set<string>();
    for (const item of section.children) {
      for (const p of itemPaths(item, publishedSet, all)) {
        if (!seen.has(p) && !placed.has(p)) { seen.add(p); placed.add(p); paths.push(p); }
      }
    }
    sections.push({ id: section.id, title: section.title, notes: paths.map((p) => ({ path: p, title: noteTitle(p) })) });
  }

  const loose = all.filter((p) => !placed.has(p));
  if (loose.length) {
    sections.push({ id: 'notes', title: 'Notes', notes: loose.map((p) => ({ path: p, title: noteTitle(p) })) });
  }
  return sections;
}
