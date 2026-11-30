import { test } from 'node:test';
import assert from 'node:assert';
import { buildMeta } from '../lib/seo.ts';

test('buildMeta produces OpenGraph + Twitter card tags', () => {
  const m = buildMeta({ title: 'Module 01', description: 'Intro', url: 'https://x.dev/certs/ceh/m01', image: 'https://x.dev/og.png' });
  assert.equal(m.canonical, 'https://x.dev/certs/ceh/m01');
  assert.equal(m.og.title, 'Module 01');
  assert.equal(m.og.image, 'https://x.dev/og.png');
  assert.equal(m.twitter.card, 'summary_large_image');
});

test('description falls back to a trimmed body excerpt', () => {
  const body = '# Heading\n\nThis is the first real paragraph of the note that should become the description. '.repeat(1) + 'More text that pushes it well past the excerpt cutoff length for sure sure sure.';
  const m = buildMeta({ title: 'T', url: 'https://x.dev/n', body });
  assert.ok(m.description.length > 0 && m.description.length <= 200);
  assert.ok(!m.description.includes('#'), 'excerpt strips markdown heading hashes');
});
