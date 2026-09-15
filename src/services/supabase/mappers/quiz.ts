import type { Quiz, QuizAttempt } from '@/types/entities';

export interface QuizRow {
  id: string;
  scope: Quiz['scope'];
  kind: Quiz['kind'];
  course_id: string;
  module_id: string | null;
  lesson_id: string | null;
  title: string;
  time_limit_seconds: number | null;
  passing_score_percent: number;
  created_at: string;
  updated_at: string;
  // Embedded via Postgrest `select('*, quiz_questions(question_id, sort_order)')`.
  quiz_questions?: { question_id: string; sort_order: number }[] | null;
}

export function mapQuiz(row: QuizRow): Quiz {
  return {
    id: row.id,
    scope: row.scope,
    kind: row.kind,
    courseId: row.course_id,
    moduleId: row.module_id ?? undefined,
    lessonId: row.lesson_id ?? undefined,
    title: row.title,
    questionIds: (row.quiz_questions ?? [])
      .slice()
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((q) => q.question_id),
    timeLimitSeconds: row.time_limit_seconds ?? undefined,
    passingScorePercent: row.passing_score_percent,
  };
}

export interface QuizAttemptRow {
  id: string;
  user_id: string;
  quiz_id: string;
  answered: Record<string, string> | null;
  score_percent: number | string;
  correct_count: number;
  total_count: number;
  started_at: string;
  completed_at: string | null;
}

export function mapQuizAttempt(row: QuizAttemptRow): QuizAttempt {
  return {
    id: row.id,
    userId: row.user_id,
    quizId: row.quiz_id,
    answeredChoiceIdByQuestionId: row.answered ?? {},
    scorePercent: Number(row.score_percent),
    correctCount: row.correct_count,
    totalCount: row.total_count,
    startedAt: row.started_at,
    completedAt: row.completed_at ?? undefined,
  };
}
