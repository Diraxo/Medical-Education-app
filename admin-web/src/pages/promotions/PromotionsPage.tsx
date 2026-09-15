import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import type { HomePromotion } from '../../lib/types';
import { toDateInputValue } from '../../lib/types';
import {
  fetchBundleOptions,
  fetchCourseOptions,
  fetchInstructorOptions,
  fetchSubjectOptions,
  fetchTestOptions,
  type Option,
} from '../../lib/options';
import { PageHeader } from '../../components/Layout';
import { Banner, ConfirmDialog, EmptyBlock, ErrorBlock, LoadingBlock, Modal } from '../../components/ui';

const TYPE_LABELS: Record<string, string> = {
  featured_course: 'Featured course',
  promotional_banner: 'Promotional banner',
  discount_campaign: 'Discount campaign',
  new_course_announcement: 'New course announcement',
  featured_instructor: 'Featured instructor',
  learning_recommendation: 'Learning recommendation',
  announcement: 'Announcement',
  special_offer: 'Special offer',
};

export function PromotionsPage() {
  const [rows, setRows] = useState<HomePromotion[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<HomePromotion | 'new' | null>(null);
  const [deleting, setDeleting] = useState<HomePromotion | null>(null);

  async function load() {
    setError(null);
    const { data, error: err } = await supabase.from('home_promotions').select('*').order('priority', { ascending: false });
    if (err) setError(err.message);
    else setRows(data);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleDelete() {
    if (!deleting) return;
    await supabase.from('home_promotions').delete().eq('id', deleting.id);
    setDeleting(null);
    load();
  }

  function isLive(row: HomePromotion) {
    const now = Date.now();
    return row.is_active && new Date(row.start_date).getTime() <= now && now <= new Date(row.end_date).getTime();
  }

  return (
    <div className="page">
      <PageHeader
        title="Promotions"
        subtitle="Home screen promotional carousel. Mobile only shows promotions currently within their active window."
        actions={
          <button className="btn btn-primary" onClick={() => setEditing('new')}>
            New promotion
          </button>
        }
      />
      {error && <ErrorBlock message={error} onRetry={load} />}
      {!error && !rows && <LoadingBlock />}
      {!error && rows && rows.length === 0 && (
        <EmptyBlock title="No promotions yet" message="Create one to populate the mobile Home carousel." />
      )}
      {!error && rows && rows.length > 0 && (
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Type</th>
                <th>Window</th>
                <th>Priority</th>
                <th>Live now</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>
                    <strong>{r.title}</strong>
                  </td>
                  <td>{TYPE_LABELS[r.type] ?? r.type}</td>
                  <td className="text-muted">
                    {new Date(r.start_date).toLocaleDateString()} → {new Date(r.end_date).toLocaleDateString()}
                  </td>
                  <td>{r.priority}</td>
                  <td>{isLive(r) ? <span className="badge badge-success">Live</span> : <span className="badge badge-neutral">Not live</span>}</td>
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
        <PromotionFormModal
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
          title="Delete promotion"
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

const TARGET_TYPES = ['none', 'course', 'subject', 'quiz', 'test', 'instructor', 'bundle'] as const;
type TargetType = (typeof TARGET_TYPES)[number];

function PromotionFormModal({
  item,
  onClose,
  onSaved,
}: {
  item: HomePromotion | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [title, setTitle] = useState(item?.title ?? '');
  const [subtitle, setSubtitle] = useState(item?.subtitle ?? '');
  const [imageUrl, setImageUrl] = useState(item?.image_url ?? '');
  const [type, setType] = useState(item?.type ?? 'promotional_banner');
  const [targetType, setTargetType] = useState<TargetType>(item?.target_type ?? 'none');
  const [targetId, setTargetId] = useState(item?.target_id ?? '');
  const [targetOptions, setTargetOptions] = useState<Option[]>([]);
  const [startDate, setStartDate] = useState(toDateInputValue(item?.start_date) || new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState(
    toDateInputValue(item?.end_date) || new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
  );
  const [isActive, setIsActive] = useState(item?.is_active ?? true);
  const [priority, setPriority] = useState(item?.priority ?? 0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadOptions() {
      if (targetType === 'course') setTargetOptions(await fetchCourseOptions());
      else if (targetType === 'subject') setTargetOptions(await fetchSubjectOptions());
      else if (targetType === 'test') setTargetOptions(await fetchTestOptions());
      else if (targetType === 'instructor') setTargetOptions(await fetchInstructorOptions());
      else if (targetType === 'bundle') setTargetOptions(await fetchBundleOptions());
      else setTargetOptions([]);
    }
    loadOptions();
  }, [targetType]);

  async function handleSave() {
    if (!title.trim() || !imageUrl.trim()) {
      setError('Title and image URL are required.');
      return;
    }
    if (targetType !== 'none' && !targetId) {
      setError('Select a target for this promotion type.');
      return;
    }
    setSaving(true);
    setError(null);
    const payload = {
      title: title.trim(),
      subtitle: subtitle.trim(),
      image_url: imageUrl.trim(),
      type,
      target_type: targetType,
      target_id: targetType === 'none' ? null : targetId,
      start_date: new Date(`${startDate}T00:00:00`).toISOString(),
      end_date: new Date(`${endDate}T23:59:59`).toISOString(),
      is_active: isActive,
      priority,
    };
    const { error: err } = item
      ? await supabase.from('home_promotions').update(payload).eq('id', item.id)
      : await supabase.from('home_promotions').insert(payload);
    setSaving(false);
    if (err) {
      setError(err.message);
      return;
    }
    onSaved();
  }

  return (
    <Modal
      title={item ? 'Edit promotion' : 'New promotion'}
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
        <input value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>
      <div className="field">
        <label>Subtitle</label>
        <input value={subtitle} onChange={(e) => setSubtitle(e.target.value)} />
      </div>
      <div className="field">
        <label>Image URL</label>
        <input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="https://…" />
      </div>
      <div className="field">
        <label>Type</label>
        <select value={type} onChange={(e) => setType(e.target.value as HomePromotion['type'])}>
          {Object.entries(TYPE_LABELS).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <div className="field-row">
        <div className="field">
          <label>Target type</label>
          <select
            value={targetType}
            onChange={(e) => {
              setTargetType(e.target.value as TargetType);
              setTargetId('');
            }}
          >
            {TARGET_TYPES.map((t) => (
              <option key={t} value={t}>
                {t === 'none' ? 'None (informational)' : t}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Target</label>
          {targetType === 'none' ? (
            <input disabled value="—" />
          ) : targetType === 'quiz' ? (
            <input value={targetId} onChange={(e) => setTargetId(e.target.value)} placeholder="Paste ID" />
          ) : (
            <select value={targetId} onChange={(e) => setTargetId(e.target.value)}>
              <option value="">Select</option>
              {targetOptions.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>
      <div className="field-row">
        <div className="field">
          <label>Start date</label>
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </div>
        <div className="field">
          <label>End date</label>
          <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        </div>
      </div>
      <div className="field-row">
        <div className="field">
          <label>Priority (higher shows first)</label>
          <input type="number" value={priority} onChange={(e) => setPriority(Number(e.target.value))} />
        </div>
        <div className="field">
          <label>Status</label>
          <div className="checkbox-row" style={{ marginTop: 8 }}>
            <input type="checkbox" id="promo-active" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
            <label htmlFor="promo-active">Active</label>
          </div>
        </div>
      </div>
    </Modal>
  );
}
