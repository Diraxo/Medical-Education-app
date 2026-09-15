import type { Enrollment, UUID } from '@/types/entities';
import type { EnrollmentRepository } from '@/services/api/repositories';
import { catalog, mockDb, withLatency } from './db';
import { nextId } from '@/data/seed/builder';
import { isFreePrice, applyDiscount } from '@/utils/pricing';
import { purchaseRepository } from './purchaseRepository';

export const enrollmentRepository: EnrollmentRepository = {
  async listEnrollments(userId: UUID) {
    await mockDb.ready();
    return withLatency(mockDb.get('enrollments').filter((e) => e.userId === userId && e.status === 'active'));
  },
  async isEnrolled(userId: UUID, courseId: UUID) {
    await mockDb.ready();
    const found = mockDb
      .get('enrollments')
      .some((e) => e.userId === userId && e.courseId === courseId && e.status === 'active');
    return withLatency(found, 80);
  },
  async enroll(userId: UUID, courseId: UUID) {
    const course = catalog.courses.find((c) => c.id === courseId);
    if (!course || !isFreePrice(course.pricing.price)) {
      throw new Error('enroll() is only valid for a free course — use purchaseCourse() for paid courses.');
    }
    await mockDb.ready();
    // Idempotency guard (mirrors testRepository.purchaseTest): a retried tap
    // after a slow first enroll completed must not create a duplicate row.
    const existing = mockDb
      .get('enrollments')
      .find((e) => e.userId === userId && e.courseId === courseId && e.status === 'active');
    if (existing) return withLatency(existing, 100);

    const enrollment: Enrollment = {
      id: nextId('enroll'),
      userId,
      courseId,
      status: 'active',
      enrolledAt: new Date().toISOString(),
      source: 'mock_free_enroll',
    };
    await mockDb.mutate('enrollments', (current) => [...current, enrollment]);
    return withLatency(enrollment, 300);
  },
  async purchaseCourse(userId: UUID, courseId: UUID) {
    const course = catalog.courses.find((c) => c.id === courseId);
    if (!course) {
      throw new Error(`purchaseCourse(): unknown course ${courseId}`);
    }

    // Idempotency guard (mirrors testRepository.purchaseTest): if the
    // student already owns this course (e.g. a retried tap after a slow
    // first purchase completed, or a bundle re-processing a course the
    // student already owns), reuse the existing Purchase/Enrollment instead
    // of creating duplicate rows.
    const existingPurchase = await purchaseRepository.getPurchase(userId, 'course', courseId);
    if (existingPurchase) {
      await mockDb.ready();
      const existingEnrollment = mockDb
        .get('enrollments')
        .find((e) => e.userId === userId && e.courseId === courseId && e.status === 'active');
      if (existingEnrollment) return withLatency(existingEnrollment, 100);

      // Purchase exists but its enrollment write never completed — finish it
      // against the same purchase rather than charging again.
      const enrollment: Enrollment = {
        id: nextId('enroll'),
        userId,
        courseId,
        purchaseId: existingPurchase.id,
        status: 'active',
        enrolledAt: new Date().toISOString(),
        source: 'mock_purchase',
      };
      await mockDb.mutate('enrollments', (current) => [...current, enrollment]);
      return withLatency(enrollment, 150);
    }

    const discount = catalog.discounts.find(
      (d) =>
        d.isActive &&
        d.startDate <= new Date().toISOString() &&
        d.endDate >= new Date().toISOString() &&
        d.courseIds.includes(courseId),
    );
    const priceAtPurchase = applyDiscount(course.pricing.price, discount);

    const purchase = await purchaseRepository.purchase(userId, 'course', courseId, priceAtPurchase);

    const enrollment: Enrollment = {
      id: nextId('enroll'),
      userId,
      courseId,
      purchaseId: purchase.id,
      status: 'active',
      enrolledAt: new Date().toISOString(),
      source: 'mock_purchase',
    };
    await mockDb.mutate('enrollments', (current) => [...current, enrollment]);
    return withLatency(enrollment, 300);
  },
};
