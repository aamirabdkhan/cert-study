import type { ExamDef, Question } from './exams.ts';

export const EXAM_DURATION_MS = 4 * 60 * 60 * 1000;

export interface ExamRunnerState {
  currentIndex: number;
  answers: Record<string, string>;
  flagged: string[];
  deadline: number | null;
  remainingMs: number;
  paused: boolean;
  submitted: boolean;
}

export type NavCellStatus = 'current' | 'flagged' | 'answered' | 'unanswered';

export interface NavCell {
  index: number;
  number: number;
  id: string;
  current: boolean;
  answered: boolean;
  flagged: boolean;
  status: NavCellStatus;
}

export interface WrongReviewItem {
  number: number;
  id: string;
  module: string;
  stem: string;
  selectedKey: string | null;
  selectedText: string | null;
  correctKey: string;
  correctText: string;
  explanation?: string;
}

/** Create a fresh 4-hour exam runner state starting at Q1. */
export function createInitialRunnerState(
  now: number,
  durationMs = EXAM_DURATION_MS,
): ExamRunnerState {
  const safeDuration = Math.max(0, durationMs);
  return {
    currentIndex: 0,
    answers: {},
    flagged: [],
    deadline: now + safeDuration,
    remainingMs: safeDuration,
    paused: false,
    submitted: false,
  };
}

/** Compute remaining milliseconds, keeping time frozen while paused. */
export function getRemainingMs(
  state: Pick<ExamRunnerState, 'paused' | 'deadline' | 'remainingMs'>,
  now: number,
): number {
  if (state.paused || state.deadline === null) {
    return Math.max(0, state.remainingMs);
  }
  return Math.max(0, state.deadline - now);
}

/** Format milliseconds as H:MM:SS for the mono exam countdown. */
export function formatRemainingTime(ms: number): string {
  const totalSeconds = Math.ceil(Math.max(0, ms) / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/** Restore persisted runner state safely, falling back to a fresh attempt if invalid. */
export function restoreRunnerState(
  raw: unknown,
  questionCount: number,
  now: number,
  durationMs = EXAM_DURATION_MS,
): ExamRunnerState {
  if (!raw || typeof raw !== 'object') {
    return createInitialRunnerState(now, durationMs);
  }

  const candidate = raw as Record<string, unknown>;
  const maxIndex = Math.max(0, questionCount - 1);
  const rawIndex = typeof candidate.currentIndex === 'number' && Number.isFinite(candidate.currentIndex)
    ? Math.trunc(candidate.currentIndex)
    : 0;
  const currentIndex = Math.min(Math.max(0, rawIndex), maxIndex);

  const answers: Record<string, string> = {};
  if (candidate.answers && typeof candidate.answers === 'object') {
    for (const [key, value] of Object.entries(candidate.answers)) {
      if (typeof value === 'string' && value.length > 0) answers[key] = value;
    }
  }

  const flagged = Array.isArray(candidate.flagged)
    ? [...new Set(candidate.flagged.filter((item): item is string => typeof item === 'string'))]
    : [];

  const paused = candidate.paused === true;
  const submitted = candidate.submitted === true;
  const rawRemaining = typeof candidate.remainingMs === 'number' && Number.isFinite(candidate.remainingMs)
    ? Math.min(Math.max(0, candidate.remainingMs), durationMs)
    : durationMs;
  const rawDeadline = typeof candidate.deadline === 'number' && Number.isFinite(candidate.deadline)
    ? candidate.deadline
    : null;

  const deadline = paused || submitted ? null : (rawDeadline ?? now + rawRemaining);
  const remainingMs = paused || submitted
    ? rawRemaining
    : Math.max(0, (deadline ?? now) - now);

  return {
    currentIndex,
    answers,
    flagged,
    deadline,
    remainingMs,
    paused,
    submitted,
  };
}

/** Toggle pause/resume while preserving remaining exam time across pauses. */
export function togglePauseState(state: ExamRunnerState, now: number): ExamRunnerState {
  if (state.submitted) return state;
  if (!state.paused) {
    return {
      ...state,
      paused: true,
      remainingMs: getRemainingMs(state, now),
      deadline: null,
    };
  }
  const remainingMs = Math.max(0, state.remainingMs);
  return {
    ...state,
    paused: false,
    remainingMs,
    deadline: now + remainingMs,
  };
}

/** Record an option selection for one question unless paused or submitted. */
export function selectAnswer(
  state: ExamRunnerState,
  questionId: string,
  optionKey: string,
): ExamRunnerState {
  if (state.submitted || state.paused) return state;
  return {
    ...state,
    answers: { ...state.answers, [questionId]: optionKey },
  };
}

/** Toggle the review flag for one question. */
export function toggleFlag(state: ExamRunnerState, questionId: string): ExamRunnerState {
  if (state.submitted) return state;
  const exists = state.flagged.includes(questionId);
  return {
    ...state,
    flagged: exists
      ? state.flagged.filter((id) => id !== questionId)
      : [...state.flagged, questionId],
  };
}

/** Build 1–N navigator cell states reflecting current, flagged, and answered status. */
export function buildNavCells(
  questions: readonly Pick<Question, 'id'>[],
  state: Pick<ExamRunnerState, 'currentIndex' | 'answers' | 'flagged'>,
): NavCell[] {
  const flaggedSet = new Set(state.flagged);

  return questions.map((question, index) => {
    const current = index === state.currentIndex;
    const answered = Boolean(state.answers[question.id]);
    const flagged = flaggedSet.has(question.id);
    const status: NavCellStatus = current
      ? 'current'
      : flagged
        ? 'flagged'
        : answered
          ? 'answered'
          : 'unanswered';

    return {
      index,
      number: index + 1,
      id: question.id,
      current,
      answered,
      flagged,
      status,
    };
  });
}

/** Summarize answered and flagged counts for the runner header/navigator. */
export function summarizeExamProgress(
  questions: readonly Pick<Question, 'id'>[],
  state: Pick<ExamRunnerState, 'answers' | 'flagged'>,
): { answered: number; flagged: number; total: number } {
  const flaggedSet = new Set(state.flagged);
  let answered = 0;
  let flagged = 0;

  for (const question of questions) {
    if (state.answers[question.id]) answered += 1;
    if (flaggedSet.has(question.id)) flagged += 1;
  }

  return { answered, flagged, total: questions.length };
}

/** Collect wrong or unanswered keyed questions for post-submit review. */
export function buildWrongReview(
  exam: Pick<ExamDef, 'questions'>,
  answers: Record<string, string>,
): WrongReviewItem[] {
  const wrong: WrongReviewItem[] = [];

  exam.questions.forEach((question, index) => {
    const correctKey = question.answer?.trim();
    if (!correctKey) return;

    const selectedKey = answers[question.id] ?? null;
    if (selectedKey === correctKey) return;

    const selectedText = selectedKey
      ? question.options.find((opt) => opt.key === selectedKey)?.text ?? null
      : null;
    const correctText = question.options.find((opt) => opt.key === correctKey)?.text ?? correctKey;

    wrong.push({
      number: index + 1,
      id: question.id,
      module: question.module,
      stem: question.stem,
      selectedKey,
      selectedText,
      correctKey,
      correctText,
      explanation: question.explanation,
    });
  });

  return wrong;
}
