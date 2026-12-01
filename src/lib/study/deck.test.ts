import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseAnkiTsv, cardId } from './deck.ts';

test('parses tab-separated front/back into cards', () => {
  const cards = parseAnkiTsv('q1\ta1\nq2\ta2', 'm01', 'h1');
  assert.equal(cards.length, 2);
  assert.equal(cards[0].front, 'q1');
  assert.equal(cards[0].back, 'a1');
  assert.equal(cards[0].module, 'm01');
  assert.equal(cards[0].section, 'h1');
});

test('skips blank lines, single-column lines, and trailing-tab lines', () => {
  const cards = parseAnkiTsv('q1\ta1\n\nnolonetab\nq2\t\n\tonlyback\nq3\ta3', 'm01', 'h1');
  assert.deepEqual(cards.map((c) => c.front), ['q1', 'q3']);
});

test('ignores extra columns after front/back', () => {
  const cards = parseAnkiTsv('q1\ta1\ttag1\ttag2', 'm01', 'h1');
  assert.equal(cards.length, 1);
  assert.equal(cards[0].back, 'a1');
});

test('cardId is stable for same inputs and differs when front changes', () => {
  assert.equal(cardId('m01', 'h1', 'q1'), cardId('m01', 'h1', 'q1'));
  assert.notEqual(cardId('m01', 'h1', 'q1'), cardId('m01', 'h1', 'q2'));
  assert.match(cardId('m01', 'h1', 'q1'), /^[0-9a-f]{16}$/);
});
