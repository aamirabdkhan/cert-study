import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  authorizeAdminRequest,
  buildContentCatalog,
  extractBearerToken,
  fetchPublishedMap,
  isAllowedAdmin,
  mergePublishState,
  parseAdminAllowList,
  setSlugPublished,
  triggerDeployHook,
} from '../lib/admin.ts';
import { PUBLISHED_TABLE } from '../lib/publish.ts';

test('parseAdminAllowList and isAllowedAdmin match emails case-insensitively', () => {
  assert.deepEqual(parseAdminAllowList(undefined), []);
  assert.deepEqual(parseAdminAllowList('   '), []);
  assert.deepEqual(
    parseAdminAllowList(' Aamir@Example.com, second@example.com '),
    ['aamir@example.com', 'second@example.com'],
  );

  assert.equal(isAllowedAdmin('AAMIR@example.com', 'aamir@example.com'), true);
  assert.equal(isAllowedAdmin('other@example.com', 'aamir@example.com'), false);
  assert.equal(isAllowedAdmin(null, 'aamir@example.com'), false);
  assert.equal(isAllowedAdmin('aamir@example.com', ''), false);
});

test('extractBearerToken extracts token from Authorization header', () => {
  assert.equal(extractBearerToken('Bearer abc.def.ghi'), 'abc.def.ghi');
  assert.equal(extractBearerToken('bearer   token-123  '), 'token-123');
  assert.equal(extractBearerToken('Basic xyz'), null);
  assert.equal(extractBearerToken('Bearer   '), null);
  assert.equal(extractBearerToken(null), null);
});

test('buildContentCatalog lists certs first then sorted notes with canonical slugs', () => {
  const catalog = buildContentCatalog(
    [
      {
        id: 'ceh',
        code: '312-50',
        title: 'CEH v13',
        subtitle: 'Certified Ethical Hacker',
        modules: [],
      },
    ],
    [
      { id: 'ceh/modules/m02-footprinting', title: 'M02 Footprinting' },
      { id: 'ceh/modules/CEH v13 — M01 Session 1 Quiz.md', body: '# Session 1 Quiz' },
      { id: 'ceh/study/miss-log', body: '# Miss Log\n\nBody' },
      { id: 'oscp/notes/intro', title: 'OSCP Intro' },
    ],
  );

  assert.deepEqual(
    catalog.map((item) => ({ slug: item.slug, kind: item.kind, title: item.title })),
    [
      { slug: 'ceh', kind: 'cert', title: 'CEH v13' },
      { slug: 'ceh/ceh-v13-m01-session-1-quiz', kind: 'note', title: 'Session 1 Quiz' },
      { slug: 'ceh/m02-footprinting', kind: 'note', title: 'M02 Footprinting' },
      { slug: 'ceh/miss-log', kind: 'note', title: 'Miss Log' },
      { slug: 'oscp', kind: 'cert', title: 'OSCP' },
      { slug: 'oscp/intro', kind: 'note', title: 'OSCP Intro' },
    ],
  );
  assert.equal(catalog.every((item) => item.published === false), true);
});

test('mergePublishState merges cert_study_published rows and defaults missing to false', () => {
  const catalog = buildContentCatalog(
    [{ id: 'ceh', code: '312-50', title: 'CEH v13', modules: [] }],
    [
      { id: 'ceh/modules/m01-introduction', title: 'M01' },
      { id: 'ceh/modules/m02-footprinting', title: 'M02' },
    ],
  );

  const merged = mergePublishState(catalog, [
    { slug: 'ceh', published: true },
    { slug: 'ceh/m01-introduction', published: true },
    { slug: 'ceh/m02-footprinting', published: false },
  ]);

  assert.deepEqual(
    merged.map((item) => [item.slug, item.published]),
    [
      ['ceh', true],
      ['ceh/m01-introduction', true],
      ['ceh/m02-footprinting', false],
    ],
  );
});

test('fetchPublishedMap reads published booleans from cert_study_published', async () => {
  const calls: string[] = [];
  const client = {
    from(table: string) {
      calls.push(`from:${table}`);
      return {
        async select(columns: string) {
          calls.push(`select:${columns}`);
          return {
            data: [
              { slug: 'ceh', published: true },
              { slug: 'ceh/m01-introduction', published: false },
              { slug: '', published: true },
            ],
            error: null,
          };
        },
        async upsert() {
          return { error: null };
        },
      };
    },
  };

  const map = await fetchPublishedMap(client);
  assert.deepEqual(calls, [`from:${PUBLISHED_TABLE}`, 'select:slug, published']);
  assert.equal(map.get('ceh'), true);
  assert.equal(map.get('ceh/m01-introduction'), false);
  assert.equal(map.has(''), false);
});

