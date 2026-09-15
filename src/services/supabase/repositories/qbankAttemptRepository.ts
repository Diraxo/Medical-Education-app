import type { QBankAttempt, UUID } from '@/types/entities';
import type { QBankAttemptRepository } from '@/services/api/repositories';
import { getSupabaseClient } from '../client';
import { mapPostgrestError } from '../errors';
import { assertOwnUserId } from '../session';
import { mapQBankAttempt, type QBankAttemptQuestionRow, type QBankAttemptRow } from '../mappers/qbankAttempt';

export const qbankAttemptRepository: QBankAttemptRepository = {
  /**
   * Unlike TestRepository.submitTestAttempt, this is insert-only, matching
   * the mock's own behavior (services/mock/qbankAttemptRepository.ts always
   * appends, never upserts) — QBank practice has no `in_progress` write
   * step anywhere in the app (see app/qbank/session.tsx's `finish()`), so
   * there is no existing row to replace. The client-generated
   * `qbankattempt_${Date.now()}` id (not a uuid) is therefore never sent to
   * Postgres: `qbank_attempts.id` is DB-generated, and the caller doesn't
   * hold onto the id it passed in afterward.
   */
  async submitAttempt(attempt: QBankAttempt) {
    const client = getSupabaseClient();
    await assertOwnUserId(client, attempt.userId);

    // qbank_attempt_questions.is_correct isn't part of the domain
    // QBankAttempt shape (it's derived, same as questionScoring.ts's
    // isAnswerCorrect) — resolve it from answer_choices.is_correct, the
    // single source of truth, rather than trusting a client-computed flag.
    const answeredChoiceIds = Object.values(attempt.answeredChoiceIdByQuestionId);
    const correctByChoiceId = new Map<UUID, boolean>();
    if (answeredChoiceIds.length > 0) {
      const { data: choiceRows, error: choiceError } = await client
        .from('answer_choices')
        .select('id, is_correct')
        .in('id', answeredChoiceIds);
      if (choiceError) throw mapPostgrestError(choiceError);
      (choiceRows ?? []).forEach((row) => correctByChoiceId.set(row.id, row.is_correct));
    }

    const { data: attemptRow, error: attemptError } = await client
      .from('qbank_attempts')
      .insert({
        user_id: attempt.userId,
        score_percent: attempt.scorePercent,
        correct_count: attempt.correctCount,
        total_count: attempt.totalCount,
        started_at: attempt.startedAt,
        completed_at: attempt.completedAt ?? null,
      })
      .select('*')
      .single();
    if (attemptError) throw mapPostgrestError(attemptError);

    const questionRows: QBankAttemptQuestionRow[] = attempt.questionIds.map((questionId, index) => {
      const answeredChoiceId = attempt.answeredChoiceIdByQuestionId[questionId];
      return {
        question_id: questionId,
        sort_order: index,
        answered_choice_id: answeredChoiceId ?? null,
      };
    });
    if (questionRows.length > 0) {
      const { error: linkError } = await client.from('qbank_attempt_questions').insert(
        questionRows.map((row) => ({
          qbank_attempt_id: attemptRow.id,
          question_id: row.question_id,
          sort_order: row.sort_order,
          answered_choice_id: row.answered_choice_id,
          is_correct: row.answered_choice_id ? correctByChoiceId.get(row.answered_choice_id) ?? false : false,
        })),
      );
      if (linkError) throw mapPostgrestError(linkError);
    }

    return mapQBankAttempt({ ...(attemptRow as QBankAttemptRow), qbank_attempt_questions: questionRows });
  },

  async listAttempts(userId: UUID) {
    const client = getSupabaseClient();
    await assertOwnUserId(client, userId);
    const { data, error } = await client
      .from('qbank_attempts')
      .select('*, qbank_attempt_questions(question_id, sort_order, answered_choice_id)')
      .eq('user_id', userId)
      .order('started_at', { ascending: false });
    if (error) throw mapPostgrestError(error);
    return (data as unknown as QBankAttemptRow[] ?? []).map(mapQBankAttempt);
  },
};
