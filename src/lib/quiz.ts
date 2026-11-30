import { parseQuizNote, type Quiz } from './mcq.ts';
import { slugify } from './notes.ts';

export type QuizScore = {
  correct: number;
  total: number;
  unscored: number;
};

type ScorableQuestion = { n: number; answer: string | null };

export function scoreQuiz(questions: ScorableQuestion[], answers: Record<number, string>): QuizScore {
  return questions.reduce<QuizScore>((score, question) => {
    if (!question.answer) return { ...score, unscored: score.unscored + 1 };
    return {
      ...score,
      total: score.total + 1,
      correct: score.correct + Number(answers[question.n] === question.answer),
    };
  }, { correct: 0, total: 0, unscored: 0 });
}

export function buildQuizIndex(files: Record<string, string>, certId: string): Record<string, Quiz> {
  const quizzes: Record<string, Quiz> = {};

  for (const [path, markdown] of Object.entries(files)) {
    const match = path.match(/\/certs\/([^/]+)\/(?:quizzes|modules)\/([^/]+)\.md$/);
    if (match?.[1] === certId) quizzes[slugify(match[2])] = parseQuizNote(markdown);
  }

  return quizzes;
}

export function selectQuiz(quizzes: Record<string, Quiz>, quiz: string): Quiz {
  return quizzes[slugify(quiz)] ?? { questions: [] };
}
