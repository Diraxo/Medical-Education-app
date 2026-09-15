import type { AuthError, PostgrestError } from '@supabase/supabase-js';

/**
 * Thrown when EXPO_PUBLIC_USE_SUPABASE is enabled but EXPO_PUBLIC_SUPABASE_URL /
 * EXPO_PUBLIC_SUPABASE_ANON_KEY are missing. Must never be caught and silently
 * papered over with mock data — a misconfigured real-backend mode has to fail
 * loudly, not pretend to work.
 */
export class SupabaseConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SupabaseConfigError';
  }
}

/** No valid session (signed out, or the session/token expired). */
export class RepositoryAuthenticationError extends Error {
  constructor(message = 'You must be signed in to do this.') {
    super(message);
    this.name = 'RepositoryAuthenticationError';
  }
}

/** A signed-in user was denied by RLS or an ownership check — distinct from an empty result. */
export class RepositoryAuthorizationError extends Error {
  constructor(message = 'You do not have access to this.') {
    super(message);
    this.name = 'RepositoryAuthorizationError';
  }
}

/** Network/database failure — distinct from a legitimate empty result. */
export class RepositoryNetworkError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RepositoryNetworkError';
  }
}

/**
 * A write this integration phase intentionally does not implement yet
 * (course/test purchase, free-course self-enrollment) because the database
 * has no client-callable RLS/RPC path for it — see PHASE 6 of the Supabase
 * integration plan. Never silently swallowed into a fake success.
 */
export class NotImplementedInSupabaseModeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NotImplementedInSupabaseModeError';
  }
}

/** Classifies a PostgREST/Postgres error into the distinctions error-state handling needs. */
export function mapPostgrestError(error: PostgrestError): Error {
  // 42501 = insufficient_privilege (RLS denial). PGRST301/PGRST302 = JWT
  // missing/expired. Everything else is a network/database fault, not an
  // empty-result — callers must never turn this into `[]` or `undefined`.
  if (error.code === '42501') return new RepositoryAuthorizationError(error.message);
  if (error.code === 'PGRST301' || error.code === 'PGRST302') {
    return new RepositoryAuthenticationError(error.message);
  }
  return new RepositoryNetworkError(error.message);
}

export function mapAuthError(error: AuthError): Error {
  return new RepositoryAuthenticationError(error.message);
}
