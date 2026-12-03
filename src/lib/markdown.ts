import { createMarkdownProcessor } from '@astrojs/markdown-remark';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import remarkCallouts from './remark-callouts.ts';
import rehypeResponsiveTables from './rehype-tables.ts';
import remarkWikilinks from './remark-wikilinks.ts';
import remarkStripEmoji from './remark-strip-emoji.ts';
import remarkMermaid from './remark-mermaid.ts';
import { slugify } from './notes.ts';
import { vaultNoteSlug } from './vault/route.ts';
import { readdirSync } from 'node:fs';

function buildWikilinkIndex() {
  const base = 'src/content/certs';
  const index = new Map<string, string>();
  let certs: string[] = [];
  try { certs = readdirSync(base, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name); } catch {}
  for (const cert of certs) {
    const walk = (dir: string) => {
      let entries: ReturnType<typeof readdirSync> = [];
      try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return; }
      for (const entry of entries) {
        const file = `${dir}/${entry.name}`;
        if (entry.isDirectory()) walk(file);
        else if (entry.name.endsWith('.md')) index.set(slugify(entry.name), `/certs/${cert}/${slugify(entry.name)}`);
      }
    };
    walk(`${base}/${cert}`);
  }
  const vaultBase = 'src/content/vault';
  const walkVault = (dir: string, relative: string) => {
    let entries: ReturnType<typeof readdirSync> = [];
    try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const entry of entries) {
      const childRelative = relative ? `${relative}/${entry.name}` : entry.name;
      if (entry.isDirectory()) walkVault(`${dir}/${entry.name}`, childRelative);
      else if (entry.name.endsWith('.md')) {
        const key = slugify(entry.name);
        if (!index.has(key)) index.set(key, `/vault/${vaultNoteSlug(childRelative)}`);
      }
    }
  };
  walkVault(vaultBase, '');
  return index;
}

const wikilinkIndex = buildWikilinkIndex();

export const markdownOptions = {
  remarkPlugins: [remarkMermaid, remarkMath, remarkStripEmoji, [remarkWikilinks, { index: wikilinkIndex }], remarkCallouts],
  rehypePlugins: [rehypeKatex, rehypeResponsiveTables],
  shikiConfig: { themes: { light: 'github-light', dark: 'github-dark' } },
};

const processor = createMarkdownProcessor(markdownOptions);

/** Renders ad-hoc Markdown with the same pipeline configured for content notes. */
export async function renderMarkdown(markdown: string): Promise<string> {
  const { code } = await (await processor).render(markdown);
  return code;
}
