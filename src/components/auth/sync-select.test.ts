import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chooseBackend } from './sync-select.ts';

const local = { name: 'local' };
const remote = { name: 'remote' };

test('chooseBackend returns local backend when client or user is absent', () => {
  assert.equal(chooseBackend({ client: null, userId: 'user-1', localBackend: local, remoteBackend: remote }), local);
  assert.equal(chooseBackend({ client: {}, userId: null, localBackend: local, remoteBackend: remote }), local);
});

test('chooseBackend returns remote backend only for signed-in client and user', () => {
  assert.equal(chooseBackend({ client: {}, userId: 'user-1', localBackend: local, remoteBackend: remote }), remote);
});
