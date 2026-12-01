import { test } from 'node:test';
import assert from 'node:assert';
import { loadManifest, isHardBlocked, resolvePublishState } from './resolve.ts';

const M = (published: string[], excluded: string[] = []) => ({ published, excluded });

test('default OFF: an unlisted path is private', () => {
  assert.equal(resolvePublishState('Notes/a.md', M([])), false);
});

test('exact file published → true', () => {
  assert.equal(resolvePublishState('Notes/a.md', M(['Notes/a.md'])), true);
});

test('folder published → descendant inherits true', () => {
  assert.equal(resolvePublishState('Notes/sub/b.md', M(['Notes'])), true);
});

test('excluded descendant under a published folder → false', () => {
  assert.equal(resolvePublishState('Notes/sub/b.md', M(['Notes'], ['Notes/sub'])), false);
});

test('equal-length tie between published and excluded → excluded wins', () => {
  // same entry in both lists: excluded uses >= so it wins the tie
  assert.equal(resolvePublishState('Notes/a.md', M(['Notes'], ['Notes'])), false);
});

test('hard-blocked path is private even if its folder is published', () => {
  assert.equal(resolvePublishState('Notes/.obsidian/app.json', M(['Notes'])), false);
  assert.equal(isHardBlocked('Notes/.trash/x.md'), true);
});

test('loadManifest rejects a non-array published list', () => {
  assert.throws(() => loadManifest({ version: 1, published: 'nope' }), /arrays of strings/);
});

test('loadManifest normalizes ./ prefix and trailing slash', () => {
  const m = loadManifest({ version: 1, published: ['./Notes/'], excluded: [] });
  assert.deepEqual(m.published, ['Notes']);
});
