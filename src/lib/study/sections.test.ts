import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sectionsFromNote, sectionIdForDeckFile } from './sections.ts';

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
