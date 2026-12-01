import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const astroConfig = readFileSync(
  fileURLToPath(new URL('../../astro.config.mjs', import.meta.url)),
  'utf8',
);

const setupDoc = readFileSync(
  fileURLToPath(new URL('../../docs/SETUP.md', import.meta.url)),
  'utf8',
);

test('astro.config.mjs enables Vercel Web Analytics on the adapter', () => {
  assert.match(
    astroConfig,
    /adapter:\s*vercel\(\s*\{\s*webAnalytics:\s*\{\s*enabled:\s*true\s*\}\s*\}\s*\)/,
    'expected vercel({ webAnalytics: { enabled: true } }) in astro.config.mjs',
  );
});

test('docs/SETUP.md documents vault and optional publishable Supabase env vars', () => {
  for (const envName of ['VAULT_TOKEN', 'DASHBOARD_PASSWORD', 'SESSION_SECRET', 'DEPLOY_HOOK_URL']) {
    assert.ok(setupDoc.includes(envName), `missing env var ${envName}`);
  }
  assert.ok(setupDoc.includes('.publish/manifest.json'), 'missing manifest reference');
  assert.ok(setupDoc.includes('.publish/site.json'), 'missing site.json reference');
  for (const envName of ['PUBLIC_SUPABASE_URL', 'PUBLIC_SUPABASE_ANON_KEY', 'PUBLIC_GOOGLE_CLIENT_ID']) {
    assert.ok(setupDoc.includes(envName), `missing public sync env var ${envName}`);
  }
  assert.ok(!setupDoc.includes('SUPABASE_SERVICE_ROLE_KEY'), 'service-role keys must not be documented for browser sync');
});
