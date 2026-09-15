import type { Test, TestAttempt } from '@/types/entities';

export interface TestRow {
  id: string;
  exam_category_id: string;
  title: string;
  description: string | null;
  type: Test['type'];
  duration_seconds: number;
  price_etb: number | string;
  price_usd: number | string;
  active_discount_id: string | null;
  passing_score_percent: number | null;
  scheduled_start_at: string | null;
  scheduled_end_at: string | null;
  year: number | null;
  institution: string | null;
  status: Test['status'];
  created_at: string;
  updated_at: string;
  // Embedded via Postgrest `select('*, test_questions(question_id, sort_order)')`.
  // RLS (test_questions_select: has_test_access(test_id)) means this comes
  // back empty for a catalog-visible-but-unpurchased paid test — that is not
  // an absence of questions, just an access boundary. See questionCount.
  test_questions?: { question_id: string; sort_order: number }[] | null;
}

/**
 * Pure row->entity mapping only — never queries the database itself.
 * `questionCount` is resolved by the repository (directly from the embedded
 * `test_questions` when non-empty, otherwise via the `test_question_count`
 * RPC) and passed in already computed.
 */
export function mapTest(row: TestRow, questionCount: number): Test {
  return {
    id: row.id,
    examCategoryId: row.exam_category_id,
    title: row.title,
    description: row.description ?? undefined,
    type: row.type,
    questionIds: (row.test_questions ?? [])
      .slice()
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((q) => q.question_id),
    durationSeconds: row.duration_seconds,
    pricing: {
      price: { etb: Number(row.price_etb), usd: Number(row.price_usd) },
      activeDiscountId: row.active_discount_id ?? undefined,
    },
    questionCount,
    passingScorePercent: row.passing_score_percent ?? undefined,
    scheduledStartAt: row.scheduled_start_at ?? undefined,
    scheduledEndAt: row.scheduled_end_at ?? undefined,
    year: row.year ?? undefined,
    institution: row.institution ?? undefined,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export interface TestAttemptRow {
  id: string;
  user_id: string;
  test_id: string;
  exam_category_id: string;
  answered: Record<string, string> | null;
  score_percent: number | string;
  correct_count: number;
  total_count: number;
  started_at: string;
  completed_at: string | null;
  duration_seconds: number | null;
  status: TestAttempt['status'];
  created_at: string;
  updated_at: string;
}

export function mapTestAttempt(row: TestAttemptRow): TestAttempt {
  return {
    id: row.id,
    userId: row.user_id,
    testId: row.test_id,
    examCategoryId: row.exam_category_id,
    answeredChoiceIdByQuestionId: row.answered ?? {},
    scorePercent: Number(row.score_percent),
    correctCount: row.correct_count,
    totalCount: row.total_count,
    startedAt: row.started_at,
    completedAt: row.completed_at ?? undefined,
    durationSeconds: row.duration_seconds ?? undefined,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
