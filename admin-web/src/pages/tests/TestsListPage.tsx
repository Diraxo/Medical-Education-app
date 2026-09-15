import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { usePagedList } from '../../lib/usePagedList';
import { fetchExamCategoryOptions, type Option } from '../../lib/options';
import { formatDualPrice } from '../../lib/types';
import { PageHeader } from '../../components/Layout';
import { EmptyBlock, ErrorBlock, LoadingBlock, Pagination, StatusBadge } from '../../components/ui';

interface TestRow {
  id: string;
  title: string;
  type: string;
  status: string;
  exam_category_id: string;
  price_etb: number;
  price_usd: number;
  duration_seconds: number;
}

export function TestsListPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [examCategoryId, setExamCategoryId] = useState('');
  const [examCategories, setExamCategories] = useState<Option[]>([]);

  useEffect(() => {
    fetchExamCategoryOptions().then(setExamCategories);
  }, []);

  const { rows, count, page, totalPages, pageSize, loading, error, setPage, reload } = usePagedList<TestRow>({
    deps: [search, status, examCategoryId],
    fetcher: async ({ from, to }) => {
      let query = supabase
        .from('tests')
        .select('id, title, type, status, exam_category_id, price_etb, price_usd, duration_seconds', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(from, to);
      if (search.trim()) query = query.ilike('title', `%${search.trim()}%`);
      if (status) query = query.eq('status', status as 'draft' | 'published' | 'archived');
      if (examCategoryId) query = query.eq('exam_category_id', examCategoryId);
      const { data, count, error } = await query;
      if (error) throw error;
      return { rows: data ?? [], count: count ?? 0 };
    },
  });

  const examLabel = (id: string) => examCategories.find((e) => e.id === id)?.label ?? '—';

  return (
    <div className="page">
      <PageHeader
        title="Tests"
        subtitle="Timed practice/mock tests drawing on the shared Question model."
        actions={
          <button className="btn btn-primary" onClick={() => navigate('/tests/new')}>
            New test
          </button>
        }
      />
      <div className="toolbar">
        <input
          className="search-input"
          type="search"
          placeholder="Search by title…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={status} onChange={(e) => setStatus(e.target.value)} style={{ width: 160 }}>
          <option value="">All statuses</option>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
          <option value="archived">Archived</option>
        </select>
        <select value={examCategoryId} onChange={(e) => setExamCategoryId(e.target.value)} style={{ width: 200 }}>
          <option value="">All exam categories</option>
          {examCategories.map((e) => (
            <option key={e.id} value={e.id}>
              {e.label}
            </option>
          ))}
        </select>
      </div>

      {error && <ErrorBlock message={error} onRetry={reload} />}
      {!error && loading && rows.length === 0 && <LoadingBlock />}
      {!error && !loading && rows.length === 0 && (
        <EmptyBlock title="No tests found" message="Try clearing filters, or create the first test." />
      )}
      {!error && rows.length > 0 && (
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Exam category</th>
                <th>Type</th>
                <th>Duration</th>
                <th>Price</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((t) => (
                <tr key={t.id} className="row-clickable" onClick={() => navigate(`/tests/${t.id}`)}>
                  <td>
                    <strong>{t.title}</strong>
                  </td>
                  <td>{examLabel(t.exam_category_id)}</td>
                  <td style={{ textTransform: 'capitalize' }}>{t.type.replace('_', ' ')}</td>
                  <td>{Math.round(t.duration_seconds / 60)} min</td>
                  <td>{formatDualPrice(t.price_etb, t.price_usd)}</td>
                  <td>
                    <StatusBadge status={t.status} />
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
