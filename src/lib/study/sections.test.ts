import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sectionsFromNote, sectionIdForDeckFile, sliceHour } from './sections.ts';

test('parses Hour headings with colon, em-dash, and emoji prefixes', () => {
  const md = [
    '# Module 01',
    '## 🎯 Hour 1: Security Fundamentals',
    'body',
    '## Hour 2 — Hacking Phases',
    '### Hour 2.5 should not match as a section',
    '## Hour 3: Kill Chain',
  ].join('\n');
  const secs = sectionsFromNote(md);
  assert.deepEqual(secs.map((s) => s.id), ['h1', 'h2', 'h3']);
  assert.equal(secs[0].title, 'Security Fundamentals');
  assert.equal(secs[1].title, 'Hacking Phases');
  assert.equal(secs[0].index, 1);
});

test('maps deck filenames to section ids', () => {
  assert.equal(sectionIdForDeckFile('H3 Anki.tsv'), 'h3');
  assert.equal(sectionIdForDeckFile('H1 Anki.tsv'), 'h1');
  assert.equal(sectionIdForDeckFile('notes.md'), null);
  assert.equal(sectionIdForDeckFile('Overview.tsv'), null);
});

test('slices an hour through the next hour heading and preserves mermaid fences', () => {
  const md = [
    '# Module 01',
    '## 🎯 Hour 1: First',
    'Hour one body.',
    '## Hour 2 — Mapping',
    'Hour two body.',
    '```mermaid',
    'graph TD; A-->B',
    '```',
    '## 🧭 Hour 3: Last',
    'Hour three body.',
  ].join('\n');

  const result = sliceHour(md, 2);

  assert.match(result, /^## Hour 2 — Mapping/m);
  assert.match(result, /Hour two body\./);
  assert.match(result, /```mermaid\ngraph TD; A-->B\n```/);
  assert.doesNotMatch(result, /Hour one body\.|Hour three body\./);
});

test('slices the final hour through end of note', () => {
  const md = [
    '## Hour 1: First',
    'First body.',
    '## Hour 2: Last',
    'Final body.',
  ].join('\n');

  assert.equal(sliceHour(md, 2), '## Hour 2: Last\nFinal body.');
});
