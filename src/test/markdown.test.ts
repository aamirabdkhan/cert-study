import { test } from 'node:test';
import assert from 'node:assert';
import remarkCallouts from '../lib/remark-callouts.ts';
import rehypeResponsiveTables from '../lib/rehype-tables.ts';

function blockquote(markerText: string) {
  return {
    type: 'blockquote',
    children: [{ type: 'paragraph', children: [{ type: 'text', value: markerText }] }],
  } as any;
}

test('known callout type maps to its own class', () => {
  const bq = blockquote('[!fix] Heads up');
  remarkCallouts()({ type: 'root', children: [bq] } as any);
  const cls = bq.data?.hProperties?.className ?? [];
  assert.ok(cls.includes('callout'), 'has callout base class');
  assert.ok(cls.includes('callout-fix'), 'has callout-fix');
});

test('unknown callout type falls back to generic', () => {
  const bq = blockquote('[!totallymadeup] x');
  remarkCallouts()({ type: 'root', children: [bq] } as any);
  const cls = bq.data?.hProperties?.className ?? [];
  assert.ok(cls.includes('callout-generic'), 'unknown type => callout-generic');
  assert.ok(!cls.includes('callout-totallymadeup'), 'must not mint unknown class');
});

test('tables are wrapped in a responsive scroll container', () => {
  const table = { type: 'element', tagName: 'table', properties: {}, children: [] } as any;
  const outer = { type: 'element', tagName: 'div', properties: {}, children: [table] } as any;
  const root = { type: 'root', children: [outer] } as any;
  rehypeResponsiveTables()(root);
  const wrapper = outer.children[0];
  assert.equal(wrapper.tagName, 'div');
  assert.ok((wrapper.properties.className ?? []).includes('table-scroll'));
  assert.equal(wrapper.children[0], table, 'wrapper contains the original table');
});
