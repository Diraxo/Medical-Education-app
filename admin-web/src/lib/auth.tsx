import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabase';

export type AdminRole = 'admin' | 'super_admin' | 'instructor';

export interface AdminProfile {
  id: string;
  role: 'student' | 'instructor' | 'admin' | 'super_admin';
  fullName: string;
  email: string | null;
  avatarUrl: string | null;
}

interface AuthState {
  loading: boolean;
  session: Session | null;
  profile: AdminProfile | null;
  /** True once we know the signed-in user's role and it grants Admin Web access. */
  isAuthorized: boolean;
  error: string | null;
  signIn: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

const ALLOWED_ROLES: ReadonlySet<string> = new Set(['admin', 'super_admin', 'instructor']);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function loadProfile(userId: string) {
    // This SELECT is itself RLS-gated (profiles_select: id = auth.uid() OR
    // is_admin() OR role in instructor/admin/super_admin) — a plain student
    // can always read their own row, so a student who reaches this screen
    // gets a real "not authorized" state below rather than a stuck spinner.
    const { data, error: selectError } = await supabase
      .from('profiles')
      .select('id, role, full_name, email, avatar_url')
      .eq('id', userId)
      .single();

    if (selectError) {
      setError(selectError.message);
      setProfile(null);
      return;
    }

    setProfile({
      id: data.id,
      role: data.role,
      fullName: data.full_name,
      email: data.email,
      avatarUrl: data.avatar_url,
    });
    setError(null);
  }

  useEffect(() => {
    let cancelled = false;

    supabase.auth.getSession().then(({ data }) => {
      if (cancelled) return;
      setSession(data.session);
      if (data.session) {
        loadProfile(data.session.user.id).finally(() => !cancelled && setLoading(false));
      } else {
        setLoading(false);
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (nextSession) {
        setLoading(true);
        loadProfile(nextSession.user.id).finally(() => setLoading(false));
      } else {
        setProfile(null);
        setLoading(false);
      }
    });

    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, []);

  async function signIn(email: string, password: string): Promise<string | null> {
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    if (signInError) return signInError.message;
    return null;
  }

  async function signOut() {
    await supabase.auth.signOut();
    setProfile(null);
    setSession(null);
  }

  async function refreshProfile() {
    if (session) await loadProfile(session.user.id);
  }

  const isAuthorized = Boolean(profile && ALLOWED_ROLES.has(profile.role));

  return (
    <AuthContext.Provider value={{ loading, session, profile, isAuthorized, error, signIn, signOut, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

/** True for admin/super_admin only — narrower than isAuthorized (which also allows instructor). */
export function useIsAdmin(): boolean {
  const { profile } = useAuth();
  return profile?.role === 'admin' || profile?.role === 'super_admin';
}

export function useIsSuperAdmin(): boolean {
  const { profile } = useAuth();
  return profile?.role === 'super_admin';
}
