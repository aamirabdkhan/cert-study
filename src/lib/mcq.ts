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
    const table = line.match(/^\|\s*(?:Q\s*)?(\d+)\s*\|\s*(.*?)\s*\|\s*(.*?)\s*\|?\s*$/i);
    if (table) {
      answers.set(Number(table[1]), {
        answer: table[2] || null,
        keyConcept: table[3],
      });
      continue;
    }
    const entry = line.match(/^\s*(?:[-*]\s*)?(?:Q(?:uestion)?\s*)?(\d+)\s*(?:[.:)\-])?\s+(.+?)\s*$/i);
    if (entry) answers.set(Number(entry[1]), { answer: entry[2], keyConcept: '' });
  }

  return answers;
}

function normalizeAnswer(value: string): string {
  return value
    .replace(/[\`*_~]/g, '')
    .trim()
    .replace(/^[\s"'“”]+|[\s."'“”!?;,:\)\]]+$/g, '')
    .trim()
    .toLowerCase();
}

function resolveAnswer(answer: string | null | undefined, options: string[]): string | null {
  if (!answer) return null;
  const normalized = normalizeAnswer(answer);
  const letter = normalized.match(/^[a-z]$/i);
  if (letter) {
    const option = options[letter[0].toUpperCase().charCodeAt(0) - 65];
    if (option) return option;
  }
  if (/^\d+$/.test(normalized)) {
    const option = options[Number(normalized) - 1];
    if (option) return option;
  }
  const exact = options.find((option) => normalizeAnswer(option) === normalized);
  if (exact) return exact;
  const abbreviated = options.filter((option) => {
    const normalizedOption = normalizeAnswer(option);
    return normalizedOption.startsWith(normalized) || normalized.startsWith(normalizedOption);
  });
  return abbreviated.length === 1 ? abbreviated[0]! : null;
}

export function parseQuizNote(markdown: string): Quiz {
  const answerKeyMatch = markdown.match(/^(?:#{1,6}\s+)?(?:answer\s*key|answers?)\s*:?\s*$/im);
  const questionSection = answerKeyMatch?.index === undefined
    ? markdown
    : markdown.slice(0, answerKeyMatch.index);
  const answers = parseAnswerKey(answerKeyMatch?.index === undefined
    ? ''
    : markdown.slice(answerKeyMatch.index));
  const questions: Question[] = [];
  const blocks: { n: number; stem: string; options: { checked: boolean; text: string }[] }[] = [];
  let block: typeof blocks[number] | undefined;

  for (const line of questionSection.split(/\r?\n/)) {
    const heading = line.match(/^\s*\*\*(\d+)\.\s*(.*?)\*\*\s*$/);
    if (heading) {
      block = { n: Number(heading[1]), stem: heading[2].trim(), options: [] };
      blocks.push(block);
      continue;
    }
    const option = line.match(/^\s*-\s*\[([ xX])\]\s*(.+?)\s*$/);
    if (block && option) block.options.push({ checked: option[1].toLowerCase() === 'x', text: option[2] });
  }

  for (const block of blocks) {
    if (block.options.length < 2) continue;
    const checked = block.options.filter((option) => option.checked);
    if (checked.length > 1) continue;
    const options = block.options.map((option) => option.text);
    const key = answers.get(block.n);
    const answer = resolveAnswer(key?.answer ?? checked[0]?.text, options);
    if (!answer) continue;
    questions.push({
      n: block.n,
      stem: block.stem,
      options,
      answer,
      keyConcept: key?.keyConcept ?? '',
    });
  }

  return { questions };
}
