import { test } from 'node:test';
import assert from 'node:assert';

process.env.SESSION_SECRET = 'routes-test-secret';
process.env.DASHBOARD_PASSWORD = 'hunter2';

const { requireSession, handleLogin, handleTree } = await import('./handlers.ts');
const { sessionToken, COOKIE_NAME } = await import('./auth.ts');

const withCookie = (val: string) =>
  new Request('https://x/admin', { headers: { cookie: `${COOKIE_NAME}=${val}` } });

test('requireSession rejects missing/invalid cookies, accepts a real token', () => {
  assert.equal(requireSession(new Request('https://x/admin')), false);
  assert.equal(requireSession(withCookie('bogus')), false);
  assert.equal(requireSession(withCookie(sessionToken())), true);
});

test('handleLogin 401s a wrong password and sets a cookie on the right one', async () => {
  const bad = await handleLogin(
    new Request('https://x', { method: 'POST', body: JSON.stringify({ password: 'wrong' }) }),
  );
  assert.equal(bad.status, 401);
  const ok = await handleLogin(
    new Request('https://x', { method: 'POST', body: JSON.stringify({ password: 'hunter2' }) }),
  );
  assert.equal(ok.status, 200);
  assert.match(ok.headers.get('set-cookie') ?? '', new RegExp(`${COOKIE_NAME}=`));
});

test('handleTree 401s without a session and returns mock notes with MOCK_VAULT=1', async () => {
  assert.equal((await handleTree(new Request('https://x/admin'))).status, 401);
  process.env.MOCK_VAULT = '1';
  const res = await handleTree(withCookie(sessionToken()));
  assert.equal(res.status, 200);
  const data = (await res.json()) as { notes: string[] };
  assert.ok(data.notes.length > 0);
  delete process.env.MOCK_VAULT;
});

test('handleLogout 401s without a session and 200s with one', async () => {
  const { handleLogout } = await import('./handlers.ts');
  assert.equal(handleLogout(new Request('https://x/admin')).status, 401);
  assert.equal(handleLogout(withCookie(sessionToken())).status, 200);
});

test('handlePublish 400s a malformed manifest even in MOCK_VAULT mode', async () => {
  const { handlePublish } = await import('./handlers.ts');
  process.env.MOCK_VAULT = '1';
  const res = await handlePublish(
    new Request('https://x', {
      method: 'POST',
      headers: { cookie: `${COOKIE_NAME}=${sessionToken()}` },
      body: JSON.stringify({ manifest: { version: 2 }, manifestSha: null }),
    }),
  );
  delete process.env.MOCK_VAULT;
  assert.equal(res.status, 400);
});

test('handlePublish accepts the versionless client manifest (regression: unsupported version undefined)', async () => {
  const { handlePublish } = await import('./handlers.ts');
  process.env.MOCK_VAULT = '1';
  const res = await handlePublish(
    new Request('https://x', {
      method: 'POST',
      headers: { cookie: `${COOKIE_NAME}=${sessionToken()}` },
      // exactly what AdminApp sends — a normalized Manifest with NO version field
      body: JSON.stringify({ manifest: { published: ['Notes'], excluded: [] }, manifestSha: null }),
    }),
  );
  delete process.env.MOCK_VAULT;
  assert.equal(res.status, 200);
});
