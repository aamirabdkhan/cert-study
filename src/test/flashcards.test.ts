import assert from 'node:assert';
import { test } from 'node:test';
import { loadDecks, parseTsvDeck, selectDeck } from '../lib/flashcards.ts';

test('parseTsvDeck returns one card per non-empty TSV line', () => {
  assert.deepEqual(
    parseTsvDeck('q1\ta1\n\nq2\ta2\n'),
    [
      { front: 'q1', back: 'a1' },
      { front: 'q2', back: 'a2' },
    ],
  );
});

test('parseTsvDeck trims cards and skips malformed lines', () => {
  assert.deepEqual(
    parseTsvDeck(' q1 \t a1 \nno separator\n\tmissing front\nmissing back\t\n'),
    [{ front: 'q1', back: 'a1' }],
  );
});

test('loadDecks returns no decks for an unknown cert', () => {
  assert.deepEqual(loadDecks('missing-cert'), {});
});

test('selectDeck resolves route names with spaces and em dashes', () => {
  const cards = [{ front: 'Question', back: 'Answer' }];

  assert.deepEqual(selectDeck({ 'm01-intro-review': cards }, 'M01 Intro — Review'), cards);
});
