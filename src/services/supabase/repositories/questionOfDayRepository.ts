import type { QuestionOfDayRepository } from '@/services/api/repositories';
import { getSupabaseClient } from '../client';
import { mapPostgrestError } from '../errors';
import { assertOwnUserId } from '../session';
import {
  mapHomeQuestionOfDay,
  mapQuestionOfDayAttempt,
  type HomeQuestionOfDayRow,
  type QuestionOfDayAttemptRow,
} from '../mappers/questionOfDay';

export const questionOfDayRepository: QuestionOfDayRepository = {
  // `home_questions_of_day_select` (015_question_of_day.sql) is `using (true)`
  // — this schedule row is public, no session required.
  async getActiveQuestionOfTheDay() {
    const client = getSupabaseClient();
    const now = new Date().toISOString();
    const { data, error } = await client
      .from('home_questions_of_day')
      .select('*')
      .eq('is_active', true)
      .lte('starts_at', now)
      .gt('ends_at', now)
      .order('sort_order', { ascending: true })
      .limit(1)
      .maybeSingle();
    if (error) throw mapPostgrestError(error);
    return data ? mapHomeQuestionOfDay(data as HomeQuestionOfDayRow) : undefined;
  },

  async getAttemptForToday(userId, questionOfDayId) {
    const client = getSupabaseClient();
    await assertOwnUserId(client, userId);
    const { data, error } = await client
      .from('question_of_day_attempts')
      .select('*')
      .eq('user_id', userId)
      .eq('question_of_day_id', questionOfDayId)
      .maybeSingle();
    if (error) throw mapPostgrestError(error);
    return data ? mapQuestionOfDayAttempt(data as QuestionOfDayAttemptRow) : undefined;
  },

  async submitAttempt(attempt) {
    const client = getSupabaseClient();
    await assertOwnUserId(client, attempt.userId);

    const { data, error } = await client
      .from('question_of_day_attempts')
      .insert({
        user_id: attempt.userId,
        question_of_day_id: attempt.questionOfDayId,
        question_id: attempt.questionId,
        selected_choice_id: attempt.selectedChoiceId,
        is_correct: attempt.isCorrect,
        answered_at: attempt.answeredAt,
      })
      .select('*')
      .single();

    if (error) {
      // unique(user_id, question_of_day_id) — a double-tap race already lost
      // to a concurrent insert. Return that existing row rather than erroring,
      // matching the mock's "first answer wins" semantics.
      if (error.code === '23505') {
        const existing = await questionOfDayRepository.getAttemptForToday(attempt.userId, attempt.questionOfDayId);
        if (existing) return existing;
      }
      throw mapPostgrestError(error);
    }
    return mapQuestionOfDayAttempt(data as QuestionOfDayAttemptRow);
  },
};
