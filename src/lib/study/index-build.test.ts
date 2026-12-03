import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cardId, type Card } from './deck.ts';
import { buildStudyIndex } from './index-build.ts';

const card = (section: string, front: string): Card => ({
  cardId: cardId('m01', section, front), module: 'm01', section, front, back: `${front} answer`,
});

test('buildStudyIndex groups cards and quiz counts by note section', () => {
  const index = buildStudyIndex({
    cert: 'ceh',
    modules: [{
      published: true,
      id: 'm01', code: 'M01', title: 'Introduction', day: 1,
      noteRoute: '/vault/certifications/ceh/day-01/hourly',
      noteMarkdown: '## Hour 2: Second\n\n## Hour 1: First',
      cards: [card('h1', 'one'), card('h1', 'two'), card('h1', 'three'), card('h2', 'four'), card('h2', 'five')],
      quizCounts: { h1: 5 },
    }],
  });

  assert.equal(index.version, 1);
  assert.equal(index.cert, 'ceh');
  assert.deepEqual(index.decks['m01/h1']?.map(({ front, back }) => ({ front, back })), [
    { front: 'one', back: 'one answer' }, { front: 'two', back: 'two answer' }, { front: 'three', back: 'three answer' },
  ]);
  assert.deepEqual(index.modules[0]?.sections.map(({ id, deck, quiz }) => ({ id, deck: deck.count, quiz: quiz.count })), [
    { id: 'h1', deck: 3, quiz: 5 },
    { id: 'h2', deck: 2, quiz: 0 },
  ]);
});

test('buildStudyIndex drops unpublished modules', () => {
  const index = buildStudyIndex({
    cert: 'ceh',
    modules: [{
      published: false,
      id: 'm02', code: 'M02', title: 'Private', day: 2, noteRoute: '/vault/private', noteMarkdown: '## Hour 1: Hidden',
      cards: [card('h1', 'hidden')], quizCounts: { h1: 1 },
    }],
  });

  assert.deepEqual(index.modules, []);
});

test('buildStudyIndex emits an empty deck for a note section without cards', () => {
  const index = buildStudyIndex({
    cert: 'ceh',
    modules: [{
      published: true,
      id: 'm01', code: 'M01', title: 'Introduction', day: 1, noteRoute: '/vault/m01',
      noteMarkdown: '## Hour 1: First\n## Hour 2: No deck', cards: [card('h1', 'one')], quizCounts: {},
    }],
  });

  assert.deepEqual(index.modules[0]?.sections[1]?.deck, { count: 0, cardIds: [] });
});

test('buildStudyIndex carries section quiz questions for the interactive route', () => {
  const index = buildStudyIndex({
    cert: 'ceh',
    modules: [{
      published: true, id: 'm01', code: 'M01', title: 'Introduction', day: 1,
      noteRoute: '/vault/m01', noteMarkdown: '## Hour 1: First', cards: [],
      quizCounts: { h1: { count: 1, questions: [{ question: 'Pick one', choices: ['A', 'B'], correctIndex: 1 }] } },
    }],
  });

  assert.deepEqual(index.modules[0]?.sections[0]?.quiz, {
    count: 1, questions: [{ question: 'Pick one', choices: ['A', 'B'], correctIndex: 1 }],
  });
});

test('buildStudyIndex emits module tools only for module-owned content', () => {
  const index = buildStudyIndex({
    cert: 'ceh',
    modules: [
      { published: true, id: 'm01', code: 'M01', title: 'Intro', day: 1, noteRoute: '/vault/m01', noteMarkdown: '', cards: [], quizCounts: {}, recall: { slug: 'recall-day1' }, misses: true, exam: { slug: 'm01-final' } },
      { published: true, id: 'm02', code: 'M02', title: 'Footprinting', day: 2, noteRoute: '/vault/m02', noteMarkdown: '', cards: [], quizCounts: {} },
    ],
  });

  assert.deepEqual(index.modules[0]?.recall, { slug: 'recall-day1' });
  assert.equal(index.modules[0]?.misses, true);
  assert.deepEqual(index.modules[0]?.exam, { slug: 'm01-final' });
  assert.equal(index.modules[1]?.recall, undefined);
  assert.equal(index.modules[1]?.misses, undefined);
  assert.equal(index.modules[1]?.exam, undefined);
});
