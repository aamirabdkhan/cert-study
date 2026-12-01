import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dueCountsByModule } from './due.ts';

const index = { version: 1 as const, cert: 'ceh', decks: { 'm01/h1': [{ cardId: 'a' }], 'm01/h2': [{ cardId: 'b' }, { cardId: 'c' }], 'm02/h1': [{ cardId: 'd' }] }, modules: [] };
const s = (due: number) => ({ ease: 2.5, intervalDays: 1, due, reps: 1, lapses: 0, lastReviewed: 0 });

test('dueCountsByModule totals due cards per module and section', () => {
  assert.deepEqual(dueCountsByModule(index, { a: s(10), b: s(11), c: s(9), d: s(10) }, 10), {
    m01: { total: 2, sections: { h1: 1, h2: 1 } },
    m02: { total: 1, sections: { h1: 1 } },
  });
});
