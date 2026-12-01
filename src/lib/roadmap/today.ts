export type SprintState = 'active' | 'not-started' | 'complete';

export function todayState(startDate: string, totalDays: number, now = new Date()): { state: SprintState; day: number | undefined } {
  const match = startDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match || totalDays < 1) return { state: 'not-started', day: undefined };
  const start = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const localToday = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const day = Math.floor((localToday - start) / 86_400_000) + 1;
  if (day < 1) return { state: 'not-started', day: undefined };
  if (day > totalDays) return { state: 'complete', day: undefined };
  return { state: 'active', day };
}
