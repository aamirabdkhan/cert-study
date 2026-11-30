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
    recall: '/certs/ceh/recall',
    misses: '/certs/ceh/misses',
  });
});

test('launch counts handle empty decks, quizzes, exams, recall, and misses without crashing', () => {
  const hub = buildHubData(cert, notes, {
    flashcards: {},
    quizzes: {},
    exams: [],
    recall: [],
    misses: [],
  });
  assert.equal(hub.launch.flashcards, 0);
  assert.equal(hub.launch.quizzes, 0);
  assert.equal(hub.launch.exams, 0);
  assert.equal(hub.launch.examQuestions, null);
  assert.equal(hub.launch.recall, 0);
  assert.equal(hub.launch.misses, 0);
});

test('launch counts exams, recall prompts, and miss-log cards from loaded collections', () => {
  const hub = buildHubData(cert, notes, {
    flashcards: 0,
    quizzes: 0,
    exams: [
      {
        id: 'day7',
        title: 'Practice Exam #1',
        dayLabel: 'Day 7',
        count: 2,
        questions: [
          { id: 'q1', module: 'M01', stem: 's1', options: [{ key: 'A', text: 'a' }], answer: 'A' },
          { id: 'q2', module: 'M02', stem: 's2', options: [{ key: 'A', text: 'a' }], answer: 'A' },
        ],
      },
      {
        id: 'day14-set1',
        title: 'Practice Exam #2',
        dayLabel: 'Day 14',
        count: 2,
        questions: [
          { id: 'q3', module: 'M03', stem: 's3', options: [{ key: 'A', text: 'a' }], answer: 'A' },
          { id: 'q4', module: 'M04', stem: 's4', options: [{ key: 'A', text: 'a' }], answer: 'A' },
        ],
      },
    ],
    recall: [
      {
        id: 'day1',
        title: 'Day 1 Recall',
        day: 1,
        prompts: [
          { n: 1, prompt: 'CIA triad' },
          { n: 2, prompt: '5 hacking phases' },
        ],
        trapWarnings: [],
      },
      {
        id: 'day2',
        title: 'Day 2 Recall',
        day: 2,
        prompts: [{ n: 1, prompt: 'OSINT' }],
        trapWarnings: [],
      },
    ],
    misses: [
      { front: 'MAC spoofing', back: 'Authentication attack', fact: 'MAC spoofing', trap: 'swap' },
      { front: 'Fraggle', back: 'UDP echo', fact: 'Fraggle', trap: 'swap' },
    ],
  });

  assert.equal(hub.launch.exams, 2);
  assert.equal(hub.launch.examQuestions, 2);
  assert.equal(hub.launch.recall, 3);
  assert.equal(hub.launch.misses, 2);
});

test('launch examQuestions becomes null when exam lengths differ', () => {
  const hub = buildHubData(cert, notes, {
    flashcards: 0,
    quizzes: 0,
    exams: [
      {
        id: 'short',
        title: 'Short',
        dayLabel: 'Day 1',
        count: 1,
        questions: [{ id: 'q1', module: 'M01', stem: 's1', options: [], answer: 'A' }],
      },
      {
        id: 'long',
        title: 'Long',
        dayLabel: 'Day 2',
        count: 2,
        questions: [
          { id: 'q1', module: 'M01', stem: 's1', options: [], answer: 'A' },
          { id: 'q2', module: 'M02', stem: 's2', options: [], answer: 'A' },
        ],
      },
    ],
  });
  assert.equal(hub.launch.exams, 2);
  assert.equal(hub.launch.examQuestions, null);
  assert.equal(hub.launch.recall, 0);
  assert.equal(hub.launch.misses, 0);
});
