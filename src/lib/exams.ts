export interface ExamOption {
  key: string;
  text: string;
}

export interface Question {
  id: string;
  module: string;
  stem: string;
  options: ExamOption[];
  answer: string | null;
  explanation?: string;
}

export interface ExamDef {
  id: string;
  title: string;
  dayLabel: string;
  count: number;
  questions: Question[];
}

export interface ModuleScore {
  correct: number;
  total: number;
}

export interface ExamScore {
  correct: number;
  total: number;
  pct: number;
  perModule: Record<string, ModuleScore>;
}

type ExamModuleEntry = ExamDef | { default: ExamDef };

const examFiles = import.meta.env
  ? import.meta.glob<{ default: ExamDef }>('../content/certs/*/exams/*.json', {
      eager: true,
    })
  : {};

/** Filter and sort exam definitions for one cert from a glob map. */
export function buildExamList(
  files: Record<string, ExamModuleEntry>,
  certId: string,
): ExamDef[] {
  const exams: ExamDef[] = [];

  for (const [path, mod] of Object.entries(files)) {
    const match = path.match(/\/certs\/([^/]+)\/exams\/[^/]+\.json$/);
    if (match?.[1] !== certId) continue;
    exams.push('default' in mod ? mod.default : mod);
  }

  return exams.sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
}

/** Load all bundled exam definitions for a certification. */
export function loadExams(certId: string): ExamDef[] {
  return buildExamList(examFiles, certId);
}

/** Load a single exam definition by cert and exam ID, or null if absent. */
export function loadExam(certId: string, examId: string): ExamDef | null {
  return loadExams(certId).find((exam) => exam.id === examId) ?? null;
}

/** Score exam answers against keyed questions, excluding null/empty answer keys. */
export function scoreExam(
  answers: Record<string, string>,
  exam: ExamDef | Pick<ExamDef, 'questions'>,
): ExamScore {
  let correct = 0;
  let total = 0;
  const perModule: Record<string, ModuleScore> = {};

  for (const question of exam.questions) {
    const answer = question.answer?.trim();
    if (!answer) continue;

    const isCorrect = answers[question.id] === answer;
    total += 1;
    if (isCorrect) correct += 1;

    const mod = (perModule[question.module] ??= { correct: 0, total: 0 });
    mod.total += 1;
    if (isCorrect) mod.correct += 1;
  }

  return {
    correct,
    total,
    pct: total ? Math.round((correct / total) * 100) : 0,
    perModule,
  };
}
