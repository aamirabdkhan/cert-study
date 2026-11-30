import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';

import { getSupabase, isConfigured } from '../lib/supabase.ts';

const ORIGINAL_URL = process.env.SUPABASE_URL;
const ORIGINAL_KEY = process.env.SUPABASE_ANON_KEY;

function restoreEnv(): void {
  if (ORIGINAL_URL === undefined) delete process.env.SUPABASE_URL;
  else process.env.SUPABASE_URL = ORIGINAL_URL;

  if (ORIGINAL_KEY === undefined) delete process.env.SUPABASE_ANON_KEY;
  else process.env.SUPABASE_ANON_KEY = ORIGINAL_KEY;
}

afterEach(() => {
  restoreEnv();
});

test('isConfigured returns false and getSupabase returns null when env is unset', () => {
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_ANON_KEY;

  assert.equal(isConfigured(), false);
  assert.equal(getSupabase(), null);
});

test('isConfigured returns false and getSupabase returns null when only one env var is set', () => {
  process.env.SUPABASE_URL = 'https://example.supabase.co';
  delete process.env.SUPABASE_ANON_KEY;
  assert.equal(isConfigured(), false);
  assert.equal(getSupabase(), null);

  process.env.SUPABASE_URL = '   ';
  process.env.SUPABASE_ANON_KEY = 'anon-key';
  assert.equal(isConfigured(), false);
  assert.equal(getSupabase(), null);
});

test('isConfigured returns true and getSupabase returns a client when both env vars are set', () => {
  process.env.SUPABASE_URL = 'https://example.supabase.co';
  process.env.SUPABASE_ANON_KEY = 'anon-key';

  assert.equal(isConfigured(), true);
  const client = getSupabase();
  assert.ok(client !== null);
  assert.equal(typeof client.from, 'function');
  assert.equal(getSupabase(), client);
});
