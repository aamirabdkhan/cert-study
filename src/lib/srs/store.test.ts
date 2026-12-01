import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { SrsState } from './schedule.ts';
import { dueCount, localStorageBackend } from './store.ts';

const state = (due: number): SrsState => ({ ease: 2.5, intervalDays: 1, due, reps: 1, lapses: 0, lastReviewed: 0 });

test('local storage backend round-trips states', () => {
  const saved = globalThis.localStorage;
  const data = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => data.set(key, value) } });
  const backend = localStorageBackend();
  backend.set('card-1', state(10));
  assert.deepEqual(backend.getAll()['card-1'], state(10));
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: saved });
});

test('dueCount intersects requested card IDs and ignores unknown stored rows', () => {
  assert.equal(dueCount({ due: state(10), later: state(11), old: state(1) }, ['due', 'later'], 10), 1);
});

test('dueCount counts a duplicate card ID once', () => {
  assert.equal(dueCount({ due: state(10) }, ['due', 'due'], 10), 1);
});

test('throwing local storage falls back to session memory', () => {
  const saved = globalThis.localStorage;
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } } });
  const backend = localStorageBackend();
  backend.set('card-1', state(10));
  assert.deepEqual(backend.getAll()['card-1'], state(10));
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: saved });
});
