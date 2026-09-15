import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import type { Quiz } from '../../lib/types';
import type { Database } from '../../lib/database.types';
import { fetchCourseOptions, type Option } from '../../lib/options';
import { PageHeader } from '../../components/Layout';
import { Banner, ConfirmDialog, ErrorBlock, LoadingBlock } from '../../components/ui';
import { QuestionPicker } from '../../components/QuestionPicker';

type QuizScope = Database['public']['Enums']['quiz_scope'];
type QuizKind = Database['public']['Enums']['quiz_kind'];

interface SelectedQuestion {
  id: string;
  prompt: string;
}

interface PreviewChoice {
  id: string;
  text: string;
  is_correct: boolean;
  sort_order: number;
}

interface PreviewQuestion {
  id: string;
  prompt: string;
  explanation: string;
  image_url: string | null;
  answer_choices: PreviewChoice[];
}

export function QuizEditorPage() {
  const { id } = useParams<{ id: string }>();
  const isNew = id === 'new';
  const navigate = useNavigate();

  const [tab, setTab] = useState<'details' | 'questions' | 'preview'>('details');
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [loading, setLoading] = useState(!isNew);
  const [error, setError] = useState<string | null>(null);
  const [courses, setCourses] = useState<Option[]>([]);
  const [modules, setModules] = useState<Option[]>([]);
  const [lessons, setLessons] = useState<Option[]>([]);

  const [title, setTitle] = useState('');
  const [courseId, setCourseId] = useState('');
  const [scope, setScope] = useState<QuizScope>('lesson');
  const [kind, setKind] = useState<QuizKind>('lesson_check');
  const [moduleId, setModuleId] = useState('');
  const [lessonId, setLessonId] = useState('');
  const [originalLessonId, setOriginalLessonId] = useState<string | null>(null);
  const [timeLimitMinutes, setTimeLimitMinutes] = useState<number | ''>('');
  const [passingScorePercent, setPassingScorePercent] = useState<number>(0);

  const [selectedQuestions, setSelectedQuestions] = useState<SelectedQuestion[]>([]);
  const [previewQuestions, setPreviewQuestions] = useState<PreviewQuestion[] | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    fetchCourseOptions().then((opts) => {
      setCourses(opts);
      if (isNew && opts.length > 0) setCourseId((prev) => prev || opts[0].id);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Modules/lessons are scoped to the selected course — refetch whenever it changes.
  useEffect(() => {
    if (!courseId) {
      setModules([]);
      setLessons([]);
      return;
    }
    supabase
      .from('modules')
      .select('id, title')
      .eq('course_id', courseId)
      .order('sort_order')
      .then(({ data }) => setModules((data ?? []).map((m) => ({ id: m.id, label: m.title }))));
    supabase
      .from('lessons')
      .select('id, title')
      .eq('course_id', courseId)
      .order('sort_order')
      .then(({ data }) => setLessons((data ?? []).map((l) => ({ id: l.id, label: l.title }))));
  }, [courseId]);

  useEffect(() => {
    if (isNew) return;
    let cancelled = false;
    async function load() {
      const [{ data, error: err }, { data: links }, { data: linkedLesson }] = await Promise.all([
        supabase.from('quizzes').select('*').eq('id', id!).single(),
        supabase
          .from('quiz_questions')
          .select('sort_order, questions(id, prompt)')
          .eq('quiz_id', id!)
          .order('sort_order'),
        supabase.from('lessons').select('id').eq('quiz_id', id!).maybeSingle(),
      ]);
      if (cancelled) return;
      if (err) {
        setError(err.message);
        setLoading(false);
        return;
      }
      setQuiz(data);
      setTitle(data.title);
      setCourseId(data.course_id);
      setScope(data.scope);
      setKind(data.kind);
      setModuleId(data.module_id ?? '');
      setLessonId(data.lesson_id ?? linkedLesson?.id ?? '');
      setOriginalLessonId(linkedLesson?.id ?? null);
      setTimeLimitMinutes(data.time_limit_seconds ? Math.round(data.time_limit_seconds / 60) : '');
      setPassingScorePercent(data.passing_score_percent);
      setSelectedQuestions(
        ((links ?? []) as unknown as { questions: { id: string; prompt: string } | null }[])
          .map((row) => row.questions)
          .filter((q): q is { id: string; prompt: string } => !!q),
      );
      setLoading(false);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [id, isNew]);

  useEffect(() => {
    if (tab !== 'preview' || isNew || !id) return;
    let cancelled = false;
    setPreviewError(null);
    supabase
      .from('quiz_questions')
      .select('sort_order, questions(id, prompt, explanation, image_url, answer_choices(id, text, is_correct, sort_order))')
      .eq('quiz_id', id)
      .order('sort_order')
      .then(({ data, error: err }) => {
        if (cancelled) return;
        if (err) {
          setPreviewError(err.message);
          return;
        }
        const rows = ((data ?? []) as unknown as { questions: PreviewQuestion | null }[])
          .map((row) => row.questions)
          .filter((q): q is PreviewQuestion => !!q);
        setPreviewQuestions(rows);
      });
    return () => {
      cancelled = true;
    };
  }, [tab, id, isNew]);

  async function handleSaveDetails() {
    if (!title.trim() || !courseId) {
      setSaveError('Title and course are required.');
      return;
    }
    if (scope === 'module' && !moduleId) {
      setSaveError('Select a module for a module-scoped quiz.');
      return;
    }
    if (scope === 'lesson' && !lessonId) {
      setSaveError('Select a lesson for a lesson-scoped quiz.');
      return;
    }
    setSaving(true);
    setSaveError(null);
    const payload = {
      title: title.trim(),
      course_id: courseId,
      scope,
      kind,
      module_id: scope === 'module' ? moduleId : null,
      lesson_id: scope === 'lesson' ? lessonId : null,
      time_limit_seconds: timeLimitMinutes === '' ? null : Number(timeLimitMinutes) * 60,
      passing_score_percent: passingScorePercent,
    };

    let quizId = id;
    if (isNew) {
      const { data, error: err } = await supabase.from('quizzes').insert(payload).select('id').single();
      if (err) {
        setSaving(false);
        setSaveError(err.message);
        return;
      }
      quizId = data.id;
    } else {
      const { error: err } = await supabase.from('quizzes').update(payload).eq('id', id!);
      if (err) {
        setSaving(false);
        setSaveError(err.message);
        return;
      }
    }

    // lessons.quiz_id is the field the mobile app actually reads (Lesson.quizId)
    // to find a lesson's quiz — keep it in sync with this quiz's scope/lesson.
    if (originalLessonId && (scope !== 'lesson' || lessonId !== originalLessonId)) {
      await supabase.from('lessons').update({ quiz_id: null }).eq('id', originalLessonId).eq('quiz_id', quizId!);
    }
    if (scope === 'lesson' && lessonId) {
      await supabase.from('lessons').update({ quiz_id: quizId }).eq('id', lessonId);
    }
    setOriginalLessonId(scope === 'lesson' ? lessonId : null);

    setSaving(false);
    if (isNew) navigate(`/quizzes/${quizId}`, { replace: true });
  }

  async function handleSaveQuestions() {
    if (!id || isNew) return;
    setSaving(true);
    setSaveError(null);
    await supabase.from('quiz_questions').delete().eq('quiz_id', id);
    if (selectedQuestions.length > 0) {
      const { error: err } = await supabase.from('quiz_questions').insert(
        selectedQuestions.map((q, i) => ({ quiz_id: id, question_id: q.id, sort_order: i })),
      );
      if (err) {
        setSaving(false);
        setSaveError(err.message);
        return;
      }
    }
    setSaving(false);
  }

  function toggleQuestion(qid: string, question: { id: string; prompt: string }) {
    setSelectedQuestions((prev) => {
      if (prev.some((q) => q.id === qid)) return prev.filter((q) => q.id !== qid);
      return [...prev, { id: question.id, prompt: question.prompt }];
    });
  }

  function moveQuestion(index: number, dir: -1 | 1) {
    setSelectedQuestions((prev) => {
      const target = index + dir;
      if (target < 0 || target >= prev.length) return prev;
      const next = prev.slice();
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  async function handleDelete() {
    if (!id) return;
    setSaving(true);
    const { error: err } = await supabase.from('quizzes').delete().eq('id', id);
    setSaving(false);
    if (err) {
      setDeleteError(err.message);
      return;
    }
    navigate('/quizzes');
  }

  if (loading) return <LoadingBlock />;
  if (error) return <ErrorBlock message={error} />;

  const selectedIds = new Set(selectedQuestions.map((q) => q.id));

  return (
    <div className="page">
      <PageHeader
        title={isNew ? 'New quiz' : title || 'Quiz'}
        subtitle={!isNew && quiz ? quiz.id : undefined}
        actions={
          !isNew ? (
            <button className="btn btn-danger" onClick={() => setDeleting(true)}>
              Delete
            </button>
          ) : undefined
        }
      />

      {!isNew && (
        <div className="tabs">
          <button className={`tab${tab === 'details' ? ' active' : ''}`} onClick={() => setTab('details')}>
            Details
          </button>
          <button className={`tab${tab === 'questions' ? ' active' : ''}`} onClick={() => setTab('questions')}>
            Questions ({selectedQuestions.length})
          </button>
          <button className={`tab${tab === 'preview' ? ' active' : ''}`} onClick={() => setTab('preview')}>
            Preview
          </button>
        </div>
      )}

      {tab === 'details' && (
        <div className="card card-pad" style={{ maxWidth: 720 }}>
          {saveError && <Banner kind="error">{saveError}</Banner>}
          <div className="field">
            <label>Title</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="field-row">
            <div className="field">
              <label>Course</label>
              <select value={courseId} onChange={(e) => setCourseId(e.target.value)}>
                <option value="">Select</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Kind</label>
              <select value={kind} onChange={(e) => setKind(e.target.value as QuizKind)}>
                <option value="lesson_check">Lesson check</option>
                <option value="practice_test">Practice test</option>
              </select>
            </div>
          </div>
          <div className="field">
            <label>Scope</label>
            <select value={scope} onChange={(e) => setScope(e.target.value as QuizScope)}>
              <option value="lesson">Lesson</option>
              <option value="module">Module</option>
              <option value="course">Course</option>
            </select>
            <div className="field-hint">
              Quizzes are entirely course-scoped. A lesson-scoped quiz is the one the mobile app opens from that lesson
              (via the lesson's Quiz check).
            </div>
          </div>
          {scope === 'module' && (
            <div className="field">
              <label>Module</label>
              <select value={moduleId} onChange={(e) => setModuleId(e.target.value)}>
                <option value="">Select a module</option>
                {modules.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          )}
          {scope === 'lesson' && (
            <div className="field">
              <label>Lesson</label>
              <select value={lessonId} onChange={(e) => setLessonId(e.target.value)}>
                <option value="">Select a lesson</option>
                {lessons.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}
                  </option>
                ))}
              </select>
              <div className="field-hint">Assigning a lesson here replaces any quiz that lesson currently points to.</div>
            </div>
          )}
          <div className="field-row">
            <div className="field">
              <label>Time limit (minutes, optional)</label>
              <input
                type="number"
                min={0}
                value={timeLimitMinutes}
                onChange={(e) => setTimeLimitMinutes(e.target.value === '' ? '' : Number(e.target.value))}
              />
            </div>
            <div className="field">
              <label>Passing score (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={passingScorePercent}
                onChange={(e) => setPassingScorePercent(Number(e.target.value))}
              />
            </div>
          </div>
          <button className="btn btn-primary" onClick={handleSaveDetails} disabled={saving}>
            {saving ? 'Saving…' : isNew ? 'Create quiz' : 'Save changes'}
          </button>
        </div>
      )}

      {tab === 'questions' && !isNew && (
        <>
          {saveError && <Banner kind="error">{saveError}</Banner>}
          {selectedQuestions.length > 0 && (
            <div className="data-table-wrap" style={{ marginBottom: 14 }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th style={{ width: 40 }}>#</th>
                    <th>Prompt</th>
                    <th style={{ width: 140 }} />
                  </tr>
                </thead>
                <tbody>
                  {selectedQuestions.map((q, i) => (
                    <tr key={q.id}>
                      <td className="text-faint">{i + 1}</td>
                      <td>{q.prompt.length > 120 ? `${q.prompt.slice(0, 120)}…` : q.prompt}</td>
                      <td>
                        <div style={{ display: 'flex', gap: 4 }}>
                          <button className="btn btn-secondary btn-sm" disabled={i === 0} onClick={() => moveQuestion(i, -1)}>
                            ↑
                          </button>
                          <button
                            className="btn btn-secondary btn-sm"
                            disabled={i === selectedQuestions.length - 1}
                            onClick={() => moveQuestion(i, 1)}
                          >
                            ↓
                          </button>
                          <button className="btn btn-danger btn-sm" onClick={() => toggleQuestion(q.id, q)}>
                            Remove
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <QuestionPicker selectedIds={selectedIds} onToggle={toggleQuestion} />
          <button className="btn btn-primary" style={{ marginTop: 14 }} onClick={handleSaveQuestions} disabled={saving}>
            {saving ? 'Saving…' : 'Save question set'}
          </button>
        </>
      )}

      {tab === 'preview' && !isNew && (
        <div className="card card-pad" style={{ maxWidth: 720 }}>
          {previewError && <Banner kind="error">{previewError}</Banner>}
          <h3 style={{ marginTop: 0 }}>{title}</h3>
          <p className="text-faint">
            Passing score {passingScorePercent}% {timeLimitMinutes ? `· ${timeLimitMinutes} min` : ''}
          </p>
          {!previewQuestions && !previewError && <LoadingBlock />}
          {previewQuestions?.length === 0 && <p className="text-faint">No questions in this quiz yet.</p>}
          {previewQuestions?.map((q, i) => (
            <div key={q.id} style={{ marginBottom: 20, paddingBottom: 16, borderBottom: '1px solid var(--color-border)' }}>
              <p>
                <strong>
                  {i + 1}. {q.prompt}
                </strong>
              </p>
              {q.image_url && <img src={q.image_url} alt="" style={{ maxWidth: '100%', marginBottom: 8 }} />}
              <ul style={{ paddingLeft: 20, margin: 0 }}>
                {q.answer_choices
                  .slice()
                  .sort((a, b) => a.sort_order - b.sort_order)
                  .map((c) => (
                    <li key={c.id} style={{ color: c.is_correct ? 'var(--color-success, green)' : undefined }}>
                      {c.text} {c.is_correct ? '✓' : ''}
                    </li>
                  ))}
              </ul>
              {q.explanation && (
                <p className="text-faint" style={{ marginTop: 6 }}>
                  {q.explanation}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {deleting && (
        <ConfirmDialog
          title="Delete quiz"
          message={
            <>
              {deleteError && <Banner kind="error">{deleteError}</Banner>}
              Delete <strong>{title}</strong>? This unlinks it from its lesson and cannot be undone. The underlying
              questions themselves are not deleted.
            </>
          }
          confirmLabel="Delete"
          danger
          busy={saving}
          onConfirm={handleDelete}
          onCancel={() => {
            setDeleting(false);
            setDeleteError(null);
          }}
        />
      )}
    </div>
  );
}
