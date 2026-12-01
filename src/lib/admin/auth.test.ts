import { test } from 'node:test';
import assert from 'node:assert';

test('sessionToken throws without SESSION_SECRET', async () => {
  delete process.env.SESSION_SECRET;
  const { sessionToken } = await import('./auth.ts');
  assert.throws(() => sessionToken(), /SESSION_SECRET/);
});

test('isValidSession accepts a real token and rejects others', async () => {
  process.env.SESSION_SECRET = 'test-secret-123';
  const { sessionToken, isValidSession } = await import('./auth.ts');
  const tok = sessionToken();
  assert.equal(isValidSession(tok), true);
  assert.equal(isValidSession('nope'), false);
  assert.equal(isValidSession(undefined), false);
});

test('safeEqual is false for different-length inputs', async () => {
  const { safeEqual } = await import('./auth.ts');
  assert.equal(safeEqual('abc', 'abcd'), false);
  assert.equal(safeEqual('abc', 'abc'), true);
});
