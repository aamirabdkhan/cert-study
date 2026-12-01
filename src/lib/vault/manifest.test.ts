import { test } from 'node:test';
import assert from 'node:assert';
import { effectiveState, isExplicit, setState, countPublished } from './manifest.ts';

const M = (published: string[] = [], excluded: string[] = []) => ({ published, excluded });

test('toggling a folder ON publishes its descendants', () => {
  const m = setState(M(), 'Notes', true);
  assert.deepEqual(m.published, ['Notes']);
  assert.equal(effectiveState('Notes/a.md', m), true);
});

test('toggling a child OFF under an ON folder adds an explicit exclude', () => {
  const m = setState(M(['Notes']), 'Notes/secret.md', false);
  assert.ok(m.excluded.includes('Notes/secret.md'));
  assert.equal(effectiveState('Notes/secret.md', m), false);
  assert.equal(effectiveState('Notes/other.md', m), true);
});

test('toggling an excluded child back ON prunes the rule (no redundant publish)', () => {
  const start = M(['Notes'], ['Notes/secret.md']);
  const m = setState(start, 'Notes/secret.md', true);
  assert.ok(!m.excluded.includes('Notes/secret.md'));
  assert.ok(!m.published.includes('Notes/secret.md')); // inheritance already yields ON
  assert.equal(effectiveState('Notes/secret.md', m), true);
});

test('countPublished counts only effectively-on paths', () => {
  const m = M(['Notes'], ['Notes/sub']);
  assert.equal(countPublished(['Notes/a.md', 'Notes/sub/b.md', 'Other/c.md'], m), 1);
});

test('isExplicit is true only for a path literally in a list', () => {
  const m = M(['Notes'], ['Notes/sub']);
  assert.equal(isExplicit('Notes', m), true);
  assert.equal(isExplicit('Notes/sub', m), true);
  assert.equal(isExplicit('Notes/a.md', m), false);
});
