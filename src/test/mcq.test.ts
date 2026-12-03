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

test('parseQuizNote excludes an MCQ with no resolvable answer', () => {
  const quiz = parseQuizNote(`**1. Missing answer?**
- [ ] Alpha
- [ ] Beta

### ANSWER KEY
| Q | Answer | Key Concept |
|---|---|---|
| 1 |  | Needs review. |
`);

  assert.deepEqual(quiz.questions, []);
});

test('parseQuizNote uses a checked quiz option when no answer key exists', () => {
  const quiz = parseQuizNote(`**1. Pick correct**
- [ ] Wrong
- [x] Right
`);

  assert.equal(quiz.questions[0]?.answer, 'Right');
});

test('parseQuizNote keeps MCQs on either side of fill-in and open-ended questions', () => {
  const quiz = parseQuizNote(`**1. First MCQ?**
- [x] First answer
- [ ] First distractor

**2. Fill in blank: TCP uses port ____**

**3. Explain defense in depth.**

**4. Last MCQ?**
- [ ] Last distractor
- [x] Last answer
`);

  assert.deepEqual(quiz.questions.map((question) => ({ n: question.n, options: question.options, answer: question.answer })), [
    { n: 1, options: ['First answer', 'First distractor'], answer: 'First answer' },
    { n: 4, options: ['Last distractor', 'Last answer'], answer: 'Last answer' },
  ]);
});

test('parseQuizNote excludes multi-select questions', () => {
  const quiz = parseQuizNote(`**1. Pick every true statement.**
- [x] First true statement
- [x] Second true statement
- [ ] False statement
`);

  assert.deepEqual(quiz.questions, []);
});

test('parseQuizNote resolves answer-key letter and numeric keys', () => {
  const quiz = parseQuizNote(`**1. Letter key?**
- [ ] Alpha
- [ ] Bravo

**2. Numeric key?**
- [ ] One
- [ ] Two

## Answers:
Q1 B)
Q2 1
`);

  assert.deepEqual(quiz.questions.map((question) => question.answer), ['Bravo', 'One']);
});
