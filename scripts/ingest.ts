import { resolve } from 'node:path';
import { ingestCertContent } from '../src/lib/ingest.ts';

function argValue(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  return idx >= 0 ? process.argv[idx + 1] : undefined;
}

const cert = argValue('--cert') ?? 'ceh';
const tsvDir = argValue('--tsv');
const quizDir = argValue('--quizzes');
const outDir = resolve(argValue('--out') ?? `src/content/certs/${cert}`);

if (!tsvDir && !quizDir) {
  console.error(
    'Usage: npm run ingest -- --cert <id> [--tsv <vault-tsv-dir>] [--quizzes <vault-quiz-dir>] [--out <cert-dir>]',
  );
  process.exit(1);
}

const summary = ingestCertContent({
  tsvDir: tsvDir ? resolve(tsvDir) : undefined,
  quizDir: quizDir ? resolve(quizDir) : undefined,
  outDir,
});

for (const deck of summary.decks) {
  console.log(`deck  ${deck.file} (${deck.cards} cards)`);
}
for (const quiz of summary.quizzes) {
  const warn = quiz.missingAnswers.length
    ? ` [missing answer key for Q: ${quiz.missingAnswers.join(', ')}]`
    : '';
  console.log(`quiz  ${quiz.file} (${quiz.questions} questions)${warn}`);
}
