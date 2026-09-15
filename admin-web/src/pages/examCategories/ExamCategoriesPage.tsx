import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import type { ExamCategory } from '../../lib/types';
import { PageHeader } from '../../components/Layout';
import { Banner, ConfirmDialog, EmptyBlock, ErrorBlock, LoadingBlock, Modal, StatusBadge } from '../../components/ui';

export function ExamCategoriesPage() {
  const [items, setItems] = useState<ExamCategory[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<ExamCategory | 'new' | null>(null);
  const [deleting, setDeleting] = useState<ExamCategory | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    setError(null);
    const { data, error: err } = await supabase.from('exam_categories').select('*').order('sort_order');
    if (err) setError(err.message);
    else setItems(data);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleDelete() {
    if (!deleting) return;
    setBusy(true);
    setDeleteError(null);
    const { error: err } = await supabase.from('exam_categories').delete().eq('id', deleting.id);
    setBusy(false);
    if (err) {
      setDeleteError(
        err.message.includes('violates foreign key')
          ? 'This exam category is still referenced by courses/questions/tests. Archive it instead.'
          : err.message,
      );
      return;
    }
    setDeleting(null);
    load();
  }

  return (
    <div className="page">
      <PageHeader
        title="Exam Categories"
        subtitle="e.g. FMGE, NEET PG, INI-CET — drives QBank/Test filters across the mobile app. Never hardcode these client-side."
        actions={
          <button className="btn btn-primary" onClick={() => setEditing('new')}>
            New exam category
          </button>
        }
      />
      {error && <ErrorBlock message={error} onRetry={load} />}
      {!error && !items && <LoadingBlock />}
      {!error && items && items.length === 0 && (
        <EmptyBlock title="No exam categories yet" message="Create one (e.g. FMGE) to start tagging questions and tests." />
      )}
      {!error && items && items.length > 0 && (
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Slug</th>
                <th>Institution</th>
                <th>Year</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {items.map((c) => (
                <tr key={c.id}>
                  <td>
                    <strong>{c.name}</strong>
                  </td>
                  <td className="mono text-muted">{c.slug}</td>
                  <td>{c.institution ?? '—'}</td>
                  <td>{c.year ?? '—'}</td>
                  <td>
                    <StatusBadge status={c.status} />
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn btn-secondary btn-sm" onClick={() => setEditing(c)}>
                        Edit
                      </button>
                      <button className="btn btn-danger btn-sm" onClick={() => setDeleting(c)}>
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
        <ExamCategoryFormModal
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
          title="Delete exam category"
          message={
            <>
              {deleteError && <Banner kind="error">{deleteError}</Banner>}
              Delete <strong>{deleting.name}</strong>? This cannot be undone.
            </>
          }
          confirmLabel="Delete"
          danger
          busy={busy}
          onConfirm={handleDelete}
          onCancel={() => {
            setDeleting(null);
            setDeleteError(null);
          }}
        />
      )}
    </div>
  );
}

function ExamCategoryFormModal({
  item,
  onClose,
  onSaved,
}: {
  item: ExamCategory | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(item?.name ?? '');
  const [slug, setSlug] = useState(item?.slug ?? '');
  const [description, setDescription] = useState(item?.description ?? '');
  const [icon, setIcon] = useState(item?.icon ?? '');
  const [year, setYear] = useState<number | ''>(item?.year ?? '');
  const [institution, setInstitution] = useState(item?.institution ?? '');
  const [sortOrder, setSortOrder] = useState(item?.sort_order ?? 0);
  const [status, setStatus] = useState<'active' | 'archived'>(item?.status ?? 'active');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit() {
    if (!name.trim() || !slug.trim()) {
      setError('Name and slug are required.');
      return;
    }
    setSaving(true);
    setError(null);
    const payload = {
      name: name.trim(),
      slug: slug.trim(),
      description: description.trim() || null,
      icon: icon.trim() || null,
      year: year === '' ? null : year,
      institution: institution.trim() || null,
      sort_order: sortOrder,
      status,
    };
    const { error: err } = item
      ? await supabase.from('exam_categories').update(payload).eq('id', item.id)
      : await supabase.from('exam_categories').insert(payload);
    setSaving(false);
    if (err) {
      setError(err.message.includes('duplicate') ? 'That slug is already in use.' : err.message);
      return;
    }
    onSaved();
  }

  return (
    <Modal
      title={item ? 'Edit exam category' : 'New exam category'}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>
            {saving ? 'Saving…' : 'Save'}
          </button>
        </>
      }
    >
      {error && <Banner kind="error">{error}</Banner>}
      <div className="field">
        <label>Name</label>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="FMGE" />
      </div>
      <div className="field">
        <label>Slug</label>
        <input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="fmge" />
      </div>
      <div className="field">
        <label>Description</label>
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
      <div className="field">
        <label>Icon (Expo vector-icons name)</label>
        <input value={icon} onChange={(e) => setIcon(e.target.value)} placeholder="school-outline" />
      </div>
      <div className="field-row">
        <div className="field">
          <label>Institution</label>
          <input value={institution} onChange={(e) => setInstitution(e.target.value)} />
        </div>
        <div className="field">
          <label>Year</label>
          <input
            type="number"
            value={year}
            onChange={(e) => setYear(e.target.value === '' ? '' : Number(e.target.value))}
          />
        </div>
      </div>
      <div className="field-row">
        <div className="field">
          <label>Sort order</label>
          <input type="number" value={sortOrder} onChange={(e) => setSortOrder(Number(e.target.value))} />
        </div>
        <div className="field">
          <label>Status</label>
          <select value={status} onChange={(e) => setStatus(e.target.value as 'active' | 'archived')}>
            <option value="active">Active</option>
            <option value="archived">Archived</option>
          </select>
        </div>
      </div>
    </Modal>
  );
}
