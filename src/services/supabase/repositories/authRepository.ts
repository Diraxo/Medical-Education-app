import type { SupabaseClient } from '@supabase/supabase-js';
import type { Student, UUID } from '@/types/entities';
import type { AuthRepository } from '@/services/api/repositories';
import { getSupabaseClient } from '../client';
import { mapAuthError, mapPostgrestError, RepositoryAuthenticationError, RepositoryAuthorizationError } from '../errors';
import { mapProfileToStudent } from '../mappers/profile';

async function loadStudentProfile(client: SupabaseClient, userId: UUID): Promise<Student> {
  const { data, error } = await client.from('profiles').select('*').eq('id', userId).single();
  if (error) throw mapPostgrestError(error);
  if (data.role !== 'student') {
    // Only Student is wired through client auth today (see 002_identity.sql
    // handle_new_user comment) — instructor/admin accounts use a different
    // surface, not this mobile app.
    throw new RepositoryAuthorizationError('This app only supports student accounts.');
  }
  return mapProfileToStudent(data);
}

export const authRepository: AuthRepository = {
  async signIn(email, password) {
    const client = getSupabaseClient();
    const { data, error } = await client.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error) throw mapAuthError(error);
    if (!data.user) throw new RepositoryAuthenticationError('Sign in did not return a user.');
    return loadStudentProfile(client, data.user.id);
  },

  async signOut() {
    const client = getSupabaseClient();
    const { error } = await client.auth.signOut();
    if (error) throw mapAuthError(error);
  },

  async getCurrentUser() {
    const client = getSupabaseClient();
    const {
      data: { session },
      error,
    } = await client.auth.getSession();
    if (error) throw mapAuthError(error);
    if (!session?.user) return undefined;
    return loadStudentProfile(client, session.user.id);
  },
};
