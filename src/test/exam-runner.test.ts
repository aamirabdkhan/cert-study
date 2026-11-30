import assert from 'node:assert';
import { test } from 'node:test';
import {
  EXAM_DURATION_MS,
  buildNavCells,
  buildWrongReview,
  createInitialRunnerState,
  formatRemainingTime,
  getRemainingMs,
  restoreRunnerState,
  selectAnswer,
  summarizeExamProgress,
  toggleFlag,
  togglePauseState,
} from '../lib/exam-runner.ts';
import type { ExamDef } from '../lib/exams.ts';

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

test('createInitialRunnerState sets 4-hour deadline and empty maps', () => {
  const now = 1_000_000;
  const state = createInitialRunnerState(now);

  assert.equal(EXAM_DURATION_MS, 4 * 60 * 60 * 1000);
  assert.deepEqual(state, {
    currentIndex: 0,
    answers: {},
    flagged: [],
    deadline: now + EXAM_DURATION_MS,
    remainingMs: EXAM_DURATION_MS,
    paused: false,
    submitted: false,
  });
});

test('getRemainingMs tracks elapsed time while running and freezes when paused', () => {
  const start = 10_000;
  const running = createInitialRunnerState(start);

  assert.equal(getRemainingMs(running, start + 60_000), EXAM_DURATION_MS - 60_000);
  assert.equal(getRemainingMs(running, start + EXAM_DURATION_MS + 5_000), 0);

  const paused = togglePauseState(running, start + 60_000);
  assert.equal(paused.paused, true);
  assert.equal(paused.deadline, null);
  assert.equal(paused.remainingMs, EXAM_DURATION_MS - 60_000);
  assert.equal(getRemainingMs(paused, start + 500_000), EXAM_DURATION_MS - 60_000);

  const resumed = togglePauseState(paused, start + 500_000);
  assert.equal(resumed.paused, false);
  assert.equal(resumed.deadline, start + 500_000 + (EXAM_DURATION_MS - 60_000));
  assert.equal(getRemainingMs(resumed, start + 510_000), EXAM_DURATION_MS - 70_000);
});

test('formatRemainingTime formats H:MM:SS cleanly', () => {
  assert.equal(formatRemainingTime(EXAM_DURATION_MS), '4:00:00');
  assert.equal(formatRemainingTime((3 * 3600 + 52 * 60 + 10) * 1000), '3:52:10');
  assert.equal(formatRemainingTime(59_000), '0:00:59');
  assert.equal(formatRemainingTime(0), '0:00:00');
});

test('restoreRunnerState recovers persisted answers, flags, index, and time', () => {
  const now = 5_000_000;
  const restored = restoreRunnerState(
    {
      currentIndex: 99,
      answers: { 'm01-q1': 'A', 'm02-q1': 123 },
      flagged: ['m02-q1', 42],
      deadline: now + 120_000,
      remainingMs: 120_000,
      paused: false,
      submitted: false,
    },
    sampleExam.questions.length,
    now,
  );

  assert.equal(restored.currentIndex, 2);
  assert.deepEqual(restored.answers, { 'm01-q1': 'A' });
  assert.deepEqual(restored.flagged, ['m02-q1']);
  assert.equal(getRemainingMs(restored, now + 10_000), 110_000);

  const fallback = restoreRunnerState(null, sampleExam.questions.length, now);
  assert.equal(fallback.currentIndex, 0);
  assert.deepEqual(fallback.answers, {});
});

test('buildNavCells reflects current, answered, flagged, and unanswered states', () => {
  let state = createInitialRunnerState(1_000);
  state = selectAnswer(state, 'm01-q1', 'A');
  state = toggleFlag(state, 'm02-q1');
  state = { ...state, currentIndex: 1 };

  const cells = buildNavCells(sampleExam.questions, state);
  assert.deepEqual(cells, [
    {
      index: 0,
      number: 1,
      id: 'm01-q1',
      current: false,
      answered: true,
      flagged: false,
      status: 'answered',
    },
    {
      index: 1,
      number: 2,
      id: 'm02-q1',
      current: true,
      answered: false,
      flagged: true,
      status: 'current',
    },
    {
      index: 2,
      number: 3,
      id: 'm02-q2',
      current: false,
      answered: false,
      flagged: false,
      status: 'unanswered',
    },
  ]);

  assert.deepEqual(summarizeExamProgress(sampleExam.questions, state), {
    answered: 1,
    flagged: 1,
    total: 3,
  });
});

test('buildWrongReview returns wrong and unanswered keyed items and skips null answers', () => {
  const wrong = buildWrongReview(sampleExam, {
    'm01-q1': 'B',
    'm02-q2': 'A',
  });

  assert.deepEqual(wrong, [
    {
      number: 1,
      id: 'm01-q1',
      module: 'M01',
      stem: 'First question?',
      selectedKey: 'B',
      selectedText: 'Beta',
      correctKey: 'A',
      correctText: 'Alpha',
      explanation: 'Alpha is right.',
    },
    {
      number: 2,
      id: 'm02-q1',
      module: 'M02',
      stem: 'Second question?',
      selectedKey: null,
      selectedText: null,
      correctKey: 'B',
      correctText: 'Two',
      explanation: 'Two is right.',
    },
  ]);
});
