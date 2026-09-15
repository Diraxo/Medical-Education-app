import type { PurchaseRepository } from '@/services/api/repositories';
import { getSupabaseClient } from '../client';
import { mapPostgrestError, NotImplementedInSupabaseModeError } from '../errors';
import { mapPurchase } from '../mappers/purchaseEnrollment';
import { assertOwnUserId } from '../session';

export const purchaseRepository: PurchaseRepository = {
  async listPurchases(studentId) {
    const client = getSupabaseClient();
    await assertOwnUserId(client, studentId);
    const { data, error } = await client
      .from('purchases')
      .select('*')
      .eq('user_id', studentId)
      .eq('status', 'active');
    if (error) throw mapPostgrestError(error);
    return (data ?? []).map(mapPurchase);
  },

  async hasPurchased(studentId, itemType, itemId) {
    const client = getSupabaseClient();
    await assertOwnUserId(client, studentId);
    const { data, error } = await client
      .from('purchases')
      .select('id')
      .eq('user_id', studentId)
      .eq('item_type', itemType)
      .eq('item_id', itemId)
      .eq('status', 'active')
      .maybeSingle();
    if (error) throw mapPostgrestError(error);
    return Boolean(data);
  },

  async getPurchase(studentId, itemType, itemId) {
    const client = getSupabaseClient();
    await assertOwnUserId(client, studentId);
    const { data, error } = await client
      .from('purchases')
      .select('*')
      .eq('user_id', studentId)
      .eq('item_type', itemType)
      .eq('item_id', itemId)
      .eq('status', 'active')
      .maybeSingle();
    if (error) throw mapPostgrestError(error);
    return data ? mapPurchase(data) : undefined;
  },

  async purchase() {
    // 009_purchases_enrollments.sql intentionally has NO client-facing INSERT
    // policy on `purchases` — by design it's written only by a future
    // service_role edge function/RPC (the real payment flow). Implementing a
    // client-side insert here would either be rejected by RLS at runtime or,
    // worse, require weakening that policy. PHASE 6 of the Supabase
    // integration plan explicitly scopes this phase to the read-side
    // ownership repository only — see the integration report for the P1
    // tracking this as the next real blocker.
    throw new NotImplementedInSupabaseModeError(
      'Purchasing is not available yet: there is no real payment provider wired up, and the database has no ' +
        'client-callable path to create a purchase (by design — see 009_purchases_enrollments.sql). This will ' +
        'be implemented in the billing integration phase.',
    );
  },
};
