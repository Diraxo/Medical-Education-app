import type { UUID } from '@/types/entities';
import type { BundleRepository } from '@/services/api/repositories';
import { getSupabaseClient } from '../client';
import { mapPostgrestError, NotImplementedInSupabaseModeError } from '../errors';
import { assertOwnUserId } from '../session';
import { mapBundlePurchase, mapCourseBundle, type BundlePurchaseRow, type CourseBundleRow } from '../mappers/bundle';

const BUNDLE_SELECT = '*, bundle_courses(course_id), bundle_eligible_courses(course_id)';
const BUNDLE_PURCHASE_SELECT = '*, bundle_purchase_courses(course_id)';

// course_bundles/bundle_courses/bundle_eligible_courses (009_purchases_enrollments.sql)
// are all `using (true)` — public catalog, admin-write, no session required.
export const bundleRepository: BundleRepository = {
  async listBundles() {
    const client = getSupabaseClient();
    const now = new Date().toISOString();
    const { data, error } = await client
      .from('course_bundles')
      .select(BUNDLE_SELECT)
      .eq('is_active', true)
      .lte('starts_at', now)
      .or(`expires_at.is.null,expires_at.gt.${now}`);
    if (error) throw mapPostgrestError(error);
    return (data ?? []).map((row) => mapCourseBundle(row as unknown as CourseBundleRow));
  },

  async getBundle(id: UUID) {
    const client = getSupabaseClient();
    const { data, error } = await client.from('course_bundles').select(BUNDLE_SELECT).eq('id', id).maybeSingle();
    if (error) throw mapPostgrestError(error);
    return data ? mapCourseBundle(data as unknown as CourseBundleRow) : undefined;
  },

  async purchaseBundle() {
    // bundle_purchases (009_purchases_enrollments.sql) intentionally has NO
    // client-facing INSERT policy — same PHASE 6 boundary as
    // purchaseRepository.purchase() and testRepository.purchaseTest(). Left
    // unimplemented until the real billing/Edge Function architecture lands.
    throw new NotImplementedInSupabaseModeError(
      'Bundle purchase is not available yet: there is no real payment provider wired up, and the database has no ' +
        'client-callable path to create a bundle purchase (by design — see 009_purchases_enrollments.sql). This ' +
        'will be implemented in the billing integration phase.',
    );
  },

  async listBundlePurchases(studentId: UUID) {
    const client = getSupabaseClient();
    await assertOwnUserId(client, studentId);
    const { data, error } = await client
      .from('bundle_purchases')
      .select(BUNDLE_PURCHASE_SELECT)
      .eq('user_id', studentId)
      .eq('status', 'active');
    if (error) throw mapPostgrestError(error);
    return (data ?? []).map((row) => mapBundlePurchase(row as unknown as BundlePurchaseRow));
  },
};
