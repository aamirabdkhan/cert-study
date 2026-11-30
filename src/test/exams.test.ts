import assert from 'node:assert';
import { test } from 'node:test';
import {
  buildExamList,
  loadExam,
  loadExams,
  scoreExam,
  type ExamDef,
} from '../lib/exams.ts';

const sampleExam: ExamDef = {
  id: 'day7',
  title: 'Practice Exam #1',
  dayLabel: 'Day 7 · M01–M06',
  count: 3,
  questions: [
    {
      id: 'm01-q1',
      module: 'M01',
      stem: 'First question?',
      options: [
        { key: 'A', text: 'Alpha' },
        { key: 'B', text: 'Beta' },
      ],
      answer: 'A',
      explanation: 'Alpha is right.',
    },
    {
      id: 'm02-q1',
      module: 'M02',
      stem: 'Second question?',
      options: [
        { key: 'A', text: 'One' },
        { key: 'B', text: 'Two' },
      ],
      answer: 'B',
      explanation: 'Two is right.',
    },
    {
      id: 'm02-q2',
      module: 'M02',
      stem: 'Unkeyed question?',
      options: [
        { key: 'A', text: 'Yes' },
        { key: 'B', text: 'No' },
      ],
      answer: null,
      explanation: 'Pending key.',
    },
  ],
};

test('scoreExam scores 2 right and excludes 1 null-answer question from total', () => {
  const result = scoreExam(
    {
      'm01-q1': 'A',
      'm02-q1': 'B',
      'm02-q2': 'A',
    },
    sampleExam,
  );

  assert.deepEqual(result, {
    correct: 2,
    total: 2,
    pct: 100,
    perModule: {
      M01: { correct: 1, total: 1 },
      M02: { correct: 1, total: 1 },
    },
  });
});

test('scoreExam excludes empty-string answers and computes pct and perModule', () => {
  const exam: ExamDef = {
    ...sampleExam,
    count: 4,
    questions: [
      ...sampleExam.questions.slice(0, 2),
      {
        id: 'm01-q2',
        module: 'M01',
        stem: 'Third question?',
        options: [{ key: 'C', text: 'Gamma' }],
        answer: 'C',
      },
      {
        id: 'm03-q1',
        module: 'M03',
        stem: 'Empty answer question?',
        options: [{ key: 'A', text: 'Skip' }],
        answer: '',
      },
    ],
  };

  const result = scoreExam(
    {
      'm01-q1': 'A',
      'm01-q2': 'D',
      'm03-q1': 'A',
    },
    exam,
  );

  assert.deepEqual(result, {
    correct: 1,
    total: 3,
    pct: 33,
    perModule: {
      M01: { correct: 1, total: 2 },
      M02: { correct: 0, total: 1 },
    },
  });
});

test('scoreExam returns zeroed result when no scorable questions exist', () => {
  const result = scoreExam({}, { ...sampleExam, count: 0, questions: [] });

  assert.deepEqual(result, {
    correct: 0,
    total: 0,
    pct: 0,
    perModule: {},
  });
});

test('buildExamList filters by certId and sorts naturally', () => {
  const day14: ExamDef = { ...sampleExam, id: 'day14-set1', title: 'Exam 2' };
  const otherCert: ExamDef = { ...sampleExam, id: 'sec1', title: 'Other' };

  const exams = buildExamList(
    {
      '../content/certs/ceh/exams/day14-set1.json': { default: day14 },
      '../content/certs/ceh/exams/day7.json': { default: sampleExam },
      '../content/certs/secplus/exams/sec1.json': { default: otherCert },
    },
    'ceh',
  );

  assert.deepEqual(
    exams.map((e) => e.id),
    ['day7', 'day14-set1'],
  );
});

test('loadExams and loadExam return empty/null for unknown cert or exam', () => {
  assert.deepEqual(loadExams('missing-cert'), []);
  assert.equal(loadExam('missing-cert', 'day7'), null);
});
