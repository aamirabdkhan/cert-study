import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

// Regression: client islands have no `process`. Reading process.env here crashed
// the SignIn island (and the whole flashcard UI) with "process is not defined".
test('supabase client reads only import.meta.env, never process.env', () => {
  const src = readFileSync(fileURLToPath(new URL('./supabase-client.ts', import.meta.url)), 'utf8');
  assert.ok(!/process\.env/.test(src), 'supabase-client.ts must not reference process.env (browser has no process)');
  assert.ok(/import\.meta.*env/s.test(src), 'must read PUBLIC_ vars from import.meta.env');
});
