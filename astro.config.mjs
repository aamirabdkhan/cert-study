// @ts-check
import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';

// https://astro.build/config
export default defineConfig({
  output: 'static',
  adapter: vercel({ webAnalytics: { enabled: true } }),
  // site is set in Task 9 once the Vercel URL exists
});
