import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { moduleById, readRoadmap, readStudyIndex } from './load.ts';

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

test('readRoadmap loads a roadmap fixture and defaults when absent', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'roadmap-load-'));
  const file = path.join(dir, '_roadmap.json');
  fs.writeFileSync(file, JSON.stringify({ version: 1, startDate: '2026-12-01', days: [{ day: 1, date: 'Tue 01 Dec', focus: 'M01 Intro', type: 'teach', moduleId: 'm01' }] }));
  assert.equal(readRoadmap(file).days[0]?.moduleId, 'm01');
  assert.deepEqual(readRoadmap('/tmp/cert-study-no-roadmap-index.json'), { version: 1, startDate: '', days: [] });
});
