import type { Recommendation, UUID } from '@/types/entities';
import type { RecommendationEngine } from '@/services/api/repositories';
import { getSupabaseClient } from '../client';
import { mapPostgrestError } from '../errors';
import { assertOwnUserId } from '../session';

interface CourseForScoring {
  id: string;
  category_id: string;
  rating: number | string;
}

/**
 * Same rule-based scoring as services/mock/promotionAndRecommendation.ts
 * (completed-course category affinity + rating), just fed by real
 * `courses`/`enrollments` rows instead of mock catalog data — no schema
 * addition needed, both tables are already fully migrated (courses_select:
 * published catalog is public; enrollments: owner-only). See ITEM 5 audit:
 * this is a pure computation over already-accessible data, the same shape
 * as learningSummaryRepository's client-side streak math.
 */
export const recommendationEngine: RecommendationEngine = {
  async recommendForUser(userId: UUID): Promise<Recommendation[]> {
    const client = getSupabaseClient();
    await assertOwnUserId(client, userId);

    const [enrollmentsRes, coursesRes] = await Promise.all([
      client.from('enrollments').select('course_id').eq('user_id', userId).eq('status', 'active'),
      client.from('courses').select('id, category_id, rating').eq('status', 'published'),
    ]);
    if (enrollmentsRes.error) throw mapPostgrestError(enrollmentsRes.error);
    if (coursesRes.error) throw mapPostgrestError(coursesRes.error);

    const enrolledCourseIds = new Set((enrollmentsRes.data ?? []).map((e) => e.course_id as string));
    const courses = (coursesRes.data ?? []) as unknown as CourseForScoring[];
    const completedCategoryIds = new Set(
      courses.filter((c) => enrolledCourseIds.has(c.id)).map((c) => c.category_id),
    );

    return courses
      .filter((c) => !enrolledCourseIds.has(c.id))
      .map((c) => {
        const categoryMatch = completedCategoryIds.has(c.category_id);
        const score = (categoryMatch ? 0.6 : 0.2) + Math.min(Number(c.rating) / 5, 1) * 0.4;
        return {
          courseId: c.id,
          reason: categoryMatch ? 'Because you’re learning in this category' : 'Popular on Learnora',
          score,
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 8);
  },
};
