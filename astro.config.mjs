// @ts-check
import { defineConfig, passthroughImageService } from 'astro/config';
import vercel from '@astrojs/vercel';
import sitemap from '@astrojs/sitemap';
import react from '@astrojs/react';
import { markdownOptions } from './src/lib/markdown.ts';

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
  markdown: markdownOptions,
  // site is set in Task 9 once the Vercel URL exists
});
