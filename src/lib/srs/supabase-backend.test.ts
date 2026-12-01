import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { SrsState } from './schedule.ts';
import { supabaseBackend } from './supabase-backend.ts';
import { getSupabaseClient } from '../auth/supabase-client.ts';

const state = (lastReviewed: number): SrsState => ({
  ease: 2.5, intervalDays: 1, due: lastReviewed + 86_400_000, reps: 2, lapses: 1, lastReviewed,
});

class FakeClient {
  rows: Record<string, unknown>[] = [];
  writes: Record<string, unknown>[][] = [];
  failWrites = false;
  requestedUserId = '';

  from(table: string) {
    assert.equal(table, 'cert_srs');
    return {
      select: () => ({ eq: (_field: string, userId: string) => {
        this.requestedUserId = userId;
        return Promise.resolve({ data: this.rows, error: null });
      } }),
      upsert: async (rows: Record<string, unknown>[]) => {
        this.writes.push(rows);
        if (this.failWrites) return { error: new Error('offline') };
        return { error: null };
      },
    };
  }
}

test('supabase backend refreshes user-filtered snapshot and flushes SRS row', async () => {
  const client = new FakeClient();
  const backend = supabaseBackend(client, 'user-1', 'ceh');
  await backend.refresh();
  backend.set('card-1', state(1_000));
  assert.deepEqual(backend.getAll()['card-1'], state(1_000));
  await backend.flush();

  assert.equal(client.requestedUserId, 'user-1');
  assert.deepEqual(client.writes, [[{
    user_id: 'user-1', card_id: 'card-1', cert: 'ceh', ease: 2.5, interval_days: 1,
    due: '1970-01-02T00:00:01.000Z', reps: 2, lapses: 1,
    last_reviewed: '1970-01-01T00:00:01.000Z', updated_at: '1970-01-01T00:00:01.000Z',
  }]]);
});

test('failed flush keeps queued state and local cache until later success', async () => {
  const client = new FakeClient();
  client.failWrites = true;
  const backend = supabaseBackend(client, 'user-1');
  backend.set('card-1', state(2_000));
  await backend.flush();
  assert.deepEqual(backend.getAll()['card-1'], state(2_000));

  client.failWrites = false;
  await backend.flush();
  assert.equal(client.writes.length, 2);
  assert.equal(client.writes[1]?.[0]?.card_id, 'card-1');
});

test('set debounces a queued upsert without caller invoking flush', async () => {
  const client = new FakeClient();
  const backend = supabaseBackend(client, 'user-1');
  backend.set('card-1', state(3_000));
  await new Promise((resolve) => setTimeout(resolve, 550));
  assert.equal(client.writes.length, 1);
  assert.equal(client.writes[0]?.[0]?.card_id, 'card-1');
});

test('getSupabaseClient returns null with no public Supabase environment', () => {
  const url = process.env.PUBLIC_SUPABASE_URL;
  const key = process.env.PUBLIC_SUPABASE_ANON_KEY;
  delete process.env.PUBLIC_SUPABASE_URL;
  delete process.env.PUBLIC_SUPABASE_ANON_KEY;
  assert.equal(getSupabaseClient(), null);
  if (url === undefined) delete process.env.PUBLIC_SUPABASE_URL; else process.env.PUBLIC_SUPABASE_URL = url;
  if (key === undefined) delete process.env.PUBLIC_SUPABASE_ANON_KEY; else process.env.PUBLIC_SUPABASE_ANON_KEY = key;
});
