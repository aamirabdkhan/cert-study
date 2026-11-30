import { test } from 'node:test';
import assert from 'node:assert';
import remarkStripEmoji from '../lib/remark-strip-emoji.ts';
import { stripEmoji } from '../lib/remark-strip-emoji.ts';

test('stripEmoji removes emoji and tidies whitespace', () => {
  assert.equal(stripEmoji('🎯 Hour 1: Security'), 'Hour 1: Security');
  assert.equal(stripEmoji('done ✅ ok'), 'done ok');
  assert.equal(stripEmoji('no emoji here'), 'no emoji here');
});

test('remark plugin strips emoji from text nodes', () => {
  const h = { type: 'heading', depth: 2, children: [{ type: 'text', value: '🎯 Hour 1' }] } as any;
  remarkStripEmoji()({ type: 'root', children: [h] } as any);
  assert.equal(h.children[0].value, 'Hour 1');
});
