import assert from 'node:assert';
import { test } from 'node:test';
import { buildQuizIndex, scoreQuiz } from '../lib/quiz.ts';

test('scoreQuiz excludes questions without answer keys', () => {
  const result = scoreQuiz([
    { n: 1, answer: 'Correct' },
    { n: 2, answer: null },
    { n: 3, answer: 'Beta' },
  ], {
    1: 'Correct',
    2: 'Anything',
    3: 'Wrong',
  });

  assert.deepEqual(result, { correct: 1, total: 2, unscored: 1 });
});

test('buildQuizIndex uses slugified quiz filenames for one cert', () => {
  const quizzes = buildQuizIndex({
    '../content/certs/ceh/quizzes/Session 1 — Recon.md': `**1. Pick one**
- [ ] First
- [ ] Second

### ANSWER KEY
| Q | Answer | Key Concept |
|---|---|---|
| 1 | Second | Recon. |`,
    '../content/certs/other/quizzes/Session 1.md': '',
  }, 'ceh');

  assert.deepEqual(Object.keys(quizzes), ['session-1-recon']);
  assert.equal(quizzes['session-1-recon']?.questions[0]?.answer, 'Second');
});
