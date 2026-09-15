import type { Test, TestAttempt, UUID } from '@/types/entities';
import type { TestRepository } from '@/services/api/repositories';
import { catalog, mockDb, withLatency } from './db';
import { applyDiscount } from '@/utils/pricing';
import { purchaseRepository } from './purchaseRepository';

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
      const idx = mutable.findIndex((a) => a.id === attempt.id);
      if (idx === -1) return [...mutable, attempt];
      // Upsert: lets a session write an `in_progress` row at start and
      // replace it with the final result on submit, without ever having two
      // rows for the same attempt (also a defense-in-depth guard against an
      // accidental double-submit reusing the same attempt id).
      const next = [...mutable];
      next[idx] = attempt;
      return next;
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

  async purchaseTest(userId: UUID, testId: UUID) {
    const test = (catalog.tests ?? []).find((t) => t.id === testId);
    if (!test) {
      throw new Error(`purchaseTest(): unknown test ${testId}`);
    }
    // Idempotency guard: if the student already owns this test (e.g. a
    // retried tap after a slow first purchase completed), return that
    // Purchase instead of creating a duplicate row.
    const existing = await purchaseRepository.getPurchase(userId, 'test', testId);
    if (existing) return existing;

    const discount = catalog.discounts.find(
      (d) =>
        d.isActive &&
        d.startDate <= new Date().toISOString() &&
        d.endDate >= new Date().toISOString() &&
        (d.testIds ?? []).includes(testId),
    );
    const priceAtPurchase = applyDiscount(test.pricing.price, discount);

    return purchaseRepository.purchase(userId, 'test', testId, priceAtPurchase);
  },
};
