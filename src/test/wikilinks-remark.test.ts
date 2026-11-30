import { test } from 'node:test';
import assert from 'node:assert';
import remarkWikilinks from '../lib/remark-wikilinks.ts';

test('known wikilink becomes a link; unknown becomes a broken-link span', () => {
  const para = {
    type: 'paragraph',
    children: [{ type: 'text', value: 'see [[Module 01|intro]] and [[Ghost]] ok' }],
  } as any;
  const index = new Map([['module-01', '/certs/ceh/m01']]);
  remarkWikilinks({ index })({ type: 'root', children: [para] } as any);

  const kinds = para.children.map((c: any) => c.type);
  assert.ok(kinds.includes('link'), 'known target becomes a link');
  const link = para.children.find((c: any) => c.type === 'link');
  assert.equal(link.url, '/certs/ceh/m01');
  assert.equal(link.children[0].value, 'intro');
  const broken = para.children.find((c: any) => c.type === 'html');
  assert.ok(broken.value.includes('class="broken-link"') && broken.value.includes('Ghost'));
});
