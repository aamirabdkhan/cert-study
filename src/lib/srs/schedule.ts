export interface SrsState {
  ease: number;
  intervalDays: number;
  due: number;
  reps: number;
  lapses: number;
  lastReviewed: number;
}

export type Rating = 'again' | 'hard' | 'good' | 'easy';

const DAY = 86_400_000;
const LEARNING_DAYS = 1 / 1_440;
const MIN_EASE = 1.3;

export function initialState(now: number): SrsState {
  return { ease: 2.5, intervalDays: 0, due: now, reps: 0, lapses: 0, lastReviewed: now };
}

export function review(state: SrsState | undefined, rating: Rating, now: number): SrsState {
  const current = state ?? initialState(now);
  const first = current.reps === 0;
  let ease = current.ease;
  let intervalDays: number;
  let lapses = current.lapses;

  if (rating === 'again') {
    ease = Math.max(MIN_EASE, ease - 0.2);
    intervalDays = LEARNING_DAYS;
    lapses += 1;
  } else if (rating === 'hard') {
    ease = Math.max(MIN_EASE, ease - 0.15);
    intervalDays = first ? 0.5 : Math.max(LEARNING_DAYS, current.intervalDays * 1.2);
  } else if (rating === 'good') {
    intervalDays = first ? 1 : Math.max(1, current.intervalDays * ease);
  } else {
    intervalDays = first ? 4 : Math.max(1, current.intervalDays * ease * 1.3);
    ease += 0.15;
  }

  return { ease, intervalDays, due: now + intervalDays * DAY, reps: current.reps + 1, lapses, lastReviewed: now };
}
