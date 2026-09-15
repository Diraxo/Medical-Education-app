import type { QuizAttempt, UUID } from '@/types/entities';
import type { QuizRepository } from '@/services/api/repositories';
import { getSupabaseClient } from '../client';
import { mapPostgrestError } from '../errors';
import { assertOwnUserId } from '../session';
import { mapQuestion, type QuestionRow } from '../mappers/question';
import { mapQuiz, mapQuizAttempt, type QuizAttemptRow, type QuizRow } from '../mappers/quiz';

const QUIZ_SELECT = '*, quiz_questions(question_id, sort_order)';
const QUIZ_QUESTIONS_SELECT = `sort_order, questions(*, answer_choices(id, sort_order))`;

// quizzes/quiz_questions are gated by has_course_access(course_id)
// (011_content_access_policies.sql) — same catalog-visibility boundary as
// courses/lessons. quiz_attempts is owner-only `for all`
// (012_progress_attempts.sql), same shape as qbank_attempts. No migration
// needed.
export const quizRepository: QuizRepository = {
  async getQuiz(id: UUID) {
    const client = getSupabaseClient();
    const { data, error } = await client.from('quizzes').select(QUIZ_SELECT).eq('id', id).maybeSingle();
    if (error) throw mapPostgrestError(error);
    return data ? mapQuiz(data as unknown as QuizRow) : undefined;
  },

  async listQuestions(quizId: UUID) {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('quiz_questions')
      .select(QUIZ_QUESTIONS_SELECT)
      .eq('quiz_id', quizId)
      .order('sort_order');
    if (error) throw mapPostgrestError(error);
    return ((data ?? []) as unknown as { questions: QuestionRow | null }[])
      .map((row) => row.questions)
      .filter((row): row is QuestionRow => !!row)
      .map((row) => mapQuestion(row));
  },

  /**
   * Insert-only, matching the mock's own behavior (services/mock/
   * quizRepository.ts always appends, never upserts) — same shape as
   * QBankAttemptRepository.submitAttempt. The client-generated
   * `attempt_${Date.now()}` id (not a uuid, see app/learn/[lessonId].tsx) is
   * never sent to Postgres: `quiz_attempts.id` is DB-generated, and the
   * caller only reads the returned row back, never the id it passed in.
   */
  async submitAttempt(attempt: QuizAttempt): Promise<QuizAttempt> {
    const client = getSupabaseClient();
    await assertOwnUserId(client, attempt.userId);
    const { data, error } = await client
      .from('quiz_attempts')
      .insert({
        user_id: attempt.userId,
        quiz_id: attempt.quizId,
        answered: attempt.answeredChoiceIdByQuestionId,
        score_percent: attempt.scorePercent,
        correct_count: attempt.correctCount,
        total_count: attempt.totalCount,
        started_at: attempt.startedAt,
        completed_at: attempt.completedAt ?? null,
      })
      .select('*')
      .single();
    if (error) throw mapPostgrestError(error);
    return mapQuizAttempt(data as unknown as QuizAttemptRow);
  },

  async listAttempts(userId: UUID, quizId: UUID) {
    const client = getSupabaseClient();
    await assertOwnUserId(client, userId);
    const { data, error } = await client
      .from('quiz_attempts')
      .select('*')
      .eq('user_id', userId)
      .eq('quiz_id', quizId);
    if (error) throw mapPostgrestError(error);
    return ((data as unknown as QuizAttemptRow[]) ?? []).map(mapQuizAttempt);
  },
};
