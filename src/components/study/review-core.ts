import type { Card } from '../../lib/study/deck.ts';
import { review, type Rating, type SrsState } from '../../lib/srs/schedule.ts';

export interface ReviewQueueEntry { card: Card; requeued: boolean; }
export interface ReviewSession { queue: ReviewQueueEntry[]; states: Record<string, SrsState>; }

export function createReviewSession(cards: Card[], states: Record<string, SrsState>, now: number): ReviewSession {
  return { queue: cards.filter((card) => !states[card.cardId] || states[card.cardId].due <= now).map((card) => ({ card, requeued: false })), states: { ...states } };
}

export function mergeReviewSession(session: ReviewSession, states: Record<string, SrsState>): ReviewSession {
  return { queue: session.queue, states: { ...session.states, ...states } };
}

export function nextCard(session: ReviewSession, rating: Rating, now: number): ReviewSession {
  const [current, ...rest] = session.queue;
  if (!current) return session;
  const state = review(session.states[current.card.cardId], rating, now);
  const queue = rating === 'again' && !current.requeued ? [...rest, { ...current, requeued: true }] : rest;
  return { queue, states: { ...session.states, [current.card.cardId]: state } };
}
