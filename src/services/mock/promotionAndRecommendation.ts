import type { Recommendation, UUID } from '@/types/entities';
import type { PromotionRepository, RecommendationEngine } from '@/services/api/repositories';
import { catalog, mockDb, withLatency } from './db';

export const promotionRepository: PromotionRepository = {
  async listHomePromotions() {
    const now = new Date().toISOString();
    const active = catalog.homePromotions
      .filter((p) => p.isActive && p.startDate <= now && p.endDate >= now)
      .sort((a, b) => a.priority - b.priority);
    return withLatency(active);
  },
  async listActiveDiscounts() {
    const now = new Date().toISOString();
    return withLatency(catalog.discounts.filter((d) => d.isActive && d.startDate <= now && d.endDate >= now));
  },
  async getDiscountForCourse(courseId: UUID) {
    const now = new Date().toISOString();
    return withLatency(
      catalog.discounts.find(
        (d) => d.isActive && d.startDate <= now && d.endDate >= now && d.courseIds.includes(courseId),
      ),
    );
  },
};

/**
 * Rule-based today (completed-course category affinity + popularity), but
 * expressed behind `RecommendationEngine` so a real model can be swapped in
 * later without touching any screen that calls `recommendForUser`.
 */
export const recommendationEngine: RecommendationEngine = {
  async recommendForUser(userId: UUID): Promise<Recommendation[]> {
    await mockDb.ready();
    const enrolledCourseIds = new Set(
      mockDb.get('enrollments').filter((e) => e.userId === userId).map((e) => e.courseId),
    );
    const completedCategoryIds = new Set(
      catalog.courses
        .filter((c) => enrolledCourseIds.has(c.id))
        .map((c) => c.categoryId),
    );

    const scored: Recommendation[] = catalog.courses
      .filter((c) => c.status === 'published' && !enrolledCourseIds.has(c.id))
      .map((c) => {
        const categoryMatch = completedCategoryIds.has(c.categoryId);
        const score = (categoryMatch ? 0.6 : 0.2) + Math.min(c.stats.rating / 5, 1) * 0.4;
        return {
          courseId: c.id,
          reason: categoryMatch ? 'Because you\u2019re learning in this category' : 'Popular on Learnora',
          score,
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 8);

    return withLatency(scored);
  },
};
