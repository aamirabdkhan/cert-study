import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const astroConfig = readFileSync(
  fileURLToPath(new URL('../../astro.config.mjs', import.meta.url)),
  'utf8',
);

const setupDoc = readFileSync(
  fileURLToPath(new URL('../../docs/P4-SETUP.md', import.meta.url)),
  'utf8',
);

test('astro.config.mjs enables Vercel Web Analytics on the adapter', () => {
  assert.match(
    astroConfig,
    /adapter:\s*vercel\(\s*\{\s*webAnalytics:\s*\{\s*enabled:\s*true\s*\}\s*\}\s*\)/,
    'expected vercel({ webAnalytics: { enabled: true } }) in astro.config.mjs',
  );
});

test('docs/P4-SETUP.md documents namespaced table, env vars, /admin redirect, and @vercel/analytics note', () => {
  assert.ok(setupDoc.includes('cert_study_published'), 'missing cert_study_published table');
  for (const envName of ['SUPABASE_URL', 'SUPABASE_ANON_KEY', 'ADMIN_EMAIL', 'DEPLOY_HOOK_URL']) {
    assert.ok(setupDoc.includes(envName), `missing env var ${envName}`);
  }
  assert.ok(
    setupDoc.includes('/admin') && /redirect\s+url/i.test(setupDoc),
    'missing /admin redirect URL guidance',
  );
  assert.ok(
    setupDoc.includes('@vercel/analytics'),
    'missing @vercel/analytics note explaining adapter injection',
  );
});
