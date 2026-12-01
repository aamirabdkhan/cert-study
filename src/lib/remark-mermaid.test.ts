import assert from 'node:assert/strict';
import { test } from 'node:test';
import remarkMermaid from './remark-mermaid.ts';

function run(tree: any) {
  remarkMermaid()(tree);
  return tree;
}

test('mermaid fence becomes a <pre class="mermaid"> html node', () => {
  const tree = { type: 'root', children: [{ type: 'code', lang: 'mermaid', value: 'graph TD; A-->B' }] };
  run(tree);
  assert.equal(tree.children[0].type, 'html');
  assert.match(tree.children[0].value, /^<pre class="mermaid">graph TD; A--&gt;B<\/pre>$/);
});

test('non-mermaid code fences are left untouched', () => {
  const tree = { type: 'root', children: [{ type: 'code', lang: 'bash', value: 'nmap -sS' }] };
  run(tree);
  assert.equal(tree.children[0].type, 'code');
  assert.equal(tree.children[0].lang, 'bash');
});

test('escapes & < > in mermaid source', () => {
  const tree = { type: 'root', children: [{ type: 'code', lang: 'mermaid', value: 'A & <B> --> C' }] };
  run(tree);
  assert.equal(tree.children[0].value, '<pre class="mermaid">A &amp; &lt;B&gt; --&gt; C</pre>');
});
