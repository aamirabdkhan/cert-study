import { test } from 'node:test';
import assert from 'node:assert';
import { notePageProps } from '../lib/note-page.ts';

const notes = [
  { slug: 'm01', body: 'links to [[M02]]', data: { title: 'Module 01' } },
  { slug: 'm02', body: 'see [[M01]] and [[M01]]', data: { title: 'Module 02' } },
];

test('returns the entry and its backlinks for a known slug', () => {
  const props = notePageProps('m01', notes as any);
  assert.ok(props);
  assert.equal(props!.entry.slug, 'm01');
  // m02 links to m01, so m01 is backlinked by m02 (deduped)
  assert.deepEqual(props!.backlinks.map((b) => b.slug), ['m02']);
});

test('returns null for an unknown slug (page renders 404)', () => {
  assert.equal(notePageProps('ghost', notes as any), null);
});
