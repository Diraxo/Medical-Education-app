import type { LearningSummaryRepository, StreakRepository } from '@/services/api/repositories';
import { calculateLearningStreak } from '@/utils/streak';
import { getSupabaseClient } from '../client';
import { mapPostgrestError } from '../errors';
import { assertOwnUserId } from '../session';

/**
 * `user_activity_dates` (018_computed_views.sql) is a `security_invoker`
 * view already scoped to `where user_id = auth.uid()` — it takes no filter
 * and exposes only `activity_at`. Streak math itself stays client-side
 * (calculateLearningStreak is device-local-calendar-date math, per that
 * migration's own header comment), so this just hands it the same
 * qualifying-activity timestamps the mock collects from five tables.
 */
async function fetchActivityDates(client: ReturnType<typeof getSupabaseClient>): Promise<string[]> {
  const { data, error } = await client.from('user_activity_dates').select('activity_at');
  if (error) throw mapPostgrestError(error);
  return (data ?? []).map((row) => row.activity_at as string);
}

export const streakRepository: StreakRepository = {
  async getStreakSummary(userId) {
    const client = getSupabaseClient();
    await assertOwnUserId(client, userId);
    const dates = await fetchActivityDates(client);
    return calculateLearningStreak(dates);
  },
};

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

interface CountRow {
  correct_count: number;
  total_count: number;
}

function sumCounts(rows: CountRow[] | null): { correct: number; total: number } {
  return (rows ?? []).reduce(
    (acc, r) => ({ correct: acc.correct + r.correct_count, total: acc.total + r.total_count }),
    { correct: 0, total: 0 },
  );
}

/**
 * Deliberately bypasses the `get_weekly_learning_summary` RPC
 * (018_computed_views.sql): that function's own comment flags it as
 * incomplete (quiz/test accuracy not computed) and it filters attempts by
 * `started_at` rather than completion time. quiz_attempts/test_attempts/
 * qbank_attempts already carry a trustworthy `correct_count`/`total_count`
 * per row (same columns TestRepository.submitTestAttempt writes) — summing
 * those directly reproduces services/mock/homeInsights.ts's math exactly
 * without depending on that RPC.
 */
export const learningSummaryRepository: LearningSummaryRepository = {
  async getWeeklySummary(userId) {
    const client = getSupabaseClient();
    await assertOwnUserId(client, userId);

    const now = new Date();
    const rangeStart = new Date(now.getTime() - WEEK_MS).toISOString();
    const rangeEnd = now.toISOString();

    const [lessonsRes, quizRes, testRes, qbankRes, qotdRes, activityDates] = await Promise.all([
      client
        .from('lesson_progress')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('completed', true)
        .gte('completed_at', rangeStart)
        .lte('completed_at', rangeEnd),
      client
        .from('quiz_attempts')
        .select('correct_count, total_count')
        .eq('user_id', userId)
        .gte('completed_at', rangeStart)
        .lte('completed_at', rangeEnd),
      client
        .from('test_attempts')
        .select('correct_count, total_count')
        .eq('user_id', userId)
        .gte('completed_at', rangeStart)
        .lte('completed_at', rangeEnd),
      client
        .from('qbank_attempts')
        .select('correct_count, total_count')
        .eq('user_id', userId)
        .gte('completed_at', rangeStart)
        .lte('completed_at', rangeEnd),
      client
        .from('question_of_day_attempts')
        .select('is_correct')
        .eq('user_id', userId)
        .gte('answered_at', rangeStart)
        .lte('answered_at', rangeEnd),
      fetchActivityDates(client),
    ]);

    for (const res of [lessonsRes, quizRes, testRes, qbankRes, qotdRes]) {
      if (res.error) throw mapPostgrestError(res.error);
    }

    const quiz = sumCounts(quizRes.data);
    const test = sumCounts(testRes.data);
    const qbank = sumCounts(qbankRes.data);
    const qotdRows = qotdRes.data ?? [];

    // Reuses each attempt's already-computed correct_count/total_count
    // (same source questionScoring.ts writes client-side) rather than
    // re-deriving correctness here — mirrors homeInsights.ts's own comment.
    const questionsAnswered = quiz.total + test.total + qbank.total + qotdRows.length;
    const correctAnswered =
      quiz.correct + test.correct + qbank.correct + qotdRows.filter((r) => r.is_correct).length;
    const accuracyPercent = questionsAnswered === 0 ? 0 : Math.round((correctAnswered / questionsAnswered) * 100);
    const { currentStreakDays } = calculateLearningStreak(activityDates);

    return {
      lessonsCompleted: lessonsRes.count ?? 0,
      questionsAnswered,
      accuracyPercent,
      currentStreakDays,
      rangeStart,
      rangeEnd,
    };
  },
};
