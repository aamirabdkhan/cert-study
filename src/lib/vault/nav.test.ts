import { test } from 'node:test';
import assert from 'node:assert';
import { buildResolvedSections, buildSectionNav } from './nav.ts';

test('buildResolvedSections matches vault ids (sans .md) to config paths (with .md)', () => {
  const site = { version: 1, sections: [{ id: 'w', title: 'Writeups', children: [{ type: 'note', path: 'W/a.md' }] }] };
  const out = buildResolvedSections(site, ['W/a', 'Loose/b']);
  const w = out.find((s) => s.id === 'w')!;
  assert.deepEqual(w.notes.map((n) => n.path), ['W/a.md']);
  assert.ok(out.find((s) => s.id === 'notes')!.notes.some((n) => n.path === 'Loose/b.md'));
});

test('buildSectionNav preserves order and links to /s/<id>', () => {
  const nav = buildSectionNav([
    { id: 'w', title: 'Writeups', notes: [] },
    { id: 'notes', title: 'Notes', notes: [] },
  ]);
  assert.deepEqual(nav, [
    { title: 'Writeups', href: '/s/w' },
    { title: 'Notes', href: '/s/notes' },
  ]);
});
