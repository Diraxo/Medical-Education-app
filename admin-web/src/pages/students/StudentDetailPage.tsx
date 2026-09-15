import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { PageHeader } from '../../components/Layout';
import { ErrorBlock, LoadingBlock, StatusBadge } from '../../components/ui';

interface Profile {
  full_name: string;
  email: string | null;
  country: string | null;
  city: string | null;
  languages: string[] | null;
  xp: number;
  level: number;
  streak_days: number;
  created_at: string;
  onboarding_completed_at: string | null;
}

interface EnrollmentRow {
  id: string;
  course_id: string;
  course_title: string;
  status: string;
  enrolled_at: string;
}

interface PurchaseRow {
  id: string;
  item_type: string;
  item_id: string;
  price_etb_at_purchase: number;
  price_usd_at_purchase: number;
  purchased_at: string;
  status: string;
}

export function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [enrollments, setEnrollments] = useState<EnrollmentRow[]>([]);
  const [purchases, setPurchases] = useState<PurchaseRow[]>([]);
  const [testAttempts, setTestAttempts] = useState(0);
  const [qbankAttempts, setQbankAttempts] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const [{ data: p, error: pErr }, { data: enr }, { data: purch }, testCount, qbankCount] = await Promise.all([
        supabase.from('profiles').select('full_name, email, country, city, languages, xp, level, streak_days, created_at, onboarding_completed_at').eq('id', id!).single(),
        supabase.from('enrollments').select('id, course_id, status, enrolled_at, courses(title)').eq('user_id', id!),
        supabase.from('purchases').select('id, item_type, item_id, price_etb_at_purchase, price_usd_at_purchase, purchased_at, status').eq('user_id', id!),
        supabase.from('test_attempts').select('*', { count: 'exact', head: true }).eq('user_id', id!),
        supabase.from('qbank_attempts').select('*', { count: 'exact', head: true }).eq('user_id', id!),
      ]);
      if (cancelled) return;
      if (pErr) {
        setError(pErr.message);
        setLoading(false);
        return;
      }
      setProfile(p);
      setEnrollments(
        (enr ?? []).map((e) => ({
          id: e.id,
          course_id: e.course_id,
          course_title: (e as unknown as { courses: { title: string } | null }).courses?.title ?? '(deleted course)',
          status: e.status,
          enrolled_at: e.enrolled_at,
        })),
      );
      setPurchases(purch ?? []);
      setTestAttempts(testCount.count ?? 0);
      setQbankAttempts(qbankCount.count ?? 0);
      setLoading(false);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) return <LoadingBlock />;
  if (error) return <ErrorBlock message={error} />;
  if (!profile) return null;

  return (
    <div className="page">
      <PageHeader title={profile.full_name || 'Student'} subtitle={profile.email ?? undefined} />

      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-label">XP / Level</div>
          <div className="stat-value">
            {profile.xp} / {profile.level}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Enrollments</div>
          <div className="stat-value">{enrollments.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Test attempts</div>
          <div className="stat-value">{testAttempts}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">QBank attempts</div>
          <div className="stat-value">{qbankAttempts}</div>
        </div>
      </div>

      <div className="card card-pad" style={{ marginBottom: 20 }}>
        <div className="field-row">
          <div>
            <div className="text-faint" style={{ fontSize: 12 }}>Location</div>
            <div>{[profile.city, profile.country].filter(Boolean).join(', ') || '—'}</div>
          </div>
          <div>
            <div className="text-faint" style={{ fontSize: 12 }}>Languages</div>
            <div>{profile.languages?.join(', ') || '—'}</div>
          </div>
        </div>
        <div className="field-row" style={{ marginTop: 10 }}>
          <div>
            <div className="text-faint" style={{ fontSize: 12 }}>Joined</div>
            <div>{new Date(profile.created_at).toLocaleDateString()}</div>
          </div>
          <div>
            <div className="text-faint" style={{ fontSize: 12 }}>Onboarding</div>
            <div>{profile.onboarding_completed_at ? 'Completed' : 'Not completed'}</div>
          </div>
        </div>
      </div>

      <div className="section-title">Enrollments</div>
      {enrollments.length === 0 ? (
        <p className="text-muted">No course enrollments.</p>
      ) : (
        <div className="data-table-wrap" style={{ marginBottom: 24 }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Course</th>
                <th>Status</th>
                <th>Enrolled</th>
              </tr>
            </thead>
            <tbody>
              {enrollments.map((e) => (
                <tr key={e.id}>
                  <td>
                    <Link to={`/courses/${e.course_id}`}>{e.course_title}</Link>
                  </td>
                  <td>
                    <StatusBadge status={e.status} />
                  </td>
                  <td className="text-muted">{new Date(e.enrolled_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="section-title">Purchases</div>
      {purchases.length === 0 ? (
        <p className="text-muted">No purchases on record.</p>
      ) : (
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Item type</th>
                <th>Price paid</th>
                <th>Status</th>
                <th>Purchased</th>
              </tr>
            </thead>
            <tbody>
              {purchases.map((p) => (
                <tr key={p.id}>
                  <td style={{ textTransform: 'capitalize' }}>{p.item_type}</td>
                  <td>
                    {p.price_etb_at_purchase} ETB / ${p.price_usd_at_purchase}
                  </td>
                  <td>
                    <StatusBadge status={p.status} />
                  </td>
                  <td className="text-muted">{new Date(p.purchased_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
