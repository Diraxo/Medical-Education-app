import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { PageHeader } from '../../components/Layout';
import { Banner, ErrorBlock, LoadingBlock, StatusBadge } from '../../components/ui';

interface InstructorCourse {
  id: string;
  title: string;
  status: string;
  student_count: number;
}

export function InstructorDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [courses, setCourses] = useState<InstructorCourse[]>([]);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState<string | null>(null);
  const [bio, setBio] = useState('');
  const [expertise, setExpertise] = useState('');
  const [qualifications, setQualifications] = useState('');
  const [status, setStatus] = useState<'active' | 'suspended' | 'pending'>('pending');

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const [{ data: profile, error: pErr }, { data: ip, error: ipErr }, { data: courseRows }] = await Promise.all([
        supabase.from('profiles').select('full_name, email').eq('id', id!).single(),
        supabase.from('instructor_profiles').select('*').eq('id', id!).single(),
        supabase.from('courses').select('id, title, status, student_count').eq('instructor_id', id!),
      ]);
      if (cancelled) return;
      if (pErr || ipErr) {
        setError((pErr ?? ipErr)?.message ?? 'Failed to load instructor.');
        setLoading(false);
        return;
      }
      setFullName(profile.full_name);
      setEmail(profile.email);
      setBio(ip.bio);
      setExpertise(ip.expertise.join(', '));
      setQualifications(ip.qualifications.join(', '));
      setStatus(ip.status);
      setCourses(courseRows ?? []);
      setLoading(false);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  async function handleSave() {
    setSaving(true);
    setSaveError(null);
    setSaved(false);
    const [{ error: pErr }, { error: ipErr }] = await Promise.all([
      supabase.from('profiles').update({ full_name: fullName.trim() }).eq('id', id!),
      supabase
        .from('instructor_profiles')
        .update({
          bio: bio.trim(),
          expertise: expertise.split(',').map((s) => s.trim()).filter(Boolean),
          qualifications: qualifications.split(',').map((s) => s.trim()).filter(Boolean),
          status,
        })
        .eq('id', id!),
    ]);
    setSaving(false);
    if (pErr || ipErr) {
      setSaveError((pErr ?? ipErr)?.message ?? 'Failed to save.');
      return;
    }
    setSaved(true);
  }

  if (loading) return <LoadingBlock />;
  if (error) return <ErrorBlock message={error} />;

  return (
    <div className="page">
      <PageHeader title={fullName || 'Instructor'} subtitle={email ?? undefined} />
      <div className="card card-pad" style={{ maxWidth: 700, marginBottom: 20 }}>
        {saveError && <Banner kind="error">{saveError}</Banner>}
        {saved && <Banner kind="success">Saved.</Banner>}
        <div className="field">
          <label>Full name</label>
          <input value={fullName} onChange={(e) => setFullName(e.target.value)} />
        </div>
        <div className="field">
          <label>Bio</label>
          <textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} />
        </div>
        <div className="field-row">
          <div className="field">
            <label>Expertise (comma-separated)</label>
            <input value={expertise} onChange={(e) => setExpertise(e.target.value)} />
          </div>
          <div className="field">
            <label>Qualifications (comma-separated)</label>
            <input value={qualifications} onChange={(e) => setQualifications(e.target.value)} />
          </div>
        </div>
        <div className="field">
          <label>Status</label>
          <select value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
            <option value="pending">Pending</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>
        <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? 'Saving…' : 'Save changes'}
        </button>
      </div>

      <div className="section-title">Courses</div>
      {courses.length === 0 ? (
        <p className="text-muted">No courses yet.</p>
      ) : (
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Students</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {courses.map((c) => (
                <tr key={c.id}>
                  <td>
                    <Link to={`/courses/${c.id}`}>{c.title}</Link>
                  </td>
                  <td>{c.student_count}</td>
                  <td>
                    <StatusBadge status={c.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
