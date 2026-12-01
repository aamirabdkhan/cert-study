import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseQuizNote } from './mcq.ts';
import { slugify } from './notes.ts';

export interface IngestDeckResult {
  file: string;
  cards: number;
}

export interface IngestQuizResult {
  file: string;
  questions: number;
  missingAnswers: number[];
}

export interface IngestSummary {
  decks: IngestDeckResult[];
  quizzes: IngestQuizResult[];
}

export interface IngestOptions {
  tsvDir?: string;
  quizDir?: string;
  outDir: string;
}

function parseTsvDeck(raw: string): { front: string; back: string }[] {
  return raw.split(/\r?\n/).flatMap((line) => {
    const [front, back] = line.split('\t');
    return front?.trim() && back?.trim() ? [{ front: front.trim(), back: back.trim() }] : [];
  });
}

/** Normalize a vault/Anki TSV export into clean `front\tback` lines for `parseTsvDeck`. */
export function normalizeTsvDeck(raw: string): { tsv: string; count: number } {
  const cleaned = raw
    .split(/\r?\n/)
    .filter((line) => !line.trimStart().startsWith('#'))
    .join('\n');
  const cards = parseTsvDeck(cleaned);
  const tsv = cards.length ? `${cards.map((c) => `${c.front}\t${c.back}`).join('\n')}\n` : '';
  return { tsv, count: cards.length };
}

/** Validate and normalize a vault MCQ quiz note using `parseQuizNote`. */
export function ingestQuizNote(markdown: string): {
  markdown: string;
  questionCount: number;
  missingAnswers: number[];
} {
  const normalized = `${markdown.replace(/\r\n?/g, '\n').trimEnd()}\n`;
  const quiz = parseQuizNote(normalized);
  const missingAnswers = quiz.questions.filter((q) => q.answer === null).map((q) => q.n);
  return { markdown: normalized, questionCount: quiz.questions.length, missingAnswers };
}

function listFiles(dir: string | undefined, ext: string): string[] {
  if (!dir || !existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => name.toLowerCase().endsWith(ext))
    .sort();
}

/** Convert vault TSV decks and quiz markdown notes into `decks/*.tsv` and `quizzes/*.md`. */
export function ingestCertContent({ tsvDir, quizDir, outDir }: IngestOptions): IngestSummary {
  const decks: IngestDeckResult[] = [];
  const quizzes: IngestQuizResult[] = [];

  const tsvFiles = listFiles(tsvDir, '.tsv');
  if (tsvFiles.length) mkdirSync(join(outDir, 'decks'), { recursive: true });
  for (const name of tsvFiles) {
    const { tsv, count } = normalizeTsvDeck(readFileSync(join(tsvDir!, name), 'utf8'));
    if (!count) continue;
    const file = `${slugify(name)}.tsv`;
    writeFileSync(join(outDir, 'decks', file), tsv, 'utf8');
    decks.push({ file, cards: count });
  }

  const quizFiles = listFiles(quizDir, '.md');
  if (quizFiles.length) mkdirSync(join(outDir, 'quizzes'), { recursive: true });
  for (const name of quizFiles) {
    const { markdown, questionCount, missingAnswers } = ingestQuizNote(
      readFileSync(join(quizDir!, name), 'utf8'),
    );
    if (!questionCount) continue;
    const file = `${slugify(name)}.md`;
    writeFileSync(join(outDir, 'quizzes', file), markdown, 'utf8');
    quizzes.push({ file, questions: questionCount, missingAnswers });
  }

  return { decks, quizzes };
}
