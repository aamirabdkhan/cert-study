import { test } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const css = readFileSync(
  fileURLToPath(new URL('../styles/tokens.css', import.meta.url)),
  'utf8',
);

test('accent is defined exactly once and is vermillion', () => {
  const defs = css.match(/--accent:\s*#e2362f/gi) ?? [];
  assert.equal(defs.length, 1, 'expected one --accent: #e2362f definition');
});

test('accent is punctuation, never a fill', () => {
  // No rule may paint a surface with the accent (no red panels/buttons).
  assert.ok(
    !/background(-color)?\s*:\s*var\(--accent\)/i.test(css),
    'accent must not be used as a background fill',
  );
});

test('dark theme is defined via media query and explicit data-theme', () => {
  assert.ok(/@media\s*\(prefers-color-scheme:\s*dark\)/i.test(css), 'needs dark media query');
  assert.ok(/:root\[data-theme="dark"\]/i.test(css), 'needs :root[data-theme="dark"] block');
});
