import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { usePagedList } from '../../lib/usePagedList';
import { fetchSubjectOptions, type Option } from '../../lib/options';
import { PageHeader } from '../../components/Layout';
import { Badge, EmptyBlock, ErrorBlock, LoadingBlock, Pagination } from '../../components/ui';

interface QuestionRow {
  id: string;
  prompt: string;
  difficulty: string | null;
  question_type: string | null;
  subject_id: string | null;
  source: string | null;
  created_at: string;
}

export function QuestionsListPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [subjects, setSubjects] = useState<Option[]>([]);

  useEffect(() => {
    fetchSubjectOptions().then(setSubjects);
  }, []);

  const { rows, count, page, totalPages, pageSize, loading, error, setPage, reload } = usePagedList<QuestionRow>({
    deps: [search, subjectId, difficulty],
    fetcher: async ({ from, to }) => {
      let query = supabase
        .from('questions')
        .select('id, prompt, difficulty, question_type, subject_id, source, created_at', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(from, to);
      if (search.trim()) query = query.ilike('prompt', `%${search.trim()}%`);
      if (subjectId) query = query.eq('subject_id', subjectId);
      if (difficulty) query = query.eq('difficulty', difficulty as 'easy' | 'medium' | 'hard');
      const { data, count, error } = await query;
      if (error) throw error;
      return { rows: data ?? [], count: count ?? 0 };
    },
  });

  const subjectLabel = (id: string | null) => subjects.find((s) => s.id === id)?.label ?? '—';

  return (
    <div className="page">
      <PageHeader
        title="Questions"
        subtitle="The unified Question model, shared by lesson quizzes, QBank, tests, custom modules, and QOTD."
        actions={
          <button className="btn btn-primary" onClick={() => navigate('/questions/new')}>
            New question
          </button>
        }
      />
      <div className="toolbar">
        <input
          className="search-input"
          type="search"
          placeholder="Search question text…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} style={{ width: 200 }}>
          <option value="">All subjects</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
        <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} style={{ width: 160 }}>
          <option value="">All difficulties</option>
          <option value="easy">Easy</option>
          <option value="medium">Medium</option>
          <option value="hard">Hard</option>
        </select>
      </div>

      {error && <ErrorBlock message={error} onRetry={reload} />}
      {!error && loading && rows.length === 0 && <LoadingBlock />}
      {!error && !loading && rows.length === 0 && (
        <EmptyBlock title="No questions found" message="Try clearing filters, or create the first question." />
      )}
      {!error && rows.length > 0 && (
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Prompt</th>
                <th>Subject</th>
                <th>Type</th>
                <th>Difficulty</th>
                <th>Source</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((q) => (
                <tr key={q.id} className="row-clickable" onClick={() => navigate(`/questions/${q.id}`)}>
                  <td style={{ maxWidth: 420 }}>{q.prompt.length > 120 ? `${q.prompt.slice(0, 120)}…` : q.prompt}</td>
                  <td>{subjectLabel(q.subject_id)}</td>
                  <td>{q.question_type ?? 'mcq'}</td>
                  <td>{q.difficulty ? <Badge tone="neutral">{q.difficulty}</Badge> : '—'}</td>
                  <td className="text-muted">{q.source ?? '—'}</td>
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
