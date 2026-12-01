import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { SrsState } from './schedule.ts';
import { mergeStates } from './merge.ts';

const state = (lastReviewed: number, reps = 1): SrsState => ({
  ease: 2.5, intervalDays: 1, due: lastReviewed + 86_400_000, reps, lapses: 0, lastReviewed,
});

test('mergeStates keeps union of local and remote card IDs', () => {
  const local = { local: state(10) };
  const remote = { remote: state(20) };
  assert.deepEqual(mergeStates(local, remote), { local: state(10), remote: state(20) });
});

test('mergeStates keeps state with newer lastReviewed in either direction', () => {
  assert.deepEqual(mergeStates({ card: state(20) }, { card: state(10) }), { card: state(20) });
  assert.deepEqual(mergeStates({ card: state(10) }, { card: state(20, 2) }), { card: state(20, 2) });
});

test('mergeStates uses remote state when timestamps match', () => {
  assert.deepEqual(mergeStates({ card: state(20, 1) }, { card: state(20, 2) }), { card: state(20, 2) });
});

test('mergeStates returns populated input when other input is empty', () => {
  assert.deepEqual(mergeStates({ card: state(10) }, {}), { card: state(10) });
  assert.deepEqual(mergeStates({}, { card: state(10) }), { card: state(10) });
});
