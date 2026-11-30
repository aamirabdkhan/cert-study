import { test } from 'node:test';
import assert from 'node:assert';
import { buildHubData } from '../lib/hub.ts';
import type { CertManifest } from '../lib/notes.ts';

const cert: CertManifest = {
  id: 'ceh',
  code: '312-50',
  title: 'CEH v13',
  modules: Array.from({ length: 20 }, (_, i) => {
    const n = String(i + 1).padStart(2, '0');
    return { code: `M${n}`, title: `Module ${n}`, slug: `m${n}` };
  }),
};
// 14 of 20 modules have a note
const notes = Array.from({ length: 14 }, (_, i) => ({ slug: `m${String(i + 1).padStart(2, '0')}` }));

test('progress counts modules with notes', () => {
  const hub = buildHubData(cert, notes, { flashcards: 1926, quizzes: 20, exams: 5 });
  assert.deepEqual(hub.progress, { done: 14, total: 20, pct: 70 });
});

test('module rows carry a resolved route and hasNotes flag', () => {
  const hub = buildHubData(cert, notes, { flashcards: 0, quizzes: 0, exams: 0 });
  assert.equal(hub.modules[0].href, '/certs/ceh/m01');
  assert.equal(hub.modules[0].hasNotes, true);
  assert.equal(hub.modules[19].hasNotes, false);
});

test('launch counts pass through', () => {
  const hub = buildHubData(cert, notes, { flashcards: 1926, quizzes: 20, exams: 5 });
  assert.equal(hub.launch.flashcards, 1926);
  assert.equal(hub.launch.quizzes, 20);
  assert.equal(hub.launch.exams, 5);
});

test('launch counts total cards across decks and quiz count from quiz index', () => {
  const hub = buildHubData(cert, notes, {
    flashcards: {
      m01: [{ front: 'q1', back: 'a1' }, { front: 'q2', back: 'a2' }],
      m02: [{ front: 'q3', back: 'a3' }],
    },
    quizzes: {
      'm01-session-1': { questions: [{ n: 1, stem: 's1', options: ['a', 'b'], answer: 'a', keyConcept: '' }] },
      'm02-session-1': { questions: [{ n: 1, stem: 's2', options: ['a', 'b'], answer: 'b', keyConcept: '' }] },
    },
    exams: 0,
  });
  assert.equal(hub.launch.flashcards, 3);
  assert.equal(hub.launch.quizzes, 2);
  assert.equal(hub.launch.exams, 0);
  assert.deepEqual(hub.launch.routes, {
    flashcards: '/certs/ceh/flashcards',
    quizzes: '/certs/ceh/quizzes',
    exam: '/certs/ceh/exam',
  });
});

test('launch counts handle empty decks and quizzes without crashing', () => {
  const hub = buildHubData(cert, notes, { flashcards: {}, quizzes: {}, exams: 0 });
  assert.equal(hub.launch.flashcards, 0);
  assert.equal(hub.launch.quizzes, 0);
});
