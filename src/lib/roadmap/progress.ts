export const DAILY_LOOP_TASKS = ['read', 'flashcards', 'recall', 'grade', 'audio'] as const;

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
const memory = new Map<string, boolean>();
const keyFor = (cert: string, day: number, taskId: string) => `cert-study:roadmap:${cert}:${day}:${taskId}`;
const browserStorage = (): StorageLike | undefined => {
  try { return window.localStorage; } catch { return undefined; }
};

export function getDayTask(cert: string, day: number, taskId: string, storage = browserStorage()): boolean {
  const key = keyFor(cert, day, taskId);
  try {
    if (storage) {
      const value = storage.getItem(key);
      if (value !== null) return value === 'true';
    }
  } catch {}
  return memory.get(key) ?? false;
}

export function setDayTask(cert: string, day: number, taskId: string, done: boolean, storage = browserStorage()): void {
  const key = keyFor(cert, day, taskId);
  memory.set(key, done);
  try {
    if (storage) storage.setItem(key, String(done));
  } catch {}
}

export function dayProgress(cert: string, day: number, taskIds: readonly string[] = DAILY_LOOP_TASKS, storage = browserStorage()) {
  return { done: taskIds.filter((taskId) => getDayTask(cert, day, taskId, storage)).length, total: taskIds.length };
}

export function clearRoadmapProgress(): void {
  memory.clear();
}
