import assert from 'node:assert';
import { test } from 'node:test';

import { parseNote, slugify } from '../lib/notes.ts';

test('parseNote parses full frontmatter and returns title', () => {
  const note = parseNote(
    {
      title: 'Network Scanning',
      topic: 'reconnaissance',
      tags: ['ceh', 'scanning'],
      status: 'published',
      created: new Date('2026-12-01'),
    },
    'Note body',
    'network-scanning.md',
  );

  assert.equal(note.title, 'Network Scanning');
});

test('parseNote derives title from first H1 or filename', () => {
  assert.equal(
    parseNote({}, '# Real Heading\n\nNote body', 'ignored-file.md').title,
    'Real Heading',
  );
  assert.equal(parseNote({}, 'Note body', 'm01-session-1-quiz.md').title, 'M01 Session 1 Quiz');
});

test('slugify normalizes a CEH quiz filename', () => {
  assert.equal(slugify('CEH v13 — M01 Session 1 Quiz.md'), 'ceh-v13-m01-session-1-quiz');
});
