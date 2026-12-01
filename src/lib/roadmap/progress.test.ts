import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clearRoadmapProgress, dayProgress, getDayTask, setDayTask } from './progress.ts';

class StorageStub {
  values = new Map<string, string>();
  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) { this.values.set(key, value); }
  removeItem(key: string) { this.values.delete(key); }
}

test('roadmap progress persists a day task and totals the daily loop', () => {
  const storage = new StorageStub();
  clearRoadmapProgress();
  setDayTask('ceh', 1, 'read', true, storage);
  setDayTask('ceh', 1, 'audio', true, storage);
  assert.equal(getDayTask('ceh', 1, 'read', storage), true);
  assert.deepEqual(dayProgress('ceh', 1, undefined, storage), { done: 2, total: 5 });
});

test('roadmap progress uses memory when storage is blocked', () => {
  const blocked = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); }, removeItem() { throw new Error('blocked'); } };
  clearRoadmapProgress();
  setDayTask('ceh', 2, 'read', true, blocked);
  assert.equal(getDayTask('ceh', 2, 'read', blocked), true);
});
