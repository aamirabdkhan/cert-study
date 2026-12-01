import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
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
});
