import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { moduleById, readStudyIndex } from './load.ts';

const fixture = fileURLToPath(new URL('../../test/fixtures/study/_study.json', import.meta.url));

test('readStudyIndex loads modules from a study-index fixture', () => {
  const index = readStudyIndex(fixture);

  assert.equal(index.cert, 'fixture-cert');
  assert.equal(index.modules[0]?.title, 'Fixture module');
});

test('readStudyIndex returns empty default when index file is missing', () => {
  assert.deepEqual(readStudyIndex('/tmp/cert-study-no-study-index.json'), {
    version: 1,
    cert: '',
    decks: {},
    modules: [],
  });
});

test('moduleById returns matching module or undefined', () => {
  const index = readStudyIndex(fixture);

  assert.equal(moduleById(index, 'm01')?.code, 'M01');
  assert.equal(moduleById(index, 'missing'), undefined);
});
