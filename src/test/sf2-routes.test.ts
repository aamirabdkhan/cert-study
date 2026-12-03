import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const src = path.resolve('src');

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(dir, entry.name);
    return entry.isDirectory() ? sourceFiles(entryPath) : [entryPath];
  });
}

test('source no longer imports removed flat flashcard or quiz loaders', () => {
  const forbidden = /from\s+['"][^'"]*lib\/(?:flashcards|quizzes)\.ts['"]/;
  const offenders = sourceFiles(src)
    .filter((file) => /\.(?:ts|tsx|astro)$/.test(file))
    .filter((file) => forbidden.test(readFileSync(file, 'utf8')));

  assert.deepEqual(offenders, []);
});

test('redirect map uses static-safe old study paths and module note slugs', () => {
  const config = readFileSync(path.resolve('astro.config.mjs'), 'utf8');

  assert.match(config, /['"]\/certs\/ceh\/flashcards['"]/);
  assert.match(config, /['"]\/certs\/ceh\/quizzes['"]/);
  assert.doesNotMatch(config, /\[deck\]|\[quiz\]/);
  assert.match(config, /['"]\/certs\/ceh\/m01-introduction['"]/);
  assert.match(config, /['"]\/certs\/ceh\/flashcards\/[^'"]+['"]/);
  assert.match(config, /['"]\/certs\/ceh\/quizzes\/[^'"]+['"]/);
  assert.match(config, /['"]\/certs\/ceh\/flashcards\/m01-introduction['"]/);
  assert.match(config, /['"]\/certs\/ceh\/flashcards\/m02-footprinting['"]/);
  assert.match(config, /['"]\/certs\/ceh\/quizzes\/m01-session-1-quiz['"]/);
  assert.match(config, /['"]\/certs\/ceh\/quizzes\/m02-session-1-quiz['"]/);
  assert.match(config, /['"]\/certs\/ceh\/m01-session-1-quiz['"]/);
});

test('study routes expose section quizzes and aggregate review', () => {
  assert.ok(existsSync(path.resolve('src/pages/certs/[cert]/[module]/[section]/quiz.astro')));
  assert.ok(existsSync(path.resolve('src/pages/certs/[cert]/review.astro')));
  assert.ok(readFileSync(path.resolve('src/components/study/StudyRun.astro'), 'utf8').includes('/${cert}/${module.id}/${section.id}/quiz'));
  assert.match(readFileSync(path.resolve('src/components/Nav.astro'), 'utf8'), /\/review/);
  const studyRun = readFileSync(path.resolve('src/components/study/StudyRun.astro'), 'utf8');
  assert.match(studyRun, /module\.recall/);
  assert.match(studyRun, /module\.misses/);
  assert.match(studyRun, /module\.exam/);
  assert.ok(studyRun.includes('/${cert}/${module.id}/recall'));
  assert.ok(studyRun.includes('/${cert}/${module.id}/misses'));
  assert.ok(existsSync(path.resolve('src/pages/certs/[cert]/[module]/recall.astro')));
  assert.ok(existsSync(path.resolve('src/pages/certs/[cert]/[module]/misses.astro')));
  assert.match(readFileSync(path.resolve('src/components/MissReview.astro'), 'utf8'), /No misses logged yet/);
});
