import type { Course, CourseBundle, DualPrice, UUID } from '@/types/entities';

export interface BundleOffer {
  bundle: CourseBundle;
  subtotal: DualPrice;
  bundlePrice: DualPrice;
  savings: DualPrice;
}

function sumPrices(prices: DualPrice[]): DualPrice {
  return prices.reduce(
    (acc, p) => ({ etb: acc.etb + p.etb, usd: Math.round((acc.usd + p.usd) * 100) / 100 }),
    { etb: 0, usd: 0 },
  );
}

function subtractClamped(a: DualPrice, b: DualPrice): DualPrice {
  return {
    etb: Math.max(0, a.etb - b.etb),
    usd: Math.max(0, Math.round((a.usd - b.usd) * 100) / 100),
  };
}

function isBundleActiveNow(bundle: CourseBundle): boolean {
  const now = new Date().toISOString();
  if (!bundle.isActive) return false;
  if (bundle.startsAt > now) return false;
  if (bundle.expiresAt && bundle.expiresAt <= now) return false;
  return true;
}

function sameIdSet(a: UUID[], b: UUID[]): boolean {
  if (a.length !== b.length) return false;
  const setB = new Set(b);
  return a.every((id) => setB.has(id));
}

function isBundleEligible(bundle: CourseBundle, selectedCourseIds: UUID[]): boolean {
  if (!isBundleActiveNow(bundle)) return false;
  if (bundle.mode === 'specific') {
    return !!bundle.courseIds && sameIdSet(selectedCourseIds, bundle.courseIds);
  }
  // 'any_count': exact-count match keeps this deterministic — applying a
  // bundle price to the N cheapest of a larger selection is a real product
  // nicety but not needed for this phase.
  if (selectedCourseIds.length !== bundle.courseCount) return false;
  if (!bundle.eligibleCourseIds) return true;
  const eligible = new Set(bundle.eligibleCourseIds);
  return selectedCourseIds.every((id) => eligible.has(id));
}

/**
 * Given a set of selected course ids, finds the best-priced eligible bundle
 * (if any) and returns the full subtotal/bundlePrice/savings breakdown.
 * ETB and USD are always summed/compared independently — never converted.
 */
export function computeBundleOffer(
  selectedCourseIds: UUID[],
  courses: Course[],
  bundles: CourseBundle[],
): BundleOffer | undefined {
  if (selectedCourseIds.length === 0) return undefined;

  const coursesById = new Map(courses.map((c) => [c.id, c]));
  const subtotal = sumPrices(
    selectedCourseIds.map((id) => coursesById.get(id)?.pricing.price ?? { etb: 0, usd: 0 }),
  );

  const eligible = bundles.filter((b) => isBundleEligible(b, selectedCourseIds));
  if (eligible.length === 0) return undefined;

  const best = eligible.reduce((a, b) =>
    b.bundlePrice.usd < a.bundlePrice.usd || (b.bundlePrice.usd === a.bundlePrice.usd && b.id < a.id) ? b : a,
  );

  return {
    bundle: best,
    subtotal,
    bundlePrice: best.bundlePrice,
    savings: subtractClamped(subtotal, best.bundlePrice),
  };
}
