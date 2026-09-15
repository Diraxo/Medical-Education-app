import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import type { Test } from '../../lib/types';
import { fetchExamCategoryOptions, type Option } from '../../lib/options';
import { toDateTimeInputValue } from '../../lib/types';
import { PageHeader } from '../../components/Layout';
import { Banner, ConfirmDialog, DualPriceInputs, ErrorBlock, LoadingBlock, StatusBadge } from '../../components/ui';
import { QuestionPicker } from '../../components/QuestionPicker';

type TestType = 'video_based' | 'predictive' | 'practice' | 'mock' | 'live';

export function TestEditorPage() {
  const { id } = useParams<{ id: string }>();
  const isNew = id === 'new';
  const navigate = useNavigate();

  const [tab, setTab] = useState<'details' | 'questions'>('details');
  const [test, setTest] = useState<Test | null>(null);
  const [loading, setLoading] = useState(!isNew);
  const [error, setError] = useState<string | null>(null);
  const [examCategories, setExamCategories] = useState<Option[]>([]);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<TestType>('practice');
  const [examCategoryId, setExamCategoryId] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [priceEtb, setPriceEtb] = useState(0);
  const [priceUsd, setPriceUsd] = useState(0);
  const [passingScorePercent, setPassingScorePercent] = useState<number | ''>('');
  const [scheduledStartAt, setScheduledStartAt] = useState('');
  const [scheduledEndAt, setScheduledEndAt] = useState('');
  const [year, setYear] = useState<number | ''>('');
  const [institution, setInstitution] = useState('');
  const [status, setStatus] = useState<'draft' | 'published' | 'archived'>('draft');
  const [selectedQuestionIds, setSelectedQuestionIds] = useState<Set<string>>(new Set());

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    fetchExamCategoryOptions().then((opts) => {
      setExamCategories(opts);
      if (isNew && opts.length > 0) setExamCategoryId((prev) => prev || opts[0].id);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (isNew) return;
    let cancelled = false;
    async function load() {
      const [{ data, error: err }, { data: links }] = await Promise.all([
        supabase.from('tests').select('*').eq('id', id!).single(),
        supabase.from('test_questions').select('question_id').eq('test_id', id!),
      ]);
      if (cancelled) return;
      if (err) {
        setError(err.message);
        setLoading(false);
        return;
      }
      setTest(data);
      setTitle(data.title);
      setDescription(data.description ?? '');
      setType(data.type);
      setExamCategoryId(data.exam_category_id);
      setDurationMinutes(Math.round(data.duration_seconds / 60));
      setPriceEtb(Number(data.price_etb));
      setPriceUsd(Number(data.price_usd));
      setPassingScorePercent(data.passing_score_percent ?? '');
      setScheduledStartAt(toDateTimeInputValue(data.scheduled_start_at));
      setScheduledEndAt(toDateTimeInputValue(data.scheduled_end_at));
      setYear(data.year ?? '');
      setInstitution(data.institution ?? '');
      setStatus(data.status);
      setSelectedQuestionIds(new Set((links ?? []).map((l) => l.question_id)));
      setLoading(false);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [id, isNew]);

  async function handleSave() {
    if (!title.trim() || !examCategoryId) {
      setSaveError('Title and exam category are required.');
      return;
    }
    setSaving(true);
    setSaveError(null);
    const payload = {
      title: title.trim(),
      description: description.trim() || null,
      type,
      exam_category_id: examCategoryId,
      duration_seconds: durationMinutes * 60,
      price_etb: priceEtb,
      price_usd: priceUsd,
      passing_score_percent: passingScorePercent === '' ? null : passingScorePercent,
      scheduled_start_at: scheduledStartAt ? new Date(scheduledStartAt).toISOString() : null,
      scheduled_end_at: scheduledEndAt ? new Date(scheduledEndAt).toISOString() : null,
      year: year === '' ? null : year,
      institution: institution.trim() || null,
      status,
    };

    let testId = id;
    if (isNew) {
      const { data, error: err } = await supabase.from('tests').insert(payload).select('id').single();
      if (err) {
        setSaving(false);
        setSaveError(err.message);
        return;
      }
      testId = data.id;
    } else {
      const { error: err } = await supabase.from('tests').update(payload).eq('id', id!);
      if (err) {
        setSaving(false);
        setSaveError(err.message);
        return;
      }
    }

    await supabase.from('test_questions').delete().eq('test_id', testId!);
    if (selectedQuestionIds.size > 0) {
      await supabase.from('test_questions').insert(
        Array.from(selectedQuestionIds).map((questionId, i) => ({ test_id: testId!, question_id: questionId, sort_order: i })),
      );
    }

    setSaving(false);
    if (isNew) navigate(`/tests/${testId}`, { replace: true });
  }

  async function handleDelete() {
    if (!id) return;
    setSaving(true);
    const { error: err } = await supabase.from('tests').delete().eq('id', id);
    setSaving(false);
    if (err) {
      setDeleteError(err.message.includes('violates foreign key') ? 'This test has attempts recorded against it.' : err.message);
      return;
    }
    navigate('/tests');
  }

  if (loading) return <LoadingBlock />;
  if (error) return <ErrorBlock message={error} />;

  return (
    <div className="page">
      <PageHeader
        title={isNew ? 'New test' : title || 'Test'}
        subtitle={!isNew && test ? test.id : undefined}
        actions={
          !isNew ? (
            <>
              <StatusBadge status={status} />
              <button className="btn btn-danger" onClick={() => setDeleting(true)}>
                Delete
              </button>
            </>
          ) : undefined
        }
      />

      {!isNew && (
        <div className="tabs">
          <button className={`tab${tab === 'details' ? ' active' : ''}`} onClick={() => setTab('details')}>
            Details
          </button>
          <button className={`tab${tab === 'questions' ? ' active' : ''}`} onClick={() => setTab('questions')}>
            Questions ({selectedQuestionIds.size})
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
          <div className="field">
            <label>Description</label>
            <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="field-row">
            <div className="field">
              <label>Exam category</label>
              <select value={examCategoryId} onChange={(e) => setExamCategoryId(e.target.value)}>
                <option value="">Select</option>
                {examCategories.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Type</label>
              <select value={type} onChange={(e) => setType(e.target.value as TestType)}>
                <option value="practice">Practice</option>
                <option value="mock">Mock</option>
                <option value="predictive">Predictive</option>
                <option value="video_based">Video-based</option>
                <option value="live">Live</option>
              </select>
            </div>
          </div>
          <div className="field-row">
            <div className="field">
              <label>Duration (minutes)</label>
              <input type="number" min={0} value={durationMinutes} onChange={(e) => setDurationMinutes(Number(e.target.value))} />
            </div>
            <div className="field">
              <label>Passing score (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={passingScorePercent}
                onChange={(e) => setPassingScorePercent(e.target.value === '' ? '' : Number(e.target.value))}
              />
            </div>
          </div>
          <DualPriceInputs etb={priceEtb} usd={priceUsd} onChangeEtb={setPriceEtb} onChangeUsd={setPriceUsd} />
          <div className="field-row">
            <div className="field">
              <label>Scheduled start (live/upcoming tests)</label>
              <input type="datetime-local" value={scheduledStartAt} onChange={(e) => setScheduledStartAt(e.target.value)} />
            </div>
            <div className="field">
              <label>Scheduled end</label>
              <input type="datetime-local" value={scheduledEndAt} onChange={(e) => setScheduledEndAt(e.target.value)} />
            </div>
          </div>
          <div className="field-row">
            <div className="field">
              <label>Year</label>
              <input type="number" value={year} onChange={(e) => setYear(e.target.value === '' ? '' : Number(e.target.value))} />
            </div>
            <div className="field">
              <label>Institution</label>
              <input value={institution} onChange={(e) => setInstitution(e.target.value)} />
            </div>
          </div>
          <div className="field">
            <label>Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </select>
            <div className="field-hint">Published tests appear catalog-wide; question content stays access-gated.</div>
          </div>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving…' : isNew ? 'Create test' : 'Save changes'}
          </button>
        </div>
      )}

      {tab === 'questions' && !isNew && (
        <QuestionPicker
          selectedIds={selectedQuestionIds}
          onToggle={(qid) =>
            setSelectedQuestionIds((prev) => {
              const next = new Set(prev);
              if (next.has(qid)) next.delete(qid);
              else next.add(qid);
              return next;
            })
          }
        />
      )}
      {tab === 'questions' && !isNew && (
        <button className="btn btn-primary" style={{ marginTop: 14 }} onClick={handleSave} disabled={saving}>
          {saving ? 'Saving…' : 'Save question set'}
        </button>
      )}

      {deleting && (
        <ConfirmDialog
          title="Delete test"
          message={
            <>
              {deleteError && <Banner kind="error">{deleteError}</Banner>}
              Delete <strong>{title}</strong>? This cannot be undone.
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
