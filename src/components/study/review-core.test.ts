import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Card } from '../../lib/study/deck.ts';
import { createReviewSession, nextCard } from './review-core.ts';

const NOW = 1_700_000_000_000;
const cards: Card[] = [
  { cardId: 'one', module: 'm01', section: 'h1', front: 'one?', back: 'one.' },
  { cardId: 'two', module: 'm01', section: 'h1', front: 'two?', back: 'two.' },
];

test('new and due cards build a review queue', () => {
  const session = createReviewSession(cards, { two: { ease: 2.5, intervalDays: 1, due: NOW + 1, reps: 1, lapses: 0, lastReviewed: 0 } }, NOW);
  assert.deepEqual(session.queue.map((entry) => entry.card.cardId), ['one']);
});

test('again requeues card once, then rating every queued card terminates session', () => {
  let session = createReviewSession(cards, {}, NOW);
  session = nextCard(session, 'again', NOW);
  assert.deepEqual(session.queue.map((entry) => entry.card.cardId), ['two', 'one']);
  session = nextCard(session, 'good', NOW);
  session = nextCard(session, 'good', NOW);
  assert.equal(session.queue.length, 0);
});
