import type { EnrollmentRepository } from '@/services/api/repositories';
import { getSupabaseClient } from '../client';
import { mapPostgrestError, NotImplementedInSupabaseModeError, RepositoryNetworkError } from '../errors';
import { mapEnrollment, type EnrollmentRow } from '../mappers/purchaseEnrollment';
import { assertOwnUserId } from '../session';

export const enrollmentRepository: EnrollmentRepository = {
  async listEnrollments(userId) {
    const client = getSupabaseClient();
    await assertOwnUserId(client, userId);
    const { data, error } = await client
      .from('enrollments')
      .select('*')
      .eq('user_id', userId)
      .eq('status', 'active');
    if (error) throw mapPostgrestError(error);
    return (data ?? []).map(mapEnrollment);
  },

  async isEnrolled(userId, courseId) {
    const client = getSupabaseClient();
    await assertOwnUserId(client, userId);
    const { data, error } = await client
      .from('enrollments')
      .select('id')
      .eq('user_id', userId)
      .eq('course_id', courseId)
      .eq('status', 'active')
      .maybeSingle();
    if (error) throw mapPostgrestError(error);
    return Boolean(data);
  },

  async enroll(userId, courseId) {
    // `enrollments` still has no client-facing INSERT policy — this goes
    // through enroll_free_course() (020_free_course_enrollment.sql), a
    // narrow SECURITY DEFINER RPC that derives the user from auth.uid() and
    // re-verifies server-side that the course is published and genuinely
    // free (price_etb = 0 AND price_usd = 0) before writing anything.
    const client = getSupabaseClient();
    await assertOwnUserId(client, userId);
    const { data, error } = await client.rpc('enroll_free_course', { target_course_id: courseId });
    if (error) throw mapPostgrestError(error);
    if (!data) throw new RepositoryNetworkError('enroll_free_course returned no row.');
    return mapEnrollment(data as EnrollmentRow);
  },

  async purchaseCourse() {
    throw new NotImplementedInSupabaseModeError(
      'Course purchase is not available yet: there is no real payment provider wired up, and the database has ' +
        'no client-callable path to create a purchase or enrollment (by design — see ' +
        '009_purchases_enrollments.sql). This will be implemented in the billing integration phase.',
    );
  },
};
