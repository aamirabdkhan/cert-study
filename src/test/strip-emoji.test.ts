import { test } from 'node:test';
import assert from 'node:assert';
import remarkStripEmoji from '../lib/remark-strip-emoji.ts';
import { stripEmoji } from '../lib/remark-strip-emoji.ts';

test('stripEmoji removes emoji and tidies whitespace', () => {
  assert.equal(stripEmoji('🎯 Hour 1: Security'), 'Hour 1: Security');
  assert.equal(stripEmoji('done ✅ ok'), 'done ok');
  assert.equal(stripEmoji('no emoji here'), 'no emoji here');
});

test('stripEmoji never glues adjacent words (emoji mid-text)', () => {
  assert.equal(stripEmoji('doors🎯 fast'), 'doors fast'); // trailing-space-only
  assert.equal(stripEmoji('open 🚪door'), 'open door');   // leading-space-only
  assert.equal(stripEmoji('end🎯'), 'end');               // at end, drop clean
  assert.equal(stripEmoji('🎯start'), 'start');           // at start, drop clean
});

test('remark plugin strips emoji from text nodes', () => {
  const h = { type: 'heading', depth: 2, children: [{ type: 'text', value: '🎯 Hour 1' }] } as any;
  remarkStripEmoji()({ type: 'root', children: [h] } as any);
  assert.equal(h.children[0].value, 'Hour 1');
});
