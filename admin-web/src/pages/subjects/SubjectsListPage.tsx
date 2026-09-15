import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { usePagedList } from '../../lib/usePagedList';
import { fetchCategoryOptions, type Option } from '../../lib/options';
import { formatDualPrice } from '../../lib/types';
import { PageHeader } from '../../components/Layout';
import { EmptyBlock, ErrorBlock, LoadingBlock, Pagination, StatusBadge } from '../../components/ui';

interface SubjectRow {
  id: string;
  name: string;
  status: string;
  category_id: string;
  course_id: string | null;
  topic_count: number;
  price_etb: number;
  price_usd: number;
}

export function SubjectsListPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [categories, setCategories] = useState<Option[]>([]);

  useEffect(() => {
    fetchCategoryOptions().then(setCategories);
  }, []);

  const { rows, count, page, totalPages, pageSize, loading, error, setPage, reload } = usePagedList<SubjectRow>({
    deps: [search, status, categoryId],
    fetcher: async ({ from, to }) => {
      let query = supabase
        .from('subjects')
        .select('id, name, status, category_id, course_id, topic_count, price_etb, price_usd', { count: 'exact' })
        .order('sort_order')
        .range(from, to);
      if (search.trim()) query = query.ilike('name', `%${search.trim()}%`);
      if (status) query = query.eq('status', status as 'draft' | 'published' | 'archived');
      if (categoryId) query = query.eq('category_id', categoryId);
      const { data, count, error } = await query;
      if (error) throw error;
      return { rows: data ?? [], count: count ?? 0 };
    },
  });

  return (
    <div className="page">
      <PageHeader
        title="Subjects"
        subtitle="Medical-taxonomy tree: Subject → Chapter → Topic. Used for QBank/course study navigation."
        actions={
          <button className="btn btn-primary" onClick={() => navigate('/subjects/new')}>
            New subject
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
        <select value={status} onChange={(e) => setStatus(e.target.value)} style={{ width: 160 }}>
          <option value="">All statuses</option>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
          <option value="archived">Archived</option>
        </select>
        <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} style={{ width: 200 }}>
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      {error && <ErrorBlock message={error} onRetry={reload} />}
      {!error && loading && rows.length === 0 && <LoadingBlock />}
      {!error && !loading && rows.length === 0 && (
        <EmptyBlock title="No subjects found" message="Try clearing filters, or create the first subject." />
      )}
      {!error && rows.length > 0 && (
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Linked course</th>
                <th>Topics</th>
                <th>Price</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.id} className="row-clickable" onClick={() => navigate(`/subjects/${s.id}`)}>
                  <td>
                    <strong>{s.name}</strong>
                  </td>
                  <td>{s.course_id ? <span className="badge badge-primary">Linked</span> : <span className="text-faint">QBank-only</span>}</td>
                  <td>{s.topic_count}</td>
                  <td>{formatDualPrice(s.price_etb, s.price_usd)}</td>
                  <td>
                    <StatusBadge status={s.status} />
                  </td>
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
