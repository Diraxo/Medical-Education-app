import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { PageHeader } from '../components/Layout';
import { Banner, LoadingBlock } from '../components/ui';

interface Metric {
  label: string;
  value: number | null;
  sub?: string;
}

export function DashboardPage() {
  const [metrics, setMetrics] = useState<Metric[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [
          students,
          instructors,
          published,
          drafts,
          questions,
          tests,
          promotions,
          enrollments,
          bundles,
          subjects,
        ] = await Promise.all([
          supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'student'),
          supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'instructor'),
          supabase.from('courses').select('*', { count: 'exact', head: true }).eq('status', 'published'),
          supabase.from('courses').select('*', { count: 'exact', head: true }).eq('status', 'draft'),
          supabase.from('questions').select('*', { count: 'exact', head: true }),
          supabase.from('tests').select('*', { count: 'exact', head: true }).eq('status', 'published'),
          supabase.from('home_promotions').select('*', { count: 'exact', head: true }).eq('is_active', true),
          supabase.from('enrollments').select('*', { count: 'exact', head: true }).eq('status', 'active'),
          supabase.from('course_bundles').select('*', { count: 'exact', head: true }).eq('is_active', true),
          supabase.from('subjects').select('*', { count: 'exact', head: true }),
        ]);

        if (cancelled) return;

        const firstError = [
          students,
          instructors,
          published,
          drafts,
          questions,
          tests,
          promotions,
          enrollments,
          bundles,
          subjects,
        ].find((r) => r.error)?.error;

        if (firstError) {
          setError((firstError as { message?: string }).message ?? 'Failed to load dashboard metrics.');
        }

        setMetrics([
          { label: 'Students', value: students.count ?? null },
          { label: 'Instructors', value: instructors.count ?? null },
          { label: 'Published courses', value: published.count ?? null },
          { label: 'Draft courses', value: drafts.count ?? null },
          { label: 'Subjects (QBank)', value: subjects.count ?? null },
          { label: 'Questions', value: questions.count ?? null },
          { label: 'Published tests', value: tests.count ?? null },
          { label: 'Active promotions', value: promotions.count ?? null },
          { label: 'Active enrollments', value: enrollments.count ?? null },
          { label: 'Active bundles', value: bundles.count ?? null },
        ]);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load dashboard metrics.');
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="page">
      <PageHeader title="Dashboard" subtitle="Live counts from the Learnora Supabase project." />
      {error && <Banner kind="error">{error}</Banner>}
      {!metrics ? (
        <LoadingBlock />
      ) : (
        <div className="stat-grid">
          {metrics.map((m) => (
            <div className="stat-card" key={m.label}>
              <div className="stat-label">{m.label}</div>
              <div className="stat-value">{m.value === null ? '—' : m.value.toLocaleString()}</div>
              {m.sub && <div className="stat-sub">{m.sub}</div>}
            </div>
          ))}
        </div>
      )}
      <div className="card card-pad">
        <h3 style={{ marginBottom: 8 }}>Getting started</h3>
        <p className="text-muted" style={{ marginBottom: 0 }}>
          Use the sidebar to manage categories, courses, the medical-taxonomy tree (Subjects → Chapters → Topics),
          the shared Question Bank, tests, QBank products, Question of the Day, promotions, discounts, bundles,
          instructors, and students. Every write here goes through the same Supabase project and RLS policies the
          mobile app reads from — publishing a course or question here makes it visible in the mobile app
          immediately.
        </p>
      </div>
    </div>
  );
}
