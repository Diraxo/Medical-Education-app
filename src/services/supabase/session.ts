import type { SupabaseClient } from '@supabase/supabase-js';
import type { UUID } from '@/types/entities';
import { mapAuthError, RepositoryAuthenticationError, RepositoryAuthorizationError } from './errors';

/** Returns the authenticated user's id, or throws if there is no session. */
export async function getAuthenticatedUserId(client: SupabaseClient): Promise<UUID> {
  const { data, error } = await client.auth.getUser();
  if (error) throw mapAuthError(error);
  if (!data.user) throw new RepositoryAuthenticationError();
  return data.user.id;
}

/**
 * Every user-owned repository method takes a `userId` parameter for
 * interface parity with the mock implementation, but a real backend must
 * never let the UI impersonate another user by passing a different id.
 * Derives the caller's identity from the Supabase session and rejects any
 * mismatch — the query itself stays additionally protected by RLS.
 */
export async function assertOwnUserId(client: SupabaseClient, claimedUserId: UUID): Promise<void> {
  const actualUserId = await getAuthenticatedUserId(client);
  if (actualUserId !== claimedUserId) {
    throw new RepositoryAuthorizationError('Cannot access another user’s data.');
  }
}
