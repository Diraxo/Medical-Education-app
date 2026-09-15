import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import type { HomeQuestionOfDay } from '../../lib/types';
import { PageHeader } from '../../components/Layout';
import { Banner, ConfirmDialog, EmptyBlock, ErrorBlock, LoadingBlock, Modal } from '../../components/ui';
import { QuestionPicker } from '../../components/QuestionPicker';

interface QotdRow extends HomeQuestionOfDay {
  question_prompt: string;
}

export function QotdPage() {
  const [rows, setRows] = useState<QotdRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<HomeQuestionOfDay | 'new' | null>(null);
  const [deleting, setDeleting] = useState<HomeQuestionOfDay | null>(null);

  async function load() {
    setError(null);
    const { data, error: err } = await supabase
      .from('home_questions_of_day')
      .select('*, questions(prompt)')
      .order('starts_at', { ascending: false });
    if (err) {
      setError(err.message);
      return;
    }
    setRows(
      (data ?? []).map((r) => ({
        ...r,
        question_prompt: (r as unknown as { questions: { prompt: string } | null }).questions?.prompt ?? '(question deleted)',
      })),
    );
  }

  useEffect(() => {
    load();
  }, []);

  async function handleDelete() {
    if (!deleting) return;
    await supabase.from('home_questions_of_day').delete().eq('id', deleting.id);
    setDeleting(null);
    load();
  }

  function isCurrentlyLive(row: HomeQuestionOfDay) {
    const now = Date.now();
    return row.is_active && new Date(row.starts_at).getTime() <= now && now <= new Date(row.ends_at).getTime();
  }

  return (
    <div className="page">
      <PageHeader
        title="Question of the Day"
        subtitle="Schedules an existing Question to appear on the mobile Home screen for a date window."
        actions={
          <button className="btn btn-primary" onClick={() => setEditing('new')}>
            Schedule question
          </button>
        }
      />
      {error && <ErrorBlock message={error} onRetry={load} />}
      {!error && !rows && <LoadingBlock />}
      {!error && rows && rows.length === 0 && (
        <EmptyBlock title="Nothing scheduled" message="Schedule an existing question to appear on Home." />
      )}
      {!error && rows && rows.length > 0 && (
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Question</th>
                <th>Window</th>
                <th>Active</th>
                <th>Currently live</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td style={{ maxWidth: 360 }}>{r.question_prompt.length > 90 ? `${r.question_prompt.slice(0, 90)}…` : r.question_prompt}</td>
                  <td className="text-muted">
                    {new Date(r.starts_at).toLocaleString()} → {new Date(r.ends_at).toLocaleString()}
                  </td>
                  <td>
                    <span className={`badge badge-${r.is_active ? 'success' : 'neutral'}`}>{r.is_active ? 'Active' : 'Inactive'}</span>
                  </td>
                  <td>{isCurrentlyLive(r) ? <span className="badge badge-primary">Live now</span> : '—'}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn btn-secondary btn-sm" onClick={() => setEditing(r)}>
                        Edit
                      </button>
                      <button className="btn btn-danger btn-sm" onClick={() => setDeleting(r)}>
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <QotdFormModal
          item={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      )}

      {deleting && (
        <ConfirmDialog
          title="Delete schedule"
          message="Remove this Question of the Day schedule? Students will no longer see it."
          confirmLabel="Delete"
          danger
          onConfirm={handleDelete}
          onCancel={() => setDeleting(null)}
        />
      )}
    </div>
  );
}

function QotdFormModal({
  item,
  onClose,
  onSaved,
}: {
  item: HomeQuestionOfDay | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [questionId, setQuestionId] = useState(item?.question_id ?? '');
  const [questionPrompt, setQuestionPrompt] = useState('');
  const [startsAt, setStartsAt] = useState(item ? item.starts_at.slice(0, 10) : new Date().toISOString().slice(0, 10));
  const [endsAt, setEndsAt] = useState(
    item ? item.ends_at.slice(0, 10) : new Date(Date.now() + 86400000).toISOString().slice(0, 10),
  );
  const [isActive, setIsActive] = useState(item?.is_active ?? true);
  const [sortOrder, setSortOrder] = useState(item?.sort_order ?? 0);
  const [showPicker, setShowPicker] = useState(!item);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (item?.question_id) {
      supabase
        .from('questions')
        .select('prompt')
        .eq('id', item.question_id)
        .single()
        .then(({ data }) => setQuestionPrompt(data?.prompt ?? ''));
    }
  }, [item?.question_id]);

  async function handleSave() {
    if (!questionId) {
      setError('Select a question.');
      return;
    }
    setSaving(true);
    setError(null);
    const payload = {
      question_id: questionId,
      starts_at: new Date(`${startsAt}T00:00:00`).toISOString(),
      ends_at: new Date(`${endsAt}T23:59:59`).toISOString(),
      is_active: isActive,
      sort_order: sortOrder,
    };
    const { error: err } = item
      ? await supabase.from('home_questions_of_day').update(payload).eq('id', item.id)
      : await supabase.from('home_questions_of_day').insert(payload);
    setSaving(false);
    if (err) {
      setError(err.message);
      return;
    }
    onSaved();
  }

  return (
    <Modal
      title={item ? 'Edit schedule' : 'Schedule question'}
      onClose={onClose}
      width={620}
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving…' : 'Save'}
          </button>
        </>
      }
    >
      {error && <Banner kind="error">{error}</Banner>}
      <div className="field">
        <label>Question</label>
        {questionId && !showPicker ? (
          <div className="card card-pad" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>{questionPrompt || questionId}</span>
            <button className="btn btn-secondary btn-sm" onClick={() => setShowPicker(true)}>
              Change
            </button>
          </div>
        ) : (
          <QuestionPicker
            selectedIds={new Set(questionId ? [questionId] : [])}
            onToggle={(id, question) => {
              setQuestionId(id);
              setQuestionPrompt(question.prompt);
              setShowPicker(false);
            }}
          />
        )}
      </div>
      <div className="field-row">
        <div className="field">
          <label>Starts</label>
          <input type="date" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
        </div>
        <div className="field">
          <label>Ends</label>
          <input type="date" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
        </div>
      </div>
      <div className="field-row">
        <div className="field">
          <label>Sort order</label>
          <input type="number" value={sortOrder} onChange={(e) => setSortOrder(Number(e.target.value))} />
        </div>
        <div className="field">
          <label>Status</label>
          <div className="checkbox-row" style={{ marginTop: 8 }}>
            <input type="checkbox" id="qotd-active" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
            <label htmlFor="qotd-active">Active</label>
          </div>
        </div>
      </div>
    </Modal>
  );
}
