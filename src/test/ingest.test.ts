import assert from 'node:assert';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { ingestCertContent, ingestQuizNote, normalizeTsvDeck } from '../lib/ingest.ts';

test('normalizeTsvDeck strips Anki headers and malformed lines', () => {
  const raw = '#separator:tab\r\n#html:false\r\n\r\n CIA Triad \t Confidentiality, Integrity, Availability \tcore\r\nbad line without tab\r\n';
  assert.deepEqual(normalizeTsvDeck(raw), {
    tsv: 'CIA Triad\tConfidentiality, Integrity, Availability\n',
    count: 1,
  });
});

test('ingestQuizNote parses question counts and flags blank answer-key cells', () => {
  const md = `**1. First question?**\r\n- [ ] Alpha\r\n- [ ] Beta\r\n\r\n**2. Second question?**\r\n- [ ] Yes\r\n- [ ] No\r\n\r\n### ANSWER KEY\r\n| Q | Answer | Key Concept |\r\n|---|---|---|\r\n| 1 | Beta | First concept. |\r\n| 2 |  | Missing key. |\r\n`;
  const res = ingestQuizNote(md);
  assert.equal(res.questionCount, 2);
  assert.deepEqual(res.missingAnswers, [2]);
  assert.ok(!res.markdown.includes('\r'));
});

test('ingestCertContent writes slugified decks and quizzes from vault folders', () => {
  const root = mkdtempSync(join(tmpdir(), 'cert-ingest-'));
  try {
    const tsvDir = join(root, 'vault-decks');
    const quizDir = join(root, 'vault-quizzes');
    const outDir = join(root, 'out-ceh');
    mkdirSync(tsvDir);
    mkdirSync(quizDir);

    writeFileSync(join(tsvDir, 'CEH v13 — M01 Intro.tsv'), '#separator:tab\nFront 1\tBack 1\n');
    writeFileSync(join(tsvDir, 'Empty Deck.tsv'), '#separator:tab\n');
    writeFileSync(
      join(quizDir, 'M02 — Recon Quiz.md'),
      '**1. Passive recon?**\n- [ ] WHOIS\n- [ ] SYN scan\n\n### ANSWER KEY\n| Q | Answer | Key Concept |\n|---|---|---|\n| 1 | WHOIS | Passive lookup. |\n',
    );
    writeFileSync(join(quizDir, 'Plain Note.md'), '# Just a regular note\n\nNo quiz questions here.\n');

    const summary = ingestCertContent({ tsvDir, quizDir, outDir });
    assert.deepEqual(summary, {
      decks: [{ file: 'ceh-v13-m01-intro.tsv', cards: 1 }],
      quizzes: [{ file: 'm02-recon-quiz.md', questions: 1, missingAnswers: [] }],
    });

    assert.equal(
      readFileSync(join(outDir, 'decks', 'ceh-v13-m01-intro.tsv'), 'utf8'),
      'Front 1\tBack 1\n',
    );
    assert.ok(
      readFileSync(join(outDir, 'quizzes', 'm02-recon-quiz.md'), 'utf8').includes('Passive recon?'),
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
