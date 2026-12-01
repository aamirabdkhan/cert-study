import assert from 'node:assert/strict';
import { test } from 'node:test';
import { initialState, review } from './schedule.ts';

const DAY = 86_400_000;
const NOW = 1_700_000_000_000;

test('first good review schedules fresh card for one day', () => {
  const next = review(undefined, 'good', NOW);
  assert.equal(next.intervalDays, 1);
  assert.equal(next.due, NOW + DAY);
  assert.equal(next.reps, 1);
});

test('again sends card to learning and records lapse without dropping ease below floor', () => {
  const next = review({ ...initialState(NOW), ease: 1.3 }, 'again', NOW);
  assert.ok(next.intervalDays > 0 && next.intervalDays < 1);
  assert.equal(next.lapses, 1);
  assert.equal(next.ease, 1.3);
});

test('successive good reviews multiply interval by ease', () => {
  const first = review(undefined, 'good', NOW);
  const second = review(first, 'good', NOW + DAY);
  assert.equal(second.intervalDays, 2.5);
  assert.equal(second.due, NOW + DAY + 2.5 * DAY);
});

test('easy grows a mature card faster than good', () => {
  const state = { ...initialState(NOW), intervalDays: 10, reps: 2 };
  assert.ok(review(state, 'easy', NOW).intervalDays > review(state, 'good', NOW).intervalDays);
});
