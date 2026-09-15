import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { usePagedList } from '../../lib/usePagedList';
import { fetchCourseOptions, type Option } from '../../lib/options';
import { PageHeader } from '../../components/Layout';
import { Badge, EmptyBlock, ErrorBlock, LoadingBlock, Pagination } from '../../components/ui';

interface QuizRow {
  id: string;
  title: string;
  course_id: string;
  module_id: string | null;
  lesson_id: string | null;
  scope: string;
  kind: string;
  passing_score_percent: number;
  time_limit_seconds: number | null;
}

const SCOPE_LABEL: Record<string, string> = { lesson: 'Lesson', module: 'Module', course: 'Course' };
const KIND_LABEL: Record<string, string> = { lesson_check: 'Lesson check', practice_test: 'Practice test' };

export function QuizzesListPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [courseId, setCourseId] = useState('');
  const [scope, setScope] = useState('');
  const [courses, setCourses] = useState<Option[]>([]);

  useEffect(() => {
    fetchCourseOptions().then(setCourses);
  }, []);

  const { rows, count, page, totalPages, pageSize, loading, error, setPage, reload } = usePagedList<QuizRow>({
    deps: [search, courseId, scope],
    fetcher: async ({ from, to }) => {
      let query = supabase
        .from('quizzes')
        .select('id, title, course_id, module_id, lesson_id, scope, kind, passing_score_percent, time_limit_seconds', {
          count: 'exact',
        })
        .order('created_at', { ascending: false })
        .range(from, to);
      if (search.trim()) query = query.ilike('title', `%${search.trim()}%`);
      if (courseId) query = query.eq('course_id', courseId);
      if (scope) query = query.eq('scope', scope as 'lesson' | 'module' | 'course');
      const { data, count, error } = await query;
      if (error) throw error;
      return { rows: data ?? [], count: count ?? 0 };
    },
  });

  const courseLabel = (id: string) => courses.find((c) => c.id === id)?.label ?? '—';

  return (
    <div className="page">
      <PageHeader
        title="Quizzes"
        subtitle="Lesson checks and course-level practice quizzes drawing on the shared Question model."
        actions={
          <button className="btn btn-primary" onClick={() => navigate('/quizzes/new')}>
            New quiz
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
        <select value={courseId} onChange={(e) => setCourseId(e.target.value)} style={{ width: 220 }}>
          <option value="">All courses</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
        <select value={scope} onChange={(e) => setScope(e.target.value)} style={{ width: 160 }}>
          <option value="">All scopes</option>
          <option value="lesson">Lesson</option>
          <option value="module">Module</option>
          <option value="course">Course</option>
        </select>
      </div>

      {error && <ErrorBlock message={error} onRetry={reload} />}
      {!error && loading && rows.length === 0 && <LoadingBlock />}
      {!error && !loading && rows.length === 0 && (
        <EmptyBlock title="No quizzes found" message="Try clearing filters, or create the first quiz." />
      )}
      {!error && rows.length > 0 && (
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Course</th>
                <th>Scope</th>
                <th>Kind</th>
                <th>Passing score</th>
                <th>Time limit</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((q) => (
                <tr key={q.id} className="row-clickable" onClick={() => navigate(`/quizzes/${q.id}`)}>
                  <td>
                    <strong>{q.title}</strong>
                  </td>
                  <td>{courseLabel(q.course_id)}</td>
                  <td>
                    <Badge tone="neutral">{SCOPE_LABEL[q.scope] ?? q.scope}</Badge>
                  </td>
                  <td>{KIND_LABEL[q.kind] ?? q.kind}</td>
                  <td>{q.passing_score_percent}%</td>
                  <td>{q.time_limit_seconds ? `${Math.round(q.time_limit_seconds / 60)} min` : '—'}</td>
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
