// @ts-check
import { defineConfig, passthroughImageService } from 'astro/config';
import vercel from '@astrojs/vercel';
import sitemap from '@astrojs/sitemap';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import remarkCallouts from './src/lib/remark-callouts.ts';
import rehypeResponsiveTables from './src/lib/rehype-tables.ts';

// https://astro.build/config
export default defineConfig({
  output: 'static',
  adapter: vercel({ webAnalytics: { enabled: true } }),
  integrations: [sitemap()],
  image: { service: passthroughImageService() },
  markdown: {
    remarkPlugins: [remarkMath, remarkCallouts],
    rehypePlugins: [rehypeKatex, rehypeResponsiveTables],
    shikiConfig: { themes: { light: 'github-light', dark: 'github-dark' } },
  },
  // site is set in Task 9 once the Vercel URL exists
});
