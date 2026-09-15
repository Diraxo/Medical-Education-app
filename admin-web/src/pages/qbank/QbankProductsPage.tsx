import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import type { Database } from '../../lib/database.types';
import { fetchExamCategoryOptions, fetchSubjectOptions, type Option } from '../../lib/options';
import { formatDualPrice } from '../../lib/types';
import { PageHeader } from '../../components/Layout';
import { Banner, ConfirmDialog, EmptyBlock, LoadingBlock, Modal } from '../../components/ui';

type QbankProduct = Database['public']['Tables']['qbank_products']['Row'];

export function QbankProductsPage() {
  const [rows, setRows] = useState<QbankProduct[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<QbankProduct | 'new' | null>(null);
  const [deleting, setDeleting] = useState<QbankProduct | null>(null);
  const [examCategories, setExamCategories] = useState<Option[]>([]);

  async function load() {
    setError(null);
    fetchExamCategoryOptions().then(setExamCategories);
    const { data, error: err } = await supabase
      .from('qbank_products')
      .select('*')
      .order('title');
    if (err) {
      setError(err.message);
      return;
    }
    setRows(data ?? []);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleDelete() {
    if (!deleting) return;
    await supabase.from('qbank_products').delete().eq('id', deleting.id);
    setDeleting(null);
    load();
  }

  const examLabel = (id: string | null) => examCategories.find((e) => e.id === id)?.label ?? 'Any';

  return (
    <div className="page">
      <PageHeader
        title="QBank Products"
        subtitle="Purchasable question pools (e.g. “FMGE QBank — Full Access”). References a pool via selection rules, never one row per question."
        actions={
          <button className="btn btn-primary" onClick={() => setEditing('new')}>
            New QBank product
          </button>
        }
      />
      {error && <Banner kind="error">{error}</Banner>}
      {!error && !rows && <LoadingBlock />}
      {!error && rows && rows.length === 0 && (
        <EmptyBlock title="No QBank products yet" message="Create one to sell an exam-scoped question pool." />
      )}
      {!error && rows && rows.length > 0 && (
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Exam category</th>
                <th>Session size</th>
                <th>Price</th>
                <th>Active</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td>
                    <strong>{p.title}</strong>
                  </td>
                  <td>{examLabel(p.exam_category_id)}</td>
                  <td>{p.session_question_count} questions</td>
                  <td>{formatDualPrice(p.price_etb, p.price_usd)}</td>
                  <td>
                    <span className={`badge badge-${p.is_active ? 'success' : 'neutral'}`}>{p.is_active ? 'Active' : 'Inactive'}</span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn btn-secondary btn-sm" onClick={() => setEditing(p)}>
                        Edit
                      </button>
                      <button className="btn btn-danger btn-sm" onClick={() => setDeleting(p)}>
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
        <QbankProductFormModal
          item={editing === 'new' ? null : editing}
          examCategories={examCategories}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      )}

      {deleting && (
        <ConfirmDialog
          title="Delete QBank product"
          message={`Delete "${deleting.title}"?`}
          confirmLabel="Delete"
          danger
          onConfirm={handleDelete}
          onCancel={() => setDeleting(null)}
        />
      )}
    </div>
  );
}

function QbankProductFormModal({
  item,
  examCategories,
  onClose,
  onSaved,
}: {
  item: QbankProduct | null;
  examCategories: Option[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [title, setTitle] = useState(item?.title ?? '');
  const [description, setDescription] = useState(item?.description ?? '');
  const [examCategoryId, setExamCategoryId] = useState(item?.exam_category_id ?? '');
  const [subjects, setSubjects] = useState<Option[]>([]);
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>(item?.subject_ids ?? []);
  const [difficulty, setDifficulty] = useState<QbankProduct['difficulty']>(item?.difficulty ?? null);
  const [sessionCount, setSessionCount] = useState(item?.session_question_count ?? 20);
  const [priceEtb, setPriceEtb] = useState(item?.price_etb ?? 0);
  const [priceUsd, setPriceUsd] = useState(item?.price_usd ?? 0);
  const [isActive, setIsActive] = useState(item?.is_active ?? true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchSubjectOptions().then(setSubjects);
  }, []);

  async function handleSave() {
    if (!title.trim()) {
      setError('Title is required.');
      return;
    }
    setSaving(true);
    setError(null);
    const payload = {
      title: title.trim(),
      description: description.trim() || null,
      exam_category_id: examCategoryId || null,
      subject_ids: selectedSubjectIds,
      chapter_ids: [],
      topic_ids: [],
      difficulty: difficulty || null,
      session_question_count: sessionCount,
      price_etb: priceEtb,
      price_usd: priceUsd,
      is_active: isActive,
    };
    const { error: err } = item
      ? await supabase.from('qbank_products').update(payload).eq('id', item.id)
      : await supabase.from('qbank_products').insert(payload);
    setSaving(false);
    if (err) {
      setError(err.message);
      return;
    }
    onSaved();
  }

  return (
    <Modal
      title={item ? 'Edit QBank product' : 'New QBank product'}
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
        <label>Title</label>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="FMGE QBank — Full Access" />
      </div>
      <div className="field">
        <label>Description</label>
        <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
      <div className="field-row">
        <div className="field">
          <label>Exam category (optional filter)</label>
          <select value={examCategoryId} onChange={(e) => setExamCategoryId(e.target.value)}>
            <option value="">Any</option>
            {examCategories.map((e) => (
              <option key={e.id} value={e.id}>
                {e.label}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Difficulty (optional filter)</label>
          <select value={difficulty ?? ''} onChange={(e) => setDifficulty((e.target.value || null) as QbankProduct['difficulty'])}>
            <option value="">Any</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </div>
      </div>
      <div className="field">
        <label>Subjects (optional filter — empty means all subjects)</label>
        <div style={{ maxHeight: 130, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
          {subjects.map((s) => (
            <label key={s.id} className="checkbox-row" style={{ fontWeight: 400 }}>
              <input
                type="checkbox"
                checked={selectedSubjectIds.includes(s.id)}
                onChange={(e) =>
                  setSelectedSubjectIds((prev) => (e.target.checked ? [...prev, s.id] : prev.filter((x) => x !== s.id)))
                }
              />
              {s.label}
            </label>
          ))}
        </div>
      </div>
      <div className="field-row">
        <div className="field">
          <label>Questions per session</label>
          <input type="number" min={1} value={sessionCount} onChange={(e) => setSessionCount(Number(e.target.value))} />
        </div>
        <div className="field">
          <label>Status</label>
          <div className="checkbox-row" style={{ marginTop: 8 }}>
            <input type="checkbox" id="qbank-active" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
            <label htmlFor="qbank-active">Active</label>
          </div>
        </div>
      </div>
      <div className="field-row">
        <div className="field">
          <label>Price (ETB)</label>
          <input type="number" min={0} step="0.01" value={priceEtb} onChange={(e) => setPriceEtb(Number(e.target.value))} />
        </div>
        <div className="field">
          <label>Price (USD)</label>
          <input type="number" min={0} step="0.01" value={priceUsd} onChange={(e) => setPriceUsd(Number(e.target.value))} />
        </div>
      </div>
      <div className="field-hint">
        Selection at play time uses the get_qbank_session_questions() RPC — it prefers questions the student hasn't seen
        yet and only repeats once the pool is exhausted.
      </div>
    </Modal>
  );
}
