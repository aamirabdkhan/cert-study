import { test } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { resolveVaultDir } from './fetch.ts';

test('no token → fixture source, dir exists and contains Notes/a.md', async () => {
  const { dir, source } = await resolveVaultDir({ token: undefined });
  assert.equal(source, 'fixture');
  assert.ok(fs.existsSync(path.join(dir, 'Notes/a.md')));
});

test('an explicit fixtureDir is honored when no token is given', async () => {
  const custom = path.resolve('src/test/fixtures/vault');
  const { dir, source } = await resolveVaultDir({ token: undefined, fixtureDir: custom });
  assert.equal(source, 'fixture');
  assert.equal(dir, custom);
});
