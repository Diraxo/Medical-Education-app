import { services } from '@/services';
import type { Subject, UUID } from '@/types/entities';
import { isFreePrice } from '@/utils/pricing';
import { resolveAccessBadge, resolveCtaLabel, type PricedItemAccessInfo } from '@/utils/access';

/**
 * A Subject is owned if it's free, directly purchased, OR the student owns
 * the Course it's linked to (Subject.courseId) — a course owner is never
 * charged again for a subject whose content is the same content as that
 * course's (see the Module/Chapter reconciliation note in entities.ts).
 */
export async function getSubjectAccessInfo(userId: UUID | undefined, subject: Subject): Promise<PricedItemAccessInfo> {
  const isFree = isFreePrice(subject.pricing.price);

  let hasAccess = isFree;
  if (!hasAccess && userId) {
    const ownsDirect = await services.purchase.hasPurchased(userId, 'subject', subject.id);
    if (ownsDirect) {
      hasAccess = true;
    } else if (subject.courseId) {
      hasAccess = await services.enrollment.isEnrolled(userId, subject.courseId);
    }
  }

  let hasStarted = false;
  if (userId && hasAccess) {
    const summary = await services.progress.getSubjectProgressSummary(userId, subject.id);
    hasStarted = summary.completedLessonCount > 0;
  }

  const badge = resolveAccessBadge(isFree, hasAccess, hasStarted);
  const ctaLabel = resolveCtaLabel(badge);

  return {
    hasAccess,
    isFree,
    hasStarted,
    badge,
    ctaLabel,
    price: isFree ? undefined : subject.pricing.price,
  };
}