test('setSlugPublished upserts slug row into cert_study_published and throws on error', async () => {
  const upserts: Array<{ row: unknown; options: unknown }> = [];
  const okClient = {
    from(table: string) {
      assert.equal(table, PUBLISHED_TABLE);
      return {
        async select() {
          return { data: [], error: null };
        },
        async upsert(row: Record<string, unknown>, options?: { onConflict?: string }) {
          upserts.push({ row, options });
          return { error: null };
        },
      };
    },
  };

  const saved = await setSlugPublished(okClient, 'ceh/m01-introduction', true);
  assert.deepEqual(saved, { slug: 'ceh/m01-introduction', published: true });
  assert.equal(upserts.length, 1);
  assert.equal((upserts[0].row as { slug: string }).slug, 'ceh/m01-introduction');
  assert.equal((upserts[0].row as { published: boolean }).published, true);
  assert.equal(typeof (upserts[0].row as { updated_at: string }).updated_at, 'string');
  assert.deepEqual(upserts[0].options, { onConflict: 'slug' });

  const failClient = {
    from() {
      return {
        async select() {
          return { data: [], error: null };
        },
        async upsert() {
          return { error: { message: 'new row violates row-level security policy' } };
        },
      };
    },
  };

  await assert.rejects(
    () => setSlugPublished(failClient, 'ceh', true),
    /row-level security policy/,
  );
});

test('authorizeAdminRequest enforces Supabase auth and ADMIN_EMAIL allow-list', async () => {
  const makeRequest = (token?: string) =>
    new Request('https://example.com/api/admin/rebuild', {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });

  const makeAuthClient = (email: string | null, errorMessage?: string) => ({
    auth: {
      async getUser(jwt?: string) {
        if (!jwt || errorMessage) {
          return { data: { user: null }, error: { message: errorMessage ?? 'invalid jwt' } };
        }
        return { data: { user: email ? { email } : null }, error: null };
      },
    },
  });

  const noClient = await authorizeAdminRequest(makeRequest('tok'), {
    client: null,
    adminEmailRaw: 'aamir@example.com',
  });
  assert.equal(noClient.ok, false);
  assert.equal(noClient.status, 503);

  const noAllowList = await authorizeAdminRequest(makeRequest('tok'), {
    client: makeAuthClient('aamir@example.com'),
    adminEmailRaw: '',
  });
  assert.equal(noAllowList.ok, false);
  assert.equal(noAllowList.status, 503);

  const missingHeader = await authorizeAdminRequest(makeRequest(), {
    client: makeAuthClient('aamir@example.com'),
    adminEmailRaw: 'aamir@example.com',
  });
  assert.equal(missingHeader.ok, false);
  assert.equal(missingHeader.status, 401);

  const invalidToken = await authorizeAdminRequest(makeRequest('bad'), {
    client: makeAuthClient(null, 'JWT expired'),
    adminEmailRaw: 'aamir@example.com',
  });
  assert.equal(invalidToken.ok, false);
  assert.equal(invalidToken.status, 401);

  const wrongEmail = await authorizeAdminRequest(makeRequest('valid'), {
    client: makeAuthClient('intruder@example.com'),
    adminEmailRaw: 'aamir@example.com',
  });
  assert.equal(wrongEmail.ok, false);
  assert.equal(wrongEmail.status, 403);

  const allowed = await authorizeAdminRequest(makeRequest('valid'), {
    client: makeAuthClient('Aamir@Example.com'),
    adminEmailRaw: 'aamir@example.com',
  });
  assert.deepEqual(allowed, { ok: true, status: 200, email: 'Aamir@Example.com' });
});

test('triggerDeployHook POSTs to DEPLOY_HOOK_URL and reports status', async () => {
  const requests: Array<{ url: string; method?: string }> = [];
  const res = await triggerDeployHook('https://api.vercel.com/v1/integrations/deploy/prj_1/hook', async (url, init) => {
    requests.push({ url: String(url), method: init?.method });
    return new Response(JSON.stringify({ job: { id: '123' } }), { status: 201 });
  });

  assert.deepEqual(requests, [
    { url: 'https://api.vercel.com/v1/integrations/deploy/prj_1/hook', method: 'POST' },
  ]);
  assert.deepEqual(res, { ok: true, status: 201 });

  const failed = await triggerDeployHook('https://api.vercel.com/v1/integrations/deploy/prj_1/hook', async () => {
    return new Response('bad hook', { status: 500 });
  });
  assert.deepEqual(failed, { ok: false, status: 500 });

  await assert.rejects(() => triggerDeployHook(''), /DEPLOY_HOOK_URL/);
  await assert.rejects(() => triggerDeployHook('ftp://invalid.example.com'), /DEPLOY_HOOK_URL/);
});
