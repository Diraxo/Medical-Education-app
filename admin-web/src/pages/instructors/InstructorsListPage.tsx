import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { usePagedList } from '../../lib/usePagedList';
import { PageHeader } from '../../components/Layout';
import { Banner, EmptyBlock, ErrorBlock, LoadingBlock, Modal, Pagination, StatusBadge } from '../../components/ui';

interface InstructorRow {
  id: string;
  full_name: string;
  email: string | null;
  status: string;
  rating: number;
  student_count: number;
}

export function InstructorsListPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [promoting, setPromoting] = useState(false);

  const { rows, count, page, totalPages, pageSize, loading, error, setPage, reload } = usePagedList<InstructorRow>({
    deps: [search],
    fetcher: async ({ from, to }) => {
      let query = supabase
        .from('profiles')
        .select('id, full_name, email, instructor_profiles!inner(status, rating, student_count)', { count: 'exact' })
        .eq('role', 'instructor')
        .order('full_name')
        .range(from, to);
      if (search.trim()) query = query.ilike('full_name', `%${search.trim()}%`);
      const { data, count, error } = await query;
      if (error) throw error;
      const rows = (data ?? []).map((p) => {
        const ip = (p as unknown as { instructor_profiles: { status: string; rating: number; student_count: number } }).instructor_profiles;
        return { id: p.id, full_name: p.full_name, email: p.email, status: ip.status, rating: ip.rating, student_count: ip.student_count };
      });
      return { rows, count: count ?? 0 };
    },
  });

  return (
    <div className="page">
      <PageHeader
        title="Instructors"
        subtitle="Instructor accounts, built on the same profiles/auth.users identity as students."
        actions={
          <button className="btn btn-primary" onClick={() => setPromoting(true)}>
            Promote a student to instructor
          </button>
        }
      />
      <div className="toolbar">
        <input
          className="search-input"
          type="search"
          placeholder="Search by name…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {error && <ErrorBlock message={error} onRetry={reload} />}
      {!error && loading && rows.length === 0 && <LoadingBlock />}
      {!error && !loading && rows.length === 0 && (
        <EmptyBlock title="No instructors yet" message="Promote an existing student account to get started." />
      )}
      {!error && rows.length > 0 && (
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Rating</th>
                <th>Students</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((i) => (
                <tr key={i.id} className="row-clickable" onClick={() => navigate(`/instructors/${i.id}`)}>
                  <td>
                    <strong>{i.full_name || '(no name)'}</strong>
                  </td>
                  <td className="text-muted">{i.email ?? '—'}</td>
                  <td>{i.rating > 0 ? i.rating.toFixed(1) : '—'}</td>
                  <td>{i.student_count}</td>
                  <td>
                    <StatusBadge status={i.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination page={page} totalPages={totalPages} count={count} pageSize={pageSize} onChange={setPage} />
        </div>
      )}

      {promoting && (
        <PromoteInstructorModal
          onClose={() => setPromoting(false)}
          onPromoted={() => {
            setPromoting(false);
            reload();
          }}
        />
      )}
    </div>
  );
}

function PromoteInstructorModal({ onClose, onPromoted }: { onClose: () => void; onPromoted: () => void }) {
  const [email, setEmail] = useState('');
  const [searching, setSearching] = useState(false);
  const [found, setFound] = useState<{ id: string; full_name: string; email: string | null; role: string } | null | undefined>(
    undefined,
  );
  const [error, setError] = useState<string | null>(null);
  const [promoting, setPromoting] = useState(false);

  async function handleSearch() {
    if (!email.trim()) return;
    setSearching(true);
    setError(null);
    setFound(undefined);
    const { data, error: err } = await supabase
      .from('profiles')
      .select('id, full_name, email, role')
      .eq('email', email.trim())
      .maybeSingle();
    setSearching(false);
    if (err) {
      setError(err.message);
      return;
    }
    setFound(data ?? null);
  }

  async function handlePromote() {
    if (!found) return;
    setPromoting(true);
    setError(null);
    const { error: roleErr } = await supabase.from('profiles').update({ role: 'instructor' }).eq('id', found.id);
    if (roleErr) {
      setPromoting(false);
      setError(roleErr.message);
      return;
    }
    const { error: profileErr } = await supabase.from('instructor_profiles').upsert({ id: found.id, status: 'pending' });
    setPromoting(false);
    if (profileErr) {
      setError(profileErr.message);
      return;
    }
    onPromoted();
  }

  return (
    <Modal
      title="Promote a student to instructor"
      onClose={onClose}
      footer={
        found ? (
          <>
            <button className="btn btn-secondary" onClick={onClose} disabled={promoting}>
              Cancel
            </button>
            <button className="btn btn-primary" onClick={handlePromote} disabled={promoting || found.role !== 'student'}>
              {promoting ? 'Promoting…' : 'Promote to instructor'}
            </button>
          </>
        ) : undefined
      }
    >
      {error && <Banner kind="error">{error}</Banner>}
      <p className="text-muted" style={{ marginBottom: 12 }}>
        Instructor accounts must already exist as a signed-up user. Search by exact email to promote them — this sets{' '}
        <code>profiles.role = 'instructor'</code> and creates their instructor profile.
      </p>
      <div className="field-row" style={{ alignItems: 'flex-end' }}>
        <div className="field">
          <label>Email</label>
          <input value={email} onChange={(e) => setEmail(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSearch()} />
        </div>
        <button className="btn btn-secondary" onClick={handleSearch} disabled={searching} style={{ marginBottom: 14 }}>
          {searching ? 'Searching…' : 'Search'}
        </button>
      </div>
      {found === null && <Banner kind="warning">No account found with that email.</Banner>}
      {found && (
        <div className="card card-pad">
          <div>
            <strong>{found.full_name || '(no name)'}</strong> — {found.email}
          </div>
          <div className="text-muted" style={{ marginTop: 4 }}>
            Current role: {found.role}
            {found.role !== 'student' && ' (only student accounts can be promoted here)'}
          </div>
        </div>
      )}
    </Modal>
  );
}
