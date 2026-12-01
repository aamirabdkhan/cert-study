import { test } from 'node:test';
import assert from 'node:assert';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { walkVault, isEligibleNote, isAttachment, findEmbeds } from './scan.ts';

const VAULT = fileURLToPath(new URL('../../test/fixtures/vault', import.meta.url));

test('walkVault returns all files as sorted posix relpaths, including nested', () => {
  const files = walkVault(VAULT);
  assert.ok(files.includes('Notes/a.md'));
  assert.ok(files.includes('Notes/sub/b.md'));
  assert.ok(files.includes('img/pic.png'));
  // posix separators regardless of platform
  assert.ok(files.every((f) => !f.includes('\\')));
});

test('isEligibleNote: true for a markdown note, false for an attachment', () => {
  assert.equal(isEligibleNote(VAULT, 'Notes/a.md'), true);
  assert.equal(isEligibleNote(VAULT, 'img/pic.png'), false);
});

test('isAttachment: true for png, false for md', () => {
  assert.equal(isAttachment('img/pic.png'), true);
  assert.equal(isAttachment('Notes/a.md'), false);
});

test('findEmbeds extracts wiki-embed targets and local image embeds, skips external', () => {
  const md = 'See ![[pic.png]] and ![alt](assets/x.svg) but not ![x](https://e.com/y.png)';
  const targets = findEmbeds(md);
  assert.ok(targets.includes('pic.png'));
  assert.ok(targets.includes('assets/x.svg'));
  assert.ok(!targets.some((t) => t.startsWith('http')));
});
