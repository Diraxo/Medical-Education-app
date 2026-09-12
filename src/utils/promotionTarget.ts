import type { Href } from 'expo-router';
import type { HomePromotion } from '@/types/entities';

/**
 * The single place that turns a promotion's targetType/targetId into a
 * route. HomePromotion carries no hardcoded navigation of its own, so any
 * screen rendering a promotion (Home, elsewhere later) resolves through
 * this instead of re-deriving the mapping per screen. The `as Href` casts
 * are the documented escape hatch for a dynamically-computed path (the
 * literal template form TypeScript can pattern-match is only available at
 * a direct `router.push(\`/course/${id}\`)` call site, not through a
 * shared helper like this one).
 */
export function resolvePromotionRoute(promotion: HomePromotion): Href | undefined {
  if (!promotion.targetId) return undefined;
  switch (promotion.targetType) {
    case 'course':
      return `/course/${promotion.targetId}` as Href;
    case 'subject':
      return `/subject/${promotion.targetId}` as Href;
    case 'quiz':
      return `/tests/${promotion.targetId}` as Href;
    case 'test':
      return `/tests/${promotion.targetId}` as Href;
    case 'instructor':
      return `/instructor/${promotion.targetId}` as Href;
    case 'bundle':
      return `/bundle/${promotion.targetId}` as Href;
    case 'none':
    default:
      return undefined;
  }
}
