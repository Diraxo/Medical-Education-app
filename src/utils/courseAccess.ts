import { services } from '@/services';
import type { Course, UUID } from '@/types/entities';
import { isFreePrice } from '@/utils/pricing';
import { resolveAccessBadge, resolveCtaLabel, type PricedItemAccessInfo } from '@/utils/access';

export type { AccessBadge as CourseAccessBadge } from '@/utils/access';
export type CourseAccessInfo = PricedItemAccessInfo;

/**
 * Individual-purchase product model (Phase 3C-2): a course is either free or
 * owned via enrollment (a course purchase always creates the matching
 * Enrollment row — see EnrollmentRepository.purchaseCourse). There is no
 * platform-wide subscription/entitlement fallback.
 */
export async function getCourseAccessInfo(userId: UUID | undefined, course: Course): Promise<PricedItemAccessInfo> {
  const isFree = isFreePrice(course.pricing.price);
  const hasAccess = isFree || (userId ? await services.enrollment.isEnrolled(userId, course.id) : false);

  let hasStarted = false;
  if (userId && hasAccess) {
    const [isEnrolled, progress] = await Promise.all([
      services.enrollment.isEnrolled(userId, course.id),
      services.progress.getCourseProgressSummary(userId, course.id),
    ]);
    hasStarted = isEnrolled && progress.completedLessonCount > 0;
  }

  const badge = resolveAccessBadge(isFree, hasAccess, hasStarted);
  const ctaLabel = resolveCtaLabel(badge);

  return {
    hasAccess,
    isFree,
    hasStarted,
    badge,
    ctaLabel,
    price: isFree ? undefined : course.pricing.price,
  };
}
