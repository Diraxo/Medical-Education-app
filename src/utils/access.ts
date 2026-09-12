import type { DualPrice } from '@/types/entities';

/**
 * Individual-purchase access states (Phase 3C-2). Replaces the old
 * FREE/INCLUDED/LOCKED subscription-era badge set. There is no "Locked"
 * state shown to the user — an unowned paid item shows its price instead.
 */
export type AccessBadge = 'FREE' | 'OWNED' | 'CONTINUE' | 'PURCHASABLE';

export interface PricedItemAccessInfo {
  hasAccess: boolean;
  isFree: boolean;
  hasStarted: boolean;
  badge: AccessBadge;
  ctaLabel: string;
  /** Populated whenever the item is not free and not yet owned. */
  price?: DualPrice;
}

export function resolveAccessBadge(isFree: boolean, hasAccess: boolean, hasStarted: boolean): AccessBadge {
  if (isFree) return 'FREE';
  if (!hasAccess) return 'PURCHASABLE';
  return hasStarted ? 'CONTINUE' : 'OWNED';
}

export function resolveCtaLabel(badge: AccessBadge): string {
  switch (badge) {
    case 'PURCHASABLE':
      return 'Purchase';
    case 'CONTINUE':
      return 'Continue Learning';
    case 'OWNED':
      return 'Start Learning';
    case 'FREE':
    default:
      return 'Start Learning';
  }
}
