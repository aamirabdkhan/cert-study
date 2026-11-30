import assert from 'node:assert';
import { test } from 'node:test';
import { buildBacklinkIndex, resolveWikilinks } from '../lib/wikilinks';

test('resolves aliased wikilinks', () => {
  const result = resolveWikilinks(
    'see [[Module 01|intro]]',
    new Map([['module-01', '/certs/ceh/m01']]),
  );

  assert.ok(result.includes('](/certs/ceh/m01)'));
  assert.ok(result.includes('intro'));
});

test('renders unknown wikilinks as broken links', () => {
  const result = resolveWikilinks('[[Ghost Note]]', new Map());

  assert.ok(result.includes('class="broken-link"'));
  assert.ok(result.includes('Ghost Note'));
  assert.ok(!result.includes('href'));
});

test('builds deduplicated backlinks without self-links', () => {
  const index = buildBacklinkIndex([
    { slug: 'a', markdown: '[[b]]' },
    { slug: 'c', markdown: '[[b]]\n[[b]]' },
    { slug: 'b', markdown: '[[b]]' },
  ]);

  assert.deepEqual(index.get('b'), ['a', 'c']);
});
