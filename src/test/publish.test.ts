import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';

import {
  PUBLISHED_TABLE,
  isNotePublished,
  isPublished,
  notePublishSlug,
  publishedSlugs,
} from '../lib/publish.ts';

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

test('isPublished enforces manifest when present and allows all when null', () => {
  assert.equal(isPublished('x', new Set(['x'])), true);
  assert.equal(isPublished('y', new Set(['x'])), false);
  assert.equal(isPublished('y', new Set()), false);
  assert.equal(isPublished('y', null), true);
});

test('isNotePublished requires both cert and cert/slug when manifest exists', () => {
  const manifest = new Set(['ceh', notePublishSlug('ceh', 'm01-introduction')]);

  assert.equal(isNotePublished('ceh', 'm01-introduction', manifest), true);
  assert.equal(isNotePublished('ceh', 'm02-footprinting', manifest), false);
  assert.equal(isNotePublished('oscp', 'm01-introduction', manifest), false);
  assert.equal(
    isNotePublished('ceh', 'm01-introduction', new Set(['ceh/m01-introduction'])),
    false,
  );
  assert.equal(isNotePublished('ceh', 'm02-footprinting', null), true);
});

test('publishedSlugs returns null when Supabase is unconfigured', async () => {
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_ANON_KEY;

  assert.equal(await publishedSlugs(), null);
});

test('publishedSlugs reads published rows from cert_study_published', async () => {
  const calls: string[] = [];
  const client = {
    from(table: string) {
      calls.push(`from:${table}`);
      return {
        select(columns: string) {
          calls.push(`select:${columns}`);
          return {
            async eq(column: string, value: boolean) {
              calls.push(`eq:${column}=${String(value)}`);
              return {
                data: [
                  { slug: 'ceh' },
                  { slug: 'ceh/m01-introduction' },
                  { slug: '' },
                  { slug: null },
                ],
                error: null,
              };
            },
          };
        },
      };
    },
  };

  const slugs = await publishedSlugs(client);
  assert.deepEqual(calls, [
    `from:${PUBLISHED_TABLE}`,
    'select:slug',
    'eq:published=true',
  ]);
  assert.ok(slugs instanceof Set);
  assert.deepEqual([...slugs], ['ceh', 'ceh/m01-introduction']);
});

test('publishedSlugs returns empty Set (default-deny) when manifest table has zero published rows', async () => {
  const client = {
    from() {
      return {
        select() {
          return {
            async eq() {
              return { data: [], error: null };
            },
          };
        },
      };
    },
  };

  const slugs = await publishedSlugs(client);
  assert.ok(slugs instanceof Set);
  assert.equal(slugs.size, 0);
  assert.equal(isPublished('ceh', slugs), false);
});

test('publishedSlugs throws on query error instead of failing open', async () => {
  const client = {
    from() {
      return {
        select() {
          return {
            async eq() {
              return { data: null, error: { message: 'relation does not exist' } };
            },
          };
        },
      };
    },
  };

  await assert.rejects(() => publishedSlugs(client), /cert_study_published.*relation does not exist/);
});
