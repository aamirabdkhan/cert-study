import { buildQuizIndex } from './quiz.ts';

const quizFiles = {
  ...import.meta.glob<string>('../content/certs/*/quizzes/*.md', {
    eager: true,
    query: '?raw',
    import: 'default',
  }),
  ...import.meta.glob<string>('../content/certs/*/modules/*quiz*.md', {
    eager: true,
    query: '?raw',
    import: 'default',
  }),
};

export function loadQuizzes(certId: string) {
  return buildQuizIndex(quizFiles, certId);
}
