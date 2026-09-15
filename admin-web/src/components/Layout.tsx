import type { ReactNode } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth, useIsAdmin } from '../lib/auth';

interface NavItem {
  to: string;
  label: string;
}

interface NavGroup {
  label: string;
  items: NavItem[];
  /** Hidden entirely for instructor accounts (admin/super_admin only). */
  adminOnly?: boolean;
}

const NAV_GROUPS: NavGroup[] = [
  { label: '', items: [{ to: '/', label: 'Dashboard' }] },
  {
    label: 'Catalog',
    items: [
      { to: '/categories', label: 'Categories' },
      { to: '/courses', label: 'Courses' },
      { to: '/subjects', label: 'Subjects (QBank)' },
      { to: '/bundles', label: 'Bundles' },
    ],
  },
  {
    label: 'Question Bank',
    items: [
      { to: '/questions', label: 'Questions' },
      { to: '/quizzes', label: 'Quizzes' },
      { to: '/exam-categories', label: 'Exam Categories' },
      { to: '/tests', label: 'Tests' },
      { to: '/qbank-products', label: 'QBank Products' },
      { to: '/qotd', label: 'Question of the Day' },
    ],
  },
  {
    label: 'Marketing',
    items: [
      { to: '/promotions', label: 'Promotions' },
      { to: '/discounts', label: 'Discounts' },
    ],
    adminOnly: true,
  },
  {
    label: 'Gamification',
    items: [{ to: '/achievements', label: 'Achievements' }],
    adminOnly: true,
  },
  {
    label: 'People',
    items: [
      { to: '/instructors', label: 'Instructors' },
      { to: '/students', label: 'Students' },
    ],
    adminOnly: true,
  },
];

export function Layout() {
  const { profile, signOut } = useAuth();
  const isAdmin = useIsAdmin();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          Learnora <span>Admin</span>
        </div>
        <nav className="sidebar-nav">
          {NAV_GROUPS.filter((g) => !g.adminOnly || isAdmin).map((group) => (
            <div key={group.label || 'root'}>
              {group.label && <div className="sidebar-group-label">{group.label}</div>}
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
                >
                  {item.label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div style={{ fontWeight: 600, color: 'var(--color-text)' }}>{profile?.fullName || profile?.email}</div>
          <div style={{ textTransform: 'capitalize' }}>{profile?.role.replace('_', ' ')}</div>
          <button className="btn btn-ghost btn-sm" style={{ marginTop: 8, padding: '4px 0' }} onClick={signOut}>
            Sign out
          </button>
        </div>
      </aside>
      <div className="main-column">
        <Outlet />
      </div>
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="page-header">
      <div>
        <h1>{title}</h1>
        {subtitle && <div className="page-subtitle">{subtitle}</div>}
      </div>
      {actions && <div style={{ display: 'flex', gap: 8 }}>{actions}</div>}
    </div>
  );
}
