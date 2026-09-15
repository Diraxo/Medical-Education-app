import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { usePagedList } from '../../lib/usePagedList';
import { fetchCategoryOptions, fetchInstructorOptions, type Option } from '../../lib/options';
import { formatDualPrice } from '../../lib/types';
import { PageHeader } from '../../components/Layout';
import { EmptyBlock, ErrorBlock, LoadingBlock, Pagination, StatusBadge } from '../../components/ui';

interface CourseRow {
  id: string;
  title: string;
  status: string;
  level: string;
  price_etb: number;
  price_usd: number;
  student_count: number;
  lesson_count: number;
  instructor_id: string;
  category_id: string;
}

export function CoursesListPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [categories, setCategories] = useState<Option[]>([]);
  const [instructors, setInstructors] = useState<Map<string, string>>(new Map());

  useEffect(() => {
    fetchCategoryOptions().then(setCategories);
    fetchInstructorOptions().then((opts) => setInstructors(new Map(opts.map((o) => [o.id, o.label]))));
  }, []);

  const { rows, count, page, totalPages, pageSize, loading, error, setPage, reload } = usePagedList<CourseRow>({
    deps: [search, status, categoryId],
    fetcher: async ({ from, to }) => {
      let query = supabase
        .from('courses')
        .select('id, title, status, level, price_etb, price_usd, student_count, lesson_count, instructor_id, category_id', {
          count: 'exact',
        })
        .order('created_at', { ascending: false })
        .range(from, to);
      if (search.trim()) query = query.ilike('title', `%${search.trim()}%`);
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
        title="Courses"
        subtitle="Course catalog. Publishing a course makes it visible to students in the mobile app."
        actions={
          <button className="btn btn-primary" onClick={() => navigate('/courses/new')}>
            New course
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
        <EmptyBlock title="No courses found" message="Try clearing filters, or create the first course." />
      )}
      {!error && rows.length > 0 && (
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Instructor</th>
                <th>Level</th>
                <th>Price</th>
                <th>Students</th>
                <th>Lessons</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id} className="row-clickable" onClick={() => navigate(`/courses/${c.id}`)}>
                  <td>
                    <strong>{c.title}</strong>
                  </td>
                  <td>{instructors.get(c.instructor_id) ?? '—'}</td>
                  <td style={{ textTransform: 'capitalize' }}>{c.level.replace('_', ' ')}</td>
                  <td>{formatDualPrice(c.price_etb, c.price_usd)}</td>
                  <td>{c.student_count}</td>
                  <td>{c.lesson_count}</td>
                  <td>
                    <StatusBadge status={c.status} />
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
