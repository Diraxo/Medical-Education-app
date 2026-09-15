import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { LoadingBlock } from './ui';

/**
 * Client-side gate only — the *actual* authorization boundary is Postgres
 * RLS (is_admin()/is_instructor()), so a student who bypasses this (e.g. via
 * devtools) still gets zero rows back from every query. This exists purely
 * for UX: don't render the admin shell for someone who's about to get empty
 * tables and permission errors everywhere.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { loading, session, isAuthorized, profile } = useAuth();

  if (loading) return <LoadingBlock label="Checking your session…" />;
  if (!session) return <Navigate to="/sign-in" replace />;

  if (!isAuthorized) {
    return (
      <div className="state-block" style={{ maxWidth: 460, margin: '80px auto' }}>
        <h3>Not authorized</h3>
        <p>
          {profile
            ? `Signed in as ${profile.email ?? profile.fullName} (role: ${profile.role}). The Admin Web is restricted to instructor, admin, and super admin accounts.`
            : "This account has no profile record, or you don't have access."}
        </p>
      </div>
    );
  }

  return <>{children}</>;
}

export function RequireAdmin({ children }: { children: ReactNode }) {
  const { profile } = useAuth();
  const isAdmin = profile?.role === 'admin' || profile?.role === 'super_admin';
  if (!isAdmin) {
    return (
      <div className="state-block" style={{ maxWidth: 460, margin: '80px auto' }}>
        <h3>Admins only</h3>
        <p>This section is restricted to admin and super admin accounts.</p>
      </div>
    );
  }
  return <>{children}</>;
}
