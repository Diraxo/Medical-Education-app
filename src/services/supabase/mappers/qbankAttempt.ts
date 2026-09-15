import type { QBankAttempt } from '@/types/entities';

export interface QBankAttemptQuestionRow {
  question_id: string;
  sort_order: number;
  answered_choice_id: string | null;
}

export interface QBankAttemptRow {
  id: string;
  user_id: string;
  score_percent: number | string;
  correct_count: number;
  total_count: number;
  started_at: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
  // Embedded via Postgrest `select('*, qbank_attempt_questions(...))')`, or
  // passed in directly by submitAttempt right after the linked rows are
  // inserted (see questionRepository.ts's sibling file).
  qbank_attempt_questions?: QBankAttemptQuestionRow[] | null;
}

/**
 * QBankAttempt is stored relationally (qbank_attempts + qbank_attempt_questions)
 * because — unlike QuizAttempt/TestAttempt, which snapshot answers as a jsonb
 * map against a fixed Quiz/Test question set — a QBank practice session's
 * question set has no backing Quiz/Test row to anchor it to (see the
 * QBankAttempt type doc in src/types/entities.ts). This mapper reconstructs
 * the flat domain shape (`questionIds` + `answeredChoiceIdByQuestionId`) from
 * the two tables.
 */
export function mapQBankAttempt(row: QBankAttemptRow): QBankAttempt {
  const links = (row.qbank_attempt_questions ?? []).slice().sort((a, b) => a.sort_order - b.sort_order);
  const answeredChoiceIdByQuestionId: Record<string, string> = {};
  links.forEach((link) => {
    if (link.answered_choice_id) {
      answeredChoiceIdByQuestionId[link.question_id] = link.answered_choice_id;
    }
  });
  return {
    id: row.id,
    userId: row.user_id,
    questionIds: links.map((link) => link.question_id),
    answeredChoiceIdByQuestionId,
    scorePercent: Number(row.score_percent),
    correctCount: row.correct_count,
    totalCount: row.total_count,
    startedAt: row.started_at,
    completedAt: row.completed_at ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
