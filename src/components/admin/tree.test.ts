import { test } from 'node:test';
import assert from 'node:assert';
import { buildTree, descendantNotes } from './tree.ts';

test('buildTree nests folders and notes from flat paths', () => {
  const root = buildTree(['A/b.md', 'A/c/d.md', 'e.md']);
  const a = root.folders.find((f) => f.name === 'A')!;
  assert.ok(a, 'folder A exists');
  assert.ok(a.notes.some((n) => n.name === 'b' && n.path === 'A/b.md'));
  const c = a.folders.find((f) => f.name === 'c')!;
  assert.equal(c.path, 'A/c');
  assert.ok(c.notes.some((n) => n.name === 'd' && n.path === 'A/c/d.md'));
  assert.ok(root.notes.some((n) => n.name === 'e'));
});

test('descendantNotes collects every nested note path', () => {
  const root = buildTree(['A/b.md', 'A/c/d.md', 'e.md']);
  const all = descendantNotes(root).sort();
  assert.deepEqual(all, ['A/b.md', 'A/c/d.md', 'e.md']);
});
