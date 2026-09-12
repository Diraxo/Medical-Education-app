import type { Test, TestAttempt, UUID } from '@/types/entities';
import type { TestRepository } from '@/services/api/repositories';
import { catalog, mockDb, withLatency } from './db';

export const testRepository: TestRepository = {
  async listTests(filters) {
    let tests = catalog.tests ?? [];

    if (filters?.examCategoryId) {
      tests = tests.filter((t) => t.examCategoryId === filters.examCategoryId);
    }
    if (filters?.type) {
      tests = tests.filter((t) => t.type === filters.type);
    }
    if (filters?.status) {
      tests = tests.filter((t) => t.status === filters.status);
    }

    return withLatency(tests);
  },

  async getTest(id: UUID) {
    return withLatency((catalog.tests ?? []).find((t) => t.id === id));
  },

  async listUpcomingTests() {
    const now = new Date();
    return withLatency(
      (catalog.tests ?? []).filter((t) => t.scheduledStartAt && new Date(t.scheduledStartAt) > now)
    );
  },

  async listLiveTests() {
    const now = new Date();
    return withLatency(
      (catalog.tests ?? []).filter(
        (t) =>
          t.scheduledStartAt &&
          t.scheduledEndAt &&
          new Date(t.scheduledStartAt) <= now &&
          new Date(t.scheduledEndAt) >= now
      )
    );
  },

  async submitTestAttempt(attempt: TestAttempt) {
    await mockDb.mutate('testAttempts', (current) => {
      const mutable = (current as unknown as any[]) || [];
      return [...mutable, attempt];
    });
    return withLatency(attempt, 150);
  },

  async listAttempts(userId: UUID, testId?: UUID) {
    await mockDb.ready();
    let attempts = mockDb.get('testAttempts').filter((a: TestAttempt) => a.userId === userId);
    if (testId) {
      attempts = attempts.filter((a: TestAttempt) => a.testId === testId);
    }
    return withLatency(attempts);
  },

  async getAttempt(id: UUID) {
    await mockDb.ready();
    return withLatency(mockDb.get('testAttempts').find((a: TestAttempt) => a.id === id));
  },
};
