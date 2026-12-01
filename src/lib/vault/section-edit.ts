// Pure ordered-tree edit ops for the sections admin. Every op returns a NEW
// SiteConfig (no mutation) so the editor island can keep undo-friendly state.
import type { SiteConfig, Section, SiteItem } from './sections.ts';

function clone(config: SiteConfig): SiteConfig {
  return JSON.parse(JSON.stringify(config)) as SiteConfig;
}

function slugifyId(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'section';
}

function uniqueId(base: string, taken: Set<string>): string {
  let id = base;
  let n = 2;
  while (taken.has(id)) id = `${base}-${n++}`;
  return id;
}

function swap<T>(arr: T[], i: number, j: number): T[] {
  if (i < 0 || j < 0 || i >= arr.length || j >= arr.length) return arr;
  const next = arr.slice();
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

export function createSection(config: SiteConfig, title: string): SiteConfig {
  const next = clone(config);
  const id = uniqueId(slugifyId(title), new Set(next.sections.map((s) => s.id)));
  next.sections.push({ id, title, children: [] });
  return next;
}

export function renameSection(config: SiteConfig, id: string, title: string): SiteConfig {
  const next = clone(config);
  const sec = next.sections.find((s) => s.id === id);
  if (sec) sec.title = title;
  return next;
}

export function removeSection(config: SiteConfig, id: string): SiteConfig {
  const next = clone(config);
  next.sections = next.sections.filter((s) => s.id !== id);
  return next;
}

export function assignItem(
  config: SiteConfig,
  sectionId: string,
  path: string,
  type: 'folder' | 'note',
): SiteConfig {
  const next = clone(config);
  const sec = next.sections.find((s) => s.id === sectionId);
  if (sec && !sec.children.some((c) => c.path === path)) {
    const item: SiteItem = type === 'folder' ? { type, path, children: [] } : { type, path };
    sec.children.push(item);
  }
  return next;
}

export function unassignItem(config: SiteConfig, sectionId: string, path: string): SiteConfig {
  const next = clone(config);
  const sec = next.sections.find((s) => s.id === sectionId);
  if (sec) sec.children = sec.children.filter((c) => c.path !== path);
  return next;
}

export function moveSectionUp(config: SiteConfig, id: string): SiteConfig {
  const next = clone(config);
  const i = next.sections.findIndex((s) => s.id === id);
  next.sections = swap(next.sections, i, i - 1) as Section[];
  return next;
}

export function moveSectionDown(config: SiteConfig, id: string): SiteConfig {
  const next = clone(config);
  const i = next.sections.findIndex((s) => s.id === id);
  next.sections = swap(next.sections, i, i + 1) as Section[];
  return next;
}

export function moveItemUp(config: SiteConfig, sectionId: string, index: number): SiteConfig {
  const next = clone(config);
  const sec = next.sections.find((s) => s.id === sectionId);
  if (sec) sec.children = swap(sec.children, index, index - 1);
  return next;
}

export function moveItemDown(config: SiteConfig, sectionId: string, index: number): SiteConfig {
  const next = clone(config);
  const sec = next.sections.find((s) => s.id === sectionId);
  if (sec) sec.children = swap(sec.children, index, index + 1);
  return next;
}
