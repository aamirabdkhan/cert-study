export interface Question {
  n: number;
  stem: string;
  options: string[];
  answer: string | null;
  keyConcept: string;
}

export interface Quiz {
  questions: Question[];
}

type AnswerKey = { answer: string | null; keyConcept: string };

function parseAnswerKey(markdown: string): Map<number, AnswerKey> {
  const answers = new Map<number, AnswerKey>();

  for (const line of markdown.split(/\r?\n/)) {
    const match = line.match(/^\|\s*(\d+)\s*\|\s*(.*?)\s*\|\s*(.*?)\s*\|?\s*$/);
    if (match) {
      answers.set(Number(match[1]), {
        answer: match[2] || null,
        keyConcept: match[3],
      });
    }
  }

  return answers;
}

export function parseQuizNote(markdown: string): Quiz {
  const answerKeyMatch = markdown.match(/^#{1,6}\s+.*answer\s*key.*$/im);
  const questionSection = answerKeyMatch?.index === undefined
    ? markdown
    : markdown.slice(0, answerKeyMatch.index);
  const answers = parseAnswerKey(answerKeyMatch?.index === undefined
    ? ''
    : markdown.slice(answerKeyMatch.index));
  const questions: Question[] = [];
  const blocks = /\*\*(\d+)\.\s*([\s\S]*?)\*\*\s*\n([\s\S]*?)(?=\n\s*\*\*\d+\.|\n#{1,6}\s|$)/g;

  for (const match of questionSection.matchAll(blocks)) {
    const checkedOptions = [...match[3].matchAll(/^\s*-\s*\[([ xX])\]\s*(.+?)\s*$/gm)];
    const options = checkedOptions.map((option) => option[2]);
    if (!options.length) continue;

    const n = Number(match[1]);
    const key = answers.get(n);
    questions.push({
      n,
      stem: match[2].trim(),
      options,
      answer: key?.answer ?? checkedOptions.find((option) => option[1].toLowerCase() === 'x')?.[2] ?? null,
      keyConcept: key?.keyConcept ?? '',
    });
  }

  return { questions };
}
