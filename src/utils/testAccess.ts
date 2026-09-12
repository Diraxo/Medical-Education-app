import { services } from '@/services';
import type { Test, UUID } from '@/types/entities';
import { isFreePrice } from '@/utils/pricing';
import { resolveAccessBadge, resolveCtaLabel, type PricedItemAccessInfo } from '@/utils/access';

export async function getTestAccessInfo(userId: UUID | undefined, test: Test): Promise<PricedItemAccessInfo> {
  const isFree = isFreePrice(test.pricing.price);
  const hasAccess = isFree || (userId ? await services.purchase.hasPurchased(userId, 'test', test.id) : false);

  let hasStarted = false;
  if (userId && hasAccess) {
    const attempts = await services.test.listAttempts(userId, test.id);
    hasStarted = attempts.length > 0;
  }

  const badge = resolveAccessBadge(isFree, hasAccess, hasStarted);
  const ctaLabel = resolveCtaLabel(badge);

  return {
    hasAccess,
    isFree,
    hasStarted,
    badge,
    ctaLabel,
    price: isFree ? undefined : test.pricing.price,
  };
}
