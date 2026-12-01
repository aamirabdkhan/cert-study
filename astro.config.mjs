// @ts-check
import { defineConfig, passthroughImageService } from 'astro/config';
import vercel from '@astrojs/vercel';
import sitemap from '@astrojs/sitemap';
import react from '@astrojs/react';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import remarkCallouts from './src/lib/remark-callouts.ts';
import rehypeResponsiveTables from './src/lib/rehype-tables.ts';
import remarkWikilinks from './src/lib/remark-wikilinks.ts';
import remarkStripEmoji from './src/lib/remark-strip-emoji.ts';
import remarkMermaid from './src/lib/remark-mermaid.ts';
import { slugify } from './src/lib/notes.ts';
import { vaultNoteSlug } from './src/lib/vault/route.ts';
import { readdirSync } from 'node:fs';

// Build a slug -> route index so wikilinks resolve at compile time.
function buildWikilinkIndex() {
  const base = 'src/content/certs';
  const index = new Map();
  let certs = [];
  try { certs = readdirSync(base, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name); } catch {}
  for (const cert of certs) {
    const walk = (dir) => {
      let entries = [];
      try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return; }
      for (const e of entries) {
        const p = `${dir}/${e.name}`;
        if (e.isDirectory()) walk(p);
        else if (e.name.endsWith('.md')) {
          const slug = slugify(e.name);
          index.set(slug, `/certs/${cert}/${slug}`);
        }
      }
    };
    walk(`${base}/${cert}`);
  }
  // Vault notes: key by basename slug -> their nested /vault route, so
  // published note-to-note wikilinks (e.g. quiz links) resolve. Don't clobber
  // an existing cert entry of the same basename.
  const vaultBase = 'src/content/vault';
  const walkVault = (dir, rel) => {
    let entries = [];
    try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      const childRel = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) walkVault(`${dir}/${e.name}`, childRel);
      else if (e.name.endsWith('.md')) {
        const key = slugify(e.name);
        if (!index.has(key)) index.set(key, `/vault/${vaultNoteSlug(childRel)}`);
      }
    }
  };
  walkVault(vaultBase, '');
  return index;
}
const wikilinkIndex = buildWikilinkIndex();

// https://astro.build/config
export default defineConfig({
  site: process.env.SITE_URL || 'https://cert-study-plum.vercel.app',
  output: 'static',
  adapter: vercel({ webAnalytics: { enabled: true } }),
  integrations: [sitemap(), react()],
  image: { service: passthroughImageService() },
  redirects: {
    // Static output cannot materialize wildcard redirect params without paths.
    '/certs/ceh/flashcards': '/certs/ceh',
    '/certs/ceh/quizzes': '/certs/ceh',
    '/certs/ceh/flashcards/m01-introduction': '/certs/ceh/m01',
    '/certs/ceh/flashcards/m02-footprinting': '/certs/ceh/m02',
    '/certs/ceh/quizzes/m01-session-1-quiz': '/certs/ceh/m01',
    '/certs/ceh/quizzes/m02-session-1-quiz': '/certs/ceh/m02',
    '/certs/ceh/m01-introduction': '/certs/ceh/m01',
    '/certs/ceh/m01-session-1-quiz': '/certs/ceh/m01',
    '/certs/ceh/m02-footprinting': '/certs/ceh/m02',
  },
  markdown: {
    remarkPlugins: [remarkMermaid, remarkMath, remarkStripEmoji, [remarkWikilinks, { index: wikilinkIndex }], remarkCallouts],
    rehypePlugins: [rehypeKatex, rehypeResponsiveTables],
    shikiConfig: { themes: { light: 'github-light', dark: 'github-dark' } },
  },
  // site is set in Task 9 once the Vercel URL exists
});
