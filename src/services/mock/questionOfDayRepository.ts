import type { QuestionOfDayAttempt, UUID } from '@/types/entities';
import type { QuestionOfDayRepository } from '@/services/api/repositories';
import { catalog, mockDb, withLatency } from './db';

export const questionOfDayRepository: QuestionOfDayRepository = {
  async getActiveQuestionOfTheDay() {
    const now = new Date().toISOString();
    const active = (catalog.homeQuestionsOfDay ?? [])
      .filter((q) => q.isActive && q.startsAt <= now && q.endsAt > now)
      .sort((a, b) => a.sortOrder - b.sortOrder)[0];
    return withLatency(active);
  },

  async getAttemptForToday(userId: UUID, questionOfDayId: UUID) {
    await mockDb.ready();
    return withLatency(
      mockDb.get('questionOfDayAttempts').find((a) => a.userId === userId && a.questionOfDayId === questionOfDayId),
      100,
    );
  },

  async submitAttempt(attempt: QuestionOfDayAttempt) {
    await mockDb.ready();
    // Enforces one answer per student per day-window even against a
    // double-tap race, since each HomeQuestionOfDay row already IS a day
    // window by construction.
    const existing = mockDb
      .get('questionOfDayAttempts')
      .find((a) => a.userId === attempt.userId && a.questionOfDayId === attempt.questionOfDayId);
    if (existing) return withLatency(existing, 100);

    await mockDb.mutate('questionOfDayAttempts', (current) => [...current, attempt]);
    return withLatency(attempt, 150);
  },
};
