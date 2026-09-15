import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { usePagedList } from '../lib/usePagedList';
import { LoadingBlock, Pagination } from './ui';

interface QuestionRow {
  id: string;
  prompt: string;
  difficulty: string | null;
  subject_id: string | null;
}

/** Searchable, paginated multi-select over the shared Question model — reused by Topic, Test, and QBank product editors. */
export function QuestionPicker({
  selectedIds,
  onToggle,
}: {
  selectedIds: Set<string>;
  onToggle: (id: string, question: { id: string; prompt: string }) => void;
}) {
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [subjects, setSubjects] = useState<{ id: string; label: string }[]>([]);

  useEffect(() => {
    supabase
      .from('subjects')
      .select('id, name')
      .order('name')
      .then(({ data }) => setSubjects((data ?? []).map((s) => ({ id: s.id, label: s.name }))));
  }, []);

  const { rows, page, totalPages, count, pageSize, loading, setPage } = usePagedList<QuestionRow>({
    pageSize: 10,
    deps: [search, subjectFilter],
    fetcher: async ({ from, to }) => {
      let query = supabase
        .from('questions')
        .select('id, prompt, difficulty, subject_id', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(from, to);
      if (search.trim()) query = query.ilike('prompt', `%${search.trim()}%`);
      if (subjectFilter) query = query.eq('subject_id', subjectFilter);
      const { data, count, error } = await query;
      if (error) throw error;
      return { rows: data ?? [], count: count ?? 0 };
    },
  });

  return (
    <div>
      <div className="toolbar" style={{ marginBottom: 8 }}>
        <input
          className="search-input"
          type="search"
          placeholder="Search question text…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)}>
          <option value="">All subjects</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
        <span className="text-faint">{selectedIds.size} selected</span>
      </div>
      {loading && rows.length === 0 ? (
        <LoadingBlock />
      ) : (
        <div className="data-table-wrap">
          <table className="data-table">
            <tbody>
              {rows.map((q) => (
                <tr key={q.id} className="row-clickable" onClick={() => onToggle(q.id, q)}>
                  <td style={{ width: 28 }}>
                    <input type="checkbox" checked={selectedIds.has(q.id)} readOnly />
                  </td>
                  <td>{q.prompt.length > 100 ? `${q.prompt.slice(0, 100)}…` : q.prompt}</td>
                  <td className="text-faint" style={{ width: 80 }}>
                    {q.difficulty ?? '—'}
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={3} className="text-muted" style={{ textAlign: 'center', padding: 20 }}>
                    No questions match.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          <Pagination page={page} totalPages={totalPages} count={count} pageSize={pageSize} onChange={setPage} />
        </div>
      )}
    </div>
  );
}
