import assert from 'node:assert/strict';
import { test } from 'node:test';
import { todayState } from './today.ts';

test('todayState uses local calendar dates and clamps the sprint', () => {
  assert.deepEqual(todayState('2026-12-01', 31, new Date(2026, 11, 2)), { state: 'active', day: 2 });
  assert.deepEqual(todayState('2026-12-01', 31, new Date(2026, 10, 30)), { state: 'not-started', day: undefined });
  assert.deepEqual(todayState('2026-12-01', 31, new Date(2027, 0, 1)), { state: 'complete', day: undefined });
});
