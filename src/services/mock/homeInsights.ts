import type { ISODateString, UUID, WeeklyLearningSummary } from '@/types/entities';
import type { LearningSummaryRepository, StreakRepository } from '@/services/api/repositories';
import { calculateLearningStreak } from '@/utils/streak';
import { mockDb, withLatency } from './db';

/**
 * Every qualifying-activity timestamp for a user, pulled from the records
 * that already exist for other reasons (lesson completion, quiz/test/QOTD
 * attempts) rather than a parallel activity log — see the streak-engine
 * decision in the Phase 3C-3 plan.
 */
function collectQualifyingActivityDates(userId: UUID): ISODateString[] {
  const dates: ISODateString[] = [];

  mockDb.get('lessonProgress').forEach((p) => {
    if (p.userId === userId && p.completed && p.completedAt) dates.push(p.completedAt);
  });
  mockDb.get('quizAttempts').forEach((a) => {
    if (a.userId === userId && a.completedAt) dates.push(a.completedAt);
  });
  mockDb.get('testAttempts').forEach((a) => {
    if (a.userId === userId && a.completedAt) dates.push(a.completedAt);
  });
  mockDb.get('questionOfDayAttempts').forEach((a) => {
    if (a.userId === userId) dates.push(a.answeredAt);
  });
  mockDb.get('qbankAttempts').forEach((a) => {
    if (a.userId === userId && a.completedAt) dates.push(a.completedAt);
  });

  return dates;
}

export const streakRepository: StreakRepository = {
  async getStreakSummary(userId: UUID) {
    await mockDb.ready();
    const { currentStreakDays, longestStreakDays, lastActiveDate } = calculateLearningStreak(
      collectQualifyingActivityDates(userId),
    );
    return withLatency({ currentStreakDays, longestStreakDays, lastActiveDate }, 150);
  },
};

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export const learningSummaryRepository: LearningSummaryRepository = {
  async getWeeklySummary(userId: UUID): Promise<WeeklyLearningSummary> {
    await mockDb.ready();
    const now = new Date();
    const rangeStartMs = now.getTime() - WEEK_MS;
    const inRange = (iso?: ISODateString) => !!iso && new Date(iso).getTime() >= rangeStartMs;

    const lessonsCompleted = mockDb
      .get('lessonProgress')
      .filter((p) => p.userId === userId && p.completed && inRange(p.completedAt)).length;

    const quizAttemptsInRange = mockDb.get('quizAttempts').filter((a) => a.userId === userId && inRange(a.completedAt));
    const testAttemptsInRange = mockDb.get('testAttempts').filter((a) => a.userId === userId && inRange(a.completedAt));
    const qotdAttemptsInRange = mockDb
      .get('questionOfDayAttempts')
      .filter((a) => a.userId === userId && inRange(a.answeredAt));
    const qbankAttemptsInRange = mockDb.get('qbankAttempts').filter((a) => a.userId === userId && inRange(a.completedAt));

    // Reuses each attempt's already-computed correctCount/totalCount (from
    // questionScoring.ts) rather than re-deriving correctness here.
    const questionsAnswered =
      quizAttemptsInRange.reduce((sum, a) => sum + a.totalCount, 0) +
      testAttemptsInRange.reduce((sum, a) => sum + a.totalCount, 0) +
      qbankAttemptsInRange.reduce((sum, a) => sum + a.totalCount, 0) +
      qotdAttemptsInRange.length;

    const correctAnswered =
      quizAttemptsInRange.reduce((sum, a) => sum + a.correctCount, 0) +
      testAttemptsInRange.reduce((sum, a) => sum + a.correctCount, 0) +
      qbankAttemptsInRange.reduce((sum, a) => sum + a.correctCount, 0) +
      qotdAttemptsInRange.filter((a) => a.isCorrect).length;

    const accuracyPercent = questionsAnswered === 0 ? 0 : Math.round((correctAnswered / questionsAnswered) * 100);
    const { currentStreakDays } = calculateLearningStreak(collectQualifyingActivityDates(userId));

    return withLatency(
      {
        lessonsCompleted,
        questionsAnswered,
        accuracyPercent,
        currentStreakDays,
        rangeStart: new Date(rangeStartMs).toISOString(),
        rangeEnd: now.toISOString(),
      },
      150,
    );
  },
};
