import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { usePagedList } from '../../lib/usePagedList';
import { PageHeader } from '../../components/Layout';
import { EmptyBlock, ErrorBlock, LoadingBlock, Pagination } from '../../components/ui';

interface StudentRow {
  id: string;
  full_name: string;
  email: string | null;
  country: string | null;
  xp: number;
  level: number;
  created_at: string;
}

export function StudentsListPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');

  const { rows, count, page, totalPages, pageSize, loading, error, setPage, reload } = usePagedList<StudentRow>({
    deps: [search],
    fetcher: async ({ from, to }) => {
      let query = supabase
        .from('profiles')
        .select('id, full_name, email, country, xp, level, created_at', { count: 'exact' })
        .eq('role', 'student')
        .order('created_at', { ascending: false })
        .range(from, to);
      if (search.trim()) query = query.or(`full_name.ilike.%${search.trim()}%,email.ilike.%${search.trim()}%`);
      const { data, count, error } = await query;
      if (error) throw error;
      return { rows: data ?? [], count: count ?? 0 };
    },
  });

  return (
    <div className="page">
      <PageHeader title="Students" subtitle="Student accounts. Passwords and auth secrets are never accessible here." />
      <div className="toolbar">
        <input
          className="search-input"
          type="search"
          placeholder="Search by name or email…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {error && <ErrorBlock message={error} onRetry={reload} />}
      {!error && loading && rows.length === 0 && <LoadingBlock />}
      {!error && !loading && rows.length === 0 && <EmptyBlock title="No students found" />}
      {!error && rows.length > 0 && (
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Country</th>
                <th>XP</th>
                <th>Level</th>
                <th>Joined</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.id} className="row-clickable" onClick={() => navigate(`/students/${s.id}`)}>
                  <td>
                    <strong>{s.full_name || '(no name)'}</strong>
                  </td>
                  <td className="text-muted">{s.email ?? '—'}</td>
                  <td>{s.country ?? '—'}</td>
                  <td>{s.xp}</td>
                  <td>{s.level}</td>
                  <td className="text-muted">{new Date(s.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination page={page} totalPages={totalPages} count={count} pageSize={pageSize} onChange={setPage} />
        </div>
      )}
    </div>
  );
}
