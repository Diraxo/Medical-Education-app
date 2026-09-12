import type { BundlePurchase, UUID } from '@/types/entities';
import type { BundleRepository } from '@/services/api/repositories';
import { catalog, mockDb, withLatency } from './db';
import { nextId } from '@/data/seed/builder';
import { computeBundleOffer } from '@/utils/bundlePricing';
import { enrollmentRepository } from './enrollmentRepository';

function isBundleVisible(bundle: (typeof catalog.courseBundles)[number]): boolean {
  const now = new Date().toISOString();
  return bundle.isActive && bundle.startsAt <= now && (!bundle.expiresAt || bundle.expiresAt > now);
}

export const bundleRepository: BundleRepository = {
  async listBundles() {
    return withLatency(catalog.courseBundles.filter(isBundleVisible));
  },

  async getBundle(id: UUID) {
    return withLatency(catalog.courseBundles.find((b) => b.id === id));
  },

  async purchaseBundle(studentId: UUID, bundleId: UUID, courseIds: UUID[]) {
    const bundle = catalog.courseBundles.find((b) => b.id === bundleId);
    if (!bundle) {
      throw new Error(`purchaseBundle(): unknown bundle ${bundleId}`);
    }
    const offer = computeBundleOffer(courseIds, catalog.courses, catalog.courseBundles);
    if (!offer || offer.bundle.id !== bundleId) {
      throw new Error('purchaseBundle(): selected courses are not eligible for this bundle');
    }

    // Reuses the existing single-course mock-purchase path so Enrollment /
    // My Learning / courseAccess need zero bundle-specific code.
    for (const courseId of courseIds) {
      await enrollmentRepository.purchaseCourse(studentId, courseId);
    }

    const bundlePurchase: BundlePurchase = {
      id: nextId('bundlepurchase'),
      studentId,
      bundleId,
      courseIds,
      totalPricePaid: offer.bundlePrice,
      purchasedAt: new Date().toISOString(),
      status: 'active',
    };
    await mockDb.mutate('bundlePurchases', (current) => [...current, bundlePurchase]);
    return withLatency(bundlePurchase, 300);
  },

  async listBundlePurchases(studentId: UUID) {
    await mockDb.ready();
    return withLatency(
      mockDb.get('bundlePurchases').filter((p) => p.studentId === studentId && p.status === 'active'),
    );
  },
};
