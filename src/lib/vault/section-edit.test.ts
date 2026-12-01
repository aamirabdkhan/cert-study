import { test } from 'node:test';
import assert from 'node:assert';
import {
  createSection, renameSection, removeSection, assignItem,
  moveItemUp, moveItemDown, moveSectionUp,
} from './section-edit.ts';
import type { SiteConfig } from './sections.ts';

const base = (): SiteConfig => ({
  version: 1,
  sections: [{ id: 's', title: 'S', children: [
    { type: 'note', path: 'a.md' }, { type: 'note', path: 'b.md' }, { type: 'note', path: 'c.md' },
  ] }],
});

test('moveItemUp on index 0 is a no-op and does not mutate the input', () => {
  const start = base();
  const out = moveItemUp(start, 's', 0);
  assert.deepEqual(out.sections[0].children.map((c) => c.path), ['a.md', 'b.md', 'c.md']);
  assert.deepEqual(start.sections[0].children.map((c) => c.path), ['a.md', 'b.md', 'c.md']);
});

test('moveItemDown on the last item is a no-op', () => {
  const out = moveItemDown(base(), 's', 2);
  assert.deepEqual(out.sections[0].children.map((c) => c.path), ['a.md', 'b.md', 'c.md']);
});

test('moveItemUp swaps an item with its predecessor without loss', () => {
  const out = moveItemUp(base(), 's', 1);
  assert.deepEqual(out.sections[0].children.map((c) => c.path), ['b.md', 'a.md', 'c.md']);
});

test('assignItem appends a path once; createSection + removeSection round-trip', () => {
  let cfg = createSection(base(), 'New One');
  assert.ok(cfg.sections.some((s) => s.title === 'New One'));
  cfg = assignItem(cfg, 's', 'd.md', 'note');
  cfg = assignItem(cfg, 's', 'd.md', 'note'); // duplicate ignored
  assert.equal(cfg.sections[0].children.filter((c) => c.path === 'd.md').length, 1);
  const removed = removeSection(cfg, cfg.sections.find((s) => s.title === 'New One')!.id);
  assert.ok(!removed.sections.some((s) => s.title === 'New One'));
});

test('renameSection and moveSectionUp are pure and correct', () => {
  let cfg = createSection(base(), 'Two');
  cfg = renameSection(cfg, 's', 'Renamed');
  assert.equal(cfg.sections.find((s) => s.id === 's')!.title, 'Renamed');
  const moved = moveSectionUp(cfg, cfg.sections[1].id);
  assert.equal(moved.sections[0].id, cfg.sections[1].id);
});
