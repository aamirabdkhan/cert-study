import { loadSiteConfig, resolveSections, type ResolvedSection } from './sections.ts';

// Build the resolved sections from the raw _site.json and the vault collection's
// published entry ids (ids are posix relpaths without the .md extension).
export function buildResolvedSections(siteJson: unknown, vaultEntryIds: string[]): ResolvedSection[] {
  const config = loadSiteConfig(siteJson);
  const published = vaultEntryIds.map((id) => `${id}.md`);
  return resolveSections(config, published);
}

export function buildSectionNav(sections: ResolvedSection[]): { title: string; href: string }[] {
  return sections.map((s) => ({ title: s.title, href: `/s/${s.id}` }));
}
