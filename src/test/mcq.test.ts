import assert from 'node:assert';
import { test } from 'node:test';
import { parseQuizNote } from '../lib/mcq.ts';

test('parseQuizNote maps MCQ blocks to their answer-key entries', () => {
  const quiz = parseQuizNote(`**1. First question?**
- [ ] Wrong
- [ ] Right

**2. Second question?**
- [ ] Alpha
- [ ] Beta

### ANSWER KEY
| Q | Answer | Key Concept |
|---|---|---|
| 1 | Right | First concept. |
| 2 | Beta | Second concept. |
`);

  assert.deepEqual(quiz.questions, [
    {
      n: 1,
      stem: 'First question?',
      options: ['Wrong', 'Right'],
      answer: 'Right',
      keyConcept: 'First concept.',
    },
    {
      n: 2,
      stem: 'Second question?',
      options: ['Alpha', 'Beta'],
      answer: 'Beta',
      keyConcept: 'Second concept.',
    },
  ]);
});

test('parseQuizNote flags a blank answer-key cell with null', () => {
  const quiz = parseQuizNote(`**1. Missing answer?**
- [ ] Alpha
- [ ] Beta

### ANSWER KEY
| Q | Answer | Key Concept |
|---|---|---|
| 1 |  | Needs review. |
`);

  assert.equal(quiz.questions[0]?.answer, null);
});

test('parseQuizNote uses a checked quiz option when no answer key exists', () => {
  const quiz = parseQuizNote(`**1. Pick correct**
- [ ] Wrong
- [x] Right
`);

  assert.equal(quiz.questions[0]?.answer, 'Right');
});
